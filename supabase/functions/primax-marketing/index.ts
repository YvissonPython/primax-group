const env = (name: string) => Deno.env.get(name) || '';
const database = env('SUPABASE_URL');
const dbKey = env('SUPABASE_ANON_KEY');
const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY');
const configuredVersion = env('PRIMAX_META_GRAPH_VERSION');
const version = /^v\d+\.0$/.test(configuredVersion) ? configuredVersion : 'v27.0';
const instagramId = env('PRIMAX_META_INSTAGRAM_ID');
const adAccount = env('PRIMAX_META_AD_ACCOUNT_ID').replace(/^act_/, '');
const instagramToken = env('PRIMAX_META_INSTAGRAM_TOKEN');
const adsToken = env('PRIMAX_META_ADS_TOKEN');
const appSecret = env('PRIMAX_META_APP_SECRET');
const verifyToken = env('PRIMAX_META_WEBHOOK_VERIFY_TOKEN');
const isId = (value: unknown): value is string => typeof value === 'string' && /^\d{1,32}$/.test(value);
const hasInstagram = isId(instagramId) && Boolean(instagramToken);
const hasAds = isId(adAccount) && Boolean(adsToken);
const hasWebhook = isId(instagramId) && Boolean(appSecret && verifyToken && serviceKey);
const allowedOrigins = new Set(['https://primax-group.vercel.app', 'https://primaxgroupbr.com', 'https://www.primaxgroupbr.com']);
const watchlist = 'primax_marketing_watchlist';
const commentEvents = 'primax_marketing_ig_comments';

class MarketingError extends Error {
  constructor(message: string, public status = 502) { super(message); }
}
type Data = Record<string, any>;

function rest(path: string, authorization: string, init: RequestInit = {}, key = dbKey) {
  return fetch(database + '/rest/v1/' + path, {
    ...init,
    headers: { apikey: key, Authorization: authorization, ...init.headers },
    signal: AbortSignal.timeout(6_000),
  });
}

async function requireMember(request: Request) {
  const authorization = request.headers.get('Authorization') || '';
  if (!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/i.test(authorization)) {
    throw new MarketingError('Entre no painel para consultar o marketing.', 401);
  }
  const response = await rest('primax_growth_members?select=user_id&limit=1', authorization);
  if (response.status === 401) throw new MarketingError('Sua sessão expirou. Entre novamente.', 401);
  if (!response.ok) throw new MarketingError('Não foi possível validar o acesso ao painel.');
  if (!(await response.json()).length) throw new MarketingError('Acesso restrito aos membros da Primax.', 403);
  return authorization;
}

const cache = new Map<string, { expires: number; promise: Promise<Data> }>();

function cached(key: string, work: () => Promise<Data>): Promise<Data> {
  const now = Date.now();
  const entry = cache.get(key);
  if (entry && entry.expires > now) return entry.promise;
  const promise = work().catch(error => {
    if (cache.get(key)?.promise === promise) cache.delete(key);
    throw error;
  });
  cache.set(key, { expires: now + 120_000, promise });
  if (cache.size > 64) cache.delete(cache.keys().next().value!);
  return promise;
}

async function graph(path: string, params: Record<string, string | number>, token: string): Promise<Data> {
  const query = new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)]));
  const response = await fetch('https://graph.facebook.com/' + version + '/' + path + '?' + query, {
    headers: { Authorization: 'Bearer ' + token },
    signal: AbortSignal.timeout(7_000),
  });
  const body = await response.json();
  if (response.ok && !body.error) return body;
  const code = body.error?.code;
  if (code === 190) throw new MarketingError('A autorização da Meta expirou. Atualize a conexão.');
  if ([10, 200, 294].includes(code) || response.status === 403) {
    throw new MarketingError('A Meta não autorizou a leitura deste ativo. Confira as permissões da integração.');
  }
  if ([4, 17, 613, 80002, 80004].includes(code) || response.status === 429) {
    throw new MarketingError('A Meta limitou as consultas. Tente novamente em alguns minutos.', 429);
  }
  throw new MarketingError('A Meta não retornou os dados solicitados.');
}

const value = (item: unknown) => item == null || item === '' || !Number.isFinite(Number(item)) ? null : Number(item);
const list = (items: unknown): Data[] => Array.isArray(items) ? items : [];
const brief = (item: unknown, max = 240) => typeof item === 'string' ? item.slice(0, max) : '';
const nowISO = () => new Date().toISOString();

async function graphPages(path: string, params: Record<string, string | number>, token: string, include: (item: Data) => boolean = () => true) {
  const data: Data[] = [];
  let after = '';
  for (let page = 0; page < 3; page++) {
    const result = await graph(path, { ...params, ...(after ? { after } : {}) }, token);
    const batch = list(result.data);
    data.push(...batch.filter(include));
    if (!result.paging?.next || !result.paging?.cursors?.after || !batch.length || !include(batch[batch.length - 1])) {
      return { data, truncated: false };
    }
    after = result.paging.cursors.after;
  }
  return { data, truncated: true };
}

async function instagram(days: number) {
  if (!hasInstagram) return { configured: false };
  const until = Math.floor(Date.now() / 1000);
  const since = until - days * 86400;
  const [profile, feed, insights] = await Promise.allSettled([
    graph(instagramId, { fields: 'username,followers_count' }, instagramToken),
    graphPages(instagramId + '/media', {
      fields: 'id,caption,permalink,media_type,media_product_type,thumbnail_url,media_url,timestamp,like_count,comments_count',
      limit: 25,
    }, instagramToken, item => Date.parse(item.timestamp) >= since * 1000),
    graph(instagramId + '/insights', {
      metric: 'reach,views,likes,comments,shares,saves', metric_type: 'total_value',
      period: 'day', since, until,
    }, instagramToken),
  ]);
  if (profile.status === 'rejected') throw profile.reason;
  const totals = insights.status === 'fulfilled'
    ? Object.fromEntries(list(insights.value.data).map(metric => [metric.name, value(metric.total_value?.value)]))
    : {};
  return {
    configured: true, updatedAt: nowISO(), profile: profile.value, totals,
    insightsAvailable: insights.status === 'fulfilled' && Object.values(totals).some(x => x !== null),
    postsAvailable: feed.status === 'fulfilled',
    truncated: feed.status === 'fulfilled' && feed.value.truncated,
    posts: feed.status === 'fulfilled' ? feed.value.data.map(item => ({
      id: item.id, text: brief(item.caption), url: item.permalink, date: item.timestamp,
      image: item.thumbnail_url || (['IMAGE', 'CAROUSEL_ALBUM'].includes(item.media_type) ? item.media_url : null),
      format: item.media_product_type === 'REELS' ? 'Reel' : ({ IMAGE: 'Imagem', VIDEO: 'Vídeo', CAROUSEL_ALBUM: 'Carrossel' } as Record<string, string>)[item.media_type],
      likes: value(item.like_count), comments: value(item.comments_count),
    })) : [],
  };
}

function resultCount(row: Data, type: string) {
  return value(list(row.actions).find(item => item.action_type === type)?.value);
}

async function ads(days: number) {
  if (!hasAds) return { configured: false };
  const report = await graphPages('act_' + adAccount + '/insights', {
    level: 'ad', date_preset: 'last_' + days + 'd', limit: 25,
    fields: 'ad_id,ad_name,campaign_name,objective,account_currency,spend,impressions,inline_link_clicks,actions,date_start,date_stop',
  }, adsToken);
  const ids = [...new Set(report.data.map(row => row.ad_id).filter(isId))];
  const groups: string[][] = [];
  for (let i = 0; i < ids.length; i += 15) groups.push(ids.slice(i, i + 15));
  const results = await Promise.allSettled(groups.map(group => graph('', {
    ids: group.join(','),
    fields: 'id,effective_status,creative{id,name,thumbnail_url,image_url,body,title,call_to_action_type,video_id}',
  }, adsToken)));
  const metadata = Object.assign({}, ...results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []));
  return {
    configured: true, updatedAt: nowISO(), truncated: report.truncated,
    period: report.data[0] ? { start: report.data[0].date_start, end: report.data[0].date_stop } : null,
    manager: 'https://adsmanager.facebook.com/adsmanager/manage/ads?act=' + adAccount,
    creativeUnavailable: results.some(result => result.status === 'rejected'),
    ads: report.data.map(row => {
      const ad = metadata[row.ad_id] || {};
      const creative = ad.creative || {};
      return {
        id: row.ad_id, video: isId(creative.video_id), title: brief(creative.title || row.ad_name), name: brief(row.ad_name), text: brief(creative.body),
        campaign: brief(row.campaign_name), objective: brief(row.objective, 60), status: ad.effective_status,
        image: creative.image_url || creative.thumbnail_url, cta: brief(creative.call_to_action_type, 60),
        currency: row.account_currency, spend: value(row.spend), impressions: value(row.impressions),
        clicks: value(row.inline_link_clicks), leads: resultCount(row, 'lead'),
        conversations: resultCount(row, 'onsite_conversion.messaging_conversation_started_7d'),
      };
    }),
  };
}

async function competitor(username: string, authorization: string) {
  if (!/^[a-z0-9._]{1,30}$/.test(username)) throw new MarketingError('Informe um perfil válido.', 400);
  const rows = await rest(watchlist + '?' + new URLSearchParams({
    kind: 'eq.profile', value: 'eq.' + username, select: 'id', limit: '1',
  }), authorization);
  if (!rows.ok) throw new MarketingError('Não foi possível validar o perfil na lista.');
  if (!(await rows.json()).length) throw new MarketingError('Cadastre o perfil na lista primeiro.', 404);
  if (!hasInstagram) return { configured: false };
  return cached('competitor:' + username, async () => {
    const result = await graph(instagramId, {
      fields: 'business_discovery.username(' + username + '){username,followers_count,media_count,media.limit(12){id,caption,permalink,timestamp,like_count,comments_count}}',
    }, instagramToken);
    const profile = result.business_discovery;
    if (!profile) throw new MarketingError('A Meta não disponibilizou métricas para este perfil profissional.', 404);
    return {
      configured: true, updatedAt: nowISO(), followers: value(profile.followers_count), postsCount: value(profile.media_count),
      posts: list(profile.media?.data).map(item => ({
        text: brief(item.caption, 140), date: item.timestamp, url: item.permalink,
        likes: value(item.like_count), comments: value(item.comments_count),
      })),
    };
  });
}

async function comments(authorization: string) {
  if (!hasWebhook) return { configured: false, events: [] };
  const response = await rest(commentEvents + '?select=media_id,received_at&order=received_at.desc&limit=8', authorization);
  if (!response.ok) throw new MarketingError('Não foi possível consultar os comentários recentes.');
  return { configured: true, events: await response.json() };
}

function safeEqual(first: string, second: string) {
  if (first.length !== second.length) return false;
  let difference = 0;
  for (let i = 0; i < first.length; i++) difference |= first.charCodeAt(i) ^ second.charCodeAt(i);
  return difference === 0;
}

async function receiveMeta(request: Request, url: URL) {
  if (!hasWebhook) return new Response(null, { status: 503 });
  if (request.method === 'GET') {
    const token = url.searchParams.get('hub.verify_token') || '';
    const challenge = url.searchParams.get('hub.challenge') || '';
    if (url.searchParams.get('hub.mode') !== 'subscribe' || !/^\d{1,40}$/.test(challenge) || !safeEqual(token, verifyToken)) {
      return new Response(null, { status: 403 });
    }
    return new Response(challenge, { headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } });
  }

  const given = request.headers.get('X-Hub-Signature-256') || '';
  if (!/^sha256=[a-f0-9]{64}$/.test(given)) return new Response(null, { status: 401 });
  const limit = 1_048_576;
  if (Number(request.headers.get('Content-Length')) > limit) return new Response(null, { status: 413 });
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > limit) return new Response(null, { status: 413 });

  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(appSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, bytes);
  const hex = Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('');
  if (!safeEqual(given, 'sha256=' + hex)) return new Response(null, { status: 401 });

  let body: Data;
  try { body = JSON.parse(new TextDecoder().decode(bytes)); }
  catch { return new Response(null, { status: 400 }); }
  if (body?.object !== 'instagram') return new Response(null, { status: 200 });

  const records = new Map();
  for (const entry of list(body.entry)) {
    if (String(entry.id) !== instagramId) continue;
    for (const change of list(entry.changes)) {
      if (change.field !== 'comments') continue;
      const { id, media } = change.value || {};
      if (isId(id) && isId(media?.id)) records.set(id, { comment_id: id, media_id: media.id });
    }
  }
  if (records.size) {
    const response = await rest(commentEvents + '?on_conflict=comment_id', 'Bearer ' + serviceKey, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify([...records.values()]),
    }, serviceKey);
    if (!response.ok) return new Response(null, { status: 503 });
  }
  return new Response(null, { status: 200 });
}

Deno.serve(async request => {
  const url = new URL(request.url);
  const headers = new Headers({ 'Cache-Control': 'private, no-store', 'Content-Type': 'application/json; charset=utf-8', Vary: 'Origin', 'X-Content-Type-Options': 'nosniff' });
  const origin = request.headers.get('Origin');
  if (origin && allowedOrigins.has(origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'apikey, authorization');
  }
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { headers, status });
  try {
    if (request.method === 'POST' || (request.method === 'GET' && url.searchParams.has('hub.mode'))) {
      return await receiveMeta(request, url);
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'GET') return json({ error: 'Método não permitido.' }, 405);

    const authorization = await requireMember(request);
    const days = url.searchParams.get('days') === '7' ? 7 : 30;
    switch (url.searchParams.get('view')) {
      case 'instagram': return json(await cached('instagram:' + days, () => instagram(days)));
      case 'ads': return json(await cached('ads:' + days, () => ads(days)));
      case 'competitor': return json(await competitor(url.searchParams.get('username') || '', authorization));
      case 'comments': return json(await comments(authorization));
      default: return json({ instagram: hasInstagram, ads: hasAds, comments: hasWebhook });
    }
  } catch (error) {
    if (error instanceof MarketingError) return json({ error: error.message }, error.status);
    return json({ error: 'A consulta de marketing está temporariamente indisponível.' }, 502);
  }
});

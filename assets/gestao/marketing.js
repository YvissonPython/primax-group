const adLibrary = 'https://www.facebook.com/ads/library/';
const watchTable = '/rest/v1/primax_marketing_watchlist';
const create = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const number = new Intl.NumberFormat('pt-BR');
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Maceio' });
const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Maceio' });
const count = value => value == null ? '—' : number.format(value);
const money = (value, currency) => value == null ? '—' : new Intl.NumberFormat('pt-BR', {
  style: 'currency', currency: /^[A-Z]{3}$/.test(currency || '') ? currency : 'XXX',
}).format(value);
const day = text => Number.isFinite(Date.parse(text)) ? date.format(new Date(text)) : '—';
const timestamp = text => Number.isFinite(Date.parse(text)) ? dateTime.format(new Date(text)) : '—';

function httpsLink(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

function link(text, url) {
  const href = httpsLink(url);
  if (!href) return create('span', text);
  const node = create('a', text);
  node.href = href;
  node.target = '_blank';
  node.rel = 'noopener noreferrer';
  return node;
}

function action(text, fn) {
  const button = create('button', text);
  button.type = 'button';
  button.onclick = fn;
  return button;
}

function metrics(values) {
  const grid = create('dl', null, 'marketing-metrics');
  for (const [label, value] of values) {
    const item = create('div');
    item.append(create('dt', label), create('dd', value));
    grid.append(item);
  }
  return grid;
}

function cardImage(url, alt) {
  const href = httpsLink(url);
  if (!href) return null;
  const img = create('img');
  img.src = href;
  img.alt = alt;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  img.addEventListener('error', () => img.remove(), { once: true });
  return img;
}

function label(text, input) {
  const row = create('label', null, 'label');
  row.append(create('span', text), input);
  return row;
}

function formatObjective(value) {
  return ({
    OUTCOME_LEADS: 'Leads', OUTCOME_ENGAGEMENT: 'Engajamento', OUTCOME_TRAFFIC: 'Tráfego',
    OUTCOME_SALES: 'Vendas', OUTCOME_AWARENESS: 'Reconhecimento', OUTCOME_APP_PROMOTION: 'Promoção de app',
    LEAD_GENERATION: 'Geração de leads', MESSAGES: 'Mensagens', CONVERSIONS: 'Conversões',
  })[value] || value || 'Sem objetivo informado';
}

export function mountMarketing({ root, readMarketing, request }) {
  if (!document.querySelector('link[data-marketing-style]')) {
    const style = create('link');
    style.rel = 'stylesheet';
    style.href = '/assets/gestao/marketing.css';
    style.dataset.marketingStyle = '';
    document.head.append(style);
  }

  const rootHeader = create('div', null, 'marketing-heading');
  const title = create('h1', 'Marketing');
  const nav = create('div', null, 'marketing-nav');
  nav.setAttribute('role', 'group');
  nav.setAttribute('aria-label', 'Relatórios de marketing');
  const controls = create('div', null, 'marketing-controls');
  const period = create('select');
  period.append(new Option('Últimos 7 dias', '7'), new Option('Últimos 30 dias', '30', true, true));
  period.setAttribute('aria-label', 'Período de marketing');
  const status = create('p', null, 'muted');
  status.setAttribute('role', 'status');
  const results = create('div', null, 'marketing-results');
  const alerts = create('section', null, 'panel marketing-alerts');
  alerts.hidden = true;

  let view = 'instagram';
  let visible = false;
  let read;
  let commentRead;
  let timer;
  let commentTimer;
  let lastInstagram;
  let adMetric = 'conversations';
  let adObjective = '';
  const buttons = new Map();

  const refresh = action('Atualizar dados', () => load());
  controls.append(period, refresh);
  rootHeader.append(title, controls);
  for (const [name, text] of [['instagram', 'Instagram'], ['ads', 'Criativos e anúncios'], ['competitors', 'Concorrentes']]) {
    const button = action(text, () => choose(name));
    button.setAttribute('aria-pressed', String(view === name));
    nav.append(button);
    buttons.set(name, button);
  }
  root.replaceChildren(rootHeader, nav, status, results, alerts);
  period.onchange = () => load(true);

  function feedback(message) {
    const panel = create('div', null, 'panel');
    panel.append(create('p', message, 'muted'));
    return panel;
  }

  function renderInstagram(data) {
    if (!data.configured) {
      results.replaceChildren(feedback('Conexão pendente. Autorize o Instagram profissional da Primax na Meta para carregar métricas reais.'));
      return;
    }
    const profile = create('section', null, 'panel');
    profile.append(create('h2', '@' + data.profile.username), metrics([
      ['Seguidores atuais', count(data.profile.followers_count)],
      ['Alcance', count(data.totals.reach)], ['Visualizações', count(data.totals.views)],
      ['Curtidas', count(data.totals.likes)], ['Comentários', count(data.totals.comments)],
      ['Compartilhamentos', count(data.totals.shares)], ['Salvamentos', count(data.totals.saves)],
    ]));
    if (!data.insightsAvailable) profile.append(create('p', 'A Meta não disponibilizou os totais para este período.', 'muted'));
    const posts = create('div', null, 'marketing-gallery');
    for (const post of data.posts) {
      const card = create('article', null, 'panel marketing-card');
      const image = cardImage(post.image, 'Prévia da publicação');
      if (image) card.append(image);
      card.append(create('p', [post.format, day(post.date)].filter(Boolean).join(' · '), 'muted'));
      card.append(link(post.text || 'Abrir publicação', post.url), metrics([
        ['Curtidas', count(post.likes)], ['Comentários', count(post.comments)],
      ]));
      posts.append(card);
    }
    const postStatus = !data.postsAvailable ? 'A Meta não retornou as publicações.'
      : !data.posts.length ? 'Nenhuma publicação encontrada neste período.'
      : data.truncated ? 'Até 75 publicações recentes no período.' : '';
    results.replaceChildren(profile, create('h2', 'Publicações no período'));
    if (postStatus) results.append(create('p', postStatus, 'muted'));
    results.append(posts);
  }

  function renderAds(data) {
    if (!data.configured) {
      results.replaceChildren(feedback('Conexão pendente. Autorize a conta de anúncios da Primax para comparar os criativos.'));
      return;
    }
    const menu = create('div', null, 'marketing-controls');
    const outcome = create('select');
    outcome.setAttribute('aria-label', 'Tipo de resultado');
    outcome.append(new Option('Conversas iniciadas', 'conversations'), new Option('Leads', 'leads'));
    outcome.value = adMetric;
    outcome.onchange = () => { adMetric = outcome.value; renderAds(data); };
    const objective = create('select');
    objective.setAttribute('aria-label', 'Objetivo da campanha');
    objective.append(new Option('Todos os objetivos', ''));
    for (const value of new Set(data.ads.map(row => row.objective).filter(Boolean))) {
      objective.append(new Option(formatObjective(value), value));
    }
    objective.value = [...objective.options].some(option => option.value === adObjective) ? adObjective : '';
    objective.onchange = () => { adObjective = objective.value; renderAds(data); };
    menu.append(outcome, objective, link('Abrir Gerenciador de Anúncios', data.manager));
    const cost = row => row[adMetric] > 0 && row.spend != null ? row.spend / row[adMetric] : Infinity;
    const rows = data.ads.filter(row => !objective.value || row.objective === objective.value)
      .sort((a, b) => (cost(a) - cost(b)) || ((b[adMetric] || 0) - (a[adMetric] || 0)));
    const cards = create('div', null, 'marketing-gallery');
    for (const row of rows) {
      const card = create('article', null, 'panel marketing-card');
      const image = cardImage(row.image, 'Prévia do criativo');
      if (image) card.append(image);
      card.append(
        create('p', formatObjective(row.objective), 'muted'),
        create('h3', row.title || row.name || 'Anúncio'),
        create('p', row.campaign, 'muted'),
      );
      if (row.text) card.append(create('p', row.text, 'marketing-copy'));
      if (row.cta) card.append(create('small', 'CTA · ' + row.cta.toLowerCase().replaceAll('_', ' '), 'muted'));
      if (/^\d+$/.test(row.id)) {
        const url = new URL(data.manager);
        url.searchParams.set('selected_ad_ids', row.id);
        card.append(link(row.video ? 'Abrir vídeo no Gerenciador' : 'Abrir anúncio no Gerenciador', url.href));
      }
      card.append(metrics([
        ['Gasto', money(row.spend, row.currency)], ['Impressões', count(row.impressions)], ['Cliques no link', count(row.clicks)],
        [outcome.selectedOptions[0].textContent, count(row[adMetric])],
        ['Custo por resultado', Number.isFinite(cost(row)) ? money(cost(row), row.currency) : '—'],
      ]));
      cards.append(card);
    }
    results.replaceChildren(menu);
    if (data.period) results.append(create('p', 'Dados da Meta de ' + data.period.start.split('-').reverse().join('/') + ' a ' + data.period.end.split('-').reverse().join('/'), 'muted'));
    if (data.truncated) results.append(create('p', 'Exibindo até 75 anúncios retornados para o período.', 'muted'));
    if (data.creativeUnavailable) results.append(create('p', 'A Meta não retornou todas as prévias de criativos.', 'muted'));
    if (!rows.length) results.append(feedback('Nenhum anúncio encontrado para os filtros selecionados.'));
    else results.append(cards);
  }

  function watchForm() {
    const form = create('form', null, 'panel marketing-form');
    const kind = create('select');
    kind.append(new Option('Perfil do Instagram', 'profile'), new Option('Anúncio da Biblioteca da Meta', 'creative'));
    const source = create('input');
    source.required = true;
    const sourceLabel = label('@ do perfil', source);
    const title = create('input');
    title.maxLength = 120;
    title.placeholder = 'Nome da empresa ou da oferta';
    const notes = create('textarea');
    notes.maxLength = 500;
    notes.rows = 2;
    notes.placeholder = 'Formato, oferta ou chamada para ação';
    const save = create('button', 'Salvar referência', 'primary');
    save.type = 'submit';
    const message = create('p', null, 'muted');
    message.setAttribute('role', 'status');

    function changeKind() {
      const profile = kind.value === 'profile';
      sourceLabel.firstChild.textContent = profile ? '@ do perfil' : 'Link da Biblioteca da Meta';
      source.type = profile ? 'text' : 'url';
      source.maxLength = profile ? 31 : 1000;
      source.placeholder = profile ? '@empresa' : 'https://www.facebook.com/ads/library/?id=...';
      source.value = '';
    }
    kind.onchange = changeKind;
    changeKind();
    form.append(label('Tipo de referência', kind), sourceLabel, label('Nome opcional', title),
      label('Observações', notes), save, message);
    form.onsubmit = async event => {
      event.preventDefault();
      const value = kind.value === 'profile'
        ? source.value.trim().replace(/^@/, '').toLowerCase()
        : httpsLink(source.value.trim());
      const valid = kind.value === 'profile'
        ? /^[a-z0-9._]{1,30}$/.test(value)
        : /^https:\/\/(?:www\.|business\.)?facebook\.com\/ads\/library\/?(?:\?|#|$)/.test(value);
      if (!valid) { message.textContent = 'Confira o perfil ou o link da Biblioteca de Anúncios.'; return; }

      save.disabled = true;
      try {
        await request(watchTable, { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({
          kind: kind.value, value, label: title.value.trim(), notes: notes.value.trim(),
        }) });
        if (visible && view === 'competitors') {
          await load();
          if (visible && view === 'competitors') status.textContent = 'Referência salva para a equipe.';
        }
      } catch (error) { message.textContent = error.message; }
      finally { save.disabled = false; }
    };
    return form;
  }

  function renderCompetitors(rows) {
    const top = create('div', null, 'marketing-reference-intro');
    top.append(create('h2', 'Referências da equipe'), link('Pesquisar na Biblioteca de Anúncios', adLibrary));
    const cards = create('div', null, 'marketing-gallery');
    results.replaceChildren(top, watchForm());
    for (const row of rows) {
      const card = create('article', null, 'panel marketing-card');
      const profile = row.kind === 'profile';
      card.append(
        create('h3', row.label || (profile ? '@' + row.value : 'Anúncio salvo')),
        link(profile ? 'Abrir @' + row.value : 'Abrir anúncio na Meta', profile ? 'https://www.instagram.com/' + row.value + '/' : row.value),
      );
      if (row.notes) card.append(create('p', row.notes));
      if (profile) {
        const output = create('div');
        const check = action('Consultar métricas públicas', async () => {
          check.disabled = true;
          output.replaceChildren(create('p', 'Consultando a Meta…', 'muted'));
          try {
            const data = await readMarketing({ view: 'competitor', username: row.value });
            if (!data.configured) {
              output.replaceChildren(create('p', 'Conecte o Instagram da Primax para consultar métricas públicas.', 'muted'));
              return;
            }
            const recent = create('ul', null, 'marketing-recent');
            for (const post of data.posts) {
              const item = create('li');
              item.append(link(post.text || 'Abrir publicação', post.url),
                create('small', day(post.date) + ' · ' + count(post.likes) + ' curtidas · ' + count(post.comments) + ' comentários', 'muted'));
              recent.append(item);
            }
            output.replaceChildren(metrics([['Seguidores', count(data.followers)], ['Publicações no perfil', count(data.postsCount)]]),
              create('p', 'Até 12 publicações recentes', 'muted'), recent);
          } catch (error) { output.replaceChildren(create('p', error.message, 'muted')); }
          finally { check.disabled = false; }
        });
        card.append(check, output);
      }
      cards.append(card);
    }
    if (!rows.length) results.append(feedback('Adicione um concorrente ou um anúncio para iniciar o acompanhamento.'));
    else results.append(cards);
  }

  async function load(clear = false, automatic = false) {
    if (!visible) return;
    read?.abort();
    const current = new AbortController();
    read = current;
    const selectedView = view;
    if (!automatic) status.textContent = 'Carregando…';
    if (clear) results.replaceChildren();
    try {
      if (selectedView === 'competitors') {
        const rows = await request(watchTable + '?select=id,kind,value,label,notes&order=created_at.desc&limit=100', { signal: current.signal });
        if (read !== current || current.signal.aborted) return;
        renderCompetitors(rows);
        status.textContent = '';
      } else {
        const data = await readMarketing({ view: selectedView, days: period.value }, current.signal);
        if (read !== current || current.signal.aborted) return;
        if (selectedView === 'instagram') {
          lastInstagram = data;
          renderInstagram(data);
        } else renderAds(data);
        status.textContent = data.updatedAt ? 'Dados consultados em ' + timestamp(data.updatedAt) : '';
      }
    } catch (error) {
      if (!current.signal.aborted && read === current) status.textContent = error.message;
    }
  }

  async function loadComments() {
    if (!visible || view !== 'instagram' || document.hidden) return;
    commentRead?.abort();
    const current = new AbortController();
    commentRead = current;
    try {
      const data = await readMarketing({ view: 'comments' }, current.signal);
      if (commentRead !== current || current.signal.aborted) return;
      if (!data.configured) { alerts.hidden = true; return; }
      alerts.hidden = false;
      const recent = create('ul', null, 'marketing-recent');
      for (const event of data.events) {
        const post = lastInstagram?.posts?.find(item => item.id === event.media_id);
        const entry = create('li');
        entry.append(link(post?.text || 'Novo comentário', post?.url),
          create('small', timestamp(event.received_at), 'muted'));
        recent.append(entry);
      }
      alerts.replaceChildren(create('h2', 'Comentários recentes'));
      alerts.append(data.events.length ? recent : create('p', 'Nenhum comentário recebido pelo painel.', 'muted'));
    } catch {
      if (commentRead === current && !current.signal.aborted) {
        alerts.hidden = false;
        alerts.replaceChildren(create('p', 'Não foi possível consultar comentários recentes.', 'muted'));
      }
    }
  }

  function choose(name) {
    view = name;
    for (const [option, button] of buttons) button.setAttribute('aria-pressed', String(name === option));
    period.hidden = name === 'competitors';
    alerts.hidden = true;
    commentRead?.abort();
    load(true);
    loadComments();
  }

  return {
    show() {
      if (visible) return;
      visible = true;
      load();
      loadComments();
      timer = setInterval(() => { if (!document.hidden && view !== 'competitors') load(false, true); }, 300_000);
      commentTimer = setInterval(loadComments, 60_000);
    },
    hide() {
      visible = false;
      read?.abort();
      commentRead?.abort();
      clearInterval(timer);
      clearInterval(commentTimer);
    },
  };
}

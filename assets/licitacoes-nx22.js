/* NEXUS 22: explainable commercial triage. No financial balances, certificate numbers,
   PDFs, personal details or private document snapshots are embedded in this asset.
   The document catalogue and team feedback are read through the signed-in REST session. */
const NX22_PROFILE_DATE='2026-12-04';
const NX22_RULES=[
 {name:'Limpeza e facilities',base:53,pattern:/\b(?:limpeza (?:predial|publica|urbana|hospitalar|de |em |e )|higienizacao (?:de|predial|hospitalar)|servicos (?:de )?(?:limpeza|conservacao|asseio)|asseio e conservacao|limpeza e conservacao|auxiliar(?:es)? de limpeza|servicos combinados (?:de |para )?apoio a edificios|facilities|agente de (?:portaria|apoio operacional)|servicos? de portaria|copeir[ao]s?|recepcionistas?|locacao de mao de obra temporaria)\b/},
 {name:'Engenharia civil e reformas',base:47,technical:true,pattern:/\b(?:empresa de engenharia|obras? de (?:engenharia|alvenaria|reforma|construcao|requalificacao|restauro|ampliacao)|engenharia civil|servicos (?:tecnicos |comuns )?(?:de )?engenharia|construcao (?:de|do|da|dos|das) (?:edificios?|escolas?|hospitais|hospital|creches?|unidades?|predios?|quadras?)|reforma (?:e ampliacao|de |do |da )|requalificacao (?:da |de )|pintura (?:predial|de edificio|de predio)|projetos? (?:basicos? e executivos?|executivos? de engenharia|complementares de engenharia))\b/},
 {name:'Instalações e climatização',base:47,technical:true,pattern:/\b(?:instalacao(?: e manutencao)? eletrica|manutencao eletrica|instalacoes? hidraulicas?|instalacoes? sanitarias?|instalacao de gas|manutencao (?:preventiva e corretiva |corretiva e preventiva |preventiva |corretiva )?(?:de |em )?(?:(?:sistemas?|aparelhos?|equipamentos?) de )?(?:ar condicionado|climatizacao|refrigeracao|ventilacao)|instalacao (?:de |em )?(?:sistemas? de )?(?:ar condicionado|climatizacao|refrigeracao)|sistemas? de prevencao contra incendio|combate a incendio)\b/},
 {name:'Locação de máquinas e veículos',base:45,pattern:/\b(?:locacao|aluguel)\s+(?:de\s+)?(?:automoveis|automovel|veiculos?|maquinas?|equipamentos?|caminhoes?|caminhao|retroescavadeiras?|escavadeiras?|rolos? compactadores?)\b/},
 {name:'Transporte rodoviário de carga',base:44,pattern:/\b(?:transporte(?: rodoviario)? de cargas?|frete(?: rodoviario)?|transporte de mercadorias|transporte de materiais)\b/},
 {name:'Resíduos não perigosos',base:44,pattern:/\b(?:coleta (?:e transporte )?(?:de )?(?:residuos|lixo)|residuos (?:solidos|nao perigosos)|recuperacao de materiais|reciclagem de materiais)\b/},
 {name:'Consultoria e agronomia',base:40,technical:true,pattern:/\b(?:consultoria (?:em gestao empresarial|agricola|agronomica|pecuaria)|servicos de agronomia|assistencia tecnica agricola)\b/},
 {name:'Comércio de equipamentos e insumos',base:31,pattern:/\b(?:aquisicao|fornecimento|compra)\s+(?:de\s+)?(?:maquinas? e equipamentos?|equipamentos? industriais|sementes|plantas|gramas?|alimentos? para animais|racao animal)\b/}
];
const NX22_UNCONFIRMED=/(?:\b(?:medicamentos?|farmaceutic[ao]s?|odontologic[ao]s?|equipamentos? medico hospitalares?|cirurgi[ac]s?|procedimentos? medicos?|profissionais? de saude|alimentacao escolar|fornecimento (?:parcelado )?de refeicoes|transporte de (?:alunos|passageiros|pacientes)|ambulancias?|vigilancia armada|seguranca patrimonial|residuos perigosos|software|outsourcing de impressao|servicos de informatica|equipamentos? de tecnologia da informacao|computadores e monitores|telecomunicacoes|sonorizacao|trio eletrico|extintores|locacao de veiculos? com (?:motorista|condutor)|(?:retroescavadeira|maquina|equipamento).{0,36}com operador)\b)/;
const NX22_WEAK=/\b(?:limpeza|conservacao|higienizacao|portaria|jardinagem|rocagem|capina|paisagismo|engenharia|manutencao|reforma|climatizacao|locacao|transporte|equipamentos|residuos|mao de obra|apoio administrativo|servicos gerais|obras?)\b/;
function nx22Normalize(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[-–—]/g,' ').replace(/\s+/g,' ').trim()}
function nx22Classify(value){
 const t=nx22Normalize(value),hits=NX22_RULES.filter(rule=>rule.pattern.test(t)).sort((a,b)=>b.base-a.base),outside=NX22_UNCONFIRMED.test(t);
 const goods=/\b(?:aquisicao|compra|fornecimento)\s+(?:de\s+)?(?:materiais? de (?:limpeza|higiene)|produtos? de limpeza|instrumentais?|insumos hospitalares)\b/.test(t)&&!/\b(?:servicos? de limpeza|limpeza e conservacao|servicos? de higienizacao)\b/.test(t);
 if(/\b(?:servicos? de jardinagem|rocagem|capina|paisagismo)\b/.test(t)&&hits.every(x=>x.name==='Comércio de equipamentos e insumos'))return {category:'Jardinagem e áreas verdes',strength:'review',base:25,technical:false,tags:[],caution:'Serviço operacional de interesse; conferir compatibilidade específica com CNAE, objeto social e atestados.'};
 if(hits.length){const best=hits[0],mixed=outside||goods;return {category:best.name,strength:mixed?'review':'direct',base:mixed?Math.min(best.base,25):best.base,technical:hits.some(r=>r.technical),tags:hits.map(r=>r.name),caution:mixed?'Objeto misto ou atividade fora da correspondência confirmada; conferir itens.':''}}
 if(outside||goods)return {category:'Escopo não confirmado',strength:'none',base:0,technical:false,tags:[],caution:'Não há correspondência direta identificada no perfil CNAE revisado.'};
 if(NX22_WEAK.test(t))return {category:'Escopo a conferir',strength:'review',base:16,technical:/\b(?:engenharia|obras?|reforma|climatizacao)\b/.test(t),tags:[],caution:'Termo genérico; confira a atividade específica e o edital.'};
 return {category:'Sem correspondência',strength:'none',base:0,technical:false,tags:[],caution:'Sem sinal específico de aderência cadastral no objeto.'}
}
function nx22Key(r){return r.pncp_id?'pncp:'+r.pncp_id:r.externalId?'external:'+String(r.sources?.[0]||'')+':'+r.externalId:''}
const NX22_DAY_FMT=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Maceio',year:'numeric',month:'2-digit',day:'2-digit'});
function nx22Day(ms){if(!Number.isFinite(ms))return '';const p=NX22_DAY_FMT.formatToParts(ms);return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-')}
function nx22DocInfo(docs,cutoff,technical=false){
 const map=new Map(docs.filter(d=>!['Duplicado','Superado'].includes(d.revisao)).map(d=>[d.id,d]));
 const expected=['federal','cndt','fgts','estadualse','municipal','civel',...(technical?['creapj','creapf']:[])];
 const expired=[],soon=[],unknown=[];let valid=0;
 for(const id of expected){const d=map.get(id);if(!d||!d.validade){unknown.push(d?.titulo||id);continue}
  if(d.validade<cutoff)expired.push(d.titulo);else{valid++;if((Date.parse(d.validade)-Date.parse(cutoff))/86400000<=7)soon.push(d.titulo)}}
 return {valid,total:expected.length,expired,soon,unknown,loaded:docs.length>0,profile:map.get('cnpj'),balance:map.get('bal2025'),crea:map.get('creapj')};
}
function nx22Learn(watch,feedback){
 const history=new Map(),votes=new Map();
 for(const r of watch){const key=nx22Key(r),cat=nx22Classify(r.objeto).category;const val=['Preparar proposta','Proposta enviada','Conquistada'].includes(r.status)?1:r.status==='Descartada'?-1:0;if(key&&val)history.set(key,{cat,val})}
 for(const x of feedback){if(!x.opportunity_key||![-1,1].includes(Number(x.relevancia)))continue;let a=votes.get(x.opportunity_key);if(!a){a={cat:x.categoria,sum:0};votes.set(x.opportunity_key,a)}a.sum+=Number(x.relevancia)}
 for(const [key,v] of votes){history.delete(key);if(v.sum)history.set(key,{cat:v.cat,val:Math.sign(v.sum)})}
 const m=new Map();for(const {cat,val} of history.values()){if(!NX22_RULES.some(x=>x.name===cat))continue;const v=m.get(cat)||{pos:0,neg:0};v[val>0?'pos':'neg']++;m.set(cat,v)}
 return {m,total:history.size,explicit:votes.size};
}
function nx22Affinity(category,learning){
 const s=learning.m.get(category);if(!s||s.pos+s.neg<3)return 0;
 const p=(s.pos+3)/(s.pos+s.neg+6);return Math.max(-8,Math.min(8,Math.round(20*(p-.5))));
}
function nx22Evaluate(r,ctx){
 const fit=nx22Classify(r.objeto),state=ctx.state(r),now=ctx.now,deadline=ctx.date(r.prazo),days=Number.isFinite(deadline)?(deadline-now)/86400000:null;
 const target=days!==null&&days>0?nx22Day(deadline):ctx.today,docKey=target+'|'+fit.technical;
 let doc=ctx.docCache.get(docKey);if(!doc){doc=nx22DocInfo(ctx.docs,target,fit.technical);ctx.docCache.set(docKey,doc)}
 const officialRestricted=ctx.restriction(r)==='restricted',objectRestriction=/\bexclusiv[ao]s?\b.{0,45}\b(?:me\s*\/\s*epp|microempresas?|empresas? de pequeno porte)\b/.test(nx22Normalize(r.objeto));
 const territory=r.uf==='SE'?17:['AL','BA','PE','CE','PB','RN','PI','MA'].includes(r.uf)?10:r.uf?4:0;
 const prep=['open','future'].includes(state)&&days!==null&&days>0?(days>=7?15:days>=3?11:days>=1?6:2):0;
 const evidence=Number.isFinite(deadline)?4:0,knownValue=r.valor!==null&&r.valor!==undefined&&r.valor!==''&&Number.isFinite(Number(r.valor))&&Number(r.valor)>=0?3:0;
 const docsPart=doc.loaded?Math.round((doc.valid/doc.total)*8):0,adapt=nx22Affinity(fit.category,ctx.learning);
 const flags=[];
 if(fit.caution)flags.push(fit.caution);
 if(officialRestricted)flags.push('Restrição ME/EPP identificada nos itens consultados. Perfil cadastral revisado: DEMAIS; revisar item/lote.');
 else if(objectRestriction)flags.push('Possível exclusividade ME/EPP no objeto. Perfil cadastral revisado: DEMAIS; confira edital.');
 if(doc.loaded){if(doc.expired.length)flags.push(doc.expired.length+' documentos com validade anterior à data de referência.');if(doc.soon.length)flags.push(doc.soon.length+' documentos vencem em até 7 dias da data de referência.');if(doc.unknown.length)flags.push(doc.unknown.length+' validades não comprovadas no catálogo.')}
 else flags.push('Catálogo documental não carregado.');
 if(doc.balance)flags.push('Balanço 2025 catalogado; validar índices e assinaturas e comparar exigência do edital. Ativo e patrimônio não representam caixa atual.');
 if(fit.technical)flags.push('CREA não substitui CAT, atestado nem comprovação de atribuições por item.');
 if(fit.category==='Locação de máquinas e veículos')flags.push('CNAE revisado prevê locação sem operador/condutor; revisar exigências.');
 if(fit.category==='Resíduos não perigosos')flags.push('Conferir classe de resíduo, licenças e capacidade.');
 if(state==='review')flags.push('Situação/prazo de propostas não confirmados.');
 if(['cancelled','suspended','ended','result'].includes(state))flags.push('Não classificar como oportunidade aberta.');
 if(days!==null&&days>0&&days<3)flags.push('Prazo curto para preparar a proposta.');
 const portfolio=ctx.portfolio.get(r.pncp_id),closed=portfolio&&['Descartada','Perdida','Conquistada'].includes(portfolio.status);
 const blocked=officialRestricted||closed||['cancelled','suspended','ended','result'].includes(state);
 let score=Math.max(0,Math.min(100,fit.base+territory+prep+evidence+knownValue+docsPart+adapt-(objectRestriction?12:0)));
 if(blocked)score=Math.min(score,24);
 if(fit.strength==='none')score=Math.min(score,25);
 if(fit.strength==='review')score=Math.min(score,58);
 const tier=blocked?'Revisar impedimento':fit.strength==='none'?'Fora do foco':state==='review'?'Confirmar fonte':fit.strength==='review'?'Conferir escopo':(doc.expired.length||doc.unknown.length)?'Regularizar / conferir':score>=72?'Priorizar análise':'Avaliar';
 return {score,fit,state,days,doc,target,adapt,tier,blocked,flags};
}
let nx22Feedback=[],nx22FeedbackState='idle',nx22FeedbackGen=0,nx22FeedbackBusy=new Set(),nx22CtxMemo=null,nx22RankMode='priority',nx22Limit=30;
function nx22Context(){
 const day=brDate(),now=Date.now();
 if(!nx22CtxMemo||nx22CtxMemo.docs!==docRows||nx22CtxMemo.saved!==saved||nx22CtxMemo.feedback!==nx22Feedback||nx22CtxMemo.today!==day){
  nx22CtxMemo={docs:docRows,saved,feedback:nx22Feedback,today:day,learning:nx22Learn(saved,nx22Feedback),portfolio:new Map(saved.map(r=>[r.pncp_id,r])),docCache:new Map(),state:calStatus,date:sourceDate,restriction:execCheck,now};
 }nx22CtxMemo.now=now;return nx22CtxMemo;
}
function nx22Rank(list,mode=nx22RankMode){
 const ctx=nx22Context(),a=list.map(r=>({r,e:nx22Evaluate(r,ctx)}));
 if(mode==='priority')return a.filter(x=>!x.e.blocked&&x.e.fit.strength!=='none').sort((a,b)=>b.e.score-a.e.score||(a.e.days??1e9)-(b.e.days??1e9)).map(x=>x.r);
 if(mode==='all')return a.sort((a,b)=>b.e.score-a.e.score).map(x=>x.r);
 if(mode==='deadline')return a.sort((a,b)=>(a.e.days===null||a.e.days<0?Infinity:a.e.days)-(b.e.days===null||b.e.days<0?Infinity:b.e.days)||b.e.score-a.e.score).map(x=>x.r);
 return a.map(x=>x.r);
}
function nx22ScoreBadge(r){const e=nx22Evaluate(r,nx22Context()),b=el('span','Prioridade '+e.score+'/100','chip nx22-score');b.dataset.tone=e.blocked?'blocked':e.score>=72?'high':e.fit.strength==='none'?'low':'review';b.title=e.tier+' · heurística de triagem, não probabilidade de vitória';return b}
function nx22Evidence(r){
 const e=nx22Evaluate(r,nx22Context()),root=el('div',undefined,'nx22-evidence'),head=el('div',undefined,'row');head.append(nx22ScoreBadge(r),el('strong',e.tier),el('span',e.fit.category,'chip'));root.append(head);
 root.append(el('small','Aderência CNAE: '+(e.fit.strength==='direct'?'direta':e.fit.strength==='review'?'a conferir':'não identificada')+' · '+(e.doc.loaded?e.doc.valid+'/'+e.doc.total+' validades indicativas em '+e.target:'documentação indisponível')+' · ajuste por histórico '+(e.adapt>0?'+':'')+e.adapt));
 if(e.flags.length){const list=el('details'),txt=el('ul');list.append(el('summary','Motivos e próximos passos'));for(const f of e.flags)txt.append(el('li',f));for(const d of e.doc.expired)txt.append(el('li','Revisar validade: '+d));list.append(txt);root.append(list)}
 root.append(el('small','Não mede habilitação, margem, capital disponível nem chance de vitória. Revisar edital, comprovantes e custos.'));
 const row=el('div',undefined,'row'),docBtn=el('button','Documentação');docBtn.type='button';docBtn.onclick=()=>tab('documents');row.append(docBtn);
 if(/^[A-Za-z0-9]{14}$/.test(r.cnpj_orgao||'')){for(const [label,mode,id,load] of [['PCA do órgão','pca','pcaAgency',()=>loadPca(true)],['Contratos do órgão','market','marketCnpj',()=>loadMarket(true)]]){const b=el('button',label);b.type='button';b.onclick=()=>{tab(mode);$(id).value=r.cnpj_orgao;load()};row.append(b)}}
 if(nx22Key(r)&&nx22Key(r).length<=240){const own=nx22Feedback.find(x=>x.user_id===licitaUserId&&x.opportunity_key===nx22Key(r));for(const [v,label] of [[1,'Relevante'],[-1,'Não aderente']]){const b=el('button',label);b.type='button';b.setAttribute('aria-pressed',String(Number(own?.relevancia)===v));b.disabled=nx22FeedbackState!=='ready'||nx22FeedbackBusy.has(nx22Key(r));b.onclick=()=>nx22Vote(r,v,b);row.append(b)}}
 const msg=el('small','','nx22-vote-msg');msg.setAttribute('role','status');root.append(row,msg);return root;
}
async function nx22LoadFeedback(){
 if(!token)return;const generation=++nx22FeedbackGen;nx22FeedbackState='loading';
 try{const data=await sb('/rest/v1/primax_licitacoes_feedback?select=user_id,opportunity_key,categoria,relevancia,updated_at&order=updated_at.desc&limit=1000');if(generation!==nx22FeedbackGen||!token)return;if(!Array.isArray(data))throw Error('Formato inesperado');nx22Feedback=data;nx22FeedbackState='ready'}catch(e){if(generation!==nx22FeedbackGen||!token)return;nx22FeedbackState='error'}
 if(generation===nx22FeedbackGen&&token){nx22CtxMemo=null;nx22Refresh()}
}
async function nx22Vote(r,v,button){
 const key=nx22Key(r),auth=token,user=licitaUserId,g=nx22FeedbackGen;if(!key||key.length>240||!auth||!user||nx22FeedbackState!=='ready'||nx22FeedbackBusy.has(key))return;
 nx22FeedbackBusy.add(key);const root=button.closest('.nx22-evidence'),status=root.querySelector('.nx22-vote-msg');for(const b of root.querySelectorAll('button[aria-pressed]'))b.disabled=true;status.textContent='Registrando…';
 try{const old=nx22Feedback.find(x=>x.user_id===user&&x.opportunity_key===key);
  if(Number(old?.relevancia)===v){await sb('/rest/v1/primax_licitacoes_feedback?user_id=eq.'+encodeURIComponent(user)+'&opportunity_key=eq.'+encodeURIComponent(key),{method:'DELETE'});if(g!==nx22FeedbackGen||auth!==token)return;nx22Feedback=nx22Feedback.filter(x=>x.user_id!==user||x.opportunity_key!==key)}
  else {const entry={user_id:user,opportunity_key:key,categoria:nx22Classify(r.objeto).category,relevancia:v,updated_at:new Date().toISOString()};await sb('/rest/v1/primax_licitacoes_feedback?on_conflict=user_id,opportunity_key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(entry)});if(g!==nx22FeedbackGen||auth!==token)return;nx22Feedback=[entry,...nx22Feedback.filter(x=>x.user_id!==user||x.opportunity_key!==key)]}
  nx22CtxMemo=null;status.textContent='Feedback registrado.';nx22FeedbackBusy.delete(key);nx22Refresh();
 }catch(e){if(g===nx22FeedbackGen&&auth===token){status.textContent='Não foi possível registrar. '+e.message;for(const b of root.querySelectorAll('button[aria-pressed]'))b.disabled=false}}finally{if(g===nx22FeedbackGen)nx22FeedbackBusy.delete(key)}
}
function nx22Refresh(){if(!token)return;nx22Mission();if(!$('radar').hidden&&nx21Mode==='unified')ms17Render();else if(!$('radar').hidden)render();if(!$('automatic').hidden)renderAuto()}
function nx22Reset(){nx22FeedbackGen++;nx22Feedback=[];nx22FeedbackState='idle';nx22FeedbackBusy.clear();nx22CtxMemo=null;nx22Limit=30;nx22RankMode='priority';if($('nx22Sort'))$('nx22Sort').value='priority';for(const id of ['nx22MissionRows','nx22MissionKpis','nx22Notice','nx22Signals','nx22RankSummary'])if($(id))$(id).replaceChildren()}
function nx22Mission(){
 if(!token||$('execCenter').hidden||!$('nx22MissionRows'))return;
 const ctx=nx22Context(), map=new Map();for(const r of [...autoRows,...(ms17RunState?[...ms17RunState.data.values()]:[])]){const key=nx22Key(r);if(key)map.set(key,r)}
 const ranked=nx22Rank([...map.values()],'priority'),fit=ranked.filter(r=>nx22Classify(r.objeto).strength==='direct'),doc=nx22DocInfo(docRows,ctx.today,false),k=$('nx22MissionKpis');k.replaceChildren();
 for(const [a,b] of [['Carregadas',map.size],['Aderência direta',fit.length],['Certidões a revisar',doc.loaded?doc.expired.length+doc.soon.length+doc.unknown.length:'—'],['Sinais de aprendizagem',ctx.learning.total]]){const d=el('div');d.append(el('small',a),el('strong',String(b)));k.append(d)}
 const msg=$('nx22Notice');msg.replaceChildren();
 if(doc.loaded){const words=[doc.expired.length?doc.expired.length+' validade(s) vencida(s)':null,doc.soon.length?doc.soon.length+' próxima(s) do vencimento':null,doc.unknown.length?doc.unknown.length+' sem validade registrada':null].filter(Boolean);msg.append(el('span',words.length?words.join(' · ')+' — revisar conforme edital.':'Validades indicativas sem alerta imediato.'),el('small','CNAE-base: 04/12/2026. CREA, balanços e certidões são evidências a conferir; capital social e ativo não são dinheiro disponível.'))}
 else msg.append(el('span','Aguardando catálogo documental privado.'));
 const result=$('nx22MissionRows');result.replaceChildren();
 if(typeof nx221RenderMissionRows==='function'&&$('nx221Detail'))nx221RenderMissionRows(result,ranked,ctx);else for(const r of ranked.slice(0,5)){const e=nx22Evaluate(r,ctx),d=el('article',undefined,'nx22-mini'),info=el('div',undefined,'stack'),action=el('div',undefined,'row');info.append(el('small',e.fit.category+' · '+(r.uf||'UF a confirmar')),el('strong',String(r.objeto||'').slice(0,180)),el('small',(r.orgao||'Órgão não informado')+' · '+e.tier));action.append(nx22ScoreBadge(r));if(r.pncp_id){const b=el('button','Ficha');b.type='button';b.onclick=()=>openExecDrawer(r);action.append(b)}else{const a=el('a','Fonte oficial'),url=msOriginLink(r);if(url){a.href=url;a.target='_blank';a.rel='noopener noreferrer';action.append(a)}}d.append(info,action);result.append(d)}
 if(!ranked.length)result.append(el('p','Nenhum candidato aderente na amostra carregada. Use Garimpar agora para consultar as fontes.','muted'));
 nx22Signals();
}
function nx22Signals(){
 const root=$('nx22Signals');if(!root)return;const today=brDate(),until=dayShift(today,90);
 const p=pcaData.filter(x=>x.desired&&x.desired>=today&&x.desired<=until&&nx22Classify(x.object).strength==='direct').sort((a,b)=>a.desired.localeCompare(b.desired));
 const m=marketRows.filter(x=>x.end&&x.end>=today&&x.end<=until&&nx22Classify(x.object).strength==='direct').sort((a,b)=>a.end.localeCompare(b.end));
 root.replaceChildren(el('strong','Antecipação · 90 dias'),el('small','Sinais observados nos lotes consultados; não garantem uma nova licitação.'));
 for(const [label,data,date,go] of [['PCA: datas desejadas',p,'desired','pca'],['Contratos: fim de vigência',m,'end','market']]){const box=el('div',undefined,'nx22-prediction'),b=el('button',label+' · '+data.length);b.type='button';b.onclick=()=>tab(go);box.append(b);for(const x of data.slice(0,2))box.append(el('small',x[date]+' · '+String(x.object||'').slice(0,95)));root.append(box)}
 if(!pcaData.length&&!marketRows.length)root.append(el('small','Consulte PCA e contratos por órgão para carregar sinais reais.'));
}
function nx22RenderSummary(original,ranked){
 const root=$('nx22RankSummary');if(!root)return;const ctx=nx22Context();
 root.replaceChildren(el('strong',ranked.length+' em '+original.length+' registros do filtro'),el('small','Triagem por CNAE, região, prazo, validade indicativa e histórico. '+ctx.learning.total+' sinais distintos; '+ctx.learning.explicit+' oportunidades com feedback explícito. '+(nx22FeedbackState==='error'?'Feedback indisponível; consulta continua.':'')));
}
function nx22Go(){if(!token)return;nx21SetMode('unified');nxGo('radar');$('ms17Source').value='all';nx22RankMode='priority';nx22Limit=30;$('nx22Sort').value='priority';$('ms17Run').click()}
function nx22Init(){
 const groups={command:['execTab','alertTab'],opportunities:['radartab','autotab','petrotab','viabilitytab'],intelligence:['pcaTab','marketTab','competitivetab','dataIntelTab','copilotTab','executiveAiTab','directtab','smartTab','compareTab','performanceTab','historytab'],execution:['savedtab','decisionTab','proposalTab','pipelineTab','tasksTab','caltab'],control:['documentstab','finIntelTab','pricingIntelTab','pricetab','capIntelTab','rmTab','executionTab','operationTab']};
 const labels={command:'MISSION CONTROL',opportunities:'RADAR INTELIGENTE',intelligence:'INTELIGÊNCIA E PREVISÃO',execution:'CARTEIRA COMERCIAL',control:'GESTÃO E PERFORMANCE'};
 for(const [key,ids] of Object.entries(groups)){const group=$('sideItems-'+key);for(const id of ids)group.append($(id));group.closest('.side-group').querySelector('.side-group-label').textContent=labels[key]}
 $('radartab').textContent='Radar unificado';$('execTab').textContent='Painel de decisões';$('savedtab').textContent='Carteira Kanban';$('autotab').textContent='Monitor SE';$('nx21MissionRadar').textContent='Garimpar agora';$('nx21MissionRadar').classList.add('primary');$('execCopilot').classList.remove('primary');$('nx21MissionRadar').onclick=nx22Go;
 const quick=el('section',undefined,'panel stack nx22-mission');quick.id='nx22Mission';const h=el('div',undefined,'row'),head=el('div',undefined,'stack'),go=el('button','Garimpar agora','primary');go.type='button';go.onclick=nx22Go;head.append(el('h2','Garimpo prioritário'),el('small','Base cadastral e documental Primax · priorização explicável'));h.append(head,el('div',undefined,'spacer'),go);
 const k=el('div',undefined,'nx22-kpis');k.id='nx22MissionKpis';const notice=el('div',undefined,'nx22-notice');notice.id='nx22Notice';const docs=el('button','Revisar habilitação');docs.type='button';docs.onclick=()=>tab('documents');const list=el('div',undefined,'stack');list.id='nx22MissionRows';const sig=el('div',undefined,'nx22-signals');sig.id='nx22Signals';quick.append(h,k,notice,docs,list,sig);$('execStatus').after(quick);
 const tools=el('div',undefined,'nx22-rank-tools'),l=el('label','Ordenação de garimpo'),sort=el('select');sort.id='nx22Sort';for(const [v,name] of [['priority','Prioritárias e a conferir'],['all','Todos por prioridade'],['deadline','Prazo mais próximo'],['source','Ordem da fonte']]){const o=el('option',name);o.value=v;sort.append(o)}sort.value=nx22RankMode;sort.onchange=()=>{nx22RankMode=sort.value;nx22Limit=30;ms17Render()};l.append(sort);const summary=el('div',undefined,'stack');summary.id='nx22RankSummary';const re=el('button','Atualizar feedback');re.type='button';re.onclick=nx22LoadFeedback;tools.append(l,summary,re);$('ms17Status').after(tools);
 // Keep all original groups/buttons, collapse inactive groups on first launch with a new preference key.
 for(const g of sideGroups)if(g.dataset.sideGroup!=='command')sidePrefs[g.dataset.sideGroup]=true;
 syncSideGroups();
}

/* NEXUS 22.1 — decision-first workspace. Presentation only; existing score,
   catalogue, RLS, capture and portfolio rules are preserved. */
function nx221Money(r){const v=calKnownValue(r);return v===null?'Valor não informado':money(v)}
function nx221Deadline(r,e){
 const state=calStatus(r),label=state==='open'?(e.days===null?'Aberta · prazo a confirmar':e.days<=1?'Até 24h':Math.ceil(e.days)+' dias'):state==='future'?'Abertura futura':state==='review'?'A confirmar':state==='cancelled'?'Cancelada':state==='suspended'?'Suspensa':'Encerrada';
 const box=el('div',undefined,'nx221-deadline'),chip=el('span',label,'nx221-time');
 chip.dataset.tone=state==='open'?(e.days!==null&&e.days<=3?'urgent':'open'):state==='future'?'future':'neutral';
 box.append(chip,el('small',r.sourceDeadline||labelDate(r.prazo)));return box
}
function nx221Priority(r,e){
 const root=el('div',undefined,'nx221-priority'),score=el('strong',String(e.score),'nx221-number'),scale=el('span',undefined,'nx221-scale'),fill=el('span');
 score.title='Prioridade de triagem / 100 · não é probabilidade de vitória';
 root.dataset.tone=e.blocked?'blocked':e.fit.strength==='none'?'low':e.fit.strength==='review'?'review':'high';
 fill.style.width=Math.max(0,Math.min(100,e.score))+'%';scale.append(fill);
 const fit=el('small',e.blocked?'Impedimento':e.fit.strength==='direct'?'Aderência direta':e.fit.strength==='review'?'Conferir escopo':'Fora do foco');
 root.append(score,scale,fit);return root
}
function nx221Details(r,make){
 const dialog=$('nx221Detail'),body=$('nx221DetailBody');body.replaceChildren(make(r));dialog.showModal()
}
function nx221Btn(label,action,cls){const b=el('button',label,cls);b.type='button';b.onclick=action;return b}
function nx221Results(root,list,make){
 const mobile=matchMedia('(max-width:760px)').matches;
 if(root.id!=='ms17Rows'||nx21Layout==='cards'||(nx21Layout==='list'&&!mobile))return nx221OldResults(root,list,make);
 const wrap=el('div',undefined,'nx221-tablewrap'),table=el('table',undefined,'nx221-table'),head=el('thead'),hr=el('tr');
 for(const text of ['Prioridade','Objeto / órgão','Valor estimado','Prazo / local','Ações']){const th=el('th',text);th.scope='col';hr.append(th)}head.append(hr);table.append(head);
 const tbody=el('tbody'),ctx=nx22Context();
 for(const r of list){
  const e=nx22Evaluate(r,ctx),tr=el('tr'),fit=el('td',undefined,'nx221-col-score'),obj=el('td',undefined,'nx221-col-object'),amount=el('td',undefined,'nx221-col-money'),date=el('td',undefined,'nx221-col-date'),actions=el('td',undefined,'nx221-col-actions'),valid=/^[A-Za-z0-9]{14}-1-\d+\/\d{4}$/.test(r.pncp_id||'');
  fit.append(nx221Priority(r,e));const title=el('button',String(r.objeto||'Objeto não informado'),'nx221-title-button');title.type='button';title.title=r.objeto||'Objeto não informado';title.onclick=()=>valid?openExecDrawer(r):nx221Details(r,make);
  const org=el('small',r.orgao||'Órgão não informado','nx221-org'),source=el('small',ms18Portal(r)+' · '+(r.modalidade||'Modalidade não informada'),'nx221-source');
  obj.append(title,org,source);if(e.blocked||e.doc.expired.length||e.doc.unknown.length||e.fit.technical){const gate=el('small',e.blocked?'Revisar impedimento':e.fit.technical?'Conferir CAT / atestados'+(e.doc.expired.length||e.doc.unknown.length?' e documentos':''):'Conferir documentação','nx221-gate');obj.append(gate)}const portfolio=ctx.portfolio.get(r.pncp_id);
  if(portfolio){const owner=el('div',undefined,'nx221-owner');owner.append(nx211Ownership(r));obj.append(owner)}
  amount.append(el('strong',nx221Money(r)));date.append(nx221Deadline(r,e),el('small',[r.municipio,r.uf].filter(Boolean).join(' / ')||'Local a confirmar','nx221-location'));
  const group=el('div',undefined,'nx221-row-actions');
  if(valid){group.append(nx221Btn('Ficha',()=>openExecDrawer(r),'nx221-ficha'));const save=portfolioButton(r,'ms17Status');save.classList.remove('primary');save.classList.add('nx221-save');if(!save.disabled)save.textContent='Salvar';save.title=portfolio?'Já está na carteira':'Adicionar à carteira';group.append(save)}
  else {const link=msOriginLink(r);if(link){const a=el('a','Edital','nx221-ficha');a.href=link;a.target='_blank';a.rel='noopener noreferrer';group.append(a)}}
  group.append(nx221Btn('Mais',()=>nx221Details(r,make),'nx221-more'));actions.append(group);
  tr.dataset.nx221State=e.blocked?'blocked':e.fit.strength;tr.append(fit,obj,amount,date,actions);tbody.append(tr)
 }
 table.append(tbody);wrap.append(table);root.classList.remove('nx21-list');root.replaceChildren(wrap);
}
let nx221OldResults=null;
function nx221MissionLayout(){
 const mission=$('nx22Mission'),list=$('nx22MissionRows'),notice=$('nx22Notice'),signals=$('nx22Signals'),docs=[...mission.children].find(x=>x.tagName==='BUTTON');
 const header=mission.firstElementChild,go=header.querySelector('button');if(go)go.remove();
 header.querySelector('h2').textContent='Oportunidades prioritárias';header.querySelector('small').textContent='Triagem por aderência, prazo e documentação';
 const grid=el('div',undefined,'nx221-mission-grid'),primary=el('div',undefined,'nx221-mission-primary'),aside=el('aside',undefined,'nx221-mission-aside');
 const h=el('div',undefined,'nx221-section-title');h.append(el('strong','Fila de garimpo'),nx221Btn('Abrir radar',()=>{nx21SetMode('unified');nxGo('radar')},'nx221-textbutton'));primary.append(h,list);
 const docBlock=el('section',undefined,'nx221-railcard');docBlock.append(el('h3','Habilitação'),notice,docs);
 const signalBlock=el('section',undefined,'nx221-railcard');signalBlock.append(signals);aside.append(docBlock,signalBlock);grid.append(primary,aside);mission.append(grid);
 // The original executive modules remain available directly below the decision-first area.
 const exec=$('execCenter');const k=$('execKpis');if(k)mission.after(k);
}
function nx221RenderMissionRows(root,ranked,ctx){const rows=ranked.slice(0,5);
 if(rows.length){for(const r of rows){const e=nx22Evaluate(r,ctx),article=el('article',undefined,'nx221-mission-row'),info=el('div',undefined,'nx221-mission-info'),meta=el('div',undefined,'nx221-mission-meta'),valid=/^[A-Za-z0-9]{14}-1-\d+\/\d{4}$/.test(r.pncp_id||'');const b=el('button',String(r.objeto||'Objeto não informado'),'nx221-title-button');b.type='button';b.title=r.objeto||'';b.onclick=()=>valid?openExecDrawer(r):nx221Details(r,x=>nx19Card(x,'ms17Status'));info.append(b,el('small',(r.orgao||'Órgão não informado')+' · '+(r.uf||'UF a confirmar')));if(e.doc.expired.length||e.doc.unknown.length||e.fit.technical)info.append(el('small',e.fit.technical?'Conferir CAT / atestados e documentação':'Conferir documentação','nx221-gate'));meta.append(el('strong',nx221Money(r)),nx221Deadline(r,e));const action=nx221Btn(valid?'Ficha':'Detalhes',()=>valid?openExecDrawer(r):nx221Details(r,x=>nx19Card(x,'ms17Status')),'nx221-ficha');article.append(nx221Priority(r,e),info,meta,action);root.append(article)}}
 const k=$('nx22MissionKpis');for(const [i,node] of [...k.children].entries()){node.dataset.tone=['neutral','positive','warning','neutral'][i];const label=node.firstElementChild;if(label){label.textContent=['No radar','Aderência direta','Documentos a revisar','Sinais de aprendizagem'][i]}}
};
const nx221OldSummary=nx22RenderSummary;
nx22RenderSummary=function(original,ranked){
 nx221OldSummary(original,ranked);const root=$('nx22RankSummary');if(!root)return;
 const jump=$('nx221Jump');if(jump){jump.hidden=!ranked.length;jump.textContent='Ver '+ranked.length+' resultados ↓'}const detail=root.querySelector('small'),strong=root.querySelector('strong');if(strong)strong.textContent=ranked.length+' de '+original.length+' resultados';
 if(detail){const text=detail.textContent;detail.textContent=nx22FeedbackState==='error'?'Feedback indisponível · consulte normalmente':'Prioridade comercial, não chance de vitória';detail.title=text}
};
function nx221Init(){
 // Reuse the existing controls rather than creating a second set of filters or commands.
 const dialog=el('dialog',undefined,'nx221-dialog');dialog.id='nx221Detail';const bar=el('div',undefined,'nx221-dialoghead'),h=el('h2','Detalhes e ferramentas'),close=nx221Btn('Fechar',()=>dialog.close());bar.append(h,close);const body=el('div',undefined,'nx221-dialogbody');body.id='nx221DetailBody';dialog.append(bar,body);document.body.append(dialog);
 dialog.addEventListener('click',event=>{const b=event.target.closest('button');if(!b)return;const action=b.textContent.trim();if(['Ficha','Documentação','PCA do órgão','Contratos do órgão','Analisar edital com IA','Simular preço e margem','Concorrentes e descontos oficiais'].includes(action))dialog.close()},true);
 const oldReset=nx22Reset;nx22Reset=function(){oldReset();if(dialog.open)dialog.close();body.replaceChildren();if($('nx221Jump'))$('nx221Jump').hidden=true};
 nx221OldResults=nx21Results;nx21Results=nx221Results;
 nx221MissionLayout();
 const view=$('nx21UnifiedKpis').parentElement,actionbar=el('section',undefined,'nx221-actionbar');actionbar.setAttribute('aria-label','Consultar oportunidades');
 const source=$('ms17Source').closest('label'),search=$('ms17Query').closest('label'),controls=$('ms17Run').parentElement;
 source.firstChild.textContent='Fonte';search.firstChild.textContent='Buscar nos resultados';$('ms17Query').placeholder='Objeto ou órgão…';
 $('ms17Run').textContent='Consultar';$('ms17More').textContent='Próxima página';$('ms17Stop').textContent='Cancelar';
 controls.classList.add('nx221-capture-actions');actionbar.append(source,search,controls);view.prepend(actionbar);
 const fold=$('nx21Fold');fold.textContent='Filtros';fold.onclick=()=>{const closed=$('nx21Workspace').classList.toggle('nx21-closed');fold.textContent=closed?'Filtros':'Ocultar filtros';fold.setAttribute('aria-expanded',String(!closed))};
 // Collapsing releases the screen for evidence and decision-making; all filters stay mounted.
 $('nx21Workspace').classList.add('nx21-closed');fold.setAttribute('aria-expanded','false');
 const status=$('ms17Status');status.classList.add('nx221-source-status');status.setAttribute('role','status');
 const rank=$('nx22Sort');rank.closest('label').firstChild.textContent='Ordenar por';
 const toolbar=$('nx21ViewTools');toolbar.setAttribute('aria-label','Formato de visualização');const reset=$('nx22RankSummary');reset.setAttribute('aria-live','polite');
 const feedback=[...$('nx22RankSummary').parentElement.children].find(x=>x.tagName==='BUTTON');if(feedback){feedback.textContent='Sincronizar feedback';feedback.title='Atualizar avaliações da equipe'}
 const group=$('nx21Toolbar').querySelector('.nx21-tabs');for(const b of group.querySelectorAll('button')){if(b.dataset.nx21Mode==='unified')b.textContent='Radar integrado';if(b.dataset.nx21Mode==='garimpo')b.textContent='Garimpo';if(b.dataset.nx21Mode==='profit')b.textContent='Rentabilidade'}
 const header=$('execCenter').querySelector('.exec-hero');
 const heroMore=header.querySelector('.nx213-more>div');if(heroMore){heroMore.prepend($('execRefresh'),$('execCopilot'));header.querySelector('.nx213-more>summary').textContent='Ferramentas'}
 const rToolbar=$('nx21Toolbar'),owner=rToolbar.nextElementSibling;
 const opts=el('details',undefined,'nx221-radar-options'),label=el('summary','Exibição e equipe'),optBody=el('div',undefined,'nx221-options-content');opts.append(label,optBody);rToolbar.append(opts);
 optBody.append(toolbar);if(owner?.classList.contains('nx211-tools'))optBody.append(owner);
 // Read the live form parameters so a collapsed rail cannot obscure the active scope.
 const scope=nx221Btn('',()=>{if($('nx21Workspace').classList.contains('nx21-closed'))fold.click();$('uf').focus()},'nx221-scope');
 function updateScope(){const uf=$('uf').value||'Brasil',days=$('days').value||'—',mod=$('mod');scope.textContent='Coleta: '+uf+' · '+days+' dias · '+(mod.selectedOptions?.[0]?.textContent||'Todas modalidades');scope.title='Editar parâmetros da consulta'}
 for(const id of ['uf','days','mod'])$(id).addEventListener('change',updateScope);updateScope();const lower=el('div',undefined,'nx221-capture-footer'),jump=nx221Btn('Ver resultados ↓',()=> $('ms17Rows').scrollIntoView({block:'start',behavior:'auto'}),'nx221-jump');jump.id='nx221Jump';jump.hidden=true;lower.append(scope,jump);controls.after(lower);
 const oldRender=ms17Render;ms17Render=function(){oldRender();if(!ms17RunState)$('nx221Jump').hidden=true};
 const oldMode=nx21SetMode;nx21SetMode=function(mode){const prev=nx21Mode;oldMode(mode);if(prev!==mode&&mode==='pncp'&&$('nx21Workspace').classList.contains('nx21-closed'))fold.click();if(mode==='unified')updateScope()};
 const eyebrow=header.querySelector('.eyebrow');if(eyebrow)eyebrow.textContent='PRIMAX LICITA 22.2';
 document.documentElement.classList.add('nx221');
}
const nx221InitBase=nx22Init;
nx22Init=function(){nx221InitBase();nx221Init()};

/* NEXUS 22.2 — carteira em linguagem operacional. Existing authorization,
   database operations and stage identifiers are deliberately retained. */
const NX222_STAGES={
 'Triagem':['Triagem','#7796b9','Decidir se vale investigar'],
 'Em análise':['Análise','#4299e0','Conferir edital e requisitos'],
 'Preparar proposta':['Preparar proposta','#aa93f5','Custos, margem e documentos'],
 'Proposta enviada':['Proposta enviada','#e4a85b','Acompanhar disputa e resultado'],
 'Conquistada':['Conquistadas','#39b894','Conferir formalização do contrato'],
 'Perdida':['Perdidas','#d98585','Revisar resultado e aprendizado'],
 'Descartada':['Descartadas','#8998ac','Histórico preservado'],
 'Não informada':['Sem etapa','#8998ac','Classificar a oportunidade']
};
let nx222MobileStage='',nx222DetailRef='',nx222StatusObserver=null;
function nx222Stage(stage){return NX222_STAGES[stage]||NX222_STAGES['Não informada']}
function nx222Button(label,action,cls){const b=el('button',label,cls);b.type='button';b.onclick=action;return b}
function nx222Date(r){
 const state=calStatus(r),t=sourceDate(r.prazo),left=Number.isFinite(t)?t-Date.now():null;
 const text=state==='open'?(left===null?'Prazo a confirmar':left<=0?'Conferir prazo':left<=86400000?'Encerra em até 24h':'Encerra em '+Math.ceil(left/86400000)+' dias'):{future:'Abertura futura',ended:'Prazo encerrado',cancelled:'Cancelada',suspended:'Suspensa',result:'Resultado publicado',review:'A confirmar'}[state]||'A confirmar';
 const root=el('div',undefined,'nx222-date'),status=el('strong',text,'nx222-date-status');status.dataset.tone=state==='open'?(left!==null&&left<=72*3600000?'urgent':'open'):['ended','cancelled','suspended','result'].includes(state)?'closed':'neutral';root.append(status,el('small',labelDate(r.prazo)));return root;
}
function nx222Owner(r){
 const b=el('button',undefined,'nx222-owner');b.type='button';b.title='Gerenciar responsável';b.setAttribute('aria-label','Gerenciar responsável: '+(r.responsavel_id?licitaResponsibleName(r.responsavel_id):'Sem responsável'));b.dataset.missing=String(!r.responsavel_id);b.append(uxAvatar(r.responsavel_id));b.onclick=()=>nx222OpenDetail(r,'owner');return b;
}
function nx222OpenDetail(r,mode='full'){
 const x=saved.find(n=>n.pncp_id===r.pncp_id)||r,dialog=$('nx222Detail'),body=$('nx222DetailBody');nx222DetailRef=x.pncp_id||'';
 $('nx222DetailTitle').textContent=mode==='owner'?'Responsável':'Detalhes da oportunidade';$('nx222DetailMsg').textContent='';body.replaceChildren();
 if(mode==='owner'){body.append(el('h3',x.objeto||'Objeto não informado'),el('small',x.orgao||'Órgão não informado'),licitaAssignment(x),nx211Ownership(x))}
 else {const content=card(x,true);const extras=content.querySelectorAll('details.nx211-saved-extra');if(extras.length)extras[extras.length-1].open=true;body.append(content)}
 if(!dialog.open)dialog.showModal();
}
function nx222Next(r){
 if(!savedViewMatch(r,'active'))return null;
 const rec=nx212Recommend(r);let label={
 'Definir responsável':'Definir responsável',
 'Conferir situação oficial / resultados':'Conferir resultado',
 'Confirmar situação e prazo na fonte':'Confirmar prazo e situação',
 'Revisar restrições por item':'Revisar restrições',
 'Conferir itens e condições de participação':'Conferir itens do edital',
 'Consultar decisões e evidências':'Consultar decisões',
 'NO-GO registrado por item; revisar escopo antes de avançar':'Revisar decisão NO-GO',
 'Revisar pendências e habilitação':'Revisar habilitação',
 'Acompanhar protocolo e resultado':'Acompanhar resultado',
 'Revisar item e preparar versão da proposta':'Preparar proposta',
 'Revisar edital, custos e viabilidade':'Analisar edital e custos'
 }[rec.label]||rec.label;
 const b=nx222Button(label,()=>rec.action==='owner'?nx222OpenDetail(r,'owner'):nx212Go(rec.action,r),'nx222-next');
 b.title='Próxima ação sugerida: '+rec.label;b.setAttribute('aria-label','Próxima ação: '+label);return b
}
function nx222MoveControl(r){
 const select=el('select',undefined,'nx222-move');select.setAttribute('aria-label','Mover oportunidade para outra etapa');
 const current=el('option','Mover etapa…');current.value='';select.append(current);for(const st of statuses.filter(x=>x!==r.status)){const o=el('option',st);o.value=st;select.append(o)}
 select.disabled=pkPending.has(r.pncp_id)||!r.pncp_id;select.onchange=()=>{const next=select.value;select.value='';if(next)pkMove(r.pncp_id,next)};return select;
}
function nx222Title(r){
 const b=nx222Button(r.objeto||'Objeto não informado',()=>openExecDrawer(r),'nx222-object');b.title=r.objeto||r.pncp_id;return b
}
function nx222Card(r){
 const b=el('article',undefined,'pk-card nx222-card'),busy=pkPending.has(r.pncp_id);
 const stage=pkStage(r),top=el('div',undefined,'nx222-cardtop'),date=nx222Date(r);
 top.append(el('span',r.uf||'UF —','nx222-uf'),date);
 const org=el('small',[r.orgao||'Órgão não informado',r.municipio].filter(Boolean).join(' · '),'nx222-org');org.title=org.textContent;
 b.append(top,nx222Title(r),org);
 const value=el('div',undefined,'nx222-value');value.append(el('small','Valor estimado'),el('strong',nx221Money(r)));b.append(value);
 const owner=nx222Owner(r);b.append(owner);
 if(execReady){const task=nx16NextAction(r);if(task!=='Sem tarefa registrada'&&task!=='Tarefas não carregadas'){const t=el('small','Tarefa: '+task,'nx222-task');t.title=task;b.append(t)}}
 const next=nx222Next(r);if(next)b.append(next);
 const controls=el('div',undefined,'nx222-card-actions');controls.append(nx222MoveControl(r),nx222Button('Ficha',()=>openExecDrawer(r),'nx222-ficha'),nx222Button('Mais',()=>nx222OpenDetail(r),'nx222-more'));b.append(controls);
 if(r.notas){const n=el('small',r.notas,'nx222-note');n.title=r.notas;b.append(n)}
 if(busy)b.classList.add('pk-pending');b.draggable=!!r.pncp_id&&!busy;b.dataset.stage=stage;b.dataset.urgent=String(nx212Urgent(r));
 b.ondragstart=e=>{if(!b.draggable||e.target.closest('button,select,input,textarea,summary,a')){e.preventDefault();return}pkDrag={id:r.pncp_id,stage};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',r.pncp_id)};b.ondragend=pkClearDrag;return b
}
function nx222Lane(stage,rows){
 const lane=el('section',undefined,'pk-lane nx222-lane'),head=el('div',undefined,'pk-head nx222-lanehead'),h=el('div',undefined,'nx222-lanename'),v=biValue(rows),[name,color,purpose]=nx222Stage(stage);
 lane.style.setProperty('--pk-accent',color);lane.dataset.stage=stage;lane.setAttribute('aria-label',stage);
 h.append(el('strong',name),el('span',String(rows.length),'nx222-count'));const value=el('small',v.known?money(v.sum)+' estimados':'Sem valor informado','nx222-lanevalue');value.title=v.known?money(v.sum)+' · soma dos valores informados, não receita':'Nenhum valor informado';
 head.append(h,el('small',purpose,'nx222-purpose'),value);lane.append(head);
 if(statuses.includes(stage)){lane.ondragover=e=>{if(pkDrag&&pkDrag.stage!==stage&&!pkPending.has(pkDrag.id)){e.preventDefault();e.dataTransfer.dropEffect='move';lane.classList.add('pk-drop')}};lane.ondragleave=e=>{if(!lane.contains(e.relatedTarget))lane.classList.remove('pk-drop')};lane.ondrop=e=>{e.preventDefault();const id=pkDrag?.id;pkClearDrag();if(id)pkMove(id,stage)}}
 for(const r of rows)lane.append(nx222Card(r));if(!rows.length)lane.append(el('div','Nenhuma oportunidade nesta etapa','pk-empty nx222-empty'));return lane
}
function nx222SelectMobile(stage){
 nx222MobileStage=stage;for(const lane of $('savedKanban').querySelectorAll('.nx222-lane'))lane.dataset.mobileActive=String(lane.dataset.stage===stage);for(const b of $('nx222StageNav').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.stage===stage));
}
function nx222StageNav(groups){
 const root=$('nx222StageNav');root.replaceChildren();
 if(!groups.some(x=>x.stage===nx222MobileStage))nx222MobileStage=(groups.find(x=>x.rows.length)||groups[0])?.stage||'';
 for(const {stage,rows} of groups){const b=nx222Button('',()=>{nx222SelectMobile(stage);const lane=[...$('savedKanban').querySelectorAll('.nx222-lane')].find(n=>n.dataset.stage===stage);if(lane)lane.scrollIntoView({block:'nearest',behavior:'auto'})},'nx222-stage-tab');b.dataset.stage=stage;b.style.setProperty('--pk-accent',nx222Stage(stage)[1]);b.append(el('span',nx222Stage(stage)[0]),el('strong',String(rows.length)));root.append(b)}
 nx222SelectMobile(nx222MobileStage);root.hidden=pkMode!=='kanban'||!groups.length
}
function nx222List(list){
 const table=el('table',undefined,'nx222-table'),head=el('thead'),h=el('tr'),body=el('tbody');
 for(const name of ['Oportunidade','Etapa','Prazo','Valor estimado','Responsável','Ações']){const th=el('th',name);th.scope='col';h.append(th)}head.append(h);table.append(head);
 for(const r of list){
  const tr=el('tr'),obj=el('td',undefined,'nx222-list-obj'),stage=el('td',undefined,'nx222-list-stage'),date=el('td',undefined,'nx222-list-date'),value=el('td',undefined,'nx222-list-value'),owner=el('td',undefined,'nx222-list-owner'),actions=el('td',undefined,'nx222-list-actions'),[name,color]=nx222Stage(pkStage(r));
  obj.append(nx222Title(r),el('small',[r.orgao,r.municipio,r.uf].filter(Boolean).join(' · '),'nx222-org'));const next=nx222Next(r);if(next){next.classList.add('nx222-list-next');obj.append(next)}
  const tag=el('span',name,'nx222-stage-tag');tag.style.setProperty('--pk-accent',color);stage.append(tag);date.append(nx222Date(r));value.append(el('strong',nx221Money(r)));owner.append(nx222Owner(r));
  const tools=el('div',undefined,'nx222-list-tools');tools.append(nx222MoveControl(r),nx222Button('Ficha',()=>openExecDrawer(r),'nx222-ficha'),nx222Button('Mais',()=>nx222OpenDetail(r),'nx222-more'));actions.append(tools);tr.append(obj,stage,date,value,owner,actions);body.append(tr)
 }
 table.append(body);const wrap=el('div',undefined,'nx222-tablewrap');wrap.append(table);return wrap;
}
function nx222Render(list){
 pkControls();pkClearDrag();const root=$('savedKanban'),legacy=$('saved'),left=root.scrollLeft;const scroll=$('nx222ColumnScroll');if(scroll)scroll.hidden=true;root.replaceChildren();legacy.replaceChildren();$('nx222StageNav').hidden=pkMode!=='kanban';
 if(pkMode==='list'){if(list.length)legacy.append(nx222List(list));else legacy.append(el('p','Nenhuma oportunidade corresponde aos filtros.','nx222-empty'));return}
 const groups=pkGroup(list,savedView,$('biStage').value);root.style.setProperty('--nx222-lanes',String(Math.max(1,groups.length)));
 for(const {stage,rows} of groups)root.append(nx222Lane(stage,rows));if(!groups.length)root.append(el('p','Nenhuma etapa corresponde aos filtros.','nx222-empty'));root.scrollLeft=left;nx222StageNav(groups);if(scroll)requestAnimationFrame(()=>{scroll.hidden=root.hidden||root.scrollWidth<=root.clientWidth+3})
}
function nx222Summary(list){
 const root=$('uxPortfolioKpis'),v=biValue(list),urgent=list.filter(x=>biDue(x,'48')).length,unassigned=list.filter(r=>!r.responsavel_id).length;
 root.replaceChildren();for(const [label,value,tone,filter] of [['Encerram até 48h',urgent,'warning','deadline'],['Sem responsável',unassigned,'warning','owner'],['Valor estimado dos editais',v.known?money(v.sum):'—','neutral',null]]){
  const action=filter?()=>biFilter(filter==='deadline'?'biDeadline':'savedResponsible',filter==='deadline'?'48':'unassigned'):null,b=action?nx222Button('',action,'nx222-kpi'):el('div',undefined,'nx222-kpi');b.dataset.tone=tone;
  if(filter)b.setAttribute('aria-pressed',String(filter==='deadline'?$('biDeadline').value==='48':$('savedResponsible').value==='unassigned'));
  b.append(el('small',label),el('strong',String(value)));if(label==='Valor estimado dos editais')b.title='Soma dos '+v.known+' editais com valor informado; não é receita contratada.';root.append(b);
 }
}
function nx222Init(){
 // Keep controls and legacy actions mounted: new layout, no schema change.
 const panel=$('portfolio'),content=$('qiPNCP'),hero=panel.firstElementChild,oldIntro=hero.nextElementSibling,view=content.querySelector('.saved-view-panel'),toolbar=content.querySelector('.pk-toolbar'),advanced=$('uxPortfolioFilters'),metrics=$('uxPortfolioKpis'),assignment=content.querySelector('.ux-assignment'),statusRow=$('savedFilteredCount').parentElement,legal=content.querySelector(':scope > small'),tabs=view.querySelector('.saved-view-tabs');
 panel.classList.add('nx222-portfolio');content.classList.add('nx222-content');metrics.classList.add('nx222-kpis');
 hero.classList.add('nx222-heading');hero.querySelector('h2').textContent='Carteira de licitações';$('reload').textContent='Atualizar';$('qiOpen').textContent='Importar imagem';
 const heroMore=el('details',undefined,'nx222-tools'),heroBody=el('div',undefined,'nx222-tools-body');heroMore.append(el('summary','Ferramentas'),heroBody);heroBody.append($('qiOpen'),$('finFromPortfolio'));hero.append(heroMore);
 // Primary tabs become a compact status selector rather than large duplicated KPI cards.
 view.classList.remove('panel','stack');view.classList.add('nx222-view');const desc=view.firstElementChild,viewNote=$('savedViewNote'),pkHelp=$('pkHelp');view.replaceChildren(tabs);
 for(const [id,text] of [['savedActiveView','Em andamento'],['savedFinishedView','Finalizadas'],['savedDiscardedView','Descartadas'],['savedTotalView','Todas']])$(id).querySelector('span').textContent=text;
 const controls=el('div',undefined,'nx222-toolbar'),searchRow=el('div',undefined,'nx222-searchrow'),search=$('pkSearch').closest('label'),sort=$('pkSort').closest('label'),switcher=toolbar.querySelector('.pk-switch'),quick=toolbar.querySelector('.row.ux-quick'),mode=el('div',undefined,'nx222-mode');
 $('pkSearch').placeholder='Buscar por objeto, órgão ou município';search.firstChild.textContent='Buscar';sort.firstChild.textContent='Ordenar';$('pkKanban').textContent='Quadro';$('pkList').textContent='Lista';
 mode.append($('pkKanban'),$('pkList'));mode.setAttribute('role','group');mode.setAttribute('aria-label','Formato da carteira');
 const opts=el('details',undefined,'nx222-options'),optBody=el('div',undefined,'nx222-options-body');opts.append(el('summary','Exibição'),optBody);optBody.append($('uxFocus'),$('uxDensity'));
 searchRow.append(search,sort,mode,opts);
 const quickRow=el('div',undefined,'nx222-quick'),filterButton=nx222Button('Filtros',()=>{advanced.open=!advanced.open;filterButton.setAttribute('aria-expanded',String(advanced.open));if(advanced.open)$('savedAuthor').focus()},'nx222-filter');filterButton.id='nx222FilterButton';filterButton.setAttribute('aria-controls','uxPortfolioFilters');filterButton.setAttribute('aria-expanded',String(advanced.open));advanced.addEventListener('toggle',()=>filterButton.setAttribute('aria-expanded',String(advanced.open)));
 $('uxMine').textContent='Minhas';$('uxUrgent').textContent='Até 48h';$('uxClear').textContent='Limpar';const unassigned=nx222Button('Sem responsável',()=>biFilter('savedResponsible','unassigned'),'nx222-unassigned');unassigned.id='nx222Unassigned';unassigned.setAttribute('aria-pressed','false');
 const count=$('uxFilterCount');filterButton.append(count);quickRow.append($('uxMine'),$('uxUrgent'),unassigned,filterButton,$('uxClear'));const scroll=el('div',undefined,'nx222-scroll');scroll.id='nx222ColumnScroll';scroll.hidden=true;scroll.append($('uxLeft'),$('uxRight'));quickRow.append(el('div',undefined,'spacer'),scroll);
 const footer=el('div',undefined,'nx222-boardstatus');footer.append($('savedFilteredCount'),el('small','Etapa interna, não resultado oficial'));const jump=nx222Button('Resultados ↓',()=> (pkMode==='kanban'?$('savedKanban'):$('saved')).scrollIntoView({block:'start',behavior:'auto'}),'nx222-jump');searchRow.append(jump);
 controls.append(searchRow,quickRow);toolbar.replaceWith(controls);
 advanced.querySelector('summary').textContent='Filtros avançados';advanced.open=false;controls.after(advanced);
 // The search, mode and filters stay visible. Secondary sort and team shortcuts
 // collapse on phones so the task board is reachable without several screens of controls.
 const secondary=el('details',undefined,'nx222-secondary'),secondaryBody=el('div',undefined,'nx222-secondary-body');secondary.append(el('summary','Mais opções'),secondaryBody);secondaryBody.append(sort,quickRow,opts);
 searchRow.append(filterButton);controls.append(secondary);
 const mq=matchMedia('(max-width:760px)');const syncSecondary=()=>{secondary.open=!mq.matches};syncSecondary();if(mq.addEventListener)mq.addEventListener('change',syncSecondary);else if(mq.addListener)mq.addListener(syncSecondary);window.addEventListener('resize',()=>{const board=$('savedKanban');scroll.hidden=board.hidden||board.scrollWidth<=board.clientWidth+3});
 const nav=el('div',undefined,'nx222-stage-nav');nav.id='nx222StageNav';nav.setAttribute('role','group');nav.setAttribute('aria-label','Escolher etapa da carteira');
 // All explanatory and reporting material stays available below the working area.
 const help=el('details',undefined,'nx222-help'),helpBody=el('div',undefined,'nx222-help-body');help.append(el('summary','Como funciona a carteira'),helpBody);helpBody.append(desc,viewNote,pkHelp,oldIntro,legal,statusRow);statusRow.removeAttribute('class');
 const board=$('savedKanban'),list=$('saved');board.classList.add('nx222-board');list.classList.add('nx222-list');
 content.prepend(view,metrics,controls,advanced,footer,$('savemsg'),nav,board,list);content.append(assignment,$('uxPortfolioBI'),help);
 // A single details modal exposes the complete legacy card, notes and audit actions.
 const dialog=el('dialog',undefined,'nx222-dialog');dialog.id='nx222Detail';const dh=el('div',undefined,'nx222-dialog-head'),title=el('h2','Detalhes');title.id='nx222DetailTitle';dh.append(title,nx222Button('Fechar',()=>dialog.close()));const msg=el('p',undefined,'status');msg.id='nx222DetailMsg';msg.setAttribute('role','status');const body=el('div',undefined,'nx222-dialog-body');body.id='nx222DetailBody';dialog.append(dh,msg,body);document.body.append(dialog);
 dialog.addEventListener('close',()=>{nx222DetailRef='';body.replaceChildren();msg.textContent=''});
 dialog.addEventListener('click',event=>{const b=event.target.closest('button');if(b&&['Abrir ficha','Analisar edital com IA','Simular preço e margem','Consultar itens e resultados','Continuar'].includes(b.textContent.trim()))dialog.close()},true);
 nx222StatusObserver=new MutationObserver(()=>{if(dialog.open)msg.textContent=$('savemsg').textContent});nx222StatusObserver.observe($('savemsg'),{childList:true,characterData:true,subtree:true});
 const oldReset=pkReset;pkReset=function(){oldReset();nx222MobileStage='';nx222DetailRef='';if(dialog.open)dialog.close();body.replaceChildren();msg.textContent='';nav.replaceChildren();nav.hidden=true};
 const oldSummary=uxPortfolioSummary;uxPortfolioSummary=function(list){oldSummary(list);nx222Summary(list);unassigned.setAttribute('aria-pressed',String($('savedResponsible').value==='unassigned'))};
 pkCard=nx222Card;pkRender=nx222Render;document.documentElement.classList.add('nx222');
}
const nx222BaseInit=nx22Init;
nx22Init=function(){nx222BaseInit();nx222Init()};

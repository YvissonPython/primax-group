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
 for(const r of ranked.slice(0,5)){const e=nx22Evaluate(r,ctx),d=el('article',undefined,'nx22-mini'),info=el('div',undefined,'stack'),action=el('div',undefined,'row');info.append(el('small',e.fit.category+' · '+(r.uf||'UF a confirmar')),el('strong',String(r.objeto||'').slice(0,180)),el('small',(r.orgao||'Órgão não informado')+' · '+e.tier));action.append(nx22ScoreBadge(r));if(r.pncp_id){const b=el('button','Ficha');b.type='button';b.onclick=()=>openExecDrawer(r);action.append(b)}else{const a=el('a','Fonte oficial'),url=msOriginLink(r);if(url){a.href=url;a.target='_blank';a.rel='noopener noreferrer';action.append(a)}}d.append(info,action);result.append(d)}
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

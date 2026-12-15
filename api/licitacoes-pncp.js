const UFS=/^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO|BR)$/;
function date(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return null;const n=Date.parse(v+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===v?n:null}
async function nationalHandler(req,res){
 if(req.method!=='GET')return res.status(405).json({error:'Método inválido'});
 const q=req.query||{},uf=String(q.uf||'BR'),mode=String(q.mode||'proposal'),mod=String(q.mod||''),page=Number(q.page||1),from=String(q.from||''),to=String(q.to||''),a=date(from),b=date(to);
 if(!UFS.test(uf)||!['proposal','publication'].includes(mode)||!Number.isInteger(page)||page<1||page>10000||!/^([1-9]|1[0-3])?$/.test(mod)||b===null||mode==='publication'&&(!mod||a===null||a>b||b-a>62*86400000))return res.status(400).json({error:'Filtros inválidos'});
 const params=new URLSearchParams({dataFinal:to.replace(/-/g,''),pagina:String(page),tamanhoPagina:'50'});if(uf!=='BR')params.set('uf',uf);if(mod)params.set('codigoModalidadeContratacao',mod);if(mode==='publication')params.set('dataInicial',from.replace(/-/g,''));
 try{const r=await fetch('https://pncp.gov.br/api/consulta/v1/contratacoes/'+(mode==='publication'?'publicacao':'proposta')+'?'+params,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(9000)});if(r.status===204)return res.json({data:[],totalPaginas:0,totalRegistros:0});if(!r.ok)return res.status(502).json({error:'PNCP indisponível: HTTP '+r.status});const j=await r.json();if(!Array.isArray(j.data)||!Number.isInteger(Number(j.totalPaginas))||Number(j.totalPaginas)<0)return res.status(502).json({error:'Formato inesperado do PNCP'});res.setHeader('Cache-Control','public, s-maxage=120, stale-while-revalidate=60');return res.json({data:j.data,totalPaginas:Number(j.totalPaginas),totalRegistros:Number(j.totalRegistros)||0});}catch{return res.status(502).json({error:'Não foi possível consultar o PNCP. Repita o lote.'})}
}

const endpoint='https://dadosabertos.compras.gov.br/modulo-contratacoes/1_consultarContratacoes_PNCP_14133';
async function comprasHandler(req,res){
 if(req.method!=='GET')return res.status(405).json({error:'Método inválido'});
 const q=req.query||{},page=Number(q.page||1),mod=String(q.mod||'5'),uf=String(q.uf||'BR'),from=String(q.from||''),to=String(q.to||'');
 const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 if(!validDate(from)||!validDate(to)||from>to||Date.parse(to)-Date.parse(from)>62*86400000||!Number.isInteger(page)||page<1||page>1000||!/^([1-9]|1[0-3])$/.test(mod)||!/^(BR|AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/.test(uf))return res.status(400).json({error:'Filtros inválidos'});
 const p=new URLSearchParams({pagina:String(page),tamanhoPagina:'50',codigoModalidade:mod,dataPublicacaoPncpInicial:from,dataPublicacaoPncpFinal:to});if(uf!=='BR')p.set('unidadeOrgaoUfSigla',uf);
 try{const r=await fetch(endpoint+'?'+p,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(9000)});if(r.status===204)return res.json({rows:[],pages:0,total:0});if(!r.ok)return res.status(502).json({error:'Compras.gov.br: HTTP '+r.status});const j=await r.json(),rows=Array.isArray(j)?j:j.resultado??j.data??j.content; if(!Array.isArray(rows))throw Error('Formato de resposta não reconhecido');const pages=Number(j.totalPaginas??j.totalPages),total=Number(j.totalRegistros??j.totalElements);res.setHeader('Cache-Control','public, s-maxage=120');return res.json({rows,pages:Number.isInteger(pages)&&pages>=0?pages:null,total:Number.isFinite(total)&&total>=0?total:null});}catch(e){return res.status(502).json({error:'Não foi possível consultar Compras.gov.br; confira a fonte oficial.'})}
}

export default async function handler(req,res){
 if(req.query?.source==='compras')return comprasHandler(req,res);
 if(req.query?.mode!==undefined)return nationalHandler(req,res);
 if(req.method!=='GET')return res.status(405).json({error:'Método inválido'});
 const q=req.query||{}, uf=String(q.uf||'SE'), page=Number(q.page||1), days=Number(q.days||30), mod=String(q.mod||'');
 if(!/^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO|BR)$/.test(uf)||!Number.isInteger(page)||page<1||page>100||![7,15,30,60,90].includes(days)||!/^([1-9]|1[0-3])?$/.test(mod))return res.status(400).json({error:'Filtros inválidos'});
 const d=new Date(Date.now()+days*86400000).toISOString().slice(0,10).replace(/-/g,'');
 const p=new URLSearchParams({dataFinal:d,pagina:String(page),tamanhoPagina:'50'});if(uf!=='BR')p.set('uf',uf);if(mod)p.set('codigoModalidadeContratacao',mod);
 try{const r=await fetch('https://pncp.gov.br/api/consulta/v1/contratacoes/proposta?'+p,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(9000)});if(r.status===204)return res.json({data:[],totalPaginas:0,totalRegistros:0});if(!r.ok)return res.status(502).json({error:'PNCP indisponível: HTTP '+r.status});const data=await r.json();if(!Array.isArray(data.data))return res.status(502).json({error:'Formato inesperado do PNCP'});res.setHeader('Cache-Control','public, s-maxage=120, stale-while-revalidate=60');return res.json({data:data.data,totalPaginas:data.totalPaginas,totalRegistros:data.totalRegistros});}catch{return res.status(502).json({error:'Não foi possível consultar o PNCP. Tente novamente.'});}
}

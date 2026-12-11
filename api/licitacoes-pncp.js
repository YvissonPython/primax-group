export default async function handler(req,res){
 if(req.method!=='GET')return res.status(405).json({error:'Método inválido'});
 const q=req.query||{}, uf=String(q.uf||'SE'), page=Number(q.page||1), days=Number(q.days||30), mod=String(q.mod||'');
 if(!/^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO|BR)$/.test(uf)||!Number.isInteger(page)||page<1||page>100||![7,15,30,60,90].includes(days)||!/^([1-9]|1[0-3])?$/.test(mod))return res.status(400).json({error:'Filtros inválidos'});
 const d=new Date(Date.now()+days*86400000).toISOString().slice(0,10).replace(/-/g,'');
 const p=new URLSearchParams({dataFinal:d,pagina:String(page),tamanhoPagina:'50'});if(uf!=='BR')p.set('uf',uf);if(mod)p.set('codigoModalidadeContratacao',mod);
 try{const r=await fetch('https://pncp.gov.br/api/consulta/v1/contratacoes/proposta?'+p,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(9000)});if(r.status===204)return res.json({data:[],totalPaginas:0,totalRegistros:0});if(!r.ok)return res.status(502).json({error:'PNCP indisponível: HTTP '+r.status});const data=await r.json();if(!Array.isArray(data.data))return res.status(502).json({error:'Formato inesperado do PNCP'});res.setHeader('Cache-Control','public, s-maxage=120, stale-while-revalidate=60');return res.json({data:data.data,totalPaginas:data.totalPaginas,totalRegistros:data.totalRegistros});}catch{return res.status(502).json({error:'Não foi possível consultar o PNCP. Tente novamente.'});}
}

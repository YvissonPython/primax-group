const assert=require('node:assert/strict')
const vm=require('node:vm')
const js=require('node:fs').readFileSync('licitacoes.html','utf8').split('<script>')[1].split('</script>')[0]
new vm.Script(js)
const names='deadline sourceDate calStatus nx212Urgent execCheck execOpen latestDecision cats triageScore decisionServiceFit nx212QueueMatch missionFit missionRows nx16Mission nx212QueueRender'.split(' ')
function extract(name){
  const start=js.indexOf('function '+name+'(')
  let depth=0
  for(let i=js.indexOf('{',start);i<js.length;i++){
    if(js[i]==='{')depth++
    if(js[i]==='}'&&!--depth)return js.slice(start,i+1)
  }
}
const ctx={execReady:true,execDecisions:[{pncp_id:'no',decisao:'NO-GO'}],serverChecks:new Map([['blocked',{checked_at:new Date().toISOString(),status:'restricted'}]])}
vm.createContext(ctx)
for(const name of ['norm','segments','decisionServiceRules']){
  const start=js.indexOf('const '+name+'=')
  vm.runInContext(js.slice(start,js.indexOf(';',start)+1),ctx)
}
vm.runInContext(names.map(extract).join('\n'),ctx)
const date=days=>new Date(Date.now()+days*86400000).toISOString()
const row=(pncp_id,days,extra={})=>({pncp_id,abertura:date(-5),prazo:date(days),situacao_id:1,uf:'SE',objeto:'Serviços de limpeza predial',responsavel_id:'a',...extra})
const data=[row('soon',2,{responsavel_id:null}),row('no',9),row('closed',-1),row('blocked',7),row('goods',8,{objeto:'Aquisição de medicamentos'}),row('later',12),row('first',10),row('suspended',1,{situacao_id:4})]
function check(kind,ids){
 ctx.nx212QueueKind=kind
 assert.deepEqual(ctx.missionRows(data).map(r=>r.pncp_id),ids)
}
check('owner',['soon'])
check('urgent',['soon'])
check('fit',['first','later','soon'])
check('review',['soon','blocked','goods','later','first'])
check('verify',['soon','no','blocked','goods','later','first'])
check('',data.map(x=>x.pncp_id))
ctx.execReady=false
check('fit',[])
console.log('Filas OK')
function el(tag,textContent){
 return {tag,textContent,dataset:{},children:[],append(...items){this.children.push(...items)},replaceChildren(){this.children=[]},setAttribute(){},scrollIntoView(){},focus(){this.focused=true}}
}
const nodes={}
const $=id=>nodes[id]??=el('div')
const noop=()=>{}
const rows=Array.from({length:17},(_,i)=>row(String(i),9,{responsavel_id:i%2?'a':null}))
Object.assign(ctx,{token:true,el,$,nx16Active:()=>rows,nx211Match:()=>true,uxLoaded:true,execReady:true,missionLimit:8,nx212QueueKind:'',nx16Kpis:noop,calKnownValue:noop,nx213Meta:noop,nx213Task:noop,nx211Ownership:noop,nx212Next:noop,nx213Tone:noop})
vm.runInContext(extract('missionClassification'),ctx)
ctx.nx16Mission()
const cards=()=> $('nx16Rows').children.filter(x=>x.tag==='article')
assert.equal(cards().length,8)
const owner=()=> $('nx212Queue').children.find(x=>x.dataset.kind==='owner')
assert.equal(owner().children[0].textContent,'9')
owner().onclick()
$('nx16Rows').children.at(-1).onclick()
assert.equal(cards().length,9)
assert.ok(cards()[8].focused)
owner().onclick()
assert.equal(cards().length,8)
$('nx16Rows').children.at(-1).onclick()
$('nx16Rows').children.at(-1).onclick()
assert.equal(cards().length,17)
assert.match(ctx.missionClassification(rows[0]).children[0].textContent,/100\/100/)
console.log('Contadores, cartões, expansão e triagem OK')

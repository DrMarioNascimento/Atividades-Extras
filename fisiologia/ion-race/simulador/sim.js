import * as E from '../engine.js'
let S=null,code='',auto=true,nBots=12,sess=0
const frames=new Map(),uids=new Set(),lastErr={},bots=[]
const $=s=>document.querySelector(s)
const NAMES=['Ana','Beto','Caio','Duda','Edu','Fê','Gabi','Hugo','Iara','João','Kaká','Lia','Malu','Nando','Olívia','Pedro','Quel','Rafa','Sara','Téo','Uri','Vivi','Wil','Xuxa','Yuri','Zeca','Bia','Cris','Davi','Elis','Fábio','Gil','Hana','Igor','Jade','Kleber','Lara','Mica','Nina','Otto']
function viewOf(u){
  const k=E.idFor(u),p=S?.people[k]
  if(lastErr[u]&&!p)return {error:lastErr[u]}
  if(p?.out)return p
  if(S?.barred?.[k])return {out:true}
  return p||null
}
function push(){
  if(!S)return
  const views={};for(const u of uids)views[u]=viewOf(u)
  const msg={ion:'push',pub:E.project(S),views,host:JSON.stringify(S)}
  document.querySelectorAll('iframe').forEach(f=>f.contentWindow?.postMessage(msg,'*'))
}
const now=()=>Date.now()
function handle(m,src){
  const reply=(r,error)=>src.postMessage({ion:'res',id:m.id,result:r,error},'*')
  try{
    if(m.op==='create'){
      S=E.fresh(m.args.cfg,(Math.random()*4e9)>>>0);code='SIM01';startBots();reply({code});setTimeout(()=>{$('#telao').src='../?telao='+code+'&sim&u=tv'},0);return}
    if(!S)return reply(null,'Crie a sala primeiro.')
    if(m.op==='command'){E.control(S,m.args.cmd,now(),m.args.arg);S.rev++;S.seq=S.seq;reply(true);push();return}
    if(m.op==='request'){
      const q=m.args.m;uids.add(m.u)
      if(q.cmd==='enter'){const err=E.enter(S,m.u,q,now());lastErr[m.u]=err||''}
      else if(q.cmd==='pick')E.answer(S,m.u,q,now())
      else if(q.cmd==='ping'&&S.people[E.idFor(m.u)])S.people[E.idFor(m.u)].last=now()
      reply(true);push();return
    }
    reply(null,'?')
  }catch(e){reply(null,e.message)}
}
window.addEventListener('message',e=>{
  const m=e.data
  if(!m||!m.ion)return
  if(m.ion==='hello'){uids.add(m.u);setTimeout(push,50);return}
  if(m.ion==='req')handle(m,e.source)
})
// relógio da sala: o painel do professor da sala real faz isto; aqui, esta página
setInterval(()=>{
  if(!S||['end','lobby'].includes(S.phase)||S.paused)return
  if(S.phase==='feedback'&&!S.cfg.auto)return
  if(E.elapsed(S,now())>=S.limit+(E.active(S)?700:0)){E.control(S,'next',now());push()}
},150)
function startBots(){
  bots.length=0
  for(let i=0;i<nBots;i++)bots.push({u:'b'+(i+1),name:NAMES[i],icon:(i*7+3)%E.icons.length,skill:.55+((i*37)%40)/100})
  $('#phones').innerHTML='';frames.clear()
}
setInterval(()=>{
  if(!S||!auto)return
  // entram aos poucos, só com a entrada liberada e na fase de espera
  if(S.open&&S.phase==='lobby'){
    const b=bots.find(x=>!S.people[E.idFor(x.u)]&&!lastErr[x.u])
    const used=new Set(E.roster(S).map(p=>p.icon))
    if(b){uids.add(b.u);let ic=b.icon;while(used.has(ic)&&E.roster(S).length<E.UNIQUE)ic=(ic+1)%E.icons.length
      const err=E.enter(S,b.u,{name:b.name,icon:ic,returning:false},now());lastErr[b.u]=err||'';if(!err)addPhone(b);push()}
  }
  // respondem com o acerto dado pela habilidade de cada um
  if(E.active(S)&&!S.paused){
    for(const b of bots){
      const p=S.people[E.idFor(b.u)];if(!p||p.out)continue
      const t=E.task(S,p);if(p.log[t.key])continue
      if(Math.random()>.35)continue
      const pick=Math.random()<b.skill?t.expected:(t.expected+1)%t.options.length
      E.answer(S,b.u,{pick,key:t.key},now())
    }
    push()
  }
},700)
function addPhone(b){
  if(frames.has(b.u)||frames.size>=8)return
  const d=document.createElement('div');d.className='ph'
  d.innerHTML=`<div><b>${E.icons[S.people[E.idFor(b.u)].icon]} ${b.name}</b><span>piloto</span></div><iframe title="Celular de ${b.name}" src="../?sala=${code}&sim&u=${b.u}"></iframe>`
  $('#phones').appendChild(d);frames.set(b.u,d)
  $('#nota').textContent=`Mostrando ${frames.size} celulares; os demais participantes jogam sozinhos.`
}
$('#n').oninput=e=>{nBots=+e.target.value;$('#nv').textContent=nBots}
$('#auto').onclick=e=>{auto=!auto;e.target.classList.toggle('on',auto);e.target.textContent='Piloto automático: '+(auto?'ligado':'desligado')}
$('#reset').onclick=()=>location.reload()
const tv=$('#tv')
$('#fs').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else tv.requestFullscreen?.()}
document.addEventListener('fullscreenchange',()=>{$('#fs').textContent=document.fullscreenElement?'✕ Sair da tela cheia':'⛶ Tela cheia'})

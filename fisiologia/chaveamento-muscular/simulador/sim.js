import * as E from '../engine.js?v=1.3.0'
let S=null,code='',auto=true,nBots=12
const frames=new Map(),uids=new Set(),lastErr={},bots=[]
const $=s=>document.querySelector(s)
const NAMES=['Ana','Beto','Caio','Duda','Edu','Fê','Gabi','Hugo','Iara','João','Kaká','Lia','Malu','Nando','Olívia','Pedro','Quel','Rafa','Sara','Téo','Uri','Vivi','Wil','Xuxa','Yuri','Zeca','Bia','Cris','Davi','Elis','Fábio','Gil','Hana','Igor','Jade','Kleber','Lara','Mica','Nina','Otto']
const now=()=>Date.now()
function viewOf(u){
  const p=S?.people[E.idFor(u)]
  if(!p)return lastErr[u]?{error:lastErr[u]}:null
  return E.personView(S,p)
}
function push(){
  if(!S)return
  const views={};for(const u of uids)views[u]=viewOf(u)
  const msg={ion:'push',pub:{...E.project(S),hostAt:now()},views,host:JSON.stringify(S)}
  document.querySelectorAll('iframe').forEach(f=>f.contentWindow?.postMessage(msg,'*'))
}
function handle(m,src){
  const reply=(r,error)=>src.postMessage({ion:'res',id:m.id,result:r,error},'*')
  try{
    if(m.op==='create'){S=E.fresh(m.args.cfg,(Math.random()*4e9)>>>0);code='SIM01';startBots();reply({code});setTimeout(()=>{$('#telao').src='../?telao='+code+'&sim&u=tv'},0);return}
    if(!S)return reply(null,'Crie a sala primeiro.')
    if(m.op==='command'){E.control(S,m.args.cmd,now(),m.args.arg);S.rev++;reply(true);push();return}
    if(m.op==='request'){
      const q=m.args.m;uids.add(m.u)
      if(q.cmd==='enter'){const err=E.enter(S,m.u,q,now());lastErr[m.u]=err||''}
      else if(q.cmd==='pick'||q.cmd==='reaction'){
        const p=S.people[E.idFor(m.u)]
        if(p)E.answer(S,m.u,q,now())
      }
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
setInterval(()=>{
  if(!S||['end','lobby'].includes(S.phase)||S.paused)return
  if(E.hasTimeLimit(S)&&E.durationExpired(S,now())){E.control(S,'timeout',now());push();return}
  if(S.phase==='feedback'&&!S.cfg.auto)return
  if(S.phase==='stage'&&!S.cfg.auto)return
  if(E.elapsed(S,now())>=S.limit+(E.active(S)?800:0)&&S.limit>0){E.control(S,'next',now());push()}
},200)
function startBots(){
  bots.length=0
  for(let i=0;i<nBots;i++)bots.push({u:'b'+(i+1),name:NAMES[i],icon:(i*7+3)%E.icons.length,skill:.5+((i*37)%45)/100})
  $('#phones').innerHTML='';frames.clear()
}
setInterval(()=>{
  if(!S||!auto)return
  if(S.open&&S.phase==='lobby'){
    const b=bots.find(x=>!S.people[E.idFor(x.u)]&&!lastErr[x.u])
    if(b){
      const used=new Set(E.roster(S).filter(p=>!p.out).map(p=>p.icon));let ic=b.icon
      while(used.has(ic)&&used.size<E.UNIQUE)ic=(ic+1)%E.icons.length
      uids.add(b.u);const err=E.enter(S,b.u,{name:b.name,icon:ic},now());lastErr[b.u]=err||'';if(!err)addPhone(b);push()
    }
  }
  if(S.phase==='question'&&!S.paused&&S.current){
    const full=E.fullQuestion(S);let any=false
    for(const b of bots){
      const p=S.people[E.idFor(b.u)];if(!p||p.out||!p.eligible)continue
      if(Array.isArray(S.playingTeams)&&!S.playingTeams.includes(p.team))continue
      if(p.log[S.current.key]||Math.random()>.3)continue
      const n=full.options.length,pick=Math.random()<b.skill?full.correct:(full.correct+1)%n
      if(E.answer(S,b.u,{cmd:'pick',key:S.current.key,pick},now()))any=true
    }
    if(any)push()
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

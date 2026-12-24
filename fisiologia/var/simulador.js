// Simulador de aula dos VAR: telão em cima, painel do professor ao lado e a turma embaixo. Nada vai ao Firebase.
import * as E from './engine.js'
let S=null,code='',auto=true,nBots=14
const frames=new Map(),uids=new Set(),lastErr={},rejected={},bots=[]
const $=s=>document.querySelector(s),now=()=>Date.now()
const NAMES=['Ana','Beto','Caio','Duda','Edu','Fê','Gabi','Hugo','Iara','João','Kaká','Lia','Malu','Nando','Olívia','Pedro','Quel','Rafa','Sara','Téo','Uri','Vivi','Wil','Xande','Yuri','Zeca','Bia','Cris','Davi','Elis','Fábio','Gil','Hana','Igor','Jade','Kleber','Lara','Mica','Nina','Otto']
function viewOf(u){
 const p=S?.people[E.idFor(u)]
 if(!p)return lastErr[u]?{error:lastErr[u]}:null
 return {...E.personal(S,p),...(rejected[u]?{rejected:rejected[u]}:{})}
}
function push(){
 if(!S)return
 const views={};for(const u of uids)views[u]=viewOf(u)
 const msg={ion:'push',pub:E.project(S),views,host:JSON.stringify(S)}
 document.querySelectorAll('iframe').forEach(f=>f.contentWindow?.postMessage(msg,location.origin))
}
function handle(m,src){
 const reply=(result,error)=>src.postMessage({ion:'res',id:m.id,result,error},location.origin)
 try{
  if(m.op==='create'){S=E.fresh(m.args.cfg,(Math.random()*4e9)>>>0);code='SIM01';startBots();reply({code});setTimeout(()=>{$('#telao').src='../?telao='+code+'&sim&u=tv'},0);return}
  if(!S)return reply(null,'Crie a sala primeiro.')
  if(m.op==='command'){E.control(S,m.args.cmd,now(),m.args.arg);S.rev++;reply(true);push();return}
  if(m.op==='request'){
   const q=m.args.m,p=S.people[E.idFor(m.u)];uids.add(m.u);delete rejected[m.u]
   if(q.cmd==='enter')lastErr[m.u]=E.enter(S,m.u,q,now())||''
   else if(q.cmd==='pick'&&p){if(!E.answer(S,m.u,q,now()))rejected[m.u]=String(q.key)}
   else if(q.cmd==='exit'&&p)E.exitAnswer(S,m.u,q)
   if(p)p.last=now()
   reply(true);push();return
  }
  reply(null,'?')
 }catch(e){reply(null,e.message)}
}
addEventListener('message',e=>{
 const m=e.data
 if(e.origin!==location.origin||!m?.ion)return
 if(m.ion==='hello'){uids.add(m.u);setTimeout(push,50)}
 else if(m.ion==='req')handle(m,e.source)
})
// Na sala real, o painel do professor cuida do relógio. Aqui, esta página.
setInterval(()=>{if(S&&E.due(S,now())){E.control(S,'next',now());push()}},200)
function startBots(){
 bots.length=0
 for(let i=0;i<nBots;i++)bots.push({u:'b'+(i+1),name:NAMES[i],icon:(i*7+3)%E.icons.length,skill:.5+((i*37)%45)/100})
 $('#phones').innerHTML='';frames.clear()
}
setInterval(()=>{
 if(!S||!auto)return
 let any=false
 for(const b of bots){const p=S.people[E.idFor(b.u)];if(p)p.last=now()}
 if(S.phase==='lobby'&&!S.locked){
  const b=bots.find(x=>!S.people[E.idFor(x.u)]&&!lastErr[x.u])
  if(b){
   const used=new Set(Object.values(S.people).map(p=>p.icon));let ic=b.icon
   while(used.has(ic)&&used.size<E.icons.length)ic=(ic+1)%E.icons.length
   uids.add(b.u);lastErr[b.u]=E.enter(S,b.u,{name:b.name,icon:ic},now())||''
   if(!lastErr[b.u])addPhone(b);any=true
  }
 }else for(const b of bots){
  const p=S.people[E.idFor(b.u)],o=E.choices(S,p)
  if(!o.length||p.pick!=null||Math.random()>.3)continue
  let key=o[Math.floor(Math.random()*o.length)][0]
  if(S.phase==='vote'){const truth=Number(S.chosen<2);key=Math.random()<b.skill?truth:1-truth}
  if(E.answer(S,b.u,{seq:S.seq,key},now()))any=true
 }
 if(any)push()
},700)
function addPhone(b){
 if(frames.has(b.u)||frames.size>=8)return
 const d=document.createElement('div');d.className='ph'
 d.innerHTML=`<div><b>${S.people[E.idFor(b.u)].name}</b><span>piloto</span></div><iframe title="Celular de ${b.name}" src="../?sala=${code}&sim&u=${b.u}"></iframe>`
 $('#phones').appendChild(d);frames.set(b.u,d)
 $('#nota').textContent=`Mostrando ${frames.size} celulares. Os demais participantes jogam sozinhos.`
}
$('#n').oninput=e=>{nBots=+e.target.value;$('#nv').textContent=nBots}
$('#auto').onclick=e=>{auto=!auto;e.target.classList.toggle('on',auto);e.target.textContent='Piloto automático: '+(auto?'ligado':'desligado')}
$('#reset').onclick=()=>location.reload()
$('#fs').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else $('#tv').requestFullscreen?.()}
document.addEventListener('fullscreenchange',()=>{$('#fs').textContent=document.fullscreenElement?'✕ Sair da tela cheia':'⛶ Tela cheia'})

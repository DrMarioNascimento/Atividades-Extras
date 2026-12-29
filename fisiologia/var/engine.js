export const icons=['🦊', '🐨', '🦉', '🐙', '🦁', '🐼', '🐝', '🐯', '🐱', '🐰', '🐻', '🐧', '🦋', '🐢', '🐬', '🦈', '🦅', '🐘', '🦒', '🐵', '🦄', '🐞', '🦜', '🐳', '🔬', '🧬', '🦴', '💪', '⚡', '🧠', '🫀', '🫁', '🧪', '🚀', '🌟', '🔥', '🏆', '⚽', '🏀', '🍀']
export const iconNames=['Raposa', 'Coala', 'Coruja', 'Polvo', 'Leão', 'Panda', 'Abelha', 'Tigre', 'Gato', 'Coelho', 'Urso', 'Pinguim', 'Borboleta', 'Tartaruga', 'Golfinho', 'Tubarão', 'Águia', 'Elefante', 'Girafa', 'Macaco', 'Unicórnio', 'Joaninha', 'Papagaio', 'Baleia', 'Microscópio', 'DNA', 'Osso', 'Braço', 'Raio', 'Cérebro', 'Coração', 'Pulmões', 'Tubo de ensaio', 'Foguete', 'Estrela', 'Fogo', 'Troféu', 'Bola de futebol', 'Bola de basquete', 'Trevo']
import {cards,legacy} from './cards.js'
export const labels={election:'Eleição',theme:'Tema',read:'Leitura',prepare:'Estratégia',act:'Encenação',vote:'Votação',feedback:'Revisão'}
export const steps=Object.keys(labels)
export const presets=[[20,5,10,10,30,10,25],[30,10,20,25,40,15,30],[45,15,25,30,60,20,45]]
export const teamNames={
 2:['Bíceps','Sarcômeros','Actinas','Miosinas','Motoneurônios','Mitocôndrias','Fascículos'],
 4:['Aorta','Ventrículos','Átrios','Coronárias','Capilares','Arteríolas','Veias Cavas'],
 5:['Alvéolos','Brônquios','Bronquíolos','Diafragma','Pneumócitos','Pleuras','Traqueia']
}
export const idFor=id=>'p_'+id
export const fresh=(cfg,seed)=>({cfg:{...cfg,bank:2},seed,phase:'lobby',locked:cfg.display==='ambos',people:{},rev:0,seq:0,teams:[],round:0,log:[],pool:cards[cfg.unit].map((_,i)=>i)})
export const elapsed=(s,t)=>(s.paused?s.stop:t)-s.start
export const left=(s,t)=>s.limit-elapsed(s,t)
export const active=s=>['election','theme','read','prepare','vote'].includes(s.phase)
const random=s=>(s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296
function shuffle(s,list){
 const a=[...list]
 for(let i=a.length-1;i>0;i--){const j=Math.floor(random(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const all=s=>Object.values(s.people)
const bank=s=>(s.cfg.bank===2?cards:legacy)[s.cfg.unit]
const card=s=>bank(s)[s.idx]
const valid=(s,i)=>i===0||(s.cfg.bank===2&&i===1)
export const manual=s=>s.cfg.manual===true
export const waits=s=>manual(s)||(s.phase==='feedback'&&!s.cfg.auto)
export const due=(s,t)=>steps.includes(s.phase)&&!s.paused&&!waits(s)&&elapsed(s,t)>=s.limit+(active(s)?700:0)
const home=s=>s.teams[s.home]
export function enter(s,id,m,t){
 const k=idFor(id),alias=String(m.name||'').trim().replace(/[<>\x00-\x1f]/g,'').slice(0,22)
 if(s.people[k])return
 if(s.phase==='end')return 'Partida encerrada. Peça um novo código.'
 if(s.locked||s.phase!=='lobby')return 'Entrada fechada. Consulte o professor.'
 if(all(s).length>=s.cfg.seats)return 'Sala lotada. Consulte o professor.'
 const icon=m.icon
 if(!Number.isInteger(icon)||!icons[icon])return 'Escolha uma figurinha.'
 if(all(s).length<icons.length&&all(s).some(p=>p.icon===icon))return 'Figurinha ocupada. Escolha outra.'
 const name=icons[icon]+' '+alias
 if((alias.match(/[\p{L}\p{N}]/gu)||[]).length<2)return 'Escreva um apelido com pelo menos 2 letras.'
 if(all(s).some(p=>p.name.toLowerCase()===name.toLowerCase()))return 'Escolha outro apelido.'
 s.people[k]={k,name,icon,last:t,team:-1,history:[]}
}
function set(s,phase,t){
 s.intervals=[];s.opened=t;s.phase=phase;s.seq++;s.start=t;s.limit=1000*(s.cfg.time[steps.indexOf(phase)]||0);s.paused=false
 for(const p of all(s)){delete p.pick;delete p.rejected}
}
function begin(s,t){
 s.penalty=null;s.home=s.order[s.round];s.options=shuffle(s,s.pool).slice(0,3)
 s.idx=null;s.chosen=null;s.fallback=false;s.predictions={};s.suggestions={}
 set(s,'theme',t)
}
function elect(s){
 // Guardar o voto só no estado do participante, antes de limpar as escolhas da fase.
 for(const p of all(s))p.electionVote=s.people[p.pick]?.name??null
 for(const team of s.teams){
  let votes=team.ids.map(k=>s.people[k].pick).filter(v=>v!=null)
  team.lottery=votes.length<=team.ids.length/2
  const count=k=>votes.filter(v=>v===k).length
  team.ids=shuffle(s,team.ids)
  if(!team.lottery)team.ids.sort((x,y)=>count(y)-count(x))
  team.lottery ||= count(team.ids[0])===count(team.ids[1])
 }
}
export function choices(s,p){
 if(!p||p.out||p.team<0||s.paused)return []
 const phase=s.phase,team=s.teams[p.team]
 if(phase==='election')return team.ids.filter(k=>k!==p.k).map(k=>[k,s.people[k].name])
 if(p.team!==s.home)return phase==='vote'?[[1,'Gol · Verdade'],[0,'Bola Fora · Blefe']]:[]
 if(phase==='theme'&&team.ids[0]===p.k)return s.options.map(i=>[i,bank(s)[i].t])
 if(['read','prepare'].includes(phase))return s.perm.map((i,j)=>[j,card(s).a[i]])
 return []
}
// O voto pode ser lido depois de uma pausa. Conferir o intervalo em que
// chegou ao servidor, preservando a duração e o modo daquela etapa.
function inVotingWindow(s,t){
 if(!Number.isFinite(t))return false
 if(!s.paused&&t>=(s.opened??s.start))return manual(s)||left(s,t)>=0
 return !!s.intervals?.some(i=>t>=i.from&&t<=i.to&&(i.manual||t-i.origin<=i.limit))
}
export function answer(s,id,m,t){
 const p=s.people[idFor(id)]
 if(!p||s.seq!==m.seq||p.pick!=null||!inVotingWindow(s,t))return false
 if(!choices(s.paused?{...s,paused:false}:s,p).some(([v])=>v===m.key))return false
 p.pick=m.key;return true
}
// Sempre recalcular a partir dos vereditos, inclusive ao trocar ou retirar o cartão.
function scoreRound(r,penalty){
 const earned=r.verdict.filter(v=>v!=null&&v!==r.goal).length
 const bonus=penalty?.points||0
 r.penalty=penalty?{...penalty,cancelled:earned,bonus}:null
 r.delta=r.verdict.map((v,i)=>i===r.home?(penalty?-bonus:earned):Number(v===r.goal)+bonus)
}
function review(s,t){
 const goal=Number(valid(s,s.chosen)),c=card(s)
 let yes=0,no=0
 const verdict=s.teams.map((team,i)=>{
  if(i===s.home)return null
  const votes=team.ids.map(k=>s.people[k].pick).filter(v=>v!=null)
  const y=votes.filter(Boolean).length
  yes+=y;no+=votes.length-y
  if(votes.length<=team.ids.length/2)return null
  const v=y*2===votes.length?votes[0]:Number(y*2>votes.length)
  return v
 })
 const r={eligible:all(s).filter(p=>!p.out&&p.team!==s.home).length,home:s.home,idx:s.idx,topic:c.t,path:c.path||'',q:c.q,phrase:c.a[s.chosen],correct:goal?c.a[s.chosen]:c.a[0],truths:c.a.filter((_,i)=>valid(s,i)),why:c.why,goal,yes,no,verdict}
 scoreRound(r,s.penalty)
 s.log.push(r)
 for(const p of all(s)){
  const host=p.team===s.home
  p.history.push({host,answer:host?c.a[s.perm[s.predictions[p.k]]]??null:p.pick??null,aim:host?c.a[s.perm[s.suggestions[p.k]]]||null:null,hit:host?valid(s,s.perm[s.predictions[p.k]]):p.pick===goal})
 }
 set(s,'feedback',t)
}
export const reasons=['Inverteu a missão','Alterou a afirmação','Revelou o gabarito','Reincidência no lance']
export const signal=(last,now)=>!last?'Aguardando sinal':now-last>90000?'Sem sinal':'Conectado'
export function control(s,cmd,t,arg){
 const f=s.phase
 if(f==='end'){
  const p=s.people[arg]
  if(!['accept','retry'].includes(cmd)||p?.exit?.length!==3)return false
  p.review=cmd==='accept'?'Raciocínio demonstrado':'Rever mecanismo e evidência'
  if(cmd==='retry')p.previous=p.exit.pop()
  return true
 }
 if(cmd==='lock'&&f==='lobby'){s.locked=!s.locked;return true}
 if(cmd==='reset'&&f==='formation'){s.teams=[];for(const p of all(s))p.team=-1;set(s,'lobby',t);return true}
 if(cmd==='next'&&f==='formation'){set(s,'election',t);return true}
 if(cmd==='exchange'&&f==='formation'){
  const a=s.people[arg?.a],b=s.people[arg?.b]
  if(!a||!b||a.team===b.team)return false
  const x=s.teams[a.team].ids,y=s.teams[b.team].ids
  x[x.indexOf(a.k)]=b.k;y[y.indexOf(b.k)]=a.k
  const tmp=a.team;a.team=b.team;b.team=tmp
  return true
 }
 if(cmd==='out'&&f==='lobby'){delete s.people[arg];return true}
 if((cmd==='out'||cmd==='restore')&&steps.includes(f)){
  const p=s.people[arg],ids=s.teams[p?.team]?.ids
  if(!ids)return false
  if(cmd==='restore'){
   if(!p.out)return false
   delete p.out;ids.push(arg)
  }else{
   if(p.out||ids.length<=1||!ids.includes(arg))return false
   ids.splice(ids.indexOf(arg),1);p.out=true;delete p.pick
   if(f==='election')for(const k of ids)if(s.people[k].pick===arg)delete s.people[k].pick
  }
  s.seq++
  return true
 }
 if(cmd==='draw'&&f==='lobby'){
  const n=s.cfg.n
  if(all(s).length<2*n)return false
  s.teams=teamNames[s.cfg.unit].slice(0,n).map(name=>({name,ids:[]}))
  shuffle(s,Object.keys(s.people)).forEach((k,i)=>{s.people[k].team=i%n;s.teams[i%n].ids.push(k)})
  s.order=shuffle(s,s.teams.map((_,i)=>i));set(s,'formation',t);return true
 }
 if(f==='lobby')return false
 if(cmd==='penalty'){
  if(!['act','vote','feedback'].includes(f)||arg?.round!==s.round||![0,1,2].includes(arg.points)||!reasons.includes(arg.reason))return false
  const pen=arg.points?{points:arg.points,reason:arg.reason}:null
  if(f==='feedback'){
   const r=s.log.at(-1)
   scoreRound(r,pen)
  }
  s.penalty=pen
  return true
 }
 if(cmd==='pause'){
  if(s.paused){s.start+=t-s.stop;s.opened=t}
  else {
   if(active(s))(s.intervals??=[]).push({from:s.opened??s.start,to:t,origin:s.start,limit:s.limit,manual:manual(s)})
   s.stop=t
  }
  s.paused=!s.paused;return true
 }
 if(cmd==='time'){
  if(s.phase==='act'&&arg<0&&s.limit<=30000)return false
  s.limit=Math.max(s.phase==='act'?30000:1000,Math.max(elapsed(s,t),s.limit)+arg*1000);return true
 }
 if(cmd==='mode'){
  if(!['manual','timed','guided'].includes(arg))return false
  const before=waits(s)
  s.cfg.manual=arg==='manual';s.cfg.auto=arg==='timed'
  if(before&&!waits(s))s.limit=elapsed(s,t)+1000*s.cfg.time[steps.indexOf(f)]
  return true
 }
 if(cmd==='swap'&&home(s)&&['theme','read','prepare'].includes(f)){
  const a=home(s).ids;a.push(a.shift());s.limit+=10000;return true
 }
 if(cmd==='end'){set(s,'end',t);return true}
 if(cmd==='redo'&&f==='feedback'&&s.pool.length>=s.cfg.n-s.round+2){
  s.log.pop();for(const p of all(s))p.history.pop()
  begin(s,t);return true
 }
 if(s.paused||cmd!=='next')return false
 const cap=home(s)&&s.people[home(s).ids[0]]
 switch(f){
  case 'election':elect(s);begin(s,t);break
  case 'theme':
   s.idx=cap.pick??s.options[0];s.pool=s.pool.filter(i=>i!==s.idx)
   s.perm=shuffle(s,card(s).a.map((_,i)=>i));set(s,'read',t);break
  case 'read':
   for(const k of home(s).ids)if(s.people[k].pick!=null)s.predictions[k]=s.people[k].pick
   set(s,'prepare',t);break
  case 'prepare':{
   for(const k of home(s).ids)if(s.people[k].pick!=null)s.suggestions[k]=s.people[k].pick
   const j=cap.pick??s.people[home(s).ids[1]]?.pick
   const wantTruth=random(s)<.5
   s.chosen=s.perm[j]??s.perm.find(i=>valid(s,i)===wantTruth)
   s.fallback=cap.pick==null
   set(s,'act',t);if(j==null)s.limit+=5000;break
  }
  case 'act':set(s,'vote',t);break
  case 'vote':review(s,t);break
  case 'feedback':if(++s.round===s.cfg.n)set(s,'end',t);else begin(s,t);break
  default:return false
 }
 return true
}
export function project(s){
 const {phase,seq,start,limit,paused=false,stop=0,round,log,cfg,teams}=s
 return {locked:!!s.locked,phase,seq,start:start||0,limit:limit||0,paused,stop,round,log,cfg,home:s.home??null,
  teams:teams.map(({name,ids,lottery},i)=>({name,lottery:!!lottery,names:ids.map(k=>s.people[k].name),score:log.reduce((v,r)=>v+r.delta[i],0),away:log.filter(r=>i!==r.home&&r.verdict[i]===r.goal).length})),
  taken:phase==='lobby'?all(s).map(p=>p.icon):[],count:all(s).filter(p=>!p.out).length,done:all(s).filter(p=>p.pick!=null).length,
  topic:card(s)?.t||'',q:card(s)?.q||'',phrase:phase==='vote'&&s.chosen!=null?card(s).a[s.chosen]:'',fallback:false}
}
export function personal(s,p){
 if(!p||p.out)return {out:true,reserved:!!p?.out}
 const {name,team,history}=p
 const opts=choices(s,p)
 const attacking=team===s.home
 const mission=attacking&&s.phase==='act'?{phrase:card(s).a[s.chosen],truth:valid(s,s.chosen),fallback:s.fallback}:null
 const marks=attacking&&s.phase==='prepare'?s.perm.map(i=>valid(s,i)):[]
 return {mission,marks,name,team,history,electionVote:p.electionVote,review:p.review||'',exit:p.exit||[],seq:s.seq,opts,pick:p.pick??null,selected:opts.find(([v])=>v===p.pick)?.[1]||'',
  suggestions:s.phase==='prepare'&&team===s.home?opts.map(([j])=>home(s).ids.filter(k=>s.people[k].pick===j).length):[]}
}
export function challenge(unit,k,stage){
 const n=[...k].reduce((a,b)=>a+b.charCodeAt(0),0)%5
 if(unit===2){
  const f=60+10*n,x=f*2,a=v=>String(v).replace('.',',')
  if(!stage)return ['Neste modelo simples, cada unidade motora ativa acrescenta 2 N de força. Ao pegar uma caixa, o músculo passa de '+f+' para '+(f+20)+' unidades ativas, com a mesma frequência de impulsos. Como muda a força?',
  'A força sobe de '+x+' para '+(f+20)*2+' N. Cada unidade continua com a mesma força, mas há mais unidades puxando ao mesmo tempo.']
  const w=[1.4,1.8,1.6,1.9,1.5][n],z=Math.round((f+20)*w*10)/10
  return ['Na última série, o músculo cansado passa de '+f+' para '+(f+20)+' unidades ativas, mas cada uma cai de 2 para '+a(w)+' N. A previsão anterior ainda vale? Que comparação isolaria o efeito do comprimento do sarcômero, mantendo as mesmas unidades e a mesma frequência?',
  'A força '+(z>x?'sobe':z<x?'cai':'continua em')+(z===x?' '+x:' de '+x+' para '+a(z))+' N. O número de unidades sozinho não revela a força. Compare dois comprimentos com a mesma ativação. Perto do comprimento ideal, a actina e a miosina formam mais pontes. O cálculo sozinho não identifica a causa da mudança.']
 }
 if(unit===4){
  const f=90+5*n,v=60+5*n
  if(!stage)return ['Durante o pedal, a frequência aumenta de '+f+' para '+(f+20)+' bpm e o volume sistólico permanece em '+v+' mL. Como muda o débito cardíaco?',
  'O débito sobe de '+f*v/1000+' para '+(f+20)*v/1000+' L/min. Cada batimento ejeta o mesmo volume, mas há mais ejeções por minuto.']
  const v2=[60,70,65,80,55][n],x=f*80/1000,y=(f+20)*v2/1000
  return ['Na segunda série, o pulso sobe de '+f+' para '+(f+20)+' bpm e a ejeção passa de 80 para '+v2+' mL por batimento. A previsão anterior ainda vale? Que comparação isolaria o efeito do enchimento ventricular mantendo a frequência, a contratilidade e a pós-carga constantes?',
  'O débito '+(x>y?'cai':'sobe')+' de '+x+' para '+y+' L/min. O pulso isolado não revela a ejeção. Compare dois volumes diastólicos finais nas mesmas condições. Na faixa fisiológica, mais enchimento favorece a ejeção pelo mecanismo de Frank-Starling. O cálculo sozinho não identifica a causa da mudança.']
 }
 const b=10+n
 if(!stage)return ['No aquecimento, a frequência respiratória passa de '+b+' para '+2*b+' ciclos/min, com 500 mL por ciclo e 150 mL de espaço morto. Como muda a ventilação alveolar?',
 'Sobe de '+b*350/1000+' para '+b*700/1000+' L/min. Cada ciclo renova 350 mL na região de troca, agora com o dobro de ciclos.']
 const v2=[250,350,325,300,400][n],x=b*350/1000,y=2*b*(v2-150)/1000
 return ['Na corrida, compare '+b+' ciclos/min de 500 mL com '+2*b+' de '+v2+' mL. Mantenha o espaço morto em 150 mL. Como muda a ventilação alveolar? Que comparação isolaria o efeito de aumentar o espaço morto com frequência e volume corrente fixos?',
 'A ventilação alveolar '+(x===y?'permanece em '+x:'passa de '+x+' para '+y)+' L/min. As vias condutoras não realizam hematose. Compare 150 e 200 mL de espaço morto no mesmo padrão respiratório. A cada ciclo, 50 mL a menos de ar novo alcançariam a região de troca.']
}
export function exitAnswer(s,id,m){
 const p=s.people[idFor(id)]
 if(!p||p.out||s.phase!=='end'||!s.log.length)return false
 const i=p.exit?.length||0
 if(i!==m.stage||i>=3||!Array.isArray(m.words)||m.words.length!==[3,4,1][i]||!m.words.every(x=>typeof x==='string'&&x.trim().length>=4&&x.length<=400))return false
 const words=m.words.map(w=>w.trim().toLowerCase())
 if(words.some(w=>!/[a-zà-ú]/i.test(w)))return false
 if(new Set(words).size!==words.length)return false
 ;(p.exit??=[]).push(m.words)
 if(p.review)p.review='Reenviado para análise'
 return true
}

import { QUESTIONS } from './questions.js'

// Adaptador imutável do motor 1.0: mantém o comportamento das salas já gravadas.
const Legacy = (() => {

const VERSION = '1.0.0'
const icons = ['🦊', '🐨', '🦉', '🐙', '🦁', '🐼', '🐝', '🐯', '🐱', '🐰', '🐻', '🐧', '🦋', '🐢', '🐬', '🦈', '🦅', '🐘', '🦒', '🐵', '🦄', '🐞', '🦜', '🐳', '🔬', '🧬', '🦴', '💪', '⚡', '🧠', '🫀', '🫁', '🧪', '🚀', '🌟', '🔥', '🏆', '⚽', '🏀', '🍀']
const labels = ['Raposa', 'Coala', 'Coruja', 'Polvo', 'Leão', 'Panda', 'Abelha', 'Tigre', 'Gato', 'Coelho', 'Urso', 'Pinguim', 'Borboleta', 'Tartaruga', 'Golfinho', 'Tubarão', 'Águia', 'Elefante', 'Girafa', 'Macaco', 'Unicórnio', 'Joaninha', 'Papagaio', 'Baleia', 'Microscópio', 'DNA', 'Osso', 'Braço', 'Raio', 'Cérebro', 'Coração', 'Pulmões', 'Tubo de ensaio', 'Foguete', 'Estrela', 'Fogo', 'Troféu', 'Bola de futebol', 'Bola de basquete', 'Trevo']
const teamNames = ['Actina','Miosina','Cálcio','ATP','Troponina','Sarcômero','Linha Z','Linha M']
const teamIcons = ['⚡','💪','🔬','🔋','🧬','🧩','🔷','🔶']
const teamColors = ['#67e8f9','#fbbf24','#c4b5fd','#86efac','#fda4af','#93c5fd','#fdba74','#d8b4fe']
const norm = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5)
const clean = s => String(s ?? '').normalize('NFC').replace(/[\x00-\x1f\x7f<>‌​‍‎‏‪-‮⁦-⁩]/gu,'').trim().replace(/\s+/g,' ').slice(0,18)
const okName = s => typeof s === 'string' && (clean(s).match(/[\p{L}\p{N}]/gu) || []).length >= 2
const UNIQUE = 40
const idFor = uid => 'u_' + uid
const roster = s => Object.values(s.people || {})
const clamp = (n,min,max,fallback) => Number.isFinite(Number(n)) ? Math.max(min,Math.min(max,Number(n))) : fallback
const nextRand = n => (Math.imul(n,1664525) + 1013904223) >>> 0
function shuffled(values,seed) {
  const a = [...values]; let x = seed >>> 0
  for (let i=a.length-1;i>0;i--) { x=nextRand(x); const j=x%(i+1); [a[i],a[j]]=[a[j],a[i]] }
  return a
}
function hash(text,seed=2166136261) {
  let x=seed>>>0
  for (const c of String(text)) x=Math.imul(x^c.charCodeAt(0),16777619)>>>0
  return x
}
const kinds = ['recognize','predict','apply','analyze']
function plan(minutes=15,seats=35) {
  const short=minutes<=12
  const teams=seats>=16?8:4, questions=short?2:3, sec=short?20:minutes>=20?40:30, review=short?10:15
  const stages=Math.log2(teams)
  const seconds=120+stages*(questions*(sec+review)+60)+120
  return {teams,questions,sec,review,estimatedMinutes:Math.round(seconds/6)/10,
    assumptions:`Estimativa: 2 min de entrada, ${review} s de devolutiva, até 1 min adicional por etapa e 2 min de fechamento. Pausas, comentários e desempates por reação podem ampliar a duração.`}
}
function fresh(input={},seed=1) {
  const cfg={seats:Math.round(clamp(input.seats,4,64,35)),teams:input.teams===4?4:8,
    questions:input.questions===2?2:3,sec:Math.round(clamp(input.sec,15,90,30)),
    review:Math.round(clamp(input.review,8,60,15)),auto:input.auto===true,
    tie:input.tie==='reaction'?'reaction':'knowledge',
    stimulus:['visual','audio','both'].includes(input.stimulus)?input.stimulus:'both',
    minutes:Math.round(clamp(input.minutes,10,25,15)),reactionSeconds:40}
  const stableSeed=seed>>>0, pools=kinds.map((k,i)=>shuffled(QUESTIONS.map((q,n)=>q.kind===k?n:-1).filter(n=>n>=0),hash(k,stableSeed+i)))
  const ordered=[]
  for(let pos=0;pools.some(p=>p.length);pos++) {
    const pool=pools[pos%pools.length]
    if(pool.length)ordered.push(pool.shift())
  }
  const mainCount=Math.log2(cfg.teams)*cfg.questions
  if(ordered.length<mainCount+Math.log2(cfg.teams))throw Error('Banco insuficiente para perguntas e desempates sem repetição.')
  const teams=teamNames.slice(0,cfg.teams).map((name,i)=>({id:'t'+i,name,icon:teamIcons[i],color:teamColors[i],members:[]}))
  return {version:VERSION,cfg,seed:stableSeed,people:{},teams,mainOrder:ordered.slice(0,mainCount),tieOrder:ordered.slice(mainCount),
    phase:'lobby',stage:0,q:-1,current:null,seq:0,rev:0,open:true,draw:0,assigned:false,
    paused:false,began:0,spent:0,limit:0,periods:[],reason:'',done:[],questions:[],groups:[],matches:[],stages:[],placements:{},reactionKey:null,startedAt:null}
}
function syncTeams(s) {
  for(const t of s.teams)t.members=Object.entries(s.people).filter(([,p])=>!p.out&&p.team===t.id).map(([id])=>id)
}
function enter(s,uid,msg={},now=0) {
  const key=idFor(uid), old=s.people[key]
  if(s.phase==='end')return old?.eligible?'':'A partida terminou. Consulte seu resultado ou peça o código da próxima sala.'
  if(old) {
    if(s.phase!=='lobby'&&!old.eligible)return 'A partida começou sem esta inscrição. Peça ao professor o código da próxima sala.'
    if(old.out)return 'O professor retirou você da sessão. Peça a ele para liberar sua volta.'
    old.last=now;return ''
  }
  if(!s.open||s.phase!=='lobby')return 'Sala fechada para novas entradas. Quem já entrou pode voltar.'
  if(roster(s).filter(p=>!p.out).length>=s.cfg.seats)return 'Sala lotada. Peça ao professor para conferir as vagas.'
  if(!okName(msg.name)||!Number.isInteger(msg.icon)||!icons[msg.icon])return 'Informe um nome com pelo menos 2 letras e escolha uma figurinha.'
  const name=clean(msg.name)
  if(roster(s).filter(p=>!p.out).length<UNIQUE&&roster(s).some(p=>!p.out&&p.icon===msg.icon))return 'Essa figurinha já foi escolhida. Escolha outra.'
  if(roster(s).some(p=>!p.out&&p.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')&&p.icon===msg.icon))return 'Esse apelido com essa figurinha já está em uso. Troque um dos dois.'
  s.people[key]={name,icon:msg.icon,lane:roster(s).length,team:null,out:false,last:now,since:now,eligible:false,log:{},reaction:{}}
  s.assigned=false
  return ''
}
const active = s => s.phase==='question'||s.phase==='reaction'
const elapsed = (s,t) => s.spent+(s.paused?0:Math.max(0,t-s.began))
const left = (s,t) => Math.max(0,s.limit-elapsed(s,t))
function elapsedAt(s,at) {
  // O instante é atribuído pelo servidor ao pedido. Um listener atrasado pode
  // entregar, após a pausa, um pedido que entrou durante um intervalo válido.
  let spent=0
  for(const period of s.periods||[]) {
    if(at>=period.start&&(period.end===null||at<=period.end))return spent+at-period.start
    if(period.end!==null)spent+=Math.max(0,period.end-period.start)
  }
  return null
}
function phase(s,name,now,seconds=0) {
  s.phase=name;s.began=now;s.paused=false;s.spent=0;s.limit=seconds*1000;s.periods=[{start:now,end:null}];s.seq++
}
function questionRecord(s,key=s.current?.key) { return s.questions?.find(r=>r.key===key) }
function fullQuestion(s,key=s.current?.key) {
  const r=questionRecord(s,key)
  if(!r)return null
  const b=QUESTIONS[r.index], order=shuffled([0,1,2,3],hash(b.id,s.seed))
  return {...b,key:r.key,stage:r.stage,tie:r.tie,number:r.number,options:order.map(i=>b.options[i]),
    correct:order.indexOf(b.correct),distractors:order.map(i=>b.distractors?.[i]??''),sourceIds:b.sourceIds||[]}
}
function question(s,key=s.current?.key) {
  // A projeção tem uma cópia já filtrada, nunca necessita do estado privado.
  if(!s.questions)return s.question??null
  const q=fullQuestion(s,key)
  if(!q)return null
  if(s.done.includes(key))return q
  const {correct,explanation,distractors,...publicQuestion}=q
  return publicQuestion
}
function canStart(s) {
  if(s.phase!=='lobby')return 'A partida já começou.'
  const people=roster(s).filter(p=>!p.out)
  if(people.length<s.cfg.teams)return `São necessários pelo menos ${s.cfg.teams} participantes para ${s.cfg.teams} equipes.`
  if(!s.assigned||people.some(p=>!p.team))return 'Sorteie as equipes e confira a formação antes de iniciar.'
  const sizes=s.teams.map(t=>people.filter(p=>p.team===t.id).length)
  if(sizes.some(n=>!n)||Math.max(...sizes)-Math.min(...sizes)>1)return 'Ajuste as equipes: todas precisam ter participantes e a diferença máxima é de uma pessoa.'
  return ''
}
function setMatches(s) {
  s.matches=[]
  s.groups.forEach((g,gi)=>{
    for(let i=0;i<g.ids.length;i+=2)s.matches.push({id:`s${s.stage}g${gi}m${i/2}`,group:gi,a:g.ids[i],b:g.ids[i+1],from:g.from,to:g.to,
      status:'playing',winner:null,loser:null,reason:'',scoreA:null,scoreB:null,tieA:null,tieB:null,reactionA:null,reactionB:null,draw:null})
  })
}
function openQuestion(s,now,tie=false) {
  const index=tie?s.tieOrder[s.stage]:s.mainOrder[s.stage*s.cfg.questions+s.q]
  const item={key:`s${s.stage}${tie?'t':'q'+s.q}`,index,stage:s.stage,tie,number:s.q+1}
  s.current=item;s.questions.push(item)
  phase(s,'question',now,s.cfg.sec)
}
function closeQuestion(s) { if(s.current&&!s.done.includes(s.current.key))s.done.push(s.current.key) }
const eligible = s => roster(s).filter(p=>p.eligible)
function teamScore(s,team,keys=s.done) {
  const people=eligible(s).filter(p=>p.team===team)
  let correct=0,answered=0
  for(const key of keys){ const q=fullQuestion(s,key);if(!q)continue;for(const p of people){const a=p.log[key];if(a){answered++;if(a.pick===q.correct)correct++}} }
  const opportunities=people.length*keys.length
  return {correct,answered,missing:opportunities-answered,eligible:people.length,questions:keys.length,opportunities,ratio:opportunities?correct/opportunities:0}
}
function compare(a,b) { return a.correct*b.opportunities-b.correct*a.opportunities }
function resolve(m,sign,reason) {
  m.winner=sign>0?m.a:m.b;m.loser=sign>0?m.b:m.a;m.status='done';m.reason=reason
}
function stageKeys(s,tie=false) { return s.questions.filter(q=>q.stage===s.stage&&q.tie===tie&&s.done.includes(q.key)).map(q=>q.key) }
function judgeMain(s) {
  const keys=stageKeys(s)
  for(const m of s.matches){m.scoreA=teamScore(s,m.a,keys);m.scoreB=teamScore(s,m.b,keys);const d=compare(m.scoreA,m.scoreB);if(d)resolve(m,d,'Proporção de acertos da etapa');else m.status='tied'}
}
function judgeExtra(s) {
  const keys=stageKeys(s,true)
  for(const m of s.matches.filter(m=>m.status==='tied')){
    m.tieA=teamScore(s,m.a,keys);m.tieB=teamScore(s,m.b,keys)
    const d=compare(m.tieA,m.tieB)
    if(d)resolve(m,d,'Questão conceitual de desempate')
  }
}
function lottery(s,m,reason) {
  // Semente de sala + confronto: sorteio reprodutível, sem depender da ordem dos envios.
  const value=hash(m.id+':desempate',s.seed)
  m.draw={seed:s.seed,value,side:value%2===0?'a':'b'}
  resolve(m,value%2===0?1:-1,reason+' · sorteio registrado')
}
function reactionScore(s,team) {
  const people=eligible(s).filter(p=>p.team===team),rows=people.map(p=>p.reaction[s.reactionKey])
  const valid=rows.filter(r=>Number.isFinite(r?.median))
  return {ready:valid.length,eligible:people.length,complete:people.length>0&&valid.length===people.length,
    mean:valid.length?valid.reduce((sum,r)=>sum+r.median,0)/valid.length:null}
}
function judgeReaction(s) {
  for(const m of s.matches.filter(m=>m.status==='tied')){
    m.reactionA=reactionScore(s,m.a);m.reactionB=reactionScore(s,m.b)
    if(m.reactionA.complete&&m.reactionB.complete&&m.reactionA.mean!==m.reactionB.mean)
      resolve(m,m.reactionB.mean-m.reactionA.mean,'Reação recreativa: menor média das medianas pessoais')
    else lottery(s,m,m.reactionA.complete&&m.reactionB.complete?'Empate persistente':'Reação sem cobertura completa dos dois times')
  }
}
function finishStage(s,now) {
  s.stages.push({stage:s.stage,label:stageLabel(s),matches:structuredClone(s.matches)})
  const groups=[]
  for(let gi=0;gi<s.groups.length;gi++){
    const g=s.groups[gi],ms=s.matches.filter(m=>m.group===gi),mid=(g.from+g.to-1)/2
    if(g.ids.length===2){s.placements[ms[0].winner]=g.from;s.placements[ms[0].loser]=g.to}
    else groups.push({ids:ms.map(m=>m.winner),from:g.from,to:mid},{ids:ms.map(m=>m.loser),from:mid+1,to:g.to})
  }
  s.groups=groups
  if(s.stage+1===Math.log2(s.cfg.teams)){s.reason='Campeonato concluído';phase(s,'end',now);s.open=false}
  else phase(s,'stage',now)
}
function resolveStage(s,now) {
  if(!s.current.tie){
    judgeMain(s)
    if(s.matches.some(m=>m.status==='tied')){openQuestion(s,now,true);return}
  }else {
    judgeExtra(s)
    if(s.matches.some(m=>m.status==='tied')){
      if(s.cfg.tie==='reaction'){
        s.reactionKey=`s${s.stage}r`;phase(s,'reaction',now,s.cfg.reactionSeconds);return
      }
      for(const m of s.matches.filter(m=>m.status==='tied'))lottery(s,m,'Empate após a questão extra')
    }
  }
  finishStage(s,now)
}
function answer(s,uid,msg={},at=0) {
  const p=s.people[idFor(uid)]
  const used=Number.isFinite(at)?elapsedAt(s,at):null
  if(!p||p.out||!p.eligible||!active(s)||used===null||at<p.since||used>s.limit)return false
  if(msg.cmd==='reaction'){
    if(s.phase!=='reaction'||msg.key!==s.reactionKey||p.reaction[msg.key]||!Array.isArray(msg.attempts)||msg.attempts.length!==3)return false
    // Todos podem experimentar; só confrontos empatados usam esta métrica.
    const reasons=['antecipação','tempo esgotado','interrompido','sem sinal','inválido']
    const attempts=[]
    for(const a of msg.attempts){
      if(!a||typeof a!=='object')return false
      if(a.ms===null)attempts.push({ms:null,reason:reasons.includes(a.reason)?a.reason:'inválido'})
      else if(typeof a.ms==='number'&&Number.isFinite(a.ms)&&a.ms>=120&&a.ms<=2000)attempts.push({ms:Math.round(a.ms*10)/10})
      else return false
    }
    const values=attempts.filter(a=>a.ms!==null).map(a=>a.ms).sort((a,b)=>a-b)
    const median=values.length>=2?(values.length===2?(values[0]+values[1])/2:values[1]):null
    p.reaction[msg.key]={attempts,median,valid:values.length};p.last=Math.max(p.last,at);return true
  }
  if(s.phase!=='question'||msg.cmd!=='pick'||msg.key!==s.current.key||!Number.isInteger(msg.pick)||msg.pick<0||msg.pick>3||p.log[msg.key])return false
  p.log[msg.key]={pick:msg.pick,ms:Math.round(used)};p.last=Math.max(p.last,at);return true
}
function control(s,cmd,now=0,arg=null) {
  if(s.phase==='end'||!Number.isFinite(now))return false
  const lobby=s.phase==='lobby'
  if(cmd==='gate'&&lobby){s.open=!s.open;return true}
  if(cmd==='draw'&&lobby){
    const ids=Object.entries(s.people).filter(([,p])=>!p.out).map(([id])=>id)
    if(ids.length<s.cfg.teams)return false
    const order=shuffled(ids,hash('draw'+ ++s.draw,s.seed))
    order.forEach((id,i)=>s.people[id].team='t'+(i%s.cfg.teams));s.assigned=true;syncTeams(s);return true
  }
  if(cmd==='swap'&&lobby&&arg&&s.people[arg.id]&&!s.people[arg.id].out&&s.teams.some(t=>t.id===arg.team)){
    s.people[arg.id].team=arg.team;syncTeams(s);return true
  }
  if(cmd==='out'&&s.people[arg]&&!s.people[arg].out){
    s.people[arg].out=true
    if(lobby){s.assigned=false;syncTeams(s)}
    return true
  }
  if(cmd==='finish'){
    if(s.phase==='question')closeQuestion(s)
    s.reason=lobby?'Sala encerrada antes do início':'Encerrada pelo professor';s.open=false;phase(s,'end',now);return true
  }
  if(lobby){
    if(cmd!=='start'||canStart(s))return false
    for(const p of roster(s))p.eligible=!p.out
    syncTeams(s);s.groups=[{ids:s.teams.map(t=>t.id),from:1,to:s.cfg.teams}];setMatches(s)
    s.open=false;s.q=0;s.startedAt=now;openQuestion(s,now);return true
  }
  if(cmd==='pause'&&!s.paused){s.spent=elapsed(s,now);s.paused=true;if(s.periods.length)s.periods.at(-1).end=now;return true}
  if(cmd==='resume'&&s.paused){s.began=now;s.paused=false;s.periods.push({start:now,end:null});return true}
  if(cmd!=='next'||s.paused)return false
  if(s.phase==='question'){closeQuestion(s);phase(s,'feedback',now,s.cfg.review)}
  else if(s.phase==='feedback'){
    if(!s.current.tie&&s.q+1<s.cfg.questions){s.q++;openQuestion(s,now)}else resolveStage(s,now)
  }else if(s.phase==='reaction'){judgeReaction(s);finishStage(s,now)}
  else if(s.phase==='stage'){s.stage++;s.q=0;setMatches(s);openQuestion(s,now)}
  else return false
  return true
}
function stageLabel(s,stage=s.stage) {
  const total=Math.log2(s.cfg.teams)
  return stage===total-1?'Final e colocações':stage===total-2?'Semifinais e classificação':'Quartas e classificação'
}
function record(s,p,key) {
  const q=fullQuestion(s,key),a=p.log[key]
  if(!q||!s.done.includes(key))return null
  return {key,stage:q.stage,tie:q.tie,id:q.id,topic:q.topic,kind:q.kind,prompt:q.prompt,options:q.options,
    pick:a?.pick??null,choice:a?q.options[a.pick]:'Sem resposta',correct:q.correct,right:q.options[q.correct],
    hit:!!a&&a.pick===q.correct,missing:!a,ms:a?.ms??null,explanation:q.explanation,
    why:a?q.distractors[a.pick]:'Não houve resposta confirmada no prazo.',sourceIds:q.sourceIds}
}
function personal(s,p) {
  const records=p.eligible?s.done.map(key=>record(s,p,key)).filter(Boolean):[]
  const answered=records.filter(r=>!r.missing),hits=answered.filter(r=>r.hit).length
  return {hits,answered:answered.length,total:records.length,missing:records.length-answered.length,records,
    team:p.team,place:s.placements[p.team]??null}
}
function personView(s,p) {
  if(!p)return {out:true}
  return {...p,personal:personal(s,p)}
}
function stats(s) {
  const people=eligible(s)
  return s.done.map(key=>{
    const q=fullQuestion(s,key),answers=people.map(p=>p.log[key]).filter(Boolean),hits=answers.filter(a=>a.pick===q.correct).length
    return {key,stage:q.stage,tie:q.tie,id:q.id,topic:q.topic,prompt:q.prompt,options:q.options,correct:q.correct,right:q.options[q.correct],
      explanation:q.explanation,sourceIds:q.sourceIds,hits,n:answers.length,errors:answers.length-hits,missing:people.length-answers.length,total:people.length,
      distribution:q.options.map((_,i)=>answers.filter(a=>a.pick===i).length)}
  })
}
function rank(s) {
  return s.teams.map(t=>({id:t.id,name:t.name,icon:t.icon,color:t.color,place:s.placements[t.id]??null,
    ...teamScore(s,t.id,s.done.filter(key=>!questionRecord(s,key)?.tie))})).sort((a,b)=>(a.place??99)-(b.place??99)||a.id.localeCompare(b.id))
}
function project(s) {
  const {version,cfg,seed,phase,stage,q,seq,open,began,spent,limit,paused,done,reason,reactionKey,startedAt,assigned}=s
  const teams=s.teams.map(({id,name,icon,color,members})=>({id,name,icon,color,size:members.length}))
  const state={version,cfg,seed,phase,stage,q,seq,open,began,spent,limit,paused,done:[...done],reason,reactionKey,startedAt,assigned,
    current:s.current?{key:s.current.key,tie:s.current.tie,number:s.current.number,stage:s.current.stage}:null,
    question:question(s),teams,size:roster(s).filter(p=>!p.out).length,eligible:eligible(s).length,stageLabel:stageLabel(s),
    matches:structuredClone(s.matches),stages:structuredClone(s.stages),ranking:rank(s),stats:stats(s)}
  if(phase==='lobby')state.list=roster(s).filter(p=>!p.out).map(({name,icon,team})=>({name,icon,team}))
  if(phase==='reaction')state.reactionReady=s.teams.map(t=>({id:t.id,submitted:eligible(s).filter(p=>p.team===t.id&&p.reaction[reactionKey]).length,total:eligible(s).filter(p=>p.team===t.id).length}))
  return state
}
function csv(s) {
  const row=a=>a.map(v=>'"'+String(v??'').replace(/^[\s]*[=+\-@]/,"'$&").replaceAll('"','""')+'"').join(';')
  const lines=[row(['CHAVEAMENTO MUSCULAR',VERSION,'Semente',s.seed,'Motivo',s.reason]),'',
    row(['Etapa','Pergunta','Tipo','Acertos','Erros','Sem resposta','Respostas','Elegíveis'])]
  for(const a of stats(s))lines.push(row([a.stage+1,a.prompt,a.tie?'Desempate':'Base',a.hits,a.errors,a.missing,a.n,a.total]))
  lines.push('',row(['Equipe','Colocação confirmada','Acertos base','Oportunidades base','Proporção']))
  for(const t of rank(s))lines.push(row([t.name,t.place??'Não definida',t.correct,t.opportunities,t.opportunities?t.ratio:'']))
  lines.push('',row(['Participante','Equipe','Etapa','Pergunta','Escolha','Esperado','Acerto','Sem resposta','Tempo de resposta (ms)']))
  for(const p of eligible(s))for(const a of personal(s,p).records)lines.push(row(['P'+(p.lane+1),s.teams.find(t=>t.id===p.team)?.name,a.stage+1,a.prompt,a.choice,a.right,a.missing?'':Number(a.hit),a.missing?'Sim':'Não',a.ms??'']))
  lines.push('',row(['Etapa','Equipe A','Equipe B','Vencedora','Critério','Valor do sorteio']))
  for(const stage of s.stages)for(const m of stage.matches)lines.push(row([stage.stage+1,m.a,m.b,m.winner,m.reason,m.draw?.value??'']))
  return '\ufeff'+lines.join('\r\n')
}

return {UNIQUE,VERSION,icons,labels,teamNames,teamIcons,teamColors,norm,clean,okName,idFor,roster,plan,fresh,enter,active,elapsed,left,elapsedAt,question,canStart,teamScore,reactionScore,answer,control,stageLabel,record,personal,personView,stats,rank,project,csv,clamp,shuffled,hash,phase,fullQuestion,questionRecord,closeQuestion,eligible,compare,resolve,lottery}
})()

// Salas 1.0 continuam usando o algoritmo original abaixo do adaptador. O novo
// estado é explícito: formação por tamanho, convocações por questão e duas vidas.
export const VERSION = '1.2.0'
export const UNIQUE = Legacy.UNIQUE
export const icons = Legacy.icons
export const labels = Legacy.labels
export const teamNames = [...Legacy.teamNames,'Tropomiosina','Retículo','Sarcolema','Túbulo T','Acetilcolina','Receptor','Motoneurônio','Placa motora','Miofibrila','Filamento','Ponte cruzada','Citosol','Mitocôndria','Glicogênio','Fosfato','Sódio','Potássio','Cloreto','Frequência','Recrutamento','Unidade motora','Tensão','Comprimento','Movimento']
export const teamIcons = Legacy.teamIcons
export const teamColors = Legacy.teamColors
export const norm = Legacy.norm
export const clean = Legacy.clean
export const okName = Legacy.okName
export const idFor = Legacy.idFor
export const roster = Legacy.roster
export const active = Legacy.active
export const elapsed = Legacy.elapsed
export const elapsedAt = Legacy.elapsedAt
export const left = Legacy.left
export const isLegacy = s => s?.version === '1.0.0'
const {clamp,shuffled,hash,phase,fullQuestion,questionRecord,closeQuestion,eligible,compare,resolve,lottery} = Legacy

// O prazo global é absoluto: pausas suspendem somente o relógio da fase.
// A ausência destes campos mantém as salas 1.0/1.1 no comportamento original.
export const hasTimeLimit = s => Number.isFinite(s?.timeLimitMs)&&s.timeLimitMs>0
export function durationLeft(s,t) {
  if(!hasTimeLimit(s))return null
  if(!Number.isFinite(s.deadlineAt))return s.timeLimitMs
  const at=s.phase==='end'&&Number.isFinite(s.endedAt)?s.endedAt:t
  return Number.isFinite(at)?Math.max(0,Math.min(s.timeLimitMs,s.deadlineAt-at)):null
}
export const durationExpired = (s,t) => hasTimeLimit(s)&&Number.isFinite(s.deadlineAt)&&durationLeft(s,t)===0

export function formation(total,size=5) {
  const n=Number(total),target=Number(size)
  if(!Number.isInteger(n)||n<0||n>64)return {teams:0,sizes:[],warning:'',error:'A sala comporta até 64 participantes.'}
  if(!Number.isInteger(target)||target<2||target>15)return {teams:0,sizes:[],warning:'',error:'Escolha um tamanho de equipe entre 2 e 15.'}
  const teams=Math.ceil(n/target),sizes=teams?Array.from({length:teams},(_,i)=>Math.floor(n/teams)+(i<n%teams?1:0)):[]
  const warning=sizes.includes(1)?'A formação inclui equipe com apenas uma pessoa. Confira antes de iniciar.':''
  const error=teams<2?(n<2?'Aguarde mais participantes para formar pelo menos duas equipes.':'A formação gera somente uma equipe. Reduza o tamanho desejado ou aguarde mais participantes para formar pelo menos duas equipes.'):''
  return {teams,sizes,warning,error}
}

export function roundsFor(teams,format='repechage') {
  const n=Number(teams)
  if(!Number.isInteger(n)||n<2||n>32)return 0
  if(format==='placement')return Math.ceil(Math.log2(n))
  let upper=n,lower=0,rounds=0
  while(upper>1||lower>1){lower=Math.ceil(lower/2)+Math.floor(upper/2);upper=Math.ceil(upper/2);rounds++}
  return rounds+2 // grande final e, se necessário, final decisiva
}

export function plan(minutes=25,seats=35,input={}) {
  const teamSize=Math.round(clamp(input.teamSize,2,15,5)),format=input.format==='placement'?'placement':'repechage'
  const teams=formation(seats,teamSize).teams,questions=input.questions===3?3:2
  const sec=Math.round(clamp(input.sec,15,90,30)),review=Math.round(clamp(input.review,8,60,15))
  const roundCount=roundsFor(teams,format),seconds=roundCount*((questions+1)*(sec+review)+15+(input.tie==='reaction'?40:0))
  return {teamSize,format,teams,questions,sec,review,roundCount,bankNeeded:roundCount*(questions+1),estimatedMinutes:Math.round(seconds/6)/10,
    assumptions:`Estimativa orientativa após Iniciar: ${review} s de devolutiva por questão, uma questão extra e 15 s de transição por rodada${input.tie==='reaction'?', mais 40 s para reação':''}. Inclui o máximo de rodadas e a possibilidade de final decisiva. As escolhas são preservadas; o tempo máximo encerra a atividade. Pausas e comentários consomem esse mesmo limite.`}
}

function bankOrder(seed) {
  const kinds=['recognize','predict','apply','analyze']
  const pools=kinds.map((k,i)=>shuffled(QUESTIONS.map((q,n)=>q.kind===k?n:-1).filter(n=>n>=0),hash(k,seed+i))),order=[]
  for(let i=0;pools.some(p=>p.length);i++)if(pools[i%4].length)order.push(pools[i%4].shift())
  return order
}
function makeTeams(n) {
  return teamNames.slice(0,n).map((name,i)=>({id:'t'+i,name,icon:teamIcons[i%teamIcons.length],color:teamColors[i%teamColors.length],members:[],losses:0,eliminated:false,waits:0,lastWait:-1,lastOpponent:null,eliminatedAt:null}))
}
export function fresh(input={},seed=1) {
  // Ausência de teamSize com 4/8 equipes é a API original, não uma migração.
  if(input.teamSize==null&&(input.teams===4||input.teams===8))return Legacy.fresh(input,seed)
  const cfg={seats:Math.round(clamp(input.seats,2,64,35)),teamSize:Math.round(clamp(input.teamSize,2,15,5)),
    format:input.format==='placement'?'placement':'repechage',questions:input.questions===3?3:2,
    sec:Math.round(clamp(input.sec,15,90,30)),review:Math.round(clamp(input.review,8,60,15)),auto:input.auto===true,
    tie:input.tie==='reaction'?'reaction':'knowledge',stimulus:['visual','audio','both'].includes(input.stimulus)?input.stimulus:'both',
    minutes:Math.round(clamp(input.minutes,1,120,25)),reactionSeconds:40,display:['celular','telao','ambos'].includes(input.display)?input.display:'ambos'}
  cfg.teams=formation(cfg.seats,cfg.teamSize).teams
  const stableSeed=seed>>>0
  return {version:VERSION,cfg,seed:stableSeed,people:{},teams:makeTeams(cfg.teams),questionOrder:bankOrder(stableSeed),cursor:0,
    phase:'lobby',stage:0,q:-1,current:null,seq:0,rev:0,open:cfg.display!=='ambos',draw:0,assigned:false,
    paused:false,began:0,spent:0,limit:0,periods:[],reason:'',done:[],questions:[],groups:[],matches:[],stages:[],placements:{},
    reactionKey:null,startedAt:null,playingTeams:[],waitingTeams:[],roundCount:roundsFor(cfg.teams,cfg.format),roundKind:null,finalReset:false,champion:null,
    timeLimitMs:cfg.minutes*60000,deadlineAt:null,finishKind:null,endedAt:null}
}
function syncTeams(s) {
  for(const t of s.teams)t.members=Object.entries(s.people).filter(([,p])=>!p.out&&p.team===t.id).map(([id])=>id)
}
function invalidateFormation(s) {
  s.assigned=false
  for(const p of roster(s))p.team=null
  const n=formation(roster(s).filter(p=>!p.out).length,s.cfg.teamSize).teams
  s.cfg.teams=n;s.teams=makeTeams(n);s.roundCount=roundsFor(n,s.cfg.format)
}
export function enter(s,uid,msg={},now=0) {
  if(isLegacy(s))return Legacy.enter(s,uid,msg,now)
  const before=roster(s).filter(p=>!p.out).length,error=Legacy.enter(s,uid,msg,now)
  if(!error&&s.phase==='lobby'&&before!==roster(s).filter(p=>!p.out).length)invalidateFormation(s)
  return error
}
export function canStart(s) {
  if(isLegacy(s))return Legacy.canStart(s)
  if(s.phase!=='lobby')return 'A partida já começou.'
  const people=roster(s).filter(p=>!p.out),f=formation(people.length,s.cfg.teamSize)
  if(f.error)return f.error
  const needed=roundsFor(f.teams,s.cfg.format)*(s.cfg.questions+1)
  if(needed>QUESTIONS.length)return `Esta formação pode exigir ${needed} questões, mas o banco tem ${QUESTIONS.length} sem repetição. Escolha 2 questões por rodada ou aumente o tamanho das equipes e sorteie novamente.`
  if(!s.assigned||people.some(p=>!p.team)||s.teams.length!==f.teams)return 'Sorteie as equipes e confira a formação antes de iniciar.'
  const sizes=s.teams.map(t=>people.filter(p=>p.team===t.id).length)
  if(sizes.some(n=>!n)||Math.max(...sizes)-Math.min(...sizes)>1)return 'Ajuste as equipes: todas precisam ter participantes e a diferença máxima é de uma pessoa.'
  return ''
}

const liveMatches=s=>s.matches.filter(m=>m.b&&!m.bye)
const teamById=(s,id)=>s.teams.find(t=>t.id===id)
function pairHistory(s,a,b) {
  return s.stages.reduce((n,r)=>n+r.matches.filter(m=>m.b&&((m.a===a&&m.b===b)||(m.a===b&&m.b===a))).length,0)
}
function pairTeams(s,ids) {
  // Busca primeiro um emparelhamento sem revanche imediata. Em pools pequenos
  // em que ela é inevitável, minimiza repetições por trocas locais determinísticas.
  const recent=(a,b)=>teamById(s,a).lastOpponent===b||teamById(s,b).lastOpponent===a
  let visits=0
  function search(rest) {
    if(!rest.length)return []
    if(++visits>10000)return null
    const a=rest[0],choices=rest.slice(1).filter(b=>!recent(a,b)).sort((b,c)=>pairHistory(s,a,b)-pairHistory(s,a,c))
    for(const b of choices){const next=search(rest.filter(id=>id!==a&&id!==b));if(next)return [[a,b],...next]}
    return null
  }
  const cleanPairs=search(ids)
  if(cleanPairs)return cleanPairs
  const penalty=(a,b)=>(recent(a,b)?1000:0)+pairHistory(s,a,b)
  const pairs=[]
  for(let i=0;i<ids.length;i+=2)pairs.push([ids[i],ids[i+1]])
  let changed=true
  while(changed){
    changed=false
    for(let i=0;i<pairs.length;i++)for(let j=i+1;j<pairs.length;j++){
      const [a,b]=pairs[i],[c,d]=pairs[j],old=penalty(a,b)+penalty(c,d)
      const options=[[[a,c],[b,d]],[[a,d],[b,c]]]
      for(const option of options)if(option.reduce((v,[x,y])=>v+penalty(x,y),0)<old){pairs[i]=option[0];pairs[j]=option[1];changed=true;break}
    }
  }
  return pairs
}
function addPool(s,ids,label,group,range=null,advances=false) {
  let order=shuffled(ids,hash(`pool:${s.stage}:${group}`,s.seed))
  if(order.length%2){
    const waiting=[...order].sort((a,b)=>teamById(s,a).waits-teamById(s,b).waits||teamById(s,a).lastWait-teamById(s,b).lastWait)[0]
    order=order.filter(id=>id!==waiting)
    const t=teamById(s,waiting);t.waits++;t.lastWait=s.stage;s.waitingTeams.push(waiting)
    s.matches.push({id:`s${s.stage}g${group}bye`,group,a:waiting,b:null,label,from:range?.from??null,to:range?.to??null,
      status:'waiting',bye:true,awaiting:true,winner:advances?waiting:null,loser:null,
      reason:advances?'Avança à faixa superior sem confronto e sem pontos.':'Aguarda nesta rodada; continua na mesma faixa de derrotas, sem pontos.',
      scoreA:null,scoreB:null,tieA:null,tieB:null,reactionA:null,reactionB:null,draw:null})
  }
  pairTeams(s,order).forEach(([a,b],i)=>s.matches.push({id:`s${s.stage}g${group}m${i}`,group,a,b,label,from:range?.from??null,to:range?.to??null,
    status:'playing',winner:null,loser:null,reason:'',scoreA:null,scoreB:null,tieA:null,tieB:null,reactionA:null,reactionB:null,draw:null}))
}
function setMatches(s) {
  s.matches=[];s.waitingTeams=[]
  if(s.cfg.format==='placement'){
    s.roundKind='placement'
    s.groups.forEach((g,i)=>addPool(s,g.ids,g.from===1&&g.to===2?'Disputa do título':`Faixa ${g.from}º–${g.to}º`,i,g,true))
  }else{
    const upper=s.teams.filter(t=>!t.eliminated&&t.losses===0).map(t=>t.id),lower=s.teams.filter(t=>!t.eliminated&&t.losses===1).map(t=>t.id)
    if(s.finalReset){s.roundKind='reset';addPool(s,lower,'Final decisiva','reset')}
    else if(upper.length===1&&lower.length===1){s.roundKind='grand-final';addPool(s,[...upper,...lower],'Grande final','final')}
    else {
      s.roundKind='pools'
      if(upper.length)addPool(s,upper,'Invictas · nenhuma derrota','upper')
      if(lower.length)addPool(s,lower,'Repescagem · uma derrota','lower')
    }
  }
  s.playingTeams=liveMatches(s).flatMap(m=>[m.a,m.b])
}
function openQuestion(s,now,tie=false) {
  if(s.cursor>=s.questionOrder.length)throw Error('Banco esgotado. Não é possível repetir uma questão já revelada.')
  const activeTeams=liveMatches(s).filter(m=>!tie||m.status==='tied').flatMap(m=>[m.a,m.b])
  const item={key:`s${s.stage}${tie?'t':'q'+s.q}`,index:s.questionOrder[s.cursor++],stage:s.stage,tie,number:s.q+1,activeTeams}
  if(hasTimeLimit(s))Object.assign(item,{openedAt:now,closedAt:null,interrupted:false})
  s.current=item;s.questions.push(item);s.playingTeams=[...activeTeams]
  phase(s,'question',now,s.cfg.sec)
}
function closeCurrentQuestion(s,at,interrupted=false,closedBy='advance') {
  if(hasTimeLimit(s)&&s.current&&!s.done.includes(s.current.key)){
    const fields={closedAt:at,interrupted,closedBy}
    Object.assign(questionRecord(s,s.current.key),fields)
    // Após JSON/recarga, current e questions já não compartilham a referência.
    Object.assign(s.current,fields)
  }
  closeQuestion(s)
}
function hasOpportunity(s,team,key) {
  return questionRecord(s,key)?.activeTeams?.includes(team)===true
}
export function question(s,key=s.current?.key) {
  const q=Legacy.question(s,key)
  if(!q||isLegacy(s)||!s.questions)return q
  const item=questionRecord(s,key),result={...q,activeTeams:[...(item?.activeTeams||[])]}
  if(hasTimeLimit(s))Object.assign(result,{interrupted:item?.interrupted===true,openedAt:item?.openedAt??null,closedAt:item?.closedAt??null})
  return result
}
export function teamScore(s,team,keys=s.done) {
  if(isLegacy(s))return Legacy.teamScore(s,team,keys)
  const people=eligible(s).filter(p=>p.team===team),offered=keys.filter(key=>hasOpportunity(s,team,key))
  let correct=0,answered=0,interrupted=0
  for(const key of offered){const q=fullQuestion(s,key),cut=hasTimeLimit(s)&&questionRecord(s,key)?.interrupted;for(const p of people){const a=p.log[key];if(a){answered++;if(a.pick===q.correct)correct++}else if(cut)interrupted++}}
  const opportunities=people.length*offered.length-interrupted
  const result={correct,answered,missing:opportunities-answered,eligible:people.length,questions:offered.length,opportunities,ratio:opportunities?correct/opportunities:0}
  if(hasTimeLimit(s))Object.assign(result,{interrupted,convoked:people.length*offered.length})
  return result
}
const stageKeys=(s,tie=false)=>s.questions.filter(q=>q.stage===s.stage&&q.tie===tie&&s.done.includes(q.key)).map(q=>q.key)
function judgeMain(s) {
  const keys=stageKeys(s)
  for(const m of liveMatches(s)){m.scoreA=teamScore(s,m.a,keys);m.scoreB=teamScore(s,m.b,keys);const d=compare(m.scoreA,m.scoreB);if(d)resolve(m,d,'Proporção de acertos da rodada');else m.status='tied'}
}
function judgeExtra(s) {
  const keys=stageKeys(s,true)
  for(const m of liveMatches(s).filter(m=>m.status==='tied')){m.tieA=teamScore(s,m.a,keys);m.tieB=teamScore(s,m.b,keys);const d=compare(m.tieA,m.tieB);if(d)resolve(m,d,'Questão conceitual de desempate')}
}
export const reactionScore = (s,team) => Legacy.reactionScore(s,team)
function judgeReaction(s) {
  for(const m of liveMatches(s).filter(m=>m.status==='tied')){
    m.reactionA=reactionScore(s,m.a);m.reactionB=reactionScore(s,m.b)
    if(m.reactionA.complete&&m.reactionB.complete&&m.reactionA.mean!==m.reactionB.mean)resolve(m,m.reactionB.mean-m.reactionA.mean,'Reação recreativa: menor média das medianas pessoais')
    else lottery(s,m,m.reactionA.complete&&m.reactionB.complete?'Empate persistente':'Reação sem cobertura completa dos dois times')
  }
}
function finishStage(s,now) {
  const stage={stage:s.stage,label:stageLabel(s),kind:s.roundKind,matches:structuredClone(s.matches),waits:[...s.waitingTeams],playingTeams:liveMatches(s).flatMap(m=>[m.a,m.b]),eliminated:[]}
  for(const m of liveMatches(s)){teamById(s,m.a).lastOpponent=m.b;teamById(s,m.b).lastOpponent=m.a}
  let completed=false
  if(s.cfg.format==='placement'){
    const groups=[]
    const addGroup=(ids,from,to)=>{if(ids.length===1)s.placements[ids[0]]=from;else if(ids.length>1)groups.push({ids,from,to})}
    for(let i=0;i<s.groups.length;i++){
      const g=s.groups[i],ms=s.matches.filter(m=>m.group===i),winners=ms.map(m=>m.winner).filter(Boolean),losers=ms.filter(m=>m.b).map(m=>m.loser)
      const mid=g.from+winners.length-1
      addGroup(winners,g.from,mid);addGroup(losers,mid+1,g.to)
    }
    s.groups=groups;completed=!groups.length
  }else{
    for(const m of liveMatches(s)){const t=teamById(s,m.loser);t.losses++;if(t.losses===2){t.eliminated=true;t.eliminatedAt=s.stage;stage.eliminated.push(t.id)}}
    const alive=s.teams.filter(t=>!t.eliminated)
    for(const id of stage.eliminated)s.placements[id]=alive.length+1
    if(s.roundKind==='grand-final'&&alive.length===2)s.finalReset=true
    if(alive.length===1){s.placements[alive[0].id]=1;s.champion=alive[0].id;completed=true}
  }
  s.stages.push(stage);s.playingTeams=[]
  if(completed){s.champion=s.teams.find(t=>s.placements[t.id]===1)?.id??null;s.reason='Campeonato concluído';s.open=false;if(hasTimeLimit(s)){s.finishKind='complete';s.endedAt=now}phase(s,'end',now)}
  else phase(s,'stage',now)
}
function resolveStage(s,now) {
  if(!s.current.tie){judgeMain(s);if(liveMatches(s).some(m=>m.status==='tied')){openQuestion(s,now,true);return}}
  else {
    judgeExtra(s)
    if(liveMatches(s).some(m=>m.status==='tied')){
      if(s.cfg.tie==='reaction'){s.reactionKey=`s${s.stage}r`;s.playingTeams=liveMatches(s).filter(m=>m.status==='tied').flatMap(m=>[m.a,m.b]);phase(s,'reaction',now,s.cfg.reactionSeconds);return}
      for(const m of liveMatches(s).filter(m=>m.status==='tied'))lottery(s,m,'Empate após a questão extra')
    }
  }
  finishStage(s,now)
}

function settleCompletedRound(s,now) {
  // Só confirma uma rodada inteira com janelas de resposta já concluídas.
  // O limite não abre perguntas, não abre reação e não impõe sorteio de empate.
  const base=s.questions.filter(q=>q.stage===s.stage&&!q.tie)
  if(base.length!==s.cfg.questions||base.some(q=>!s.done.includes(q.key)||q.interrupted))return false
  judgeMain(s)
  const extra=s.questions.find(q=>q.stage===s.stage&&q.tie)
  if(extra&&s.done.includes(extra.key)&&!extra.interrupted)judgeExtra(s)
  if(s.phase==='reaction'&&elapsed(s,s.deadlineAt)>=s.limit){
    for(const m of liveMatches(s).filter(m=>m.status==='tied')){
      m.reactionA=reactionScore(s,m.a);m.reactionB=reactionScore(s,m.b)
      if(m.reactionA.complete&&m.reactionB.complete&&m.reactionA.mean!==m.reactionB.mean)
        resolve(m,m.reactionB.mean-m.reactionA.mean,'Reação recreativa concluída: menor média das medianas pessoais')
    }
  }
  if(liveMatches(s).some(m=>m.status!=='done'))return false
  finishStage(s,now)
  return true
}
function interruptRound(s) {
  // Uma rodada incompleta não aplica derrotas, avanço por bye ou classificação.
  // Os acertos continuam nos registros descritivos, sem definir confrontos.
  for(const m of s.matches){
    m.winner=null;m.loser=null;m.draw=null;m.interrupted=true
    if(m.b){m.status='interrupted';m.reason='Rodada interrompida pelo limite; confronto sem resultado confirmado.'}
    else m.reason='Espera registrada; rodada interrompida pelo limite, sem pontos.'
  }
  s.stages.push({stage:s.stage,label:stageLabel(s),kind:s.roundKind,interrupted:true,reason:'Limite de tempo atingido',
    matches:structuredClone(s.matches),waits:[...s.waitingTeams],playingTeams:liveMatches(s).flatMap(m=>[m.a,m.b]),eliminated:[]})
}
function finishByTime(s,now) {
  if(s.phase==='question')closeCurrentQuestion(s,s.deadlineAt,elapsed(s,s.deadlineAt)<s.limit,'time')
  if(s.phase!=='stage'&&!s.stages.some(r=>r.stage===s.stage)){
    if(!settleCompletedRound(s,now))interruptRound(s)
  }
  // finishStage pode ter determinado um campeão legítimo a partir da última
  // rodada completa. Se ainda falta qualquer rodada/reset, ele continua null.
  s.reason='Limite de tempo atingido';s.finishKind='time';s.endedAt=now;s.open=false;s.playingTeams=[]
  if(s.phase!=='end')phase(s,'end',now)
  return true
}
export function answer(s,uid,msg={},at=0) {
  if(isLegacy(s))return Legacy.answer(s,uid,msg,at)
  if(hasTimeLimit(s)&&Number.isFinite(s.deadlineAt)&&(!Number.isFinite(at)||at>=s.deadlineAt))return false
  const p=s.people[idFor(uid)]
  if(!p||!s.playingTeams.includes(p.team))return false
  return Legacy.answer(s,uid,msg,at)
}
export function control(s,cmd,now=0,arg=null) {
  if(isLegacy(s))return Legacy.control(s,cmd,now,arg)
  if(s.phase==='end'||!Number.isFinite(now))return false
  if(cmd==='timeout')return durationExpired(s,now)?finishByTime(s,now):false
  // A rede drena os pedidos confirmados antes de enviar timeout. Não encerramos
  // aqui, para que a chegada tardia de um pedido no prazo não se perca.
  if(durationExpired(s,now))return false
  const lobby=s.phase==='lobby'
  if(cmd==='gate'&&lobby){s.open=!s.open;return true}
  if(cmd==='duration'&&lobby&&hasTimeLimit(s)&&arg){
    if(!Number.isInteger(arg.minutes)||arg.minutes<1||arg.minutes>120||arg.minutes===s.cfg.minutes)return false
    s.cfg.minutes=arg.minutes;s.timeLimitMs=arg.minutes*60000;return true
  }
  if(cmd==='formation'&&lobby&&arg){
    if(!Number.isInteger(arg.teamSize)||arg.teamSize<2||arg.teamSize>15||arg.format&&!['placement','repechage'].includes(arg.format))return false
    const format=arg.format||s.cfg.format
    if(arg.teamSize===s.cfg.teamSize&&format===s.cfg.format)return false
    s.cfg.teamSize=arg.teamSize;s.cfg.format=format;invalidateFormation(s);return true
  }
  if(cmd==='draw'&&lobby){
    const ids=Object.entries(s.people).filter(([,p])=>!p.out).map(([id])=>id),f=formation(ids.length,s.cfg.teamSize)
    if(f.error)return false
    s.cfg.teams=f.teams;s.teams=makeTeams(f.teams);s.roundCount=roundsFor(f.teams,s.cfg.format)
    const order=shuffled(ids,hash('draw'+ ++s.draw,s.seed))
    for(const p of roster(s))p.team=null
    order.forEach((id,i)=>s.people[id].team='t'+(i%f.teams));syncTeams(s);s.assigned=true;return true
  }
  if(cmd==='swap'&&lobby&&s.assigned&&arg&&s.people[arg.id]&&!s.people[arg.id].out&&s.teams.some(t=>t.id===arg.team)){
    s.people[arg.id].team=arg.team;syncTeams(s);return true
  }
  if(cmd==='out'&&s.people[arg]&&!s.people[arg].out){s.people[arg].out=true;if(lobby)invalidateFormation(s);return true}
  if(cmd==='readmit'&&s.people[arg]?.out){
    if(lobby&&roster(s).filter(p=>!p.out).length>=s.cfg.seats)return false
    s.people[arg].out=false;s.people[arg].since=now;s.people[arg].last=now
    if(lobby)invalidateFormation(s)
    return true
  }
  if(cmd==='finish'){
    if(s.phase==='question')closeCurrentQuestion(s,now)
    s.reason=lobby?'Sala encerrada antes do início':'Encerrada pelo professor';s.open=false;s.champion=null;s.playingTeams=[]
    if(hasTimeLimit(s)){s.finishKind='teacher';s.endedAt=now}phase(s,'end',now);return true
  }
  if(lobby){
    if(cmd!=='start'||canStart(s))return false
    for(const p of roster(s))p.eligible=!p.out
    syncTeams(s);s.cfg.teams=s.teams.length;s.roundCount=roundsFor(s.teams.length,s.cfg.format)
    s.groups=s.cfg.format==='placement'?[{ids:s.teams.map(t=>t.id),from:1,to:s.teams.length}]:[]
    s.open=false;s.q=0;s.startedAt=now;if(hasTimeLimit(s))s.deadlineAt=now+s.timeLimitMs;setMatches(s);openQuestion(s,now);return true
  }
  if(cmd==='pause'&&!s.paused){s.spent=elapsed(s,now);s.paused=true;if(s.periods.length)s.periods.at(-1).end=now;return true}
  if(cmd==='resume'&&s.paused){s.began=now;s.paused=false;s.periods.push({start:now,end:null});return true}
  if(cmd!=='next'||s.paused)return false
  if(s.phase==='question'){closeCurrentQuestion(s,now);phase(s,'feedback',now,s.cfg.review)}
  else if(s.phase==='feedback'){if(!s.current.tie&&s.q+1<s.cfg.questions){s.q++;openQuestion(s,now)}else resolveStage(s,now)}
  else if(s.phase==='reaction'){judgeReaction(s);finishStage(s,now)}
  else if(s.phase==='stage'){s.stage++;s.q=0;setMatches(s);openQuestion(s,now)}
  else return false
  return true
}
export function stageLabel(s,stage=s.stage) {
  if(isLegacy(s))return Legacy.stageLabel(s,stage)
  if(stage!==s.stage)return s.stages.find(r=>r.stage===stage)?.label||`Rodada ${stage+1}`
  if(s.roundKind==='reset')return 'Final decisiva · uma derrota para cada equipe'
  if(s.roundKind==='grand-final')return 'Grande final · invicta × repescagem'
  if(s.cfg.format==='placement')return `Rodada ${stage+1} · título e colocações`
  return `Rodada ${stage+1} · invictas e repescagem`
}
export function record(s,p,key) {
  if(isLegacy(s))return Legacy.record(s,p,key)
  const result=p.eligible&&hasOpportunity(s,p.team,key)?Legacy.record(s,p,key):null
  if(!result||!hasTimeLimit(s))return result
  const questionInterrupted=questionRecord(s,key)?.interrupted===true,interrupted=questionInterrupted&&result.pick===null
  return {...result,questionInterrupted,interrupted,opportunity:!interrupted,missing:result.missing&&!interrupted,
    choice:interrupted?'Interrompida pelo limite':result.choice,
    why:interrupted?'O limite global encerrou a atividade antes de terminar o prazo desta questão. Este corte não conta como omissão.':result.why}
}
export function personal(s,p) {
  if(isLegacy(s))return Legacy.personal(s,p)
  const records=p.eligible?s.done.map(key=>record(s,p,key)).filter(Boolean):[],answered=records.filter(r=>r.pick!==null),hits=answered.filter(r=>r.hit).length,interrupted=records.filter(r=>r.interrupted).length
  const result={hits,answered:answered.length,total:records.length-interrupted,missing:records.filter(r=>r.missing).length,records,team:p.team,place:s.placements[p.team]??null}
  if(hasTimeLimit(s))Object.assign(result,{interrupted,convoked:records.length})
  return result
}
export function personView(s,p) {
  if(!p)return {out:true}
  const on=['question','feedback','reaction'].includes(s.phase),participating=on&&p.eligible&&!p.out&&(isLegacy(s)||s.playingTeams.includes(p.team))
  return {...p,personal:personal(s,p),participating:!!participating,spectating:!!(on&&p.eligible&&!p.out&&!participating)}
}
export function stats(s) {
  if(isLegacy(s))return Legacy.stats(s)
  return s.done.map(key=>{
    const q=fullQuestion(s,key),people=eligible(s).filter(p=>hasOpportunity(s,p.team,key)),answers=people.map(p=>p.log[key]).filter(Boolean),hits=answers.filter(a=>a.pick===q.correct).length
    const questionInterrupted=hasTimeLimit(s)&&questionRecord(s,key)?.interrupted===true,interrupted=questionInterrupted?people.length-answers.length:0
    const result={key,stage:q.stage,tie:q.tie,id:q.id,topic:q.topic,prompt:q.prompt,options:q.options,correct:q.correct,right:q.options[q.correct],
      activeTeams:[...questionRecord(s,key).activeTeams],explanation:q.explanation,sourceIds:q.sourceIds,hits,n:answers.length,errors:answers.length-hits,missing:people.length-answers.length-interrupted,total:people.length-interrupted,
      distribution:q.options.map((_,i)=>answers.filter(a=>a.pick===i).length)}
    if(hasTimeLimit(s))Object.assign(result,{questionInterrupted,interrupted,convoked:people.length})
    return result
  })
}
export function rank(s) {
  if(isLegacy(s))return Legacy.rank(s)
  return s.teams.map(t=>({id:t.id,name:t.name,icon:t.icon,color:t.color,place:s.placements[t.id]??null,losses:t.losses,eliminated:t.eliminated,waits:t.waits,
    ...teamScore(s,t.id,s.done.filter(key=>!questionRecord(s,key)?.tie))})).sort((a,b)=>(a.place??99)-(b.place??99)||Number(a.id.slice(1))-Number(b.id.slice(1)))
}
export function project(s) {
  if(isLegacy(s)){
    const p=Legacy.project(s),on=['question','feedback','reaction'].includes(s.phase)
    return {...p,cfg:{...p.cfg,teamSize:null,format:'placement'},roundCount:Math.log2(s.cfg.teams),roundLabel:p.stageLabel,
      playingTeams:on?s.teams.map(t=>t.id):[],waitingTeams:[],teams:p.teams.map(t=>({...t,losses:0,eliminated:false,waits:0})),
      stages:p.stages.map(r=>({...r,waits:[]})),champion:s.teams.find(t=>s.placements[t.id]===1)?.id??null}
  }
  const {version,cfg,seed,phase,stage,q,seq,open,began,spent,limit,paused,done,reason,reactionKey,startedAt,assigned,roundCount,roundKind,champion}=s
  const teams=s.teams.map(({id,name,icon,color,members,losses,eliminated,waits})=>({id,name,icon,color,size:members.length,losses,eliminated,waits,place:s.placements[id]??null,
    situation:eliminated?'eliminated':s.placements[id]?'classified':s.playingTeams.includes(id)?'playing':phase==='lobby'?'lobby':'waiting'}))
  const label=stageLabel(s),state={version,cfg,seed,phase,stage,q,seq,open,began,spent,limit,paused,done:[...done],reason,reactionKey,startedAt,assigned,roundCount,roundKind,champion,
    current:s.current?{key:s.current.key,tie:s.current.tie,number:s.current.number,stage:s.current.stage,activeTeams:[...s.current.activeTeams]}:null,
    question:question(s),teams,size:roster(s).filter(p=>!p.out).length,eligible:eligible(s).length,stageLabel:label,roundLabel:label,
    playingTeams:[...s.playingTeams],waitingTeams:[...s.waitingTeams],matches:structuredClone(s.matches),stages:structuredClone(s.stages),ranking:rank(s),stats:stats(s)}
  if(hasTimeLimit(s)){
    Object.assign(state,{timeLimitMs:s.timeLimitMs,deadlineAt:s.deadlineAt,finishKind:s.finishKind,endedAt:s.endedAt,interruptedCount:state.stats.reduce((n,q)=>n+q.interrupted,0)})
    if(state.current)Object.assign(state.current,{interrupted:s.current.interrupted===true,openedAt:s.current.openedAt??null,closedAt:s.current.closedAt??null})
  }
  if(phase==='lobby')state.list=roster(s).filter(p=>!p.out).map(({name,icon,team})=>({name,icon,team}))
  if(phase==='reaction')state.reactionReady=s.playingTeams.map(id=>({id,submitted:eligible(s).filter(p=>p.team===id&&p.reaction[reactionKey]).length,total:eligible(s).filter(p=>p.team===id).length}))
  return state
}
export function csv(s) {
  if(isLegacy(s))return Legacy.csv(s)
  const row=a=>a.map(v=>'"'+String(v??'').replace(/^[\s]*[=+\-@]/,"'$&").replaceAll('"','""')+'"').join(';')
  const timed=hasTimeLimit(s)
  const lines=[row(['CHAVEAMENTO MUSCULAR',s.version,'Formato',s.cfg.format,'Tamanho desejado',s.cfg.teamSize,'Semente',s.seed,'Motivo',s.reason,
    ...(timed?['Tempo máximo (min)',s.cfg.minutes,'Início (ms)',s.startedAt,'Prazo global (ms)',s.deadlineAt,'Encerramento (ms)',s.endedAt,'Tipo de encerramento',s.finishKind]:[])]),'',
    row(['Rodada','Pergunta','Tipo','Acertos','Erros','Sem resposta','Respostas',timed?'Oportunidades válidas':'Convocados',
      ...(timed?['Convocados','Interrompidas pelo limite','Questão interrompida']:[]),'Equipes convocadas'])]
  for(const a of stats(s))lines.push(row([a.stage+1,a.prompt,a.tie?'Desempate':'Base',a.hits,a.errors,a.missing,a.n,a.total,
    ...(timed?[a.convoked,a.interrupted,a.questionInterrupted?'Sim':'Não']:[]),a.activeTeams.join(', ')]))
  lines.push('',row(['Equipe','Colocação confirmada','Derrotas','Eliminada','Rodadas de espera','Acertos base','Oportunidades base','Proporção',...(timed?['Interrupções por tempo']:[])]))
  for(const t of rank(s))lines.push(row([t.name,t.place??'Não definida',t.losses,t.eliminated?'Sim':'Não',t.waits,t.correct,t.opportunities,t.opportunities?t.ratio:'',...(timed?[t.interrupted]:[])]))
  lines.push('',row(['Participante','Equipe','Rodada','Pergunta convocada','Escolha','Esperado','Acerto','Sem resposta',...(timed?['Interrompida pelo limite','Questão interrompida']:[]),'Tempo de resposta (ms)']))
  for(const p of eligible(s))for(const a of personal(s,p).records)lines.push(row(['P'+(p.lane+1),teamById(s,p.team)?.name,a.stage+1,a.prompt,a.choice,a.right,a.missing||a.interrupted?'':Number(a.hit),a.missing?'Sim':'Não',
    ...(timed?[a.interrupted?'Sim':'Não',a.questionInterrupted?'Sim':'Não']:[]),a.ms??'']))
  lines.push('',row(['Rodada','Equipe A','Equipe B','Vencedora','Critério','Valor do sorteio']))
  for(const stage of s.stages)for(const m of stage.matches)lines.push(row([stage.stage+1,m.a,m.b??'Espera',m.winner,m.reason,m.draw?.value??'']))
  return '\ufeff'+lines.join('\r\n')
}
export { fullQuestion }

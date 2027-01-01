import {summary,renderReports} from './reports.js'
const $=id=>document.getElementById(id)
// grade padrão de 40 símbolos das salas do Prisma (a mesma do Íon Race), sem o sapo
const icons=['🦊','🐨','🦉','🐙','🦁','🐼','🐝','🐯','🐱','🐰','🐻','🐧','🦋','🐢','🐬','🦈','🦅','🐘','🦒','🐵','🦄','🐞','🦜','🐳','🔬','🧬','🦴','💪','⚡','🧠','🫀','🫁','🧪','🚀','🌟','🔥','🏆','⚽','🏀','🍀']
const labels={waiting:'Na sala',training:'Em treino',ready:'Preparado',running:'Em coleta',paused:'Em pausa',offline:'Sem sinal recente',unsupported:'Verificar aparelho',skipped:'Sem vibração no aparelho',done:'Concluído'}
const phaseText={setup:'Preparação e treino',run:'Bloco liberado',pause:'Coleta pausada',delivery:'Recebendo resultados',closed:'Sessão encerrada'}
const modes={TRS:'Reação simples',TRD:'Discriminação',TRE:'Escolha',CPT:'Atenção sustentada'}
const params=new URLSearchParams(location.search)
const SIM=params.has('sim')
if(SIM)window.__TR_SIM_U=params.get('u')||''   // cada tela do simulador é uma pessoa diferente
let page='landing',net,netPromise,uid,teacher,code,state,people=[],rows=[],cache=new Map(),release=[],timer,announce,noticeTimer
let currentFrame,initMessage,backAction,avatar=0,screenTicket=0,subscribeTeacher,statsSent=''
let student=null, opening=false
const link=()=>new URL('?sala='+code,location.href).href
const statusNote=s=>{clearTimeout(noticeTimer);$('toast').textContent=s;$('toast').hidden=false;noticeTimer=setTimeout(()=>$('toast').hidden=true,5500)}
function problem(e){
  console.warn(e)
  const messages={'permission-denied':'Acesso recusado pelo Firebase. Confira a conta e o código da sala.',
    'auth/popup-closed-by-user':'Entrada cancelada.','auth/network-request-failed':'Sem conexão com o serviço de entrada.',
    'auth/operation-not-allowed':'O método de entrada não está habilitado no projeto.',
    'auth/unauthorized-domain':'Este endereço não está autorizado para entrar com o Google.',
    'unavailable':'Servidor indisponível. Confira a conexão e tente outra vez.'}
  statusNote(messages[e?.code]||(/Failed to fetch|Firebase|network|module/i.test(e?.message)?'Falha ao conectar à sala. Verifique a internet e tente novamente.':e?.message||'Não foi possível concluir a ação.'))
}
function show(id,goBack){
  page=id;backAction=goBack
  for(const node of document.querySelectorAll('main>section'))node.hidden=node.id!==id
  $('back').hidden=!goBack
  window.scrollTo(0,0)
}
function button(text,action,cls=''){
  const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.onclick=action;return b
}
const on=(id,fn)=>$(id).onclick=fn
const loading=msg=>{$('loadMessage').textContent=msg;show('loading')}
const online=()=>{$('net').hidden=navigator.onLine}
online()
async function connect(){
  // /simulador: sala de ensaio guardada neste navegador, sem Firebase e sem conta (ver simulador/rede.js)
  if(!netPromise)netPromise=import(SIM?'./simulador/rede.js':'./network.js').catch(e=>{netPromise=null;throw e})
  net=await netPromise
}
const clean=s=>s.trim().toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5)
for(const id of ['code','oldCode'])$(id).oninput=()=>$(id).value=clean($(id).value)
on('back',()=>backAction?.())
function syncFocus(active){
  document.body.classList.toggle('focus',active)
  $('full').setAttribute('aria-pressed',String(active))
  $('full').setAttribute('aria-label',active?'Sair da tela cheia':'Tela cheia')
  $('full').querySelector('path').setAttribute('d',active?'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5':'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5')
}
on('full',async()=>{
  const active=!document.body.classList.contains('focus')
  syncFocus(active)
  try{if(active)await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)?.call(document.documentElement);else if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen)?.call(document)}catch{}
})
for(const key of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(key,()=>{if(!document.fullscreenElement&&!document.webkitFullscreenElement)syncFocus(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&!document.fullscreenElement&&!document.webkitFullscreenElement)syncFocus(false)})
function reset(){
  $('oldCode').value=''
  screenTicket++;clearInterval(timer);clearTimeout(announce)
  release.splice(0).forEach(f=>f())
  closeFrame();document.querySelectorAll('dialog[open]').forEach(d=>d.close())
  for(const id of ['grid','reportContent','personBody','history','studentActions'])$(id).replaceChildren()
  state=null;people=[];rows=[];cache.clear();statsSent='';student=null;uid=null;code=null
}
function home(){
  reset();subscribeTeacher?.();subscribeTeacher=null;teacher=null
  history.replaceState(null,'',location.pathname)
  show('landing')
}
on('joinMenu',()=>show('join',home))
on('teachMenu',teacherLogin)
on('google',async()=>{try{await connect();await net.account.enter()}catch(e){problem(e)}})
on('change',()=>net.account.leave().catch(problem))
on('signOut',async()=>{try{await net.account.leave();home()}catch(e){problem(e)}})
async function teacherLogin(){
  show('login',home)
  try{
    await connect()
    if(page!=='login')return
    subscribeTeacher?.()
    subscribeTeacher=net.account.subscribe(a=>{
      if(a.state==='teacher'){
        teacher=a.uid
        if(page==='login')teacherMenu()
        return
      }
      if(teacher){reset();teacher=null;show('login',home)}
      $('loginStatus').textContent=a.message||(a.state==='checking'?'Conferindo sua conta…':'Use a conta Google docente autorizada no Prisma.')
      $('google').hidden=!['guest','error'].includes(a.state)
      $('change').hidden=!['denied','error'].includes(a.state)
    })
  }catch(e){$('loginStatus').textContent='Não foi possível carregar a entrada. Volte e tente novamente.';problem(e)}
}
function historyList(){try{return JSON.parse(localStorage.getItem('tr.salast.'+teacher)||'[]')}catch{return []}}
function saveCode(){
  try{const a=[{code,at:state.created,type:state.config.type},...historyList().filter(h=>h.code!==code)]
  localStorage.setItem('tr.salast.'+teacher,JSON.stringify(a.slice(0,60)))}catch{statusNote('Anote o código da sala. Este navegador não permite guardar o histórico.')}
}
function teacherMenu(){
  reset();show('teacher',home)
  $('history').replaceChildren(...historyList().map(h=>button(h.code+'  ·  '+modes[h.type]+'  ·  '+new Date(h.at).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}),()=>openRoom(h.code))))
}
$('recover').onsubmit=e=>{e.preventDefault();openRoom(clean($('oldCode').value))}
// Como você conduz: fica guardado neste aparelho.
const conduz=()=>{try{return localStorage.getItem('tr-conduz')||'ambos'}catch{return 'ambos'}}
$('conduz').value=conduz()
$('conduz').onchange=e=>{try{localStorage.setItem('tr-conduz',e.target.value)}catch{}}
on('configure',()=>frame({tr:'configure'}))
function closeFrame(){
  currentFrame?.remove();currentFrame=null;initMessage=null
  document.body.classList.remove('play');$('stage').hidden=true
  document.querySelector('main').inert=false;document.querySelector('.top').inert=false
}
function frame(message){
  closeFrame();initMessage=message
  currentFrame=document.createElement('iframe')
  currentFrame.title='TR Lab · Laboratório de Tempo de Reação'
  currentFrame.allow='fullscreen; autoplay'
  currentFrame.src='./motor/'
  $('stage').hidden=false;$('stage').append(currentFrame)
  document.body.classList.add('play')
  document.querySelector('main').inert=true;document.querySelector('.top').inert=true
}
const send=tr=>currentFrame?.contentWindow?.postMessage(typeof tr==='string'?{tr}:tr,location.origin)
function report(session){$('person').close();frame({tr:'report',session})}
window.addEventListener('message',async e=>{
  if(!currentFrame||e.source!==currentFrame.contentWindow||e.origin!==location.origin||!e.data)return
  const m=e.data
  if(m.tr==='ready'){send(initMessage);return}
  if(m.tr==='withdraw'&&student){closeFrame();student.stage='waiting';setStatus('waiting');drawStudent();return}
  if(m.tr==='close'){closeFrame();if(student)drawStudent();return}
  if(m.tr==='skip'){
    closeFrame()
    if(student){student.stage='skipped';student.reason=m.message;setStatus('skipped');drawStudent()}
    return
  }
  if(m.tr==='error'){
    closeFrame();statusNote(m.message)
    if(student){student.stage='unsupported';student.reason=m.message;setStatus('unsupported');drawStudent()}
    return
  }
  if(m.tr==='config'&&initMessage.tr==='configure'&&teacher){
    closeFrame()
    if(!navigator.onLine){statusNote('Conecte-se à internet antes de criar a sala.');return}
    loading('Criando sessão…')
    try{const c=await net.create(teacher,m.config);await openRoom(c,true)}catch(err){teacherMenu();problem(err)}
    return
  }
  if(!student||initMessage.tr!=='prepare')return
  if(m.tr==='prepared'){student.stage='ready';setStatus('ready');permit()}
  if(m.tr==='paused'||m.tr==='resumed'){student.stage=m.tr==='paused'?'paused':'running';setStatus(student.stage)}
  if(m.tr==='progress'){
    const progress=Math.min(99,Math.floor(100*m.done/Math.max(1,m.total)))
    if(progress-student.progress>=10||Date.now()-student.sent>12000){student.progress=progress;setStatus('running')}
  }
  if(m.tr==='result'){
    closeFrame()
    const block=student.index, s=student
    s.saved.set(block,m.session);s.stage='pending'
    drawStudent()
    try{await pending('put',block,m.session)}catch{statusNote('Mantenha esta tela aberta até o professor confirmar o recebimento.')}
    if(student===s)flush(block)
  }
})
async function openRoom(c,invite=false){
  if(opening||!teacher)return
  opening=true;reset();code=c;const k=screenTicket
  loading('Conectando ao painel…')
  try{
    state=await net.teacherRoom(teacher,c)
    if(screenTicket!==k)return
    saveCode();show('host',teacherMenu);drawHost()
    release.push(net.host(c,teacher,(s,list,results)=>{
      if(screenTicket!==k)return
      const changed=state.rev!==s.rev
      state=s;people=list.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))
      if(changed&&page==='reports')reports()
      for(const r of results){
        if(cache.has(r.key))continue
        cache.set(r.key,true)
        net.decode(r.data).then(session=>{
          if(k!==screenTicket)return
          const p=people.find(p=>p.uid===r.uid)
          session.config.participant=p?.name||'Participante'
          rows.push({name:session.config.participant,uid:r.uid,block:r.block,session})
          rows.sort((a,b)=>a.block-b.block||a.name.localeCompare(b.name,'pt-BR'))
          drawHost();if(page==='reports')reports()
        }).catch(problem)
      }
      drawHost()
    },problem))
    timer=setInterval(drawHost,15000)
    if(invite)showQR()
  }catch(e){if(k===screenTicket){teacherMenu();problem(e)}}finally{opening=false}
}
function status(p){
  if(p.received[state.block])return 'done'
  if(state.phase!=='closed'&&Date.now()-p.last>85000)return 'offline'
  return p.block===state.block?p.status:'waiting'
}
function stats(){
  // quem está sem vibração num bloco só vibrotátil não conta nesse bloco
  const total=people.filter(p=>status(p)!=='skipped').length,ready=people.filter(p=>status(p)==='ready').length,done=people.filter(p=>status(p)==='done').length
  const values=rows.filter(r=>r.block===state.block&&r.session.status==='concluida').map(r=>summary(r.session).median).filter(Number.isFinite).sort((a,b)=>a-b)
  const n=values.length
  const median=n>=3&&done===total?Math.round((values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2):null
  const fora=people.length-total
  return {total,ready,done,median,...(fora?{fora}:{})}
}
function drawHost(){
  if(!state||!teacher)return
  const {config,phase,block}=state,closed=phase==='closed'
  const s=stats(),key=JSON.stringify([state.rev,s])
  if(!closed && key!==statsSent && people.length){
    statsSent=key;clearTimeout(announce)
    const ver=state.rev,c=code
    announce=setTimeout(()=>net.publish(c,ver,s).catch(e=>{statsSent='';problem(e)}),700)
  }
  $('hostKicker').textContent='Sala '+code+'  ·  '+phaseText[phase]
  $('hostTitle').textContent=config.blocks[block].title
  $('details').textContent='Bloco '+(block+1)+' de '+config.blocks.length+' · '+modes[config.type]+' · '+({fixed:config.type==='CPT'?config.cptTrials+' apresentações':config.fixed+' ciclos',duration:config.limit/60+' min',adaptive:'Adaptativo'})[config.protocol]
  $('numbers').innerHTML='<span><strong>'+s.total+'</strong>'+(s.fora?'neste bloco':'na sala')+'</span><span><strong>'+s.ready+'</strong>'+(s.ready===1?'pronto':'prontos')+'</span><span><strong>'+s.done+'</strong>'+(s.done===1?'finalizado':'finalizados')+'</span>'+(s.fora?'<span><strong>'+s.fora+'</strong>sem vibração</span>':'')
  for(const id of ['run','invite','finish','project'])$(id).hidden=closed
  const preparo=state.entry===false&&!closed
  $('openEntry').hidden=!preparo
  if(preparo)$('run').hidden=true
  if(conduz()!=='ambos')$('project').hidden=true
  $('run').textContent=phase==='run'?'Pausar':phase==='pause'?'Retomar':'Liberar bloco'
  $('run').disabled=phase==='setup'&&!s.ready||!!s.total&&s.done===s.total
  const unavailable=people.length>0&&people.every(p=>['unsupported','skipped','offline','done'].includes(status(p)))
  $('next').hidden=closed||block+1===config.blocks.length||(phase==='setup'&&!unavailable)
  $('next').disabled=!s.done&&!unavailable
  const delivery=phase==='delivery'
  $('finish').textContent=delivery?'Encerrar entregas':'Finalizar coleta'
  if(delivery){
    $('run').textContent='Reabrir coleta'
    $('run').disabled=false
    $('next').hidden=$('invite').hidden=true
  }
  $('reportBtn').disabled=!rows.length
  $('grid').replaceChildren(...people.map(p=>{
    const st=status(p),progress=st==='done'?100:p.block===block?p.progress:0
    const result=rows.find(r=>r.uid===p.uid&&r.block===block)
    const b=button('',()=>person(p),'tile')
    b.dataset.s=st
    const who=document.createElement('span');who.className='who';who.textContent=icons[p.avatar]+' '+p.name
    const info=document.createElement('small')
    const ms=result&&conduz()!=='telao'?summary(result.session).median:null
    info.textContent=st==='done'?(result&&result.session.status!=='concluida'?'Parcial':'Concluído')+(ms==null?'':' · '+Math.round(ms)+' ms'):labels[st]+(st==='running'?' · '+progress+'%':'')
    const bar=document.createElement('progress');bar.max=100;bar.value=progress;bar.setAttribute('aria-label','Progresso')
    b.append(who,info,bar);b.title=who.textContent+' · '+info.textContent;return b
  }))
  $('helpHost').textContent=state.entry===false&&!closed?'Sala em preparo. Mostre o código e o QR e toque em Liberar entrada quando a turma puder entrar.':delivery?
    'Recebimento aberto por pelo menos 20 s. Pendências de entrega neste bloco — '+(people.filter(p=>!['done','skipped'].includes(status(p))).map(p=>p.name).join(', ')||'nenhuma')+'. Confira os resultados antes de encerrar.':closed?'Sala encerrada. Exporte os relatórios. Após mais de uma hora sem atividade, o próximo acesso docente apaga a sala.':!people.length?'Abra o código e o QR para receber os participantes.':phase==='setup'?'Aguarde o treino e libere o bloco. Toque no card para consultar resultados.':'Mantenha esta página aberta. Só avance depois de confirmar as entregas.'
}
function person(p){
  const box=$('personBody'),title=document.createElement('h2'),hint=document.createElement('p')
  title.textContent=icons[p.avatar]+' '+p.name;hint.textContent=labels[status(p)]
  const list=document.createElement('div');list.className='stack'
  const mine=rows.filter(r=>r.uid===p.uid)
  for(const r of mine)list.append(button('Bloco '+(r.block+1)+' · '+r.session.blocks[0].title,()=>report(r.session)))
  if(mine.length>1)list.prepend(button('Relatório de todos os blocos',()=>report(combined(mine)),'primary'))
  box.replaceChildren(title,hint,list);$('person').showModal()
}
function combined(list){
  const first=list[0].session
  return {...first,endAt:list.at(-1).session.endAt,durationMs:list.reduce((n,r)=>n+r.session.durationMs,0),
    config:{...first.config,mods:state.config.mods},blocks:list.flatMap(r=>r.session.blocks)}
}
on('hidePerson',()=>$('person').close())
function reports(){
  renderReports($('reportContent'),rows,r=>report(r.session),{code,partial:state.phase!=='closed',title:'Tempo de reação · '+modes[state.config.type]})
}
on('reportBtn',()=>{show('reports',()=>{show('host',teacherMenu);drawHost()});reports()})
on('turmaBtn',()=>{
  if(!window.TurmaAoVivo)return
  window.TurmaAoVivo.abrir({titulo:'TR Lab · Tempo de reação',sala:code||'',encerrada:state?.phase==='closed',itens:()=>people.map(p=>{
    const meus=rows.filter(r=>r.uid===p.uid),st=status(p)
    const linhas=meus.map(r=>{const m=summary(r.session);return ['Bloco '+(r.block+1),(m.median==null?'sem mediana':Math.round(m.median)+' ms de mediana')+' · '+m.valid+' de '+m.n+' válidas · '+m.errors+' erro(s)'+(r.session.status!=='concluida'?' · parcial':'')]})
    return {nome:p.name,avatar:icons[p.avatar]||'👤',situacao:labels[st]||'Na sala',resumo:meus.length?meus.length+' bloco(s) recebido(s)':'Sem bloco recebido',linhas:[['Blocos recebidos',String(meus.length)],...linhas]}
  })})
})
let changing=false
async function change(action){
  if(changing)return
  const s=stats()
  if(action==='run'&&state.phase==='setup'&&s.ready<s.total&&!confirm('Há participantes em preparação. Liberar agora? Quem terminar o treino depois começará em seguida.'))return
  if(action==='next'&&s.done<s.total&&!confirm('Ainda faltam entregas. Avançar vai interromper testes em andamento. Continuar?'))return
  if(action==='delivery'&&!confirm('Finalizar a coleta? Os testes serão pausados e ainda será possível entregar resultados. O encerramento exige uma segunda confirmação após 20 s.'))return
  if(action==='closed'&&!confirm((s.done<s.total||state.block+1<state.config.blocks.length?'Há entregas ou blocos pendentes. ':'')+'Encerrar a sessão e fechar o envio de resultados? Os relatórios recebidos continuarão disponíveis.'))return
  changing=true
  try{await net.command(teacher,code,state,action,s)}catch(e){problem(e)}finally{changing=false}
}
on('run',()=>change(state.phase==='delivery'?'reopen':state.phase==='run'?'pause':'run'))
on('openEntry',async()=>{
  if(changing)return
  changing=true
  try{await net.openEntry(teacher,code,state,stats())}catch(e){problem(e)}finally{changing=false}
})
on('next',()=>change('next'))
on('finish',()=>change(state.phase==='delivery'?'closed':'delivery'))
on('project',()=>window.open('?telao='+code,'_blank','noopener,noreferrer'))
function showQR(){
  $('roomCode').textContent=code;$('shareURL').textContent=link()
  $('qrImage').innerHTML=window.MosaicoQR.svg(link(),{rotulo:'Entrar no TR Lab'})
  $('copy').textContent='Copiar link';$('qr').showModal()
}
on('invite',showQR);on('dismiss',()=>$('qr').close())
on('copy',async()=>{try{await navigator.clipboard.writeText(link());$('copy').textContent='Copiado'}catch{$('copy').textContent='Selecione o link acima'}})
async function board(c){
  loading('Conectando o telão…')
  try{
    await connect();await net.identify();const initial=await net.check(c,{readOnly:true})
    code=c;show('board',home)
    $('bigCode').textContent=c;$('bigQR').innerHTML=window.MosaicoQR.svg(link(),{rotulo:'Entrar na turma'})
    const draw=s=>{
      if(!s)return
      const {total,ready,done,median,fora}=s.stats
      $('boardTitle').textContent=s.entry===false&&s.phase!=='closed'?'Sala em preparo · a entrada abre em instantes':s.config.blocks[s.block].title
      $('boardPhase').textContent='Bloco '+(s.block+1)+' · '+phaseText[s.phase]
      document.querySelector('.qr').hidden=['delivery','closed'].includes(s.phase)
      $('publicStats').innerHTML='<strong>'+total+'</strong> '+(fora?'neste bloco':'na sala')+' · <strong>'+ready+'</strong> '+(ready===1?'pronto':'prontos')+'<br><strong>'+done+'</strong> '+(done===1?'finalizado':'finalizados')+(fora?' · <strong>'+fora+'</strong> sem vibração':'')+(median==null?'':'<br>Mediana da turma · <strong>'+median+' ms</strong>')
    }
    draw(initial)
    if(initial.phase!=='closed')release.push(net.watchPublic(c,draw,problem))
  }catch(e){home();problem(e)}
}

// Apenas resultados que ainda não têm recibo ficam na fila local.
let storage
function pending(op,index,session){
  const key=code+'|'+uid+'|'+index
  if(!storage)storage=new Promise((ok,no)=>{
    const r=indexedDB.open('tr-lab-pendentes',1)
    r.onupgradeneeded=()=>r.result.createObjectStore('blocos')
    r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)
  })
  return storage.then(db=>new Promise((ok,no)=>{
    const tx=db.transaction('blocos',op==='get'?'readonly':'readwrite')
    const table=tx.objectStore('blocos')
    const r=op==='put'?table.put(session,key):table[op](key)
    tx.oncomplete=()=>ok(r.result);tx.onabort=()=>no(tx.error)
  }))
}
function displayIcons(){
  $('icons').replaceChildren(...icons.map((symbol,i)=>{
    const b=button(symbol,()=>{avatar=i;displayIcons()})
    b.setAttribute('aria-pressed',String(avatar===i));return b
  }))
}
displayIcons()
const joined=()=>student && state && state.phase!=='closed'
const setStatus=(status)=>{
  if(!joined()||!navigator.onLine)return
  student.sent=Date.now()
  net.post(code,uid,{kind:'status',block:student.index,status,progress:student.progress}).catch(problem)
}
function permit(){
  if(!joined()||!student.confirmed||student.index!==state.block||!navigator.onLine)return
  if(state.phase==='run'&&student.stage==='ready'){
    student.stage='running';setStatus('running');send('go')
  }else if(['running','paused'].includes(student.stage)){
    if(state.phase==='pause'||state.phase==='delivery')send('pause')
    if(state.phase==='run')send('resume')
  }
}
async function flush(index){
  const s=student
  if(!joined()||!s.confirmed||!navigator.onLine||s.received[index]||s.sending.has(index)||!s.saved.has(index))return
  s.sending.add(index)
  try{await net.transfer(code,uid,index,s.saved.get(index))}catch(e){problem(e)}
  finally{if(student===s){s.sending.delete(index);if(page==='student')drawStudent()}}
}
// A fila do IndexedDB é apagada no recibo. Uma cópia separada, só nesta aba,
// permite reabrir o relatório já confirmado após uma recarga acidental.
const reportKey=i=>'tr.relatorio|'+code+'|'+uid+'|'+i
function restoreReport(index,id){
  const key=reportKey(index)
  try{
    const local=student.saved.get(index)
    if(local?.id===id){
      sessionStorage.setItem(key,JSON.stringify(local))
    }else if(!local){
      const saved=JSON.parse(sessionStorage.getItem(key))
      if(saved?.id===id && saved.blocks?.length===1 && saved.blocks[0]?.id===state.config.blocks[index]?.id){
        student.saved.set(index,saved)
      }
    }
  }catch{/* O relatório em memória continua disponível sem armazenamento local. */}
}
function receive(ack){
  if(!student||!ack)return
  if(ack.uid!==uid||ack.name!==student.name){
    reset();show('join',home);statusNote('Volte com o mesmo apelido neste navegador ou use outro aparelho.')
    return
  }
  student.confirmed=true;student.avatar=ack.avatar
  student.received=ack.received||{}
  for(const [key,id] of Object.entries(student.received)){
    restoreReport(Number(key),id)
    pending('delete',Number(key)).catch(()=>{})
    if(Number(key)===student.index){
      if(initMessage?.tr==='prepare')closeFrame()
      student.stage='done'
      if(student.saved.has(+key)&&student.saved.get(+key).id!==id)statusNote('O painel manteve a primeira entrega deste bloco.')
    }
  }
  for(const i of student.saved.keys())if(!student.received[i])flush(i)
  drawStudent()
}
function publicUpdate(incoming){
  if(!student||!incoming||incoming.rev<state.rev)return
  if(incoming.rev===state.rev){permit();return}
  state=incoming
  if(state.block!==student.index||state.phase==='closed'){
    if(initMessage?.tr==='prepare')closeFrame()
    student.index=state.block
    student.stage=student.received[state.block]?'done':'waiting';student.progress=0
    if(joined()&&!student.received[state.block])setStatus('waiting')
  }
  permit();drawStudent()
}
function drawStudent(){
  if(!student||page!=='student')return
  const {block,config,phase}=state, closed=phase==='closed', s=student
  const actions=$('studentActions');actions.replaceChildren()
  $('studentKicker').textContent=icons[s.avatar]+' '+s.name+' · Sala '+code+' · Bloco '+(block+1)+'/'+config.blocks.length
  let title=config.blocks[block].title, info='Prepare o aparelho e faça o treino. O professor libera o início da coleta.'
  if(closed){
    title='Sessão encerrada'
    info='Você pode consultar os blocos realizados neste aparelho antes de sair.'
  }else if(!s.confirmed){
    title='Aguardando confirmação'
    info='Mantenha a tela aberta enquanto o professor recebe sua entrada.'
  }else if(s.stage==='done'){
    title='Entrega confirmada'
    info=block+1===config.blocks.length?'O professor recebeu seu resultado.':'O professor recebeu seu resultado. Aguarde o próximo bloco.'
  }else if(s.stage==='pending'){
    title='Bloco finalizado'
    info=navigator.onLine?'Aguardando o recebimento pelo professor. Mantenha esta página aberta.':'Sem conexão. O envio será retomado quando a internet voltar.'
  }else if(s.stage==='skipped'){
    title='Este bloco fica sem você';info=s.reason
  }else if(s.stage==='unsupported'){
    title='Confira o aparelho';info=s.reason
    actions.append(button('Verificar novamente',()=>{s.stage='waiting';drawStudent()}))
  }else if(phase==='delivery'){
    info='A coleta parou. Ainda é possível enviar resultados pendentes.'
  }else if(s.stage==='waiting'){
    actions.append(button('Preparar e treinar',()=>{
      s.stage='training';setStatus('training')
      frame({tr:'prepare',config,participant:s.name,block})
    },'primary'))
  }
  if(s.confirmed)for(const [i,session] of s.saved){
    if(!s.received[i]){
      info+=' Entrega pendente do bloco '+(i+1)+'.'
      if(!closed){
        const retry=button('Reenviar bloco '+(i+1),()=>flush(i))
        retry.disabled=s.sending.has(i)||!navigator.onLine
        actions.append(retry)
      }
    }
    actions.append(button('Meu relatório · Bloco '+(i+1),()=>report(session)))
  }
  $('sTitle').textContent=title;$('sInfo').textContent=info
}
function leaveStudent(){
  if(student && [...student.saved.keys()].some(i=>!student.received[i])&&!confirm('Ainda há resultados sem confirmação. Salve seu relatório antes de sair. Sair agora?'))return
  if(student)for(const i of student.saved.keys()){
    try{sessionStorage.removeItem(reportKey(i))}catch{}
  }
  if(joined())setStatus('offline')
  home()
}
function heartbeat(){
  if(!joined()||!navigator.onLine)return
  if(!student.confirmed){net.post(code,uid,{kind:'join',name:student.name,avatar:student.avatar,block:state.block}).catch(problem);return}
  if(!student.received[state.block]&&Date.now()-student.sent>26000){
    net.post(code,uid,{kind:'ping',block:state.block}).catch(problem)
  }
}
$('studentForm').onsubmit=async e=>{
  e.preventDefault()
  if(opening)return
  const c=clean($('code').value),name=$('name').value.trim()
  if(!name||/[<>]/.test(name)){statusNote('Informe seu apelido ou código.');return}
  opening=true;reset();loading('Verificando a sala…')
  try{
    await connect();uid=await net.identify();state=await net.check(c,{readOnly:true});code=c
    if(state.entry===false)throw Error('Sala em preparo. Aguarde o professor liberar a entrada e toque em Entrar de novo.')
    const s=student={name,avatar,index:state.block,stage:'waiting',confirmed:false,received:{},saved:new Map(),sending:new Set(),sent:0,progress:0}
    if(state.phase==='delivery'){
      const ack=await net.ownReceipt(c)
      if(!ack||ack.uid!==uid||ack.name!==name)throw Error('Coleta concluída. Somente participantes já inscritos podem reenviar resultados.')
    }
    if(state.phase==='closed'){
      // Apenas consulta local após a entrega. Não abre uma nova inscrição.
      const closed=()=>Error('Esta sala já foi encerrada.')
      const ack=await net.ownReceipt(c)
      if(!ack||ack.uid!==uid||ack.name!==name)throw closed()
      s.received=ack.received||{}
      for(const [key,id] of Object.entries(s.received))restoreReport(Number(key),id)
      for(let i=0;i<=state.block;i++)if(!s.received[i]){
        const stored=await pending('get',i).catch(()=>null)
        if(stored?.config?.participant===name)s.saved.set(i,stored)
      }
      if(!s.saved.size)throw closed()
      s.confirmed=true;s.avatar=ack.avatar;s.stage='done'
      show('student',leaveStudent);drawStudent()
      return
    }
    for(let i=0;i<=state.block;i++){
      const stored=await pending('get',i).catch(()=>null)
      if(stored && stored.config?.participant===name){s.saved.set(i,stored);if(i===state.block)s.stage='pending'}
    }
    show('student',leaveStudent);drawStudent()
    release.push(net.watchPublic(code,publicUpdate,problem),net.watchReceipt(code,uid,receive,problem))
    await net.post(code,uid,{kind:'join',name,avatar,block:state.block})
    if(student===s)timer=setInterval(heartbeat,33000)
  }catch(e){reset();show('join',home);problem(e)}finally{opening=false}
}
window.addEventListener('offline',()=>{online();drawStudent()})
window.addEventListener('online',()=>{
  online();if(joined()){
    heartbeat();for(const i of student.saved.keys())flush(i)
    if(['ready','training','running','paused','skipped'].includes(student.stage))setStatus(student.stage)
    net.check(code).then(publicUpdate).catch(problem)
  }
})
window.addEventListener('beforeunload',e=>{
  if(student&&(['running','paused'].includes(student.stage)||[...student.saved.keys()].some(i=>!student.received[i]))){
    e.preventDefault();e.returnValue=true
  }
})
if(params.has('sala')){$('code').value=clean(params.get('sala'));show('join',home)}
else if(params.has('telao'))board(clean(params.get('telao')))
else if(params.has('professor'))teacherLogin()


import * as E from './engine.js'
import * as Real from './network.js'
import * as Fake from './simnet.js'
const SIM=new URLSearchParams(location.search).has('sim')&&window.parent!==window
const N=SIM?Fake:Real
import {codeSVG} from './qr.js'
import {paint} from './scene.js'
const $=s=>document.querySelector(s),app=$('#app'),pop=$('#pop'),label=$('#label')
pop.addEventListener('close',()=>{if(!pop.open)pop.innerHTML=''})
const params=new URLSearchParams(location.search)
let c='',uid,host,S,P,mode='',clock=Date.now,icon=-1,staged=-1,pending='',lastPhase='',lastSound='',notice,selected=0,sound=false,ctx,joined=false,watching=false,telaoAt=0
const h=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const lock=svg('M5 10h14v11H5zM8 10V7a4 4 0 018 0v3m-4 4v3')
const tv=svg('M2 4h20v13H2zM12 17v4m-4 0h8')
const person=svg('M3 21v-2c0-6 13-6 13 0v2M9 4a4 4 0 110 8 4 4 0 010-8M17 10h6m-3-3v6')
const arrow=svg('M4 12h16m-6-6 6 6-6 6')
const btn=(a,t,cl='',more='')=>`<button type="button" data-do="${a}" class="${cl}" ${more}>${t}</button>`
const homeLink=(t='Voltar à entrada')=>`<a class="btn ghost" href="./">${t}</a>`
const ava=p=>`<b class="avatar" aria-label="${E.labels[p.icon]}">${E.icons[p.icon]}</b> ${h(p.name)}`
const tag=t=>`<div class="eyebrow">${t}</div>`
const seconds=ms=>ms==null?'—':(ms/1000).toFixed(3).replace('.',',')+' s'
const dial=(title,content)=>{pop.innerHTML=`<div class="stack"><h2 id="popTitle">${title}</h2>${content}${btn('dismiss','Fechar','ghost')}</div>`;pop.showModal()}
const storage=(k,x)=>{try{if(x===undefined)return localStorage.getItem('ion.'+k);localStorage.setItem('ion.'+k,x)}catch{}}
function msg(text,ms=5000){let n=$('#notice');clearTimeout(notice);n.textContent=text;n.hidden=false;notice=setTimeout(()=>n.hidden=true,ms)}
function problem(e){
  const errors={'auth/popup-blocked':'O navegador bloqueou o Google. Libere a janela e tente novamente.','auth/popup-closed-by-user':'Login cancelado. Tente novamente quando quiser.','auth/unauthorized-domain':'Este domínio não está autorizado no Firebase.','permission-denied':'Sem permissão para esta operação. Confira a conta e o código.','auth/operation-not-allowed':'A autenticação não está disponível neste projeto.','unavailable':'Servidor indisponível. Confira a conexão e tente novamente.'}
  if(!navigator.onLine)return 'Sem conexão. Reconecte-se para continuar.'
  return errors[e.code]||(/^[A-ZÁÉÍÓÚ]/.test(e.message)&&!/(Firebase|Failed|fetch|TypeError|Network|import|undefined|Cannot)/.test(e.message)?e.message:'Falha ao conectar à sala. Confira a rede e tente novamente.')
}
function fail(e){console.warn(e);let t=problem(e);if(/outra aba/.test(t)){host?.close();page('narrow panel stack',`<h1>Condução transferida</h1><p>${t}</p>${homeLink()}`,'stop');mode='stop'}else msg(t,8000)}
function page(cls,html,id,tracks=[]){
  const change=id!==lastPhase,focus=document.activeElement,sel=focus?.dataset?.do,key=focus?.dataset?.key
  const scroll=$('.scroll')?.scrollTop||0,open=Array.from(app.querySelectorAll('details[open]')).map(el=>el.dataset.id)
  app.className=cls;app.innerHTML=html
  if(change){
    lastPhase=id
    const heading=app.querySelector('h1,h2')
    if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
    window.scrollTo(0,0)
  }else{
    if($('.scroll'))$('.scroll').scrollTop=scroll
    app.querySelectorAll('details').forEach(d=>{if(open.includes(d.dataset.id))d.open=true})
    if(sel)Array.from(app.querySelectorAll('button')).find(b=>b.dataset.do===sel&&b.dataset.key===key)?.focus({preventScroll:true})
  }
  paint($('#cover')||$('#field'),tracks)
}
function audioIcon(){
  $('#audio').innerHTML=svg('M3 9h4l5-5v16l-5-5H3z'+(sound?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6'))
  $('#audio').setAttribute('aria-label',sound?'Silenciar':'Ativar som');$('#audio').setAttribute('aria-pressed',sound)
}
function tone(freq,len=.18){
  if(!sound||!ctx)return
  const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=freq;o.connect(g);g.connect(ctx.destination)
  g.gain.setValueAtTime(.055,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+len);o.start();o.stop(ctx.currentTime+len)
}
audioIcon()
$('#audio').onclick=()=>{try{ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume();sound=!sound;audioIcon();tone(740)}catch{msg('Áudio indisponível neste navegador.')}}
const manual=()=>{pop.innerHTML=`<div class="stack"><h2 id="popTitle">Como jogar</h2>
  <p><strong>Nesta atividade você vive o papel de uma partícula que atravessa a membrana de uma célula.</strong></p>
  <ul><li>Cada rodada mostra uma situação. Leia a via disponível e escolha o lado em que você termina.</li>
  <li>Às vezes você também prevê o que acontece com o volume da célula.</li>
  <li>Depois de cada rodada, a explicação mostra o mecanismo por trás da resposta.</li></ul>
  <p>Repare: a partícula nem sempre pode ir para onde o gradiente a empurra. Descubra quando a via está fechada.</p>
  ${btn('dismiss','Entendi','primary')}</div>`;pop.showModal()}
const manualOnce=()=>{try{if(sessionStorage.getItem('ion-manual'))return;sessionStorage.setItem('ion-manual','1')}catch{}manual()}
$('#info').onclick=manual
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else throw Error()}catch{msg('Este navegador não oferece tela cheia. A partida continua aqui.')}}
document.addEventListener('fullscreenchange',()=>$('#full').setAttribute('aria-label',document.fullscreenElement?'Sair da tela cheia':'Tela cheia'))
window.addEventListener('offline',()=>msg('Sem conexão. Aguardando a rede…',60000))
window.addEventListener('online',()=>msg('Rede disponível. Sincronizando a sala…'))
const codeForm=screen=>`<form id="${screen?'projection':'join'}" class="stack"><label>${screen?'Código da sala':'Entrar com o código'}<input class="code" aria-label="Código da sala" placeholder="ABCDE" autocomplete="off" autocapitalize="characters" maxlength="5" required></label><button class="primary">${screen?'Conectar telão':'Entrar'} ${arrow}</button></form>`
function home(){
  mode='home'
  page('home',`<section class="hero">${tag('<i class="stripe"></i> Fisiologia celular · Unidade 1')}<h1 class="wordmark" aria-label="Íon Race">ÍON <em>RACE</em></h1>
  <p>Você é a partícula. Leia a membrana e escolha de que lado vai terminar.</p><canvas id="cover" aria-hidden="true"></canvas></section>
  <div class="stack doors"><section class="panel door"><h2>${person} Participar</h2>${codeForm(false)}</section>
  <section class="panel door"><h2>${lock} Conduzir</h2>${btn('teacher',lock+' <span>Só o Professor tem a chave</span>','wide teacherkey')}${btn('screen',tv+' Abrir telão','ghost wide')}</section></div>`,'home')
  N.boot().catch(()=>{})
}
const displayHelp={celular:'Você comanda pelo celular. A sala já nasce aberta; QR e código ficam aqui.',telao:'Esta tela é o painel e o telão. A sala nasce aberta; QR e código aparecem aqui para projetar.',ambos:'Você comanda pelo celular e a turma vê o telão. A sala nasce travada: conecte o telão e toque em Liberar entrada.'}
function setup(){
  mode='setup';label.textContent='Condução privada'
  const saved=E.norm(storage('host'))
  page('mid panel stack',`<div class="between">${tag('Íon Race · Professor')}${btn('logout','Sair da conta','ghost')}</div>
  <h1>Prepare a corrida</h1>
  <div class="chips">${E.modes.map((m,i)=>btn('level',`<strong>${m}</strong><small>${i?'Partícula variável':'Na⁺ ou K⁺ fixo'}</small>`,'option choice',`data-key="${i}" aria-pressed="${i===selected}"`)).join('')}</div>
  <form id="setup" class="stack"><div class="chips">
  <label>Alunos previstos<input id="seats" type="number" min="1" max="80" step="1" value="35" required></label>
  <label>Percurso<select id="count">${[8,12,16,20].map(n=>`<option value="${n}" ${n===12?'selected':''}>${n} rodadas · ~${n*1.25} min</option>`).join('')}</select></label>
  <label>Segundos por decisão<select id="seconds"><option>10</option><option>8</option><option>15</option><option>20</option></select></label>
  <label>Como você conduz<select id="display"><option value="celular">Só celular</option><option value="telao">Só telão</option><option value="ambos" selected>Celular + telão</option></select></label>
  <label>Após explicar<select id="auto"><option value="0">Eu avanço</option><option value="1">Avançar em 25 s</option></select></label></div>
  <p class="small" id="displayHelp"></p><p class="small">Um aparelho por aluno. Hipotônico e Hipertônico são nomes dos níveis. A estimativa inclui 10 s de leitura, 8 a 20 s por resposta, comentários e fechamento. Mantenha este painel ativo durante a corrida.</p>
  <button class="primary">Criar sala ${arrow}</button></form>
  <details data-id="resume" ${saved?'open':''}><summary>Retomar sala</summary><form class="row" id="resume"><input aria-label="Código para retomar" class="code" maxlength="5" style="width:175px" value="${saved}" required><button>Retomar sala</button></form></details>`,'setup')
}
function waiting(t){page('narrow panel stack',`<h1>Íon Race</h1><p role="status">${t}</p>${homeLink()}`,'waiting')}
async function lead(code){
  c=code
  if(c.length!==5)throw Error('Código incompleto. Confira os cinco caracteres.')
  mode='host';label.textContent='Professor · '+c
  try{host=await N.host(c,uid,(s,now)=>{S=s;clock=now;render()},fail);if(!SIM)storage('host',c)
    // A recarga do painel de ensaio continua usando a sala do simulador.
    const rehearsal=SIM?'&sim&u='+encodeURIComponent(params.get('u')||'prof'):''
    history.replaceState(null,'','?professor='+c+rehearsal)
    N.watchTelao(c,t=>{telaoAt=t;if(S&&S.phase==='lobby'&&mode==='host')render()},()=>{})
    setInterval(()=>{if(S&&S.phase==='lobby'&&mode==='host'&&S.cfg.display==='ambos')render()},15000)
  }catch(e){setup();throw e}
}
function identity(){
  mode='name';label.textContent='Sala '+c
  icon=Number(storage('icon')??-1)
  page('narrow panel stack',`${tag('Íon Race · Sala '+c)}<h1>Quem vai correr?</h1>
  <form class="stack" id="identity"><label>Sua identificação<input id="nick" maxlength="18" minlength="2" placeholder="Nome ou apelido (mínimo 2 letras)" value="${h(storage('name'))}" autocomplete="off" required></label>
  <p id="pick-label">Escolha uma figurinha</p>
  <div class="avatars" role="group" aria-labelledby="pick-label">${E.icons.map((v,i)=>btn('icon',v,'option',`data-key="${i}" aria-label="${E.labels[i]}" aria-pressed="${i===icon}"`)).join('')}</div>
  <small>Seu apelido e sua figurinha aparecem para a turma na entrada e no ranking.</small><button class="primary">Entrar ${arrow}</button></form>${homeLink()}`,'identity')
  markTaken()
}
// Até 40 alunos cada figurinha é de uma pessoa só: as já escolhidas ficam cinza. Acima de 40, pode repetir.
function markTaken(){
  if(mode!=='name'||!S)return
  const used=(S.list||[]).length<E.UNIQUE?new Set((S.list||[]).map(p=>p.icon)):new Set()
  document.querySelectorAll('.avatars [data-do=icon]').forEach(b=>{
    const i=Number(b.dataset.key),taken=used.has(i)&&i!==icon
    b.disabled=taken;b.classList.toggle('taken',taken)
    if(taken)b.setAttribute('aria-label',E.labels[i]+' (já escolhida)')
  })
}
async function connect(code,screen=false){
  if(code.length!==5)throw Error('Código incompleto. Confira os cinco caracteres.')
  waiting('Procurando a sala '+code+'…')
  c=code;mode=screen?'screen':'link';document.documentElement.classList.toggle('tv',!!screen)
  try{
    uid=await N.identify()
    const meta=await N.check(c)
    if(!screen&&uid===meta.dono)throw Error('Você conduz esta sala. Abra o telão para projetar ou use o painel do professor.')
    label.textContent=(screen?'Telão · ':'Sala ')+c
    if(screen){const ping=()=>N.beacon(c).catch(()=>{});ping();setInterval(ping,20000)}
    N.watch(N.pub(c),s=>{
      if(!s)return
      if(S?.seq!==s.seq){staged=-1;pending=''}
      if(S && (S.seq!==s.seq||S.paused&&!s.paused)&&s.began){
        const skew=s.began-Date.now()
        if(Math.abs(skew)>1800)clock=()=>Date.now()+skew
      }
      S=s
      if(screen||joined)render()
      else if(mode==='link'&&!watching){watching=true;N.watch(N.view(c,uid),accept,fail)}
      else if(mode==='name'&&(!s.open||s.phase!=='lobby'))unavailable()
      else if(mode==='name')markTaken()
    },fail)
  }catch(e){
    page('narrow panel stack',`<h1>Confira a sala</h1><p>${h(problem(e))}</p>${btn('retry','Tentar novamente','primary')}${homeLink()}`,'fail')
  }
}
function unavailable(){
  mode='unavailable'
  let why=S.phase==='end'?'Esta partida terminou. Peça um novo código.':!S.open?'Sala fechada para novas entradas.':'Sala lotada. Peça ao professor para conferir as vagas.'
  page('narrow panel stack',`<h1>Sala ${c}</h1><p>${why}</p>${btn('retry','Verificar novamente','primary')}${homeLink()}`,'closed')
}
function accept(p){
  if(p?.readmitted){
    if(S.phase==='lobby')return identity()
    return
  }
  if(p?.out||p?.error){
    joined=false;mode='removed';P=null
    page('narrow panel stack',`<h1>Sala ${c}</h1><p>${h(p.error||'O professor retirou você da sala. Peça a ele para liberar sua volta. Esta tela muda sozinha quando ele liberar.')}</p>${p.error?btn('return','Tentar novamente','primary'):''}${homeLink()}`,'removed')
    return
  }
  if(!p){
    if(mode==='sending')return
    if(!S.open||S.size>=S.cfg.seats||S.phase!=='lobby')return unavailable()
    return identity()
  }
  P=p;joined=true;mode='player'
  if(p.rejected&&p.rejected===pending&&!p.log[pending]){msg('Resposta não aceita. Confira o tempo e a pausa.');pending='';staged=-1}
  if(p.log[pending])pending=''
  render()
}
async function submitName(name){
  if(!E.okName(name))throw Error('Digite um nome ou apelido válido.')
  if(!E.icons[icon])throw Error('Escolha uma figurinha para continuar.')
  storage('name',E.clean(name));storage('icon',String(icon));mode='sending'
  waiting('Aguardando confirmação do professor…')
  const retry=setTimeout(()=>{if(mode==='sending')page('narrow panel stack',`<h1>Sem confirmação</h1><p>Confira se o painel do professor está aberto e conectado.</p>${btn('retry','Reconectar','primary')}${homeLink()}`,'delay')},12000)
  try{await N.request(c,uid,{cmd:'enter',name,icon,returning:true})}catch(e){clearTimeout(retry);identity();throw e}
  manualOnce()
}
setInterval(()=>{if(joined&&S.phase!=='end'&&!document.hidden)N.request(c,uid,{cmd:'ping'}).catch(fail)},24000)
function link(screen=false){return linkWith(c,screen)}
let qr=''
function invite(screen){
  qr||=codeSVG(link())
  return `<div class="stack center">${tag('Código da sala')}<div class="digits">${c}</div>${qr}
    ${screen?'<p>Aponte a câmera e entre pelo celular.</p>':btn('copy','Copiar link de entrada')+`<a class="btn ghost" href="${link(true)}" target="_blank" rel="noopener">${tv} Abrir telão</a>`}</div>`
}
const rules=`<p>Marque o lado de destino. Se não puder passar, escolha o lado de origem. Quando solicitado, preveja também o volume celular.</p><p>+1 por acerto. Em caso de empate, vence o menor tempo médio das respostas enviadas.</p>`
function lobby(){
  const cfg=S.cfg,teacher=mode==='host',people=teacher?E.roster(S):[],size=teacher?people.length:S.size
  if(mode==='player'){
    const a=P.atom?E.role(S,P,0):''
    return `<div class="panel stack"><div class="between">${tag('Sala '+c)}<strong>${size} de ${cfg.seats}</strong></div>
      <h1>Você entrou!</h1><h3>${ava(P)}</h3><div class="banner">Aguarde o início. ${a?'Você começa com '+E.atoms[a]+'.':'O professor vai sortear as partículas.'}</div>
      <p>${E.modes[cfg.mode]} · ${cfg.count} rodadas · ${cfg.sec} s por decisão</p>${rules}
      <p class="small">${cfg.mode?'A partícula muda durante a corrida.':'Sua partícula será a mesma até a chegada.'} Mantenha esta aba aberta.</p>${homeLink('Sair da tela')}</div>`
  }
  const list=teacher?privateList():`<div class="row scroll">${S.list.map(p=>`<span class="slab">${ava(p)}</span>`).join('')}</div>`
  return `<div class="two"><div class="panel">${invite(!teacher)}</div><div class="stack"><div class="between">${tag('Íon Race · '+E.modes[cfg.mode])}<span>${cfg.count} rodadas · ${cfg.sec} s</span></div>
  <h1>${size} de ${cfg.seats} na sala</h1><p>${S.open?'Entradas abertas':'Novas entradas fechadas'} · ${cfg.seats-size} vagas</p>
  ${teacher?`${telaoStatus()}<div class="row">${btn('gate',S.open?'Fechar novas entradas':'Liberar entrada',S.open?'ghost':'gold')}${btn('draw',S.draw?'Sortear de novo':'Sortear partículas','',size?'':'disabled')}</div>
    ${btn('start','Iniciar partida '+arrow,'gold',size&&people.every(p=>p.atom)?'':'disabled')}<small>${!size?'Aguarde os alunos.':people.some(p=>!p.atom)?'Sorteie as partículas após a última entrada.':cfg.mode?'Confira a primeira partícula de cada aluno.':'Toque no íon para ajustar o sorteio.'}</small>`:rules}
    ${list}${teacher?barredList()+exitControls():''}</div></div>`
}
function telaoStatus(){
  const d=S.cfg.display
  if(d==='celular')return `<p class="small">Modo só celular: a sala já recebe alunos.</p>`
  if(d==='telao')return `<p class="small">Modo só telão: projete esta tela. Os controles ficam aqui, só você os vê se projetar em outra janela.</p>`
  const on=Date.now()-telaoAt<45000
  return `<p class="small ${on?'good':''}" id="telaoOn">${on?'✓ Telão conectado.':'Telão ainda não conectado. Abra o telão e depois libere a entrada.'}</p>`
}
function barredList(){
  const b=Object.entries(S.barred||{})
  if(!b.length)return ''
  return `<section class="stack"><h3>Retirados da sala</h3>${b.map(([id,p])=>`<div class="line"><span class="grow">${ava(p)}</span>${btn('readmit','Liberar volta','ghost',`data-key="${h(id)}"`)}</div>`).join('')}</section>`
}
function abrirTurma(){
  if(!window.TurmaAoVivo||!S)return
  const fim=S.phase==='end'||!!S.ranking
  window.TurmaAoVivo.abrir({titulo:'Íon Race',sala:c||'',encerrada:fim,itens:()=>E.roster(S).map(p=>{
    const sc=E.score(S,p),pos=E.rank(S).find(r=>r.lane===p.lane)?.place
    const st=p.out?'Retirado':fim?'Concluiu':clock()-p.last>60000?'Sem sinal':'Na sala'
    return {nome:p.name,avatar:E.icons[p.icon],situacao:st,resumo:sc.total?`${sc.hits} de ${sc.total} ${sc.total===1?'ponto':'pontos'}`:'Aguardando a largada',
      linhas:[['Pontos',`${sc.hits} de ${sc.total}`],['Erros',String(sc.sent-sc.hits)],['Sem resposta',String(sc.total-sc.sent)],['Tempo médio de envio',seconds(sc.avg)],['Colocação',pos?pos+'º lugar':'—']]}
  })})
}
function privateList(){
  const lobby=S.phase==='lobby'
  return `<div class="scroll">${Object.entries(S.people).map(([id,p])=>{
    const who=ava(p),a=p.atom?E.atoms[E.role(S,p,Math.max(0,S.r))]:'—'
    let status=p.out?'Retirado':clock()-p.last>60000?'Sem sinal':E.active(S)?(p.log[E.task(S,p).key]?'Enviou':'Aguardando'):'Na sala'
    return `<div class="line"><span class="grow">${who}<br><small data-last="${p.last}" class="${status==='Enviou'?'good':''}">${status}</small></span>
    ${lobby&&!S.cfg.mode&&p.atom?btn('swap',a,'ghost',`data-key="${h(id)}" aria-label="Trocar íon de ${h(p.name)}"`):`<strong>${a}</strong>`}
    ${p.out?'':btn('remove','×','ghost danger',`data-key="${h(id)}" aria-label="Expulsar ${h(p.name)} da sala"`)}</div>`
  }).join('')}</div>`
}
const exitControls=()=>`<div class="row">${btn('turma','Turma · relatórios','primary')}${btn('quit','Sair sem encerrar','ghost')}${btn('finish','Encerrar aula','ghost danger')}</div>`
function hostPanel(){
  const q=E.round(S),n=E.roster(S).filter(p=>E.active(S)&&p.log[E.task(S,p).key]).length
  return `<div class="two"><div class="stack"><section class="panel stack">
  ${tag('Condução · '+c)}<h1>Rodada ${S.r+1} / ${S.cfg.count}</h1>${timer()}<h3>${q.title}</h3><p>${q.gate}</p>
  <div class="spread">${btn(S.paused?'resume':'pause',S.paused?'Retomar':'Pausar','primary')}${btn('askNext','Ir para outra etapa','',S.paused?'disabled':'')}</div>
  ${S.phase==='feedback'?`<p>${q.why}</p>${collective(E.project(S))}`:''}
  ${exitControls()}</section><details data-id="invite"><summary>Convite, QR e telão</summary>${invite(false)}</details></div>
  <section class="stack"><h2>${E.active(S)?n+' de '+E.roster(S).length+' enviaram':'Acompanhar a turma'}</h2>${privateList()}<small>Após 60 s sem contato, aparece “Sem sinal”. O código continua válido para retorno.</small></section></div>`
}
function timer(){
  const stage={side:'Destino',volume:'Volume celular',read:'Leia a membrana',feedback:'Explicação'}[S.phase]
  return `<div><div class="between"><strong>${S.paused?'Pausa · ':''}${stage}</strong><span class="clock" id="time"></span></div><div class="pace"><i id="bar"></i></div></div>`
}
function tick(){
  if(mode==='host')document.querySelectorAll('[data-last]').forEach(el=>{
    if(el.textContent!=='Retirado'&&clock()-Number(el.dataset.last)>60000)el.textContent='Sem sinal'
  })
  if(!$('#time')||!S)return
  const manual=S.phase==='feedback'&&!S.cfg.auto
  const ms=E.left(S,clock()),n=Math.ceil(ms/1000)
  $('#time').textContent=S.paused?'Pausado':manual?'Com o professor':n+' s'
  $('#bar').style.transform='scaleX('+(manual?1:ms/S.limit)+')'
  $('#bar').style.background=n<=3&&!manual?'var(--gold)':''
  if(!S.paused&&E.active(S)&&n<=3&&lastSound!==S.seq+':'+n){tone(n===0?325:660,.11);lastSound=S.seq+':'+n}
  if(ms<=0&&!S.paused&&E.active(S)&&mode==='player')app.querySelectorAll('.decide button,#send').forEach(b=>b.disabled=true)
}
setInterval(tick,120)
function field(q,flip,index=S.r){
  return `<figure class="field"><canvas id="field" data-flip="${flip}" data-round="${index}" aria-hidden="true"></canvas>${[0,1].map(i=>`<section><div><span class="side ${i?'yellow':'cyan'}">${E.sides[i]}</span><br><strong>${q.places[i^flip]}</strong></div><b>${q.values[i^flip]}</b></section>`).join('')}</figure>`
}
function outcome(s,p,r){
  let rows=s.done.filter(k=>parseInt(k)===r).map(k=>E.record(s,p,k))
  return rows.map(a=>`<div class="line"><span class="grow">${a.v?'Volume':'Destino'} · ${a.choice} <small>${a.ms===null?'':seconds(a.ms)}</small>${a.hit?'':`<br><span class="good">Esperado · ${a.right}</span>`}</span><b class="${a.hit?'good':'bad'}">${a.hit?'✓ +1':a.ms===null?'— 0':'× 0'}</b></div>`).join('')
}
function collective(s){
  return '<div class="bars">'+s.stats.filter(a=>a.r===s.r).map(a=>`<div><b>${a.v?'Volume':'Destino'} · ${a.n?a.hits+' '+(a.hits===1?'acerto':'acertos')+' em '+a.n:'Sem envios'}</b> <small>· ${a.missing} sem resposta</small><div class="progress"><i style="width:${100*a.hits/(a.n||1)}%"></i></div></div>`).join('')+'</div>'
}
function play(){
  const q=E.round(S),isP=mode==='player',t=isP?E.task(S,P):null,f=S.flips[S.r],feedback=S.phase==='feedback'
  const tracks=feedback?(isP?[t.atom]:S.atoms).map(type=>{
    const route=q.paths[type]
    return {from:Number(route[0])^f,to:Number(route[1])^f,type,label:E.atoms[type]}
  }):[]
  const ribbon=`<div class="between">${tag('Rodada '+(S.r+1)+' / '+S.cfg.count)}<span>${isP?ava(P):E.modes[S.cfg.mode]}</span></div>${timer()}`
  const mid=`<div class="stack info" style="gap:5px"><h1>${q.title}</h1><p>${q.gate}${[11,17].includes(S.r)?' · mOsm/L iniciais':''}</p></div>${field(q,f)}`
  let bottom=''
  if(S.paused)bottom=`<div class="banner center">Partida pausada pelo professor. Aguarde a retomada.</div>`
  else if(feedback){
    const directions=tracks.map(tr=>`<span class="cyan">${tr.label} ${tr.from===tr.to?'fica':'vai para'} à ${E.sides[tr.to].toLowerCase()}</span>`.replace('para à','para a')).join(' · ')
    bottom=`<div class="feedback">${isP?outcome(S,P,S.r):collective(S)}<b>${directions}</b><p>${q.why}</p>${isP?`<small>Acumulado · ${E.score(S,P).hits} de ${S.done.length} pontos</small>`:''}</div>`
  }else if(isP){
    const saved=P.log[t.key],sending=pending===t.key
    bottom=`<div class="role"><b class="bead ${t.atom}">${E.atoms[t.atom]}</b><div><h3>Você é ${E.names[t.atom]}</h3><span>Origem · ${E.sides[t.origin]} (${q.places[+t.path[0]]})</span></div></div>`
    if(S.phase==='read')bottom+=' <p class="center">Observe a via disponível e a posição da célula. Aguarde a largada.</p>'
    else if(saved||sending)bottom+=`<div class="banner center" role="status">${saved?'✓ Registrado · '+t.options[saved.pick]:'Enviando… aguarde a confirmação.'}</div>`
    else bottom+=`<h3 class="center">${t.v?'O volume da célula muda?':'De que lado você termina?'}</h3>
      <div class="decide">${t.options.map((o,i)=>btn('pick',t.v?o:`<b>${i?'':'← '}${o}${i?' →':''}</b><small style="color:inherit">${q.places[i^f]}</small>`,'option',`data-key="${i}" aria-pressed="${staged===i}"`)).join('')}</div>
      ${btn('send',staged<0?'Escolha antes de enviar':'Confirmar · '+t.options[staged],'gold wide',`id="send" ${staged<0?'disabled':''}`)}`
  }else bottom=`<div class="banner center">${S.phase==='read'?'Veja no celular qual é sua partícula.':S.phase==='volume'?'O volume da célula aumenta, diminui ou fica igual?':'Escolha no celular o lado de destino da sua partícula.'}</div>`
  return {html:`<div class="race">${ribbon}${mid}${bottom}</div>`,tracks}
}
function rankBoard(s,full=false){
  const rows=s.ranking
  if(!s.done.length||!rows.some(v=>v.sent))return '<p>Sem respostas registradas para classificar.</p>'
  return `<div class="scroll">${rows.map(p=>`<div class="line"><b class="yellow">${p.place??'—'}</b><span class="grow">${ava(p)}</span><small>${seconds(p.avg)}</small><b>${p.hits}/${p.total}</b></div>`).join('')}</div>`
}
// Um ensaio de transferência individual. O registro original permanece intacto.
function mirror(r,choice=null){
  if(mode!=='player'||S.phase!=='end'||!S.done.includes(r+'s'))return
  const mirrored={...S,flips:S.flips.map((f,i)=>i===r?1-f:f)}
  const q=E.round(S,r),t=E.task(mirrored,P,r,false),reveal=choice!==null
  const tracks=reveal?[{type:t.atom,from:t.origin,to:t.expected,label:E.atoms[t.atom]}]:[]
  const text=reveal?`<div role="status"><h3 class="${choice===t.expected?'good':'yellow'}">${choice===t.expected?'Acertou':'Observe de novo'} · ${t.options[t.expected]}</h3><p>${q.why}</p></div>`:
    `<h3>Onde termina ${E.atoms[t.atom]}?</h3><div class="spread">${E.sides.map((side,i)=>btn('mirrorPick',side,'primary',`data-key="${r}" data-pick="${i}"`)).join('')}</div>`
  dial('Pista invertida',`<small>Mesma situação, lados trocados. Este treino não altera a pontuação.</small>
    <b>${q.title} · ${q.gate}</b>${field(q,mirrored.flips[r],r)}
    <p>${E.atoms[t.atom]} começa à ${E.sides[t.origin].toLowerCase()}.</p>${text}`)
  paint($('#field'),tracks)
  pop.querySelector('button').focus()
}
function balance(){
  const personal=mode==='player',teacher=mode==='host',s=teacher?E.project(S):S
  const summary=`${tag('Íon Race · '+E.modes[s.cfg.mode])}<h1>${s.reason}</h1><p>${new Set(s.done.map(k=>parseInt(k))).size} de ${s.cfg.count} rodadas avaliadas · ${s.done.length} ${s.done.length===1?'ponto possível':'pontos possíveis'}</p>`
  const reflect=`<div class="banner"><h3>Para conversar</h3>Que pista da membrana sustentou sua escolha? Cite uma rodada e explique o que mudaria se a via fosse outra.</div>`
  if(personal){
    const score=E.score(s,P),pos=s.ranking.find(p=>p.lane===P.lane)?.place
    const list=[...new Set(s.done.map(k=>parseInt(k)))].map(r=>{
      const a=E.task(s,P,r,false),q=E.round(s,r),err=s.done.some(k=>parseInt(k)===r&&!E.record(s,P,k).hit)
      return {err,block:`<details data-id="r${r}" class="slab"><summary>${err?'Rever':'✓'} · ${r+1}. ${q.title} · ${E.atoms[a.atom]}</summary><small>${q.gate} · ${q.places[s.flips[r]]} à esquerda. Origem · ${E.sides[a.origin]}.</small>${outcome(s,P,r)}<p>${q.why}</p><div style="margin-top:12px">${btn("mirror","Tentar com os lados invertidos","ghost wide",`data-key="${r}"`)}</div></details>`}
    })
    return `<section class="stack">${summary}<div class="panel stack"><h3>${ava(P)} ${pos?' · '+pos+'º lugar':''}</h3><h2>${score.hits} de ${score.total} ${score.total===1?"ponto":"pontos"}</h2><div class="progress"><i style="width:${100*score.hits/(score.total||1)}%"></i></div><p>${score.sent-score.hits} ${score.sent-score.hits===1?"erro":"erros"} · ${score.total-score.sent} sem resposta<br>Tempo médio de envio · ${seconds(score.avg)}</p></div>
      ${list.length?reflect+'<h2>Minhas decisões</h2>'+list.sort((a,b)=>Number(b.err)-Number(a.err)).map(v=>v.block).join(''):'<p>Nenhuma decisão foi aberta.</p>'}${homeLink('Sair da sala')}</section>`
  }
  const byRound={}
  for(const a of s.stats){
    let x=byRound[a.r]??={r:a.r,errors:0,n:0,missing:0}
    x.errors+=a.errors;x.n+=a.n;x.missing+=a.missing
  }
  const top=Object.values(byRound).filter(a=>a.errors).sort((a,b)=>b.errors-a.errors||b.errors/b.n-a.errors/a.n).slice(0,3)
  return `<div class="stack results">${summary}<div class="two"><div class="stack"><h2>Classificação</h2><small>Mais pontos, depois menor tempo médio de envio. Empates exatos dividem posição.</small>${rankBoard(s)}</div>
   <div class="stack"><h2>Mais erros da turma</h2>${top.map(a=>`<div class="slab"><b class="yellow">${a.r+1}. ${E.round(s,a.r).title}</b> · ${a.errors} ${a.errors===1?'erro':'erros'} em ${a.n} envios <small>· ${a.missing} ${a.missing===1?'omissão':'omissões'}</small><div class="progress"><i style="width:${100*a.errors/a.n}%"></i></div><p>${E.round(s,a.r).why}</p></div>`).join('')||'<p>Nenhum erro registrado.</p>'}
    ${s.done.length?reflect:''}</div></div>
   ${teacher?`<div class="row">${btn('turma','Turma · relatórios','primary')}${btn('csv','Exportar resultados (.csv)')}${btn('another','Nova sala')}${homeLink('Sair do painel')}</div>`:homeLink('Fechar telão')}</div>`
}
function render(){
  if(!S||!['player','host','screen'].includes(mode))return
  const id=mode+S.phase+S.seq+S.paused
  const cls=mode==='host'?'hosting':mode==='screen'?'board':'narrow'
  if(id!==lastPhase&&!S.paused)tone(S.phase==='end'?990:E.active(S)?835:500)
  if(S.phase==='end')page(cls,balance(),id)
  else if(S.phase==='lobby')page(cls,lobby(),id)
  else if(mode==='host')page(cls,hostPanel(),id)
  else {const {html,tracks}=play();page(cls+' play',html,id,tracks)}
  tick()
}
function exportFile(){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([E.csv(S)],{type:'text/csv;charset=utf-8'}));a.download='Ion-Race-'+c+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function choose(sel,b){document.querySelectorAll(sel).forEach(el=>el.setAttribute('aria-pressed',String(el===b)))}
document.addEventListener('input',e=>{if(e.target.matches('.code'))e.target.value=E.norm(e.target.value)})
document.addEventListener('change',e=>{if(e.target.id==='display'&&$('#displayHelp'))$('#displayHelp').textContent=displayHelp[e.target.value]})
document.addEventListener('DOMContentLoaded',()=>{})
new MutationObserver(()=>{if($('#display')&&$('#displayHelp')&&!$('#displayHelp').textContent)$('#displayHelp').textContent=displayHelp[$('#display').value]}).observe(document.body,{childList:true,subtree:true})
document.addEventListener('submit',async e=>{
  e.preventDefault()
  const f=e.target,b=e.submitter||f.querySelector('button:last-child')
  if(b.disabled)return
  b.disabled=true
  try{
    if(f.id==='join'||f.id==='projection'){
      const code=E.norm(f.querySelector('input').value)
      if(code.length!==5)throw Error('Digite os cinco caracteres da sala.')
      location.assign(linkWith(code,f.id==='projection'))
    }else if(f.id==='identity')await submitName($('#nick').value)
    else if(f.id==='setup'){
      const cfg={mode:selected,count:+$('#count').value,seats:+$('#seats').value,sec:+$('#seconds').value,read:10,review:25,auto:!!+$('#auto').value,display:$('#display').value}
      b.textContent='Criando sala…'
      await lead(await N.create(cfg,uid))
    }else if(f.id==='resume')await lead(E.norm(f.querySelector('input').value))
  }catch(err){fail(err);if(f.id==='setup')b.textContent='Criar sala'}finally{b.disabled=false}
})
function linkWith(code,screen){const u=new URL('./',location.href);u.searchParams.set(screen?'telao':'sala',code);return u.href}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-do]')
  if(!b||b.disabled)return
  const a=b.dataset.do,k=b.dataset.key
  try{
    switch(a){
    case 'teacher':
      b.disabled=true
      try{await N.boot();uid=await N.teacher();setup()}finally{b.disabled=false}
      break
    case 'logout':await N.signOut();location.assign('./');break
    case 'another':host.close();host=null;S=null;qr='';history.replaceState(null,'','./');setup();break
    case 'screen':page('narrow panel stack',`<h1>Abrir telão</h1>${codeForm(true)}${homeLink()}`,'project');break
    case 'retry':location.reload();break
    case 'return':
      if(S.phase==='end')return unavailable()
      if(S.phase==='lobby'){identity();break}
      icon=Number(storage('icon'));await submitName(storage('name')||'Retorno');break
    case 'readmit':host.command('readmit',k);break
    case 'level':selected=+k;choose('[data-do=level]',b);break
    case 'icon':icon=+k;choose('[data-do=icon]',b);break
    case 'copy':
      try{await navigator.clipboard.writeText(link());msg('Link de entrada copiado.')}catch{dial('Link de entrada',`<input aria-label="Convite" readonly value="${h(link())}">`);pop.querySelector('input').select()}break
    case 'pick':
      if(S.paused||!E.active(S)||E.left(S,clock())<=0)return
      staged=+k;choose('.decide button',b);$('#send').disabled=false;$('#send').textContent='Confirmar · '+E.task(S,P).options[staged];break
    case 'send':{
      if(!E.active(S)||S.paused||pending||staged<0||E.left(S,clock())<=0)return
      const t=E.task(S,P),pick=staged
      pending=t.key;render()
      try{await N.request(c,uid,{cmd:'pick',key:t.key,pick})}catch(err){if(pending===t.key){pending='';render()}throw err}
      break
    }
    case 'quit':dial('Sair sem encerrar?',`<p>A sala fica salva, mas a partida só avança com este painel aberto. Retome pelo código ${c} com a mesma conta.</p>${homeLink('Sair do painel')}`);break
    case 'finish':dial('Encerrar a aula?',`<p>As escolhas já recebidas serão incluídas no balanço. A partida não poderá continuar.</p>${btn('confirmFinish','Encerrar e ver balanço','danger')}`);break
    case 'remove':dial('Expulsar da sala?',`<p>${ava(S.people[k])} só volta se você liberar. ${S.phase==='lobby'?'A vaga será liberada.':'O progresso fica guardado.'}</p>${btn('out','Confirmar retirada','danger',`data-key="${h(k)}"`)}`);break
    case 'askNext':dial('Ir para outra etapa?',`<p>${S.phase==='feedback'?'A turma vai para a próxima rodada.':'As respostas já enviadas ficam registradas e a turma passa para a próxima etapa.'}</p>${btn('next','Sim, ir agora','primary')}`);break
    case 'mirror':mirror(+k);break
    case 'mirrorPick':mirror(+k,+b.dataset.pick);break
    case 'dismiss':pop.close();break
    case 'out':case 'confirmFinish':pop.close();host.command(a==='out'?'out':'finish',k);break
    case 'next':pop.open&&pop.close()
    case 'start':case 'gate':case 'pause':case 'resume':case 'draw':case 'swap':
      b.disabled=true;host.command(a,k);setTimeout(()=>{if(b.isConnected)b.disabled=false},1400);break
    case 'csv':exportFile();break
    case 'turma':abrirTurma();break
    }
  }catch(err){fail(err)}
})
async function init(){
  if(params.has('telao')||params.has('sala')){
    const board=params.has('telao')
    return connect(E.norm(params.get(board?'telao':'sala')),board)
  }
  if(params.has('professor')){
    const code=E.norm(params.get('professor'))
    waiting('Verificando a conta docente…')
    try{await N.boot();uid=await N.teacher();await lead(code)}catch(err){home();fail(err)}
    return
  }
  home()
}
init().catch(e=>{home();fail(e)})

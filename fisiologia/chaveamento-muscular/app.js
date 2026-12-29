import * as E from './engine.js?v=1.3.0'
import * as Real from './network.js?v=1.3.0'
import * as Fake from './simnet.js?v=1.3.0'
const SIM=new URLSearchParams(location.search).has('sim')&&window.parent!==window
const N=SIM?Fake:Real
import {SOURCES} from './questions.js'
import {codeSVG} from './qr.js'

const $=s=>document.querySelector(s),app=$('#app'),pop=$('#pop'),context=$('#context')
const params=new URLSearchParams(location.search)
// Cada quadro de ensaio deve voltar ao seu participante ao recarregar.
const rehearsal=SIM?'&sim&u='+encodeURIComponent(params.get('u')||'x'):''
let mode='home',S=null,P=null,uid='',code='',host=null,clock=Date.now,icon=-1,staged=-1,pending='',lastKey='',tab='summary',viewStops=[],joined=false,teacherBusy=false,qr='',lastHostAt=0,noticeTimer,choiceKey='',reaction=null,ac=null,leaving=false,lastHeartbeat=0
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const button=(action,text,cls='',attrs='')=>`<button type="button" data-do="${action}" class="${cls}" ${attrs}>${text}</button>`
const back=(text='Voltar à entrada')=>`<a class="btn ghost" href="./">${text}</a>`
const pill=t=>`<span class="pill">${t}</span>`
const eyebrow=t=>`<p class="eyebrow">${t}</p>`
const avatar=p=>`<span class="avatar" aria-label="${h(E.labels[p.icon])}">${E.icons[p.icon]||'🔬'}</span> ${h(p.name)}`
const percent=(n,d)=>d?new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(n/d*100)+'%':'—'
const ms=n=>n==null?'Não medido':new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(n)+' ms'
const clockText=n=>{const seconds=Math.max(0,Math.ceil(n/1000));return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')}
const minutesText=n=>`${n} ${n===1?'minuto':'minutos'}`
const timeExpired=()=>!!S&&!['lobby','end'].includes(S.phase)&&E.durationExpired(S,clock())
const kinds={recognize:'Reconhecer',predict:'Prever',apply:'Aplicar',analyze:'Analisar'}
function save(key,value){try{if(value===undefined)return localStorage.getItem('chave.'+key);localStorage.setItem('chave.'+key,String(value))}catch{}}
function notify(message,delay=6000){clearTimeout(noticeTimer);$('#notice').textContent=message;$('#notice').hidden=false;noticeTimer=setTimeout(()=>$('#notice').hidden=true,delay)}
function errorMessage(error){
 const friendly={'auth/popup-blocked':'A janela do Google foi bloqueada. Libere a abertura de janelas e tente novamente.','auth/popup-closed-by-user':'O login foi cancelado. Você pode tentar novamente.','auth/unauthorized-domain':'Este endereço ainda não foi autorizado para o acesso docente.','auth/network-request-failed':'Não foi possível acessar o Google. Confira a conexão.','permission-denied':'Esta conta não tem permissão para essa operação. Confira o acesso e o código.','unavailable':'O serviço de salas está indisponível. Confira a conexão e tente novamente.'}
 if(!navigator.onLine)return 'Sem conexão. Reconecte-se para continuar.'
 return friendly[error?.code]||(/^[A-ZÁÉÍÓÚ]/.test(error?.message||'')&&!/Firebase|TypeError|undefined|fetch|Network|import|Cannot|Failed/.test(error.message)?error.message:'Não foi possível conectar à sala. Confira a rede e tente novamente.')
}
function fail(error){
 console.warn('Chaveamento:',error)
 const message=errorMessage(error)
 if(/outra aba/.test(message)){host?.close();mode='stopped';page('narrow panel stack',`<h1>Condução transferida</h1><p>${h(message)}</p>${back()}`,'stopped')}
 else notify(message,9000)
}
function page(cls,content,key){
 const changed=key!==lastKey,focused=document.activeElement,focusId=focused?.id,action=focused?.dataset?.do,item=focused?.dataset?.key
 const values=new Map([...app.querySelectorAll('input,textarea,select')].filter(e=>e.id).map(e=>[e.id,e.value]))
 const opened=[...app.querySelectorAll('details[open]')].map(e=>e.dataset.key),scrolls=[...app.querySelectorAll('[data-scroll]')].map(e=>[e.dataset.scroll,e.scrollTop])
 app.className=cls;app.innerHTML=content
 if(changed){
  lastKey=key;const title=app.querySelector('h1,h2');if(title){title.tabIndex=-1;title.focus({preventScroll:true})}window.scrollTo(0,0)
 }else{
  for(const [id,value] of values){const field=document.getElementById(id);if(field)field.value=value}
  for(const d of app.querySelectorAll('details'))if(opened.includes(d.dataset.key))d.open=true
  for(const [name,top]of scrolls){const el=[...app.querySelectorAll('[data-scroll]')].find(e=>e.dataset.scroll===name);if(el)el.scrollTop=top}
  if(focusId)document.getElementById(focusId)?.focus({preventScroll:true})
  else if(action)[...app.querySelectorAll('button')].find(e=>e.dataset.do===action&&e.dataset.key===item)?.focus({preventScroll:true})
 }
 tick()
}
function modal(title,content){if(pop.open)pop.close();pop.innerHTML=`<div class="stack"><div class="between"><h2 id="popTitle">${title}</h2>${button('close','×','icon-button','aria-label="Fechar janela"')}</div>${content}</div>`;pop.showModal()}
pop.addEventListener('click',e=>{if(e.target===pop&&e.clientX&&!(e.clientX>=pop.getBoundingClientRect().left&&e.clientX<=pop.getBoundingClientRect().right&&e.clientY>=pop.getBoundingClientRect().top&&e.clientY<=pop.getBoundingClientRect().bottom))pop.close()})
function rules(){
 const roomWithoutLimit=S&&['host','player','screen'].includes(mode)&&!E.hasTimeLimit(S)
 const quick=`<p><strong>Nesta atividade você vive o papel de uma pessoa da equipe no Chaveamento Muscular.</strong></p>
 <ul><li>Sua equipe disputa confrontos de fisiologia do músculo, uma pergunta por vez.</li>
 <li>Responda no seu aparelho: marque uma alternativa e toque em <strong>Confirmar resposta</strong>.</li>
 <li>Vence o confronto quem acerta mais. Rapidez não dá ponto.</li>
 <li>Perdeu uma vez? Sua equipe segue na repescagem. Na segunda derrota, você acompanha os outros confrontos.</li></ul>
 <p>Repare: cada pergunta tem uma situação de treino por trás. Descubra o que o músculo está fazendo.</p>
 ${button('close','Entendi','primary')}`
 modal('Como jogar',`${quick}<details><summary>Regras completas</summary><p><strong>Pense com sua equipe. A resposta é sua.</strong> Cada aluno entra pelo código, escolhe apelido e figurinha e responde no próprio aparelho.</p>
 <div class="rule-note">O professor define o tamanho desejado das equipes. O sorteio distribui quem entrou, de maneira equilibrada, sem deixar ninguém de fora.</div>
 <p><strong>Com repescagem:</strong> a primeira derrota leva à repescagem; a segunda encerra a disputa pelo título. Quem aguarda acompanha os outros confrontos. Se a equipe da repescagem vencer a primeira final, há uma final decisiva.</p>
 <p><strong>Classificação completa:</strong> quem perde segue disputando as demais colocações. Quando a chave tem um número ímpar de equipes, uma delas pode avançar sem confronto naquela rodada, sem ganhar pontos por isso.</p>
 ${roomWithoutLimit?'<p><strong>Tempo desta sala:</strong> ela foi criada sem limite total de tempo. O professor conduz e encerra a partida. Para usar o encerramento automático por tempo, crie uma nova sala.</p>':'<p><strong>Tempo máximo:</strong> o professor escolhe o limite, de 1 a 120 minutos. A contagem começa em Iniciar campeonato e inclui explicações, transições e pausas. Ao zerar, o envio fecha e a sala apresenta o balanço alcançado. Uma pergunta interrompida antes de seu prazo não vira omissão para quem ainda não respondeu, nem decide uma rodada incompleta.</p>'}
 <p>Marque uma alternativa e toque em <strong>Confirmar resposta</strong>. Selecionar ainda não envia. A primeira resposta aceita vale; velocidade de resposta conceitual não dá ponto extra.</p>
 <p>Vence cada confronto a maior proporção de acertos sobre as oportunidades da equipe. O tamanho do time é fixado no início. Erros e respostas não enviadas ficam separados no relatório. <strong>Aguardar ou observar não conta como erro nem omissão.</strong> Só responde quem está disputando o confronto ou desempate daquela questão.</p>
 <p>Empate: questão extra. Se permanecer ao concluir o desempate, sorteio registrado. O professor pode habilitar antes da aula o desempate recreativo de reação: treino e três tentativas, mesmo estímulo para a sala. O limite total não força um sorteio para decidir uma fase interrompida. Aparelhos influenciam os tempos; o resultado não é medida clínica nem nota de aprendizagem.</p>
 <p class="small">Alunos não precisam de conta Google. O professor autorizado cria e conduz; seu painel precisa permanecer aberto. Use apelidos sem informações pessoais. O telão mostra equipes e dados coletivos. Suas respostas ficam no seu aparelho e no painel privado do professor.</p>
 </details>${button('sources','Fontes e fundamentos','ghost')}`)
}
function rulesOnce(){try{if(sessionStorage.getItem('chav-manual'))return;sessionStorage.setItem('chav-manual','1')}catch{}rules()}
$('#rules').onclick=rules
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else notify('Este navegador mantém a atividade na janela atual. Gire o aparelho se desejar.')}catch{notify('Tela cheia não disponível neste navegador. A atividade continua normalmente.')}}
document.addEventListener('fullscreenchange',()=>$('#full').setAttribute('aria-label',document.fullscreenElement?'Sair da tela cheia':'Tela cheia'))
window.addEventListener('offline',()=>{updateConnection();abortReaction()})
window.addEventListener('online',()=>{notify('Conexão recuperada. Sincronizando a sala…');updateConnection()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)abortReaction()})
const circuit=`<svg class="circuit" viewBox="0 0 450 180" aria-hidden="true"><defs><linearGradient id="wire"><stop stop-color="#ffc38a"/><stop offset="1" stop-color="#80ead2"/></linearGradient><radialGradient id="sphere" cx=".3" cy=".22"><stop stop-color="#d9fff4"/><stop offset=".5" stop-color="#80ead2"/><stop offset="1" stop-color="#2d746b"/></radialGradient></defs><g fill="none" stroke="#ffd3a5" stroke-width="3" opacity=".7"><path d="M25 30h60v40h65v20h57M25 150h60v-40h65V90M425 30h-60v40h-65v20h-57M425 150h-60v-40h-65V90"/></g><g fill="#223747" stroke="#90b7c8" stroke-width="2"><circle cx="25" cy="30" r="10"/><circle cx="25" cy="150" r="10"/><circle cx="425" cy="30" r="10"/><circle cx="425" cy="150" r="10"/></g><circle cx="225" cy="94" r="34" fill="#050e1a55"/><circle class="pulse" cx="225" cy="88" r="30" fill="url(#sphere)" stroke="#baffeb" stroke-width="2"/><path d="M212 88h26M225 75v26" stroke="#1c514e" stroke-width="4" stroke-linecap="round"/></svg>`
function home(){
 mode='home';context.textContent='Unidade 2'
 page('home',`<section class="hero">${eyebrow('Fisiologia Humana · Campeonato em sala')}<h1 class="wordmark" aria-label="Chaveamento Muscular"><span>CHAVEAMENTO</span> <em>MUSCULAR</em></h1><p class="lead">Pense em equipe.<br>Decida por você.</p>${circuit}<div class="hero-tags">${pill('Unidade 2')}${pill('Equipes flexíveis')}${pill('Com repescagem')}</div></section>
 <div class="doors"><section class="panel stack door"><h2><span class="num">01</span> Participar</h2><form id="join" class="stack tight"><label for="room-code">Entrar com o código</label><div class="code-row"><input id="room-code" class="code" maxlength="5" placeholder="ABCDE" aria-label="Código da sala" autocapitalize="characters" autocomplete="off" required><button class="primary">Entrar <span aria-hidden="true">→</span></button></div><small>Seu professor compartilha o código ou QR.</small></form></section>
 <section class="panel stack door"><h2><span class="num">02</span> Conduzir</h2>${button('teacher','🔒 Só o Professor tem a chave','wide teacherkey')}${button('screen','Abrir telão ↗','ghost wide')}</section></div>`,'home')
 N.boot().catch(()=>{})
}
function setup(){
 mode='setup';context.textContent='Condução privada'
 const saved=E.norm(save('host'))
 page('mid panel stack',`<div class="between">${eyebrow('Professor · Unidade 2')}${button('logout','Sair da conta','ghost small')}</div><h1>Prepare o campeonato</h1>
 <form id="setup" class="stack"><div class="field-grid"><label>Alunos previstos<input id="seats" type="number" min="4" max="64" value="35" required></label><label>Tempo máximo da partida (min)<input id="minutes" type="number" min="1" max="120" step="1" value="25" required aria-describedby="duration-help"></label>
 <label>Tamanho desejado da equipe<input id="team-size" type="number" min="2" max="15" step="1" value="5" required aria-describedby="size-help"></label><label>Formato do campeonato<select id="format"><option value="repechage">Com repescagem</option><option value="placement">Classificação completa</option></select></label>
 <label>Questões por rodada<select id="questions"><option value="2" selected>2 questões</option><option value="3">3 questões</option></select></label><label>Tempo para responder<select id="sec"><option value="30">30 segundos</option><option value="20">20 segundos</option><option value="40">40 segundos</option><option value="45">45 segundos</option><option value="60">60 segundos</option><option value="90">90 segundos</option></select></label>
 <label>Como você conduz<select id="display"><option value="celular">Só celular</option><option value="telao">Só telão</option><option value="ambos" selected>Celular + telão</option></select></label>
 <label>Após a explicação<select id="auto"><option value="0">Eu avanço</option><option value="1">Avançar após a devolutiva</option></select></label></div>
 <p class="small" id="display-help"></p><p class="small" id="duration-help">De 1 a 120 minutos, contados a partir de Iniciar campeonato. Explicações, transições e pausas também consomem esse tempo. Ao zerar, a partida encerra com o balanço alcançado.</p><p class="small" id="size-help">O tamanho funciona como máximo desejado: os alunos são distribuídos entre grupos equilibrados. O número de equipes depende de quem entrar.</p><div class="banner" id="format-help"></div>
 <details data-key="tie"><summary>Desempate e acessibilidade</summary><div class="stack"><label>Se a questão extra não resolver<select id="tie"><option value="knowledge">Sorteio registrado</option><option value="reaction">Reação recreativa e, se necessário, sorteio</option></select></label><label>Estímulo comum da reação<select id="stimulus"><option value="both">Visual + som</option><option value="visual">Somente visual</option><option value="audio">Somente som</option></select></label><p class="small">A reação é opcional. Use o mesmo estímulo para todos; considere acesso ao som, visão e mobilidade. O alvo fica fixo. A latência dos aparelhos influencia os milissegundos. Ao concluir a fase, se faltar medida válida de alguém, o empate segue para sorteio. Se o tempo total interromper a fase, o confronto fica sem resultado confirmado.</p></div></details>
 <div class="rule-note" id="estimate" role="status"></div><p class="small">Um aparelho por aluno. Antes de iniciar, você pode ajustar o tempo, sortear e conferir os grupos. Seu painel conduz a sessão e precisa permanecer aberto.</p><button class="primary">Criar sala <span aria-hidden="true">→</span></button></form>
 <details data-key="resume" ${saved?'open':''}><summary>Retomar sala existente</summary><form id="resume" class="code-row"><input id="resume-code" class="code" aria-label="Código para retomar" maxlength="5" value="${saved}" required><button>Retomar</button></form></details>`,'setup')
 estimate()
}
function sizeDescription(sizes){
 const counts=new Map();for(const n of sizes)counts.set(n,(counts.get(n)||0)+1)
 return [...counts].sort((a,b)=>b[0]-a[0]).map(([size,count])=>`${count} ${count===1?'equipe':'equipes'} de ${size}`).join(' e ')
}
function formatName(cfg){return cfg.format==='repechage'?'Com repescagem':'Classificação completa'}
function estimate(){
 const seats=Number($('#seats')?.value||35),minutes=Number($('#minutes')?.value||25),size=Number($('#team-size')?.value||5),format=$('#format').value
 const formation=E.formation(seats,size),questions=Number($('#questions').value),sec=Number($('#sec').value),n=E.roundsFor(formation.teams,format),review=15,seconds=n*((questions+1)*(sec+review)+15+($('#tie').value==='reaction'?40:0)),estimated=Math.ceil(seconds/60),bank=n*(questions+1)
 const extra=bank>36?'Com esta formação, escolha 2 questões por rodada ou aumente o tamanho das equipes para caber no banco de questões.':formation.warning||''
 $('#estimate').textContent=formation.error?formation.error:`Previsão com ${seats} alunos: ${sizeDescription(formation.sizes)} alunos. Até ${n} rodadas e ${n*questions} questões-base, além dos desempates. Referência de cerca de ${minutesText(estimated)} para percorrer a chave, contando questões extras e breves transições. Você decide: estas escolhas serão mantidas.${estimated>minutes?' A estimativa supera o limite escolhido; a partida poderá terminar com uma chave parcial.':''} O limite de ${minutesText(minutes)} encerra a partida mesmo durante uma pausa.${extra?' '+extra:''}`
 $('#format-help').textContent=format==='repechage'?'Primeira derrota: repescagem. Segunda derrota: acompanhar os colegas. Se a equipe da repescagem vencer a primeira final, haverá uma final decisiva.':'Todas seguem disputando suas colocações. Com número ímpar de equipes, pode haver avanço sem confronto, sem pontos ou omissões nessa rodada.'
 const create=$('#setup button:not([type])');if(create)create.disabled=!!formation.error||bank>36
}
function waitPage(text){page('narrow panel stack',`<h1>Chaveamento Muscular</h1><p role="status">${h(text)}</p>${back()}`,'waiting')}
async function lead(c){
 code=c;qr='';mode='host';context.textContent='Professor · '+code
 try{host=await N.host(code,uid,(state,now)=>{S=state;clock=now;if(leaving&&(state.paused||state.phase==='end')){host?.close();location.href='./';return}render()},fail);save('host',code);history.replaceState(null,'','?professor='+code+rehearsal);N.watchTelao(code,t=>{telaoAt=t;if(S&&S.phase==='lobby'&&mode==='host')render()},()=>{});setInterval(()=>{if(S&&S.phase==='lobby'&&mode==='host'&&S.cfg.display==='ambos')render()},15000)}
 catch(e){setup();throw e}
}
function stopWatching(){for(const stop of viewStops)stop();viewStops=[]}
async function connect(c,screen=false){
 code=E.norm(c);qr='';joined=false;P=null;S=null;stopWatching();mode=screen?'screen':'link';waitPage('Localizando a sala '+code+'…')
 try{
  uid=await N.identify();const meta=await N.check(code)
  if(!screen&&meta.dono===uid)throw Error('Você conduz esta sala. Use o painel do professor ou abra o telão.')
  context.textContent=(screen?'Telão · ':'Sala ')+code
  if(screen){const ping=()=>N.beacon(code).catch(()=>{});ping();setInterval(ping,20000)}
  document.documentElement.classList.toggle('tv',!!screen)
  history.replaceState(null,'',(screen?'?telao=':'?sala=')+code+rehearsal)
  let subscribed=false
  viewStops.push(N.watch(N.pub(code),state=>{
   if(!state)return
   if(S?.current?.key!==state.current?.key){staged=-1;pending='';choiceKey=state.current?.key||''}
   if(S?.reactionKey!==state.reactionKey)clearReaction()
   S=state;if(mode==='identity')markTaken();if(state.hostAt&&state.hostAt!==lastHostAt){lastHeartbeat=Date.now();lastHostAt=state.hostAt;const offset=state.hostAt-lastHeartbeat;clock=()=>Date.now()+offset}
   if(!screen&&state.phase==='end'&&P?.eligible&&!joined)accept(P)
   else if(screen||joined)render()
   else if(!subscribed){subscribed=true;viewStops.push(N.watch(N.view(code,uid),accept,fail))}
   updateConnection()
  },fail))
 }catch(e){mode=screen?'screen-error':'join-error';page('narrow panel stack',`<h1>Confira a sala</h1><p>${h(errorMessage(e))}</p>${button('retry','Tentar novamente','primary')}${back()}`,'connect-error')}
}
function identity(){
 mode='identity';icon=Number(save('icon')??-1)
 page('narrow panel stack',`${eyebrow('Sala '+code)}<h1>Quem vai jogar?</h1><form id="identity" class="stack"><label>Sua identificação<input id="nickname" maxlength="18" minlength="2" value="${h(save('name'))}" autocomplete="off" placeholder="Nome ou apelido (mínimo 2 letras)" required></label><div><p id="avatar-title" class="small">Escolha sua figurinha</p><div class="avatars" role="group" aria-labelledby="avatar-title">${E.icons.map((v,i)=>button('icon',v,'',`data-key="${i}" aria-label="${h(E.labels[i])}" aria-pressed="${i===icon}"`)).join('')}</div></div><small>Seu apelido e sua figurinha aparecem na formação da turma. Os resultados públicos são por equipe.</small><button class="primary">Entrar na sala →</button></form>${back()}`,'identity')
 markTaken()
}
// Até 40 alunos cada figurinha é de uma pessoa só: as já escolhidas ficam cinza. Acima de 40, pode repetir.
function markTaken(){
 if(mode!=='identity'||!S)return
 const used=(S.list||[]).length<E.UNIQUE?new Set((S.list||[]).map(p=>p.icon)):new Set()
 app.querySelectorAll('.avatars [data-do="icon"]').forEach(b=>{
  const i=Number(b.dataset.key),taken=used.has(i)&&i!==icon
  b.disabled=taken;b.classList.toggle('taken',taken)
  if(taken)b.setAttribute('aria-label',E.labels[i]+' (já escolhida)')
 })
}
function accept(person){
 if(person?.error||(person?.out&&!(S?.phase==='end'&&person.eligible))){P=person;joined=false;mode='removed';page('narrow panel stack',`<h1>Sala ${code}</h1><p>${h(person.error||'O professor retirou você da sessão. Peça a ele para liberar sua volta. Esta tela muda sozinha quando ele liberar.')}</p>${person.error?button('return','Tentar novamente','primary'):''}${back()}`,'removed');return}
 if(!person){
  if(mode==='sending')return
  if(S.phase!=='lobby'||!S.open||S.size>=S.cfg.seats){mode='unavailable';page('narrow panel stack',`<h1>Sala ${code}</h1><p>${S.phase==='end'?'Esta partida já terminou. Peça o código da próxima sala.':S.size>=S.cfg.seats?'Sala lotada. Peça ao professor para conferir as vagas.':'Novas entradas estão fechadas. Quem já entrou deve usar o mesmo aparelho e navegador.'}</p>${button('retry','Verificar novamente','primary')}${back()}`,'unavailable');return}
  identity();return
 }
 P=person;joined=true;mode='player'
 if(P.rejected&&P.rejected===pending&&!P.log[pending]&&!P.reaction?.[pending]){notify('Resposta não aceita. Confira o prazo e a pausa da sala.');pending=''}
 if(P.log[pending]||P.reaction?.[pending])pending=''
 render()
}
async function join(name,returning=false){
 if(!returning&&(!E.okName(name)||!E.icons[icon]))throw Error('Informe um apelido e escolha uma figurinha.')
 if(!returning){save('name',E.clean(name));save('icon',icon)}
 mode='sending';waitPage('Aguardando confirmação do professor…')
 try{
  await N.request(code,uid,{cmd:'enter',name:name||save('name')||P?.name,icon:icon<0?Number(save('icon')):icon,returning})
  if(!returning)rulesOnce()
  setTimeout(()=>{if(mode==='sending')page('narrow panel stack',`<h1>Aguardando a sala</h1><p>O professor precisa manter seu painel aberto e conectado para confirmar a entrada.</p>${button('retry','Reconectar','primary')}${back()}`,'delayed')},12000)
 }catch(e){identity();throw e}
}
function projection(){return mode==='host'?E.project(S):S}
function team(id){return S.teams.find(t=>t.id===id)}
function teamTag(id){const t=team(id);return t?`<span class="team-tag" style="--team:${t.color}"><i class="team-dot"></i>${h(t.name)}</span>`:'<span class="pill">Equipe em formação</span>'}
function participating(s=projection()){
 return mode!=='player'||!Array.isArray(s.playingTeams)||s.playingTeams.includes(P?.team)
}
function observation(s=projection()){
 if(mode!=='player'||participating(s))return ''
 const t=s.teams.find(t=>t.id===P?.team),eliminated=t?.eliminated||t?.losses>=2,classified=s.cfg.format==='placement'&&t?.place!=null
 const title=eliminated?'Agora, acompanhe a disputa':classified?'Sua colocação está definida':s.current?.tie?'Acompanhe o desempate':'Sua equipe aguarda esta rodada'
 const reason=eliminated?'Sua equipe teve a segunda derrota. As respostas que você já deu continuam no seu balanço.':classified?'Sua equipe concluiu seus confrontos. Acompanhe as decisões dos colegas até o fechamento.':s.current?.tie?'Seu confronto não está neste desempate. Observe as escolhas e a explicação.':s.cfg.format==='repechage'?'Enquanto aguarda o próximo confronto, observe a questão e torça pelas equipes.':'Sua equipe não tem confronto agora. Acompanhe as decisões dos colegas.'
 return `<aside class="banner spectator" role="status"><strong>${title}</strong><p>${reason}</p><small>Esta questão não entra na sua pontuação nem conta como omissão.</small></aside>`
}
function teamsOverview(s=projection()){
 return `<details data-key="team-overview"><summary>Equipes e situação · ${s.teams.length}</summary><div class="team-overview">${s.teams.map(t=>`<div class="team-summary">${teamTag(t.id)}<span class="small">${t.size??t.members?.length??0} ${(t.size??t.members?.length??0)===1?'participante':'participantes'}${s.cfg.format==='repechage'&&s.phase!=='lobby'?' · '+(t.eliminated||t.losses>=2?'Disputa encerrada':t.losses===1?'Repescagem':'Chave principal'):''}</span></div>`).join('')}</div></details>`
}
function waitsHTML(ids){
 return ids?.length?`<div class="rule-note"><strong>Aguardaram esta rodada:</strong> ${ids.map(id=>h(team(typeof id==='string'?id:id.id)?.name||id)).join(', ')}. Sem pontos ou omissões por aguardar.</div>`:''
}
function link(screen=false){const u=new URL('./',location.href);u.search=screen?'telao='+code:'sala='+code;return u.href}
function invite(screen=false){
 qr||=codeSVG(link()).replace('<svg','<svg class="qr" role="img" aria-label="QR de entrada da sala"')
 return `<div class="invite center">${eyebrow('Código da sala')}<div class="digits">${code}</div>${qr}<small>Aponte a câmera ou digite o código.</small>${screen?'':`<div class="invite-actions stack tight">${button('copy','Copiar link','small')}<a class="btn ghost small" href="${link(true)}" target="_blank" rel="noopener">Abrir telão ↗</a></div>`}</div>`
}
function rosterHTML(){
 return `<div class="roster" data-scroll="roster">${Object.entries(S.people).map(([id,p])=>`<div class="person-row"><div class="person-name">${avatar(p)}<div class="online ${clock()-p.last>60000?'absent':''}">${p.out?'Retirado':clock()-p.last>60000?'Sem sinal recente':'Na sala'}</div></div>${S.phase==='lobby'&&!p.out?`<select aria-label="Equipe de ${h(p.name)}" data-person="${id}"><option value="">A sortear</option>${S.teams.map(t=>`<option value="${t.id}" ${t.id===p.team?'selected':''}>${h(t.name)}</option>`).join('')}</select>`:teamTag(p.team)}${!p.out?button('remove','×','icon-button',`data-key="${id}" aria-label="Retirar ${h(p.name)} da sessão"`):button('readmit','Liberar volta','ghost small',`data-key="${id}"`)}</div>`).join('')||'<p class="small">Os alunos aparecerão aqui após entrar.</p>'}</div>`
}
let telaoAt=0
function telaoStatus(){
 const d=S.cfg.display
 if(d==='celular')return '<p class="small">Modo só celular: a sala já recebe alunos.</p>'
 if(d==='telao')return '<p class="small">Modo só telão: projete esta tela. Os controles ficam aqui.</p>'
 const on=Date.now()-telaoAt<45000
 return `<p class="small ${on?'good':''}" id="telao-on">${on?'✓ Telão conectado.':'Telão ainda não conectado. Abra o telão e depois libere a entrada.'}</p>`
}
function lobby(){
 const s=projection(),teacher=mode==='host',formation=s.cfg.teamSize?E.formation(s.size,s.cfg.teamSize):null
 const formationText=formation?`${s.cfg.teamSize} por equipe, no máximo desejado · ${s.size?sizeDescription(formation.sizes):'aguardando alunos'}`:`${s.cfg.teams} equipes`
 const timeNote=E.hasTimeLimit(s)?`<p class="small" id="lobby-time-help">Limite aplicado: <strong>${minutesText(s.cfg.minutes)}</strong>, a partir do início. Explicações e pausas também contam. O relógio ainda não começou.</p>`:''
 if(mode==='player')return `<section class="panel stack"><div class="between">${eyebrow('Sala '+code)}${pill(s.size+' / '+s.cfg.seats)}</div><h1>Você entrou!</h1><p>${avatar(P)}</p>${teamTag(s.assigned?P.team:null)}<div class="banner">Aguarde o início. ${s.assigned&&P.team?'Sua equipe está definida; confira os colegas com o professor.':'O professor vai sortear as equipes.'}</div><p>${h(formatName(s.cfg))} · ${s.cfg.questions} perguntas por rodada · ${s.cfg.sec} segundos para decidir.</p>${timeNote}<p class="small">${s.cfg.format==='repechage'?'Sua equipe volta pela repescagem após a primeira derrota. Nos intervalos, acompanhe os confrontos.':'As equipes disputam o título e as demais colocações.'} Converse com seu time e confirme sua própria resposta no aparelho quando for sua vez.</p>${button('rules','Regras do campeonato','ghost')}${back('Sair da tela')}</section>`
 const cannot=teacher?E.canStart(S):''
 return `<div class="lobby"><section class="panel">${invite(!teacher)}</section><section class="stack"><div class="between"><div>${eyebrow('Campeonato · sala '+code)}<h1>${s.size} alunos na sala</h1></div>${pill(s.cfg.seats-s.size+' vagas')}</div><p class="small">${s.open?'Entradas abertas':'Entradas fechadas'} · ${h(formatName(s.cfg))} · ${s.cfg.questions} questões por rodada</p><div class="rule-note">${h(formationText)}${formation?.warning?'<br>'+h(formation.warning):''}</div>
 ${teacher?`${s.cfg.teamSize?`<div class="formation-control"><label>Tamanho desejado da equipe<input id="lobby-team-size" type="number" min="2" max="15" step="1" value="${s.cfg.teamSize}"></label>${button('formation','Aplicar tamanho','ghost small')}</div><p class="small" id="lobby-preview">A distribuição usa quem entrou na sala. Aplicar outro tamanho pede um novo sorteio.</p>`:''}${E.hasTimeLimit(s)?`<div class="formation-control"><label>Tempo máximo da partida (min)<input id="lobby-minutes" type="number" min="1" max="120" step="1" value="${s.cfg.minutes}" aria-describedby="lobby-time-help"></label>${button('duration','Aplicar tempo','ghost small')}</div>${timeNote}`:''}${telaoStatus()}<div class="row">${button('gate',S.open?'Fechar novas entradas':'Liberar entrada',S.open?'ghost small':'primary small')}${button('draw',S.draw?'Sortear de novo':'Sortear equipes','',formation?(formation.error?'disabled':''):(s.size>=s.cfg.teams?'':'disabled'))}</div>${button('start','Iniciar campeonato →','primary',cannot?'disabled':'')}<p class="small">${h(cannot||'Confira a formação abaixo. Iniciar utiliza exatamente estas equipes.')}</p>${s.assigned?teamsOverview(s):''}${rosterHTML()}<div class="row">${button('leave','Sair sem encerrar','ghost small')}${button('finish','Encerrar aula','ghost danger small')}</div>`:
 `<div class="banner">Entre pelo QR. Escolha seu apelido e uma figurinha; depois aguarde o professor.</div>${timeNote}<div class="row">${s.list?.map(p=>`<span class="pill">${avatar(p)}${p.team?' · '+h(team(p.team)?.name):''}</span>`).join('')||'Aguardando participantes.'}</div>`}
 </section></div>`
}
function matchesHTML(matches=projection().matches){
 if(!matches?.length)return ''
 return `<div class="match-grid ${mode==='player'?'compact':''}">${matches.map(m=>{
 const a=team(m.a),b=team(m.b),score=(v)=>v?percent(v.correct,v.opportunities):'—'
 return `<div class="match"><small>${h(m.label||(m.from===1&&m.to===2?'Disputa do título':m.from===m.to-1?'Disputa de '+m.from+'º–'+m.to+'º':'Faixa '+m.from+'º–'+m.to+'º'))}</small><div class="pair ${m.winner===m.a?'win':''}"><span>${h(a?.name)} ${m.winner===m.a?'✓':''}</span><span class="score">${score(m.scoreA)}</span></div>${b?`<div class="vs">VERSUS</div><div class="pair ${m.winner===m.b?'win':''}"><span>${h(b.name)} ${m.winner===m.b?'✓':''}</span><span class="score">${score(m.scoreB)}</span></div>`:`<p class="small">${m.winner?'Avanço sem confronto':'Aguarda esta rodada'} · sem pontos ou omissões.</p>`}${m.reason?`<small>${h(m.reason)}${m.reactionA?.complete&&m.reactionB?.complete?'<br>'+ms(m.reactionA.mean)+' × '+ms(m.reactionB.mean):''}</small>`:''}</div>`
 }).join('')}</div>`
}
function abrirTurma(){
 if(!window.TurmaAoVivo||!S)return
 const fim=S.phase==='end'
 window.TurmaAoVivo.abrir({titulo:'Chaveamento Muscular',sala:code,encerrada:fim,itens:()=>Object.values(S.people).map(p=>{
  const d=E.personal(S,p),t=(S.teams||[]).find(x=>x.id===p.team),pos=d.place??null
  const st=p.out?'Retirado':fim?'Concluiu':t?'Na equipe':'Na sala'
  return {nome:p.name,avatar:E.icons[p.icon]||'🔬',situacao:st,resumo:t?t.name+(d.total?' · '+d.hits+' de '+d.total:''):'Aguardando o sorteio',
   linhas:[['Equipe',t?.name||'—'],['Acertos',d.hits+' de '+d.total],['Respondidas',String(d.answered)],['Sem resposta',String(d.missing)],['Colocação da equipe',pos?pos+'º lugar':'Não definida']]}
 })})
}
function controls(){
 return `<section class="tools panel stack"><div class="between">${eyebrow('Professor')}${button('turma','Turma · relatórios','small')}${button('room','Sala','small')}</div><div class="stack tight">${button(S.paused?'resume':'pause',S.paused?'Retomar':'Pausar','ghost',timeExpired()?'disabled':'')}${button('next',S.phase==='stage'?'Iniciar próxima rodada →':S.phase==='feedback'?'Continuar →':'Encerrar esta fase →','primary',S.paused||timeExpired()?'disabled':'')}</div><small>${S.phase==='question'?'Encerrar a fase fecha o envio de quem está disputando.':S.phase==='stage'?'Confira os resultados e inicie os próximos confrontos.':'Acompanhe as explicações antes de avançar.'}${E.hasTimeLimit(S)?' Pausar interrompe a fase; o tempo da partida continua.':''}</small></section>`
}
function bar(stat){
 const total=stat.total||0
 return `<div class="stat-bar" role="img" aria-label="${stat.hits} acertos, ${stat.errors} erros e ${stat.missing} sem resposta, em ${total} oportunidades${stat.interrupted?', '+stat.interrupted+' interrompidas pelo limite fora dessa contagem':''}"><span class="hits" style="width:${total?stat.hits/total*100:0}%"></span><span class="errors" style="width:${total?stat.errors/total*100:0}%"></span><span class="missing" style="width:${total?stat.missing/total*100:0}%"></span></div><div class="legend"><span><i style="background:var(--teal)"></i>${stat.hits} acertos</span><span><i style="background:#f7aa80"></i>${stat.errors} erros</span><span><i style="background:#758492"></i>${stat.missing} sem resposta</span></div>${stat.interrupted?`<p class="small interruption">${stat.interrupted} ${stat.interrupted===1?'participação interrompida':'participações interrompidas'} pelo limite, fora da contagem de erros e omissões.</p>`:''}`
}
function questionHTML(){
 const s=projection(),q=E.question(S),feedback=S.phase==='feedback',personal=P?.personal?.records.find(r=>r.key===q.key),selection=P?.log?.[q.key]?.pick,sent=Number.isInteger(selection),player=mode==='player',plays=participating(s)
 const options=q.options.map((option,i)=>{
 const selected=staged===i,correct=feedback&&q.correct===i,wrong=feedback&&selection===i&&!correct
 return player&&plays&&!feedback?button('pick',`<span class="letter">${'ABCD'[i]}</span><span>${h(option)}</span>`,`option ${(sent?selection===i:selected)?'selected':''}`,`data-key="${i}" aria-pressed="${sent?selection===i:selected}" ${sent||pending||S.paused||timeExpired()?'disabled':''}`):
 `<div class="option static ${correct?'correct':wrong?'wrong':''}"><span class="letter">${correct?'✓':'ABCD'[i]}</span><span>${h(option)}</span></div>`
 }).join('')
 let response=''
 if(player&&plays&&!feedback)response=`<div class="answer-actions"><span class="answer-state ${sent?'accepted':''}" role="status">${sent?'✓ Resposta confirmada. Aguarde a explicação.':pending?'Enviando… aguarde a confirmação.':timeExpired()?'Tempo da partida encerrado. Aguarde o balanço.':S.paused?'Partida pausada pelo professor.':staged>=0?'Alternativa marcada. Confirme para enviar.':'Marque uma alternativa.'}</span>${!sent?button('confirm','Confirmar resposta','primary',staged<0||pending||S.paused||timeExpired()?'disabled':''):''}</div>`
 if(feedback)response=`<div class="explanation"><strong>${player&&plays?(personal?.missing?'Sem resposta registrada':personal?.hit?'Você acertou':'Vamos rever o mecanismo'):'O mecanismo por trás da resposta'}</strong><p>${h(q.explanation)}</p>${personal&&!personal.hit&&!personal.missing?`<p class="small">Sua escolha: ${h(personal.choice)}. ${h(personal.why)}</p>`:''}</div>`
 const stat=s.stats.find(a=>a.key===q.key),eligible=mode==='host'?E.roster(S).filter(p=>p.eligible&&(!Array.isArray(s.playingTeams)||s.playingTeams.includes(p.team))):[],progress=eligible.filter(p=>p.log[q.key]).length
 return `<section class="panel question-panel">${observation(s)}<div class="question-meta"><span>${h(q.topic)} · ${h(kinds[q.kind])}</span><span>${q.tie?'Questão de desempate':`Questão ${S.q+1} / ${S.cfg.questions}`}</span></div><h1 class="question-title">${h(q.prompt)}</h1><div class="options">${options}</div>${response}
 ${feedback&&stat?`<div style="margin-top:18px">${bar(stat)}<p class="small" style="margin-top:10px">${stat.hits} acertos em ${stat.n} respostas enviadas (${percent(stat.hits,stat.n)}). Base: ${stat.total} participantes em disputa nesta questão.</p></div>`:mode==='host'?`<p class="small" style="margin:16px 0 0">${progress} de ${eligible.length} respostas confirmadas. Quem acompanha não entra nessa contagem.</p>`:''}</section>`
}
function stageHTML(){
 const s=projection(),n=s.stage+1
 return `<section class="panel stack"><div class="between">${eyebrow('Rodada '+n+' concluída')}<span class="trophy" aria-hidden="true">✦</span></div><h1>O campeonato continua</h1><p>${s.cfg.format==='repechage'?'A primeira derrota leva à repescagem; a segunda encerra a disputa pelo título. Acompanhe abaixo o caminho das equipes.':'As equipes seguem disputando o título e as demais colocações.'}</p>${matchesHTML()}${waitsHTML(s.stages.at(-1)?.waits)}${teamsOverview(s)}<p class="small">Acertos e oportunidades da rodada definem a proporção. A questão extra e o critério efetivamente usado aparecem nos confrontos.</p>${mode!=='host'?'<div class="banner">Aguarde o professor iniciar a próxima rodada.</div>':''}</section>`
}
function summaryMetrics(p){
 if(!p.total&&!p.interrupted)return '<p class="rule-note" role="status">Você terminou sem disputar uma questão. A sala encerrou antes de sua primeira oportunidade. Nenhum erro ou omissão foi registrado para você.</p>'
 return `<div class="metric-grid"><div class="metric"><strong>${p.hits}</strong><span>acertos em ${p.answered} envios</span></div><div class="metric"><strong>${p.answered-p.hits}</strong><span>respostas incorretas</span></div><div class="metric"><strong>${p.missing}</strong><span>sem resposta · ${p.total} oportunidades</span></div></div>${p.interrupted?`<p class="rule-note interruption">${p.interrupted} ${p.interrupted===1?'questão interrompida':'questões interrompidas'} pelo limite antes de você responder. Esse corte não entra como erro ou omissão, nem no total de oportunidades acima.</p>`:''}`}
function recordHTML(r){
 return `<details data-key="${h(r.key)}" class="review-item"><summary><strong>${r.interrupted?'◷':r.missing?'○':r.hit?'✓':'↺'}</strong> ${h(r.topic)} · etapa ${r.stage+1}${r.tie?' · desempate':''}${r.interrupted?' · interrompida':''}</summary><div><h3>${h(r.prompt)}</h3><span class="feedback-tag ${r.interrupted?'neutral':r.hit?'':'wrong'}">${r.interrupted?'Interrompida pelo limite':r.missing?'Sem resposta':r.hit?'Acerto':'Rever'}</span><p class="answer"><strong>${r.interrupted?'Registro':'Sua resposta'}:</strong> ${h(r.choice)}</p>${r.questionInterrupted?`<p class="small interruption">${r.interrupted?'O limite da partida interrompeu esta pergunta. Não conta como erro nem omissão.':'Sua resposta foi preservada; a pergunta foi interrompida pelo limite da partida.'}</p>`:''}<p class="answer"><strong>Resposta esperada:</strong> ${h(r.right)}</p><p class="answer">${h(r.explanation)}</p>${!r.hit&&!r.missing&&!r.interrupted?`<p class="small">${h(r.why)}</p>`:''}</div></details>`
}
function rankingHTML(){
 const rows=projection().ranking
 return `${!rows.some(r=>r.place!==null)?'<p class="rule-note">Nenhuma colocação foi definida. Os dados registrados permanecem disponíveis abaixo.</p>':''}<div class="rank-list">${rows.map(r=>`<div class="rank-row ${r.place===1?'champion':''}"><strong class="place">${r.place==null?'—':r.place+'º'}</strong><span class="rank-name">${teamTag(r.id)}</span><span class="small">${r.correct} / ${r.opportunities}<br>${percent(r.correct,r.opportunities)} nas questões-base</span></div>`).join('')}</div><small>A colocação vem dos confrontos concluídos; o traço indica uma posição ainda não definida. ${S.cfg.format==='repechage'?'Equipes eliminadas na mesma rodada compartilham a colocação. ':''}Os acertos consideram somente oportunidades de participação e não refazem a chave.</small>`
}
function hardestHTML(){
 const rows=[...projection().stats].filter(a=>a.errors>0&&a.n>0).sort((a,b)=>b.errors/b.n-a.errors/a.n||b.errors-a.errors).slice(0,3)
 if(!rows.length)return `<div class="banner">${projection().stats.some(a=>a.n>0)?'Não houve erro nas respostas enviadas. Consulte as omissões separadamente e escolha um mecanismo para explicar.':'Nenhuma resposta foi registrada nas questões encerradas.'}</div>`
 return `<div class="stack">${rows.map(a=>`<article class="evidence"><div class="between">${eyebrow(a.topic)}${pill(a.errors+' erros / '+a.n+' envios')}</div><h3 style="line-height:1.3">${h(a.prompt)}</h3>${bar(a)}<p style="margin-top:12px">${h(a.explanation)}</p></article>`).join('')}</div>`
}
function endHTML(){
 const s=projection(),rank=s.ranking.find(r=>r.place===1),p=P?.personal,tabs=[['summary','Balanço'],['bracket','Histórico da chave'],['review',mode==='player'?'Minhas respostas':'Questões da turma']]
 const total=s.stats.reduce((a,r)=>a+r.total,0),n=s.stats.reduce((a,r)=>a+r.n,0),hits=s.stats.reduce((a,r)=>a+r.hits,0),interrupted=s.stats.reduce((a,r)=>a+(r.interrupted||0),0)
 let content=''
 if(tab==='summary')content=`<div class="stack">${p?summaryMetrics(p):`<div class="metric-grid"><div class="metric"><strong>${s.done.length}</strong><span>questões registradas${s.stats.some(a=>a.questionInterrupted)?' · inclui interrupção':''}</span></div><div class="metric"><strong>${hits} / ${n}</strong><span>acertos / respostas</span></div><div class="metric"><strong>${total-n}</strong><span>omissões / ${total} oportunidades</span></div></div>${interrupted?`<p class="rule-note interruption">${interrupted} ${interrupted===1?'participação interrompida':'participações interrompidas'} pelo limite, fora da contagem de erros, omissões e oportunidades.</p>`:''}`}<h2>${mode==='player'?'Leve uma evidência para a conversa':'Pontos para retomar'}</h2>${hardestHTML()}<div class="rule-note"><strong>Para conversar:</strong> escolha uma questão da sessão. Que estrutura e mecanismo explicam a resposta, e qual registro sustenta sua explicação?</div>${mode==='player'?`<label>Sua reflexão (opcional, só neste aparelho)<textarea id="reflection" rows="3" maxlength="1000" placeholder="O que você observou e o que investigaria?">${h(save('reflection.'+code+'.'+uid))}</textarea></label>`:''}${rankingHTML()}</div>`
 if(tab==='bracket')content=`<div class="stack">${s.stages.map(stage=>`<section class="stack"><h2>${h(stage.label)}</h2>${stage.interrupted?'<p class="rule-note interruption">Rodada interrompida pelo limite. Os registros foram preservados; esta rodada não definiu vencedores nem novas colocações.</p>':''}${matchesHTML(stage.matches)}${waitsHTML(stage.waits)}</section>`).join('')||'<p>Nenhuma rodada foi concluída.</p>'}${rankingHTML()}</div>`
 if(tab==='review')content=mode==='player'?`<div class="stack">${summaryMetrics(p||{hits:0,answered:0,missing:0,total:0})}<div class="details-list">${p?.records.map(recordHTML).join('')||'<p>Sem decisões registradas nesta sessão.</p>'}</div></div>`:
 `<div class="details-list">${s.stats.map(a=>`<details data-key="${a.key}"><summary>${h(a.topic)} · etapa ${a.stage+1} · ${a.hits}/${a.n} acertos${a.questionInterrupted?' · interrompida':''}</summary><div><h3 style="line-height:1.35">${h(a.prompt)}</h3>${bar(a)}${a.questionInterrupted?'<p class="small interruption">Pergunta interrompida pelo limite da partida. Respostas confirmadas no prazo foram preservadas.</p>':''}<p style="margin-top:15px">${h(a.explanation)}</p></div></details>`).join('')||'<p>Sem questões encerradas.</p>'}</div>`
 return `<section class="panel stack"><div class="end-hero"><div>${eyebrow(s.reason)}<h1>${rank?'Equipe '+h(rank.name):'Sessão encerrada'}</h1><p>${rank?'Campeã desta sala. Consulte os confrontos e as decisões que construíram o resultado.':'A partida foi encerrada sem completar a classificação.'}</p></div><div class="badge"><span class="trophy" aria-hidden="true">${rank?'🏆':'◷'}</span></div></div>${E.hasTimeLimit(s)&&s.startedAt!=null?`<p class="rule-note">Tempo utilizado: <strong>${clockText(s.timeLimitMs-E.durationLeft(s,clock()))}</strong> de ${clockText(s.timeLimitMs)}.${s.finishKind==='time'?' O limite foi atingido. Apenas colocações determinadas por rodadas concluídas foram confirmadas.':''}</p>`:''}<div class="tabs" role="group" aria-label="Consultar resultados">${tabs.map(([id,title])=>button('tab',title,'ghost',`data-key="${id}" aria-pressed="${tab===id}"`)).join('')}</div>${content}
 <div class="row">${mode==='host'?button('turma','Turma · relatórios','primary')+button('csv','Exportar resultados (.csv)')+button('new','Nova sala'):''}${back()}${button('sources','Fontes','ghost small')}</div><small>Resultados da sessão: não são nota automática, diagnóstico ou medida isolada de aprendizagem.</small></section>`
}
function durationHTML(s){
 if(!E.hasTimeLimit(s)||s.deadlineAt==null)return ''
 return `<section class="duration-panel" id="duration-panel" aria-label="Limite de tempo da partida"><div class="duration-value"><span>Tempo da partida</span><strong id="duration-clock" role="timer" aria-label="Tempo restante da partida">${clockText(E.durationLeft(s,clock()))}</strong></div><p id="duration-note" role="status"></p></section>`
}
function render(force=false){
 if(!S||!['host','player','screen'].includes(mode))return
 const key=mode+':'+S.phase+':'+S.seq+':'+(S.phase==='end'?tab:'')
 if(S.phase==='end'&&!lastKey.startsWith(mode+':end:')&&pop.open)pop.close()
 if(S.phase==='reaction'&&mode==='player'&&participating()&&!force&&lastKey===key&&reaction&&!P?.reaction?.[S.reactionKey]){
  if(S.paused)abortReaction()
  displayReaction()
  const status=$('#reaction-status');if(status)status.textContent=P?.reaction?.[S.reactionKey]?'✓ Tentativas confirmadas. Aguarde a turma.':S.paused?'Partida pausada. Aguarde o professor.':pending?'Enviando tentativas…':reaction.status||''
  tick();return
 }
 if(S.phase!=='reaction'||!participating())clearReaction()
 const s=projection(),head=`${durationHTML(s)}<div class="arena-top"><div><div class="phase-tag">Rodada <strong>${s.stage+1}</strong> · ${h(String(s.stageLabel).replace(/^Rodada \d+ · /,''))}</div>${mode==='player'?teamTag(P.team):eyebrow(mode==='host'?'Painel privado':'Telão da turma')}</div><div class="row">${S.paused?pill('Pausado'):''}${S.limit?'<div class="phase-clock"><span>Tempo da fase</span><strong class="clock" id="clock" aria-label="Tempo restante da fase"></strong></div>':''}</div></div>${S.limit?'<div class="timebar" aria-hidden="true"><span id="timefill"></span></div>':''}`
 let body=S.phase==='lobby'?lobby():S.phase==='end'?endHTML():`<div class="game">${head}${S.phase==='stage'?stageHTML():S.phase==='reaction'?reactionHTML():questionHTML()}<div class="arena-bottom">${S.phase==='stage'?'':`<details data-key="matches" ${mode==='screen'?'open':''}><summary>Confrontos da etapa</summary><div>${matchesHTML()}</div></details>`}${mode==='host'?controls():''}</div></div>`
 page((S.phase==='lobby'&&mode==='player'?'narrow':S.phase==='end'?'mid':'')+(mode==='screen'?' projection':''),body,key)
 if(S.phase==='reaction'&&mode==='player'&&participating())restoreReaction()
}
function room(){
 modal('Sala '+code,`<div class="grid2"><div>${invite()}</div><div class="stack"><p class="small">Sair do painel não encerra a partida. Pause antes de trocar de aparelho. Quem retorna deve usar a mesma conta ou identidade anônima.${E.hasTimeLimit(S)?' O tempo máximo continua contando durante a pausa e enquanto o painel estiver fechado.':''}</p>${button('leave','Sair do painel','ghost')}${button('finish','Encerrar sala','danger')}</div></div><h3>Participantes</h3>${rosterHTML()}`)
}
function tick(){
 if(!S)return
 const left=E.left(S,clock()),n=$('#clock'),f=$('#timefill')
 if(n){n.textContent=Math.ceil(left/1000)+'s';n.classList.toggle('urgent',left<7000)}
 if(f)f.style.width=(S.limit?Math.min(100,Math.max(0,left/S.limit*100)):0)+'%'
 const total=E.durationLeft(S,clock()),timer=$('#duration-clock'),panel=$('#duration-panel'),note=$('#duration-note'),expired=timeExpired()
 if(timer)timer.textContent=clockText(total)
 if(panel){panel.classList.toggle('urgent',total<=120000);panel.classList.toggle('expired',expired)}
 if(note){
  const message=expired?'Tempo esgotado. Aguardando o balanço; respostas confirmadas no prazo serão preservadas.':total<=60000?'Último minuto. A partida encerrará ao zerar, inclusive se estiver pausada.':total<=120000?'Restam até 2 minutos. A partida encerrará ao zerar.':S.paused?'A fase está pausada. O tempo total da partida continua contando.':`Limite de ${minutesText(S.cfg.minutes)}. Explicações e pausas também contam.`
  if(note.textContent!==message)note.textContent=message
 }
 for(const el of document.querySelectorAll('[data-do="pick"],[data-do="confirm"],[data-do="reactStart"],[data-do="reactTap"],[data-do="reactSkip"],[data-do="next"],[data-do="nextConfirmed"],[data-do="pause"],[data-do="resume"]')){
  if(expired){if(!('clockWasDisabled'in el.dataset))el.dataset.clockWasDisabled=String(el.disabled);el.disabled=true}
  else if('clockWasDisabled'in el.dataset){el.disabled=el.dataset.clockWasDisabled==='true';delete el.dataset.clockWasDisabled}
 }
 if(expired&&reaction?.running){abortReaction();reaction.status='Tempo da partida encerrado. Aguarde o balanço.';displayReaction()}
 updateConnection()
}
function updateConnection(){
 const el=$('#connection'),away=!navigator.onLine,late=mode!=='host'&&joined&&S?.phase!=='end'&&lastHeartbeat&&Date.now()-lastHeartbeat>35000
 el.hidden=!away&&!late
 if(away)el.textContent='Sem conexão. As respostas precisam de confirmação da sala; aguarde a rede.'
 else if(late)el.textContent='O painel do professor está sem sinal recente. Aguarde a sincronização; suas respostas aceitas estão preservadas.'
}
setInterval(tick,200)
setInterval(()=>{if(joined&&S?.phase!=='end'&&!document.hidden)N.request(code,uid,{cmd:'ping'}).catch(fail)},24000)

function reactionHTML(){
 const s=projection(),stimulus={visual:'visual',audio:'auditivo',both:'visual e auditivo'}[s.cfg.stimulus]
 if(mode==='player'&&!participating(s))return `<section class="panel stack">${observation(s)}<h1>Desempate de reação</h1><p>Somente as equipes empatadas fazem as tentativas. Acompanhe os confrontos enquanto a rodada é resolvida.</p>${matchesHTML()}</section>`
 if(mode!=='player')return `<section class="panel stack"><div class="between">${eyebrow('Desempate opcional')}<span class="trophy" aria-hidden="true">⚡</span></div><h1>Pênaltis de reação</h1><p>Treino e três tentativas, com estímulo ${stimulus} e alvo fixo em cada aparelho.</p><div class="rule-note">A menor média das medianas pessoais decide os confrontos ainda empatados. É preciso haver medida válida de todos os integrantes dos dois times. Ao concluir esta fase, se faltar medida válida, haverá sorteio.${E.hasTimeLimit(s)?' Se o tempo total interromper a fase, o confronto fica sem resultado confirmado.':''}</div><div class="row">${s.reactionReady?.map(r=>pill(h(team(r.id)?.name)+': '+r.submitted+' / '+r.total+' envios')).join('')}</div><p class="small">Os tempos dependem do aparelho. Esta é uma brincadeira de desempate, sem interpretação clínica. Só os confrontos ainda empatados usam a reação para a classificação.</p></section>`
 const submitted=P.reaction?.[s.reactionKey]
 return `<section class="panel stack"><div class="between">${eyebrow('Pênaltis de reação')}${teamTag(P.team)}</div><h1>Espere o sinal</h1><p class="small">Estímulo ${stimulus}. Mantenha o dedo perto do alvo. Um treino e três tentativas; não toque antes do sinal.</p>
 ${submitted?`<div class="banner">✓ Tentativas confirmadas. ${submitted.median!==null?'Sua mediana: '+ms(submitted.median)+'.':'Sem duas medidas válidas; o registro não vira zero.'}</div><div class="reaction-tries">${submitted.attempts.map(a=>`<span>${a.ms===null?h(a.reason):ms(a.ms)}</span>`).join('')}</div>`:
 `<button class="reaction-zone" type="button" data-do="reactTap" id="reaction-zone" aria-label="Alvo fixo do tempo de reação" ${timeExpired()?'disabled':''}>Prepare-se</button><div id="reaction-status" class="small center" role="status"></div><div class="reaction-tries" id="reaction-tries"></div><div class="row">${button('reactStart','Treinar e começar','primary',S.paused||timeExpired()?'disabled':'')}${s.cfg.stimulus!=='visual'?button('soundTest','Ouvir som de teste','ghost'):''}</div>${button('reactSkip','Não consigo usar este estímulo','ghost small',timeExpired()?'disabled':'')}`}
 <p class="small">Toque, Enter ou espaço. Antecipação (&lt; 120 ms) e atraso (&gt; 2 s) são inválidos. Aparelho e conexão influenciam a experiência; isso não mede capacidade ou saúde.</p></section>`
}
function clearReaction(){if(reaction){clearTimeout(reaction.timer);clearTimeout(reaction.expire);clearTimeout(reaction.next)}reaction=null}
function restoreReaction(){
 if(P.reaction?.[S.reactionKey])return
 if(!reaction||reaction.key!==S.reactionKey){
  let stored;try{stored=JSON.parse(save('reaction.'+code+'.'+uid+'.'+S.reactionKey)||'null')}catch{}
  reaction={key:S.reactionKey,attempts:stored?.attempts||[],trained:stored?.trained||false,running:false,go:false,status:'Aguarde o sinal; o alvo permanece no mesmo lugar.'}
 }
 displayReaction()
}
function displayReaction(){
 const area=$('#reaction-zone'),status=$('#reaction-status'),tries=$('#reaction-tries'),start=$('[data-do="reactStart"]')
 if(!reaction||!area)return
 area.className='reaction-zone'+(reaction.running?(reaction.go&&S.cfg.stimulus!=='audio'?' go':' wait'):'')
 area.textContent=reaction.running?(S.cfg.stimulus==='audio'?'Ouça e toque':reaction.go?'TOQUE!':'Aguarde o sinal…'):reaction.attempts.length===3?'Tentativas concluídas':reaction.trained?'Pronto para as tentativas':'Faça o treino'
 if(status)status.textContent=reaction.status
 if(tries)tries.innerHTML=reaction.attempts.map((a,i)=>`<span>${i+1} · ${a.ms===null?'Inválido':ms(a.ms)}</span>`).join('')
 if(start){start.disabled=!!reaction.running||S.paused||!!pending||timeExpired();start.textContent=reaction.attempts.length===3?'Reenviar tentativas':reaction.trained?'Continuar tentativas':'Treinar e começar'}
}
async function audioReady(){ac??=new(window.AudioContext||window.webkitAudioContext)();await ac.resume()}
function tone(){
 if(!ac||ac.state!=='running')return
 const osc=ac.createOscillator(),gain=ac.createGain()
 osc.frequency.value=880;osc.connect(gain);gain.connect(ac.destination)
 gain.gain.setValueAtTime(.14,ac.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.2)
 osc.start();osc.stop(ac.currentTime+.21)
}
async function startReaction(){
 if(!reaction||reaction.running||S.paused||S.phase!=='reaction'||!participating()||pending||document.hidden||!navigator.onLine||timeExpired())return
 if(reaction.attempts.length===3)return sendReaction()
 const session=reaction
 if(S.cfg.stimulus!=='visual')try{await audioReady()}catch{notify('Não foi possível emitir som. Use a opção de indisponibilidade e avise o professor.');return}
 if(reaction!==session||S.paused||S.phase!=='reaction'||timeExpired())return
 reaction.running=true;reaction.go=false;reaction.status=reaction.trained?'Tentativa '+(reaction.attempts.length+1)+' de 3.':'Treino: esta tentativa não entra no resultado.'
 displayReaction()
 const key=reaction.key
 reaction.timer=setTimeout(()=>{
  if(!reaction||reaction.key!==key||S.paused||S.phase!=='reaction'||timeExpired())return
  reaction.go=true;reaction.started=performance.now()
  if(S.cfg.stimulus!=='visual')tone()
  displayReaction()
  reaction.expire=setTimeout(()=>finishReaction(null,'tempo esgotado'),2000)
 },1400+crypto.getRandomValues(new Uint16Array(1))[0]%1600)
}
function tapReaction(){
 if(!reaction?.running||S.paused||timeExpired())return
 if(!reaction.go)return finishReaction(null,'antecipação')
 const value=performance.now()-reaction.started
 finishReaction(value>=120&&value<=2000?value:null,value<120?'antecipação':'tempo esgotado')
}
function finishReaction(value,reason=''){
 if(!reaction?.running||timeExpired())return
 clearTimeout(reaction.timer);clearTimeout(reaction.expire);reaction.running=false;reaction.go=false
 if(!reaction.trained){reaction.trained=true;reaction.status=value===null?'Treino encerrado: '+reason+'. Agora valem as próximas três.':'Treino: '+ms(value)+'. Agora valem as próximas três.'}
 else{reaction.attempts.push({ms:value===null?null:Math.round(value*10)/10,...(value===null?{reason}:{})});reaction.status=value===null?'Tentativa inválida: '+reason+'.':'Registrado: '+ms(value)+'.'}
 save('reaction.'+code+'.'+uid+'.'+reaction.key,JSON.stringify({attempts:reaction.attempts,trained:reaction.trained}))
 displayReaction()
 if(reaction.attempts.length===3){sendReaction().catch(fail);return}
 const key=reaction.key
 reaction.next=setTimeout(()=>{if(reaction?.key===key&&!S.paused&&S.phase==='reaction'&&!timeExpired())startReaction().catch(fail)},900)
}
function abortReaction(){
 if(!reaction)return
 clearTimeout(reaction.timer);clearTimeout(reaction.expire);clearTimeout(reaction.next);reaction.running=false;reaction.go=false
 reaction.status='Tentativa interrompida. Retome quando a sala estiver disponível.'
 displayReaction()
}
async function sendReaction(){
 if(!reaction||S.phase!=='reaction'||!participating()||P.reaction?.[reaction.key]||timeExpired())return
 const session=reaction;pending=session.key
 try{await N.request(code,uid,{cmd:'reaction',key:session.key,attempts:session.attempts});if(reaction!==session)return;reaction.status='Tentativas enviadas. Aguardando confirmação.';displayReaction()}
 catch(e){if(reaction===session){pending='';reaction.status='Envio não confirmado. Use Continuar tentativas para tentar novamente.';displayReaction()}throw e}
}
function sources(){
 const values=Array.isArray(SOURCES)?SOURCES:Object.values(SOURCES)
 modal('Fundamentos e fontes',`<p>Questões autorais para revisão de excitabilidade, junção neuromuscular, sarcômero, contração e controle da força. Situações e valores dos enunciados são exemplos didáticos.</p><div class="source-links stack">${values.map(s=>`<a href="${h(s.url)}" target="_blank" rel="noopener">${h(s.titulo||s.title)}</a>`).join('')}</div><p class="small">Referências servem à conferência dos mecanismos. O jogo não é um teste clínico, instrumento psicométrico ou avaliação automática da disciplina.</p>`)
}
async function copyLink(){
 try{await navigator.clipboard.writeText(link());notify('Link de entrada copiado.')}
 catch{modal('Link de entrada',`<label>Copie este endereço<input readonly value="${h(link())}" onclick="this.select()"></label>`)}
}
function download(){
 const blob=new Blob([E.csv(S)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=url;a.download='Chaveamento_Muscular_'+code+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
document.addEventListener('click',async event=>{
 const target=event.target.closest('button[data-do]')
 if(!target||target.disabled)return
 const act=target.dataset.do,key=target.dataset.key
 try{
  if(timeExpired()&&['pick','confirm','reactStart','reactTap','reactSkip','next','nextConfirmed','pause','resume','finish','finishConfirmed'].includes(act)){notify('O tempo da partida terminou. Aguarde o balanço.');return}
  if(act==='close'){pop.close();return}
  if(act==='rules'){rules();return}
  if(act==='sources'){sources();return}
  if(act==='teacher'){
   if(teacherBusy)return;teacherBusy=true;target.disabled=true;target.textContent='Conectando…'
   try{uid=await N.teacher();setup()}finally{teacherBusy=false;if(target.isConnected){target.disabled=false;target.textContent='🔒 Só o Professor tem a chave'}}
  }
  else if(act==='logout'){await N.signOut();home()}
  else if(act==='screen')modal('Conectar telão',`<form id="projection" class="stack"><label>Código da sala<input id="screen-code" class="code" maxlength="5" placeholder="ABCDE" required></label><button class="primary">Conectar telão</button></form>`)
  else if(act==='retry'){await connect(code,mode==='screen-error')}
  else if(act==='icon'){icon=Number(key);app.querySelectorAll('[data-do="icon"]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.key)===icon))}
  else if(act==='return'){await join('',true)}
  else if(act==='copy'){await copyLink()}
  else if(act==='room'){room()}
  else if(act==='duration'){
   const minutes=Number($('#lobby-minutes').value)
   if(!Number.isInteger(minutes)||minutes<1||minutes>120)throw Error('Escolha um tempo inteiro entre 1 e 120 minutos.')
   if(minutes===S.cfg.minutes){notify('Este limite já está aplicado. O relógio começa em Iniciar campeonato.');return}
   host.command('duration',{minutes})
  }
  else if(act==='formation'){
   const size=Number($('#lobby-team-size').value)
   if(!Number.isInteger(size)||size<2||size>15)throw Error('Escolha um tamanho inteiro entre 2 e 15 participantes.')
   if(size===S.cfg.teamSize){notify('Este tamanho já está aplicado. Use Sortear equipes para distribuir os participantes.');return}
   if(S.assigned)modal('Alterar o tamanho das equipes?',`<p>O tamanho desejado passará a ser ${size}. Depois, use Sortear equipes e confira a nova distribuição antes de iniciar.</p>${button('formationConfirmed','Aplicar novo tamanho','primary',`data-key="${size}"`)}`)
   else host.command('formation',{teamSize:size})
  }
  else if(act==='formationConfirmed'){pop.close();host.command('formation',{teamSize:Number(key)})}
  else if(act==='draw'){
   if(S.draw)modal('Sortear novamente?',`<p>As equipes atuais serão substituídas. Confira a nova formação antes de iniciar.</p>${button('redraw','Confirmar novo sorteio','primary')}`)
   else host.command('draw')
  }
  else if(act==='redraw'){pop.close();host.command('draw')}
  else if(['start','gate','pause','resume'].includes(act)){target.disabled=true;host.command(act)}
  else if(act==='next'){
   if(S.phase==='question'&&E.left(S,clock())>0)modal('Encerrar as respostas?',`<p>Ainda há tempo para responder. Avançar fecha esta questão e registra quem não enviou.</p>${button('nextConfirmed','Encerrar e mostrar explicação','primary')}`)
   else if(S.phase==='reaction'&&E.left(S,clock())>0)modal('Encerrar o desempate?',`<p>As medidas ainda não confirmadas ficarão ausentes. Sem cobertura completa, o empate será resolvido por sorteio registrado.</p>${button('nextConfirmed','Encerrar esta fase','primary')}`)
   else modal('Ir para outra etapa?',`<p>${S.phase==='lobby'?'':'A turma passa para a próxima etapa.'}</p>${button('nextConfirmed','Sim, ir agora','primary')}`)
  }
  else if(act==='nextConfirmed'){pop.close();host.command('next')}
  else if(act==='remove'){
   const p=S.people[key];modal('Retirar da sessão?',`<p>${avatar(p)} será retirado. A pessoa só volta se você tocar em Liberar volta.</p>${button('removeConfirmed','Retirar participante','danger',`data-key="${key}"`)}`)
  }
  else if(act==='readmit'){host.command('readmit',key)}
  else if(act==='removeConfirmed'){pop.close();host.command('out',key)}
  else if(act==='finish')modal('Encerrar a sala?',`<p>Todos verão o balanço das questões encerradas. Esta sala não poderá continuar; uma nova partida usa outro código.</p>${button('finishConfirmed','Encerrar sala','danger')}`)
  else if(act==='finishConfirmed'){pop.close();host.command('finish')}
  else if(act==='leave')modal('Sair do painel',`<p>A partida será pausada e preservada. Para continuar, entre como professor com a mesma conta e retome a sala <strong>${code}</strong>.${E.hasTimeLimit(S)&&S.phase!=='lobby'?' O tempo máximo continua contando, inclusive com este painel fechado. Ao retornar depois do limite, a sala apresentará o balanço.':''}</p>${button('leaveConfirmed','Pausar e sair','primary')}`)
  else if(act==='leaveConfirmed'){pop.close();if(S.phase!=='end'&&S.phase!=='lobby'&&!S.paused){leaving=true;notify('Aguardando a confirmação da pausa para sair…');host.command('pause')}else{host?.close();location.href='./'}}
  else if(act==='pick'){if(!participating()||timeExpired())return;staged=Number(key);choiceKey=S.current.key;render()}
  else if(act==='confirm'){
   if(staged<0||pending||S.paused||S.phase!=='question'||!participating()||timeExpired())return
   pending=S.current.key;const pick=staged;render()
   try{await N.request(code,uid,{cmd:'pick',key:pending,pick})}catch(e){pending='';render();throw e}
  }
  else if(act==='tab'){tab=key;render()}
  else if(act==='csv'){download()}
  else if(act==='turma'){abrirTurma()}
  else if(act==='new'){host?.close();host=null;S=null;setup()}
  else if(act==='soundTest'){await audioReady();tone();notify('O som de teste foi acionado. Se não ouviu, confira o volume ou avise o professor.')}
  else if(act==='reactStart'){await startReaction()}
  else if(act==='reactSkip'){
   if(!reaction||!participating()||timeExpired())return
   abortReaction();reaction.attempts=[0,1,2].map(()=>({ms:null,reason:'interrompido'}));reaction.trained=true;await sendReaction()
  }
 }catch(e){fail(e)}
})
app.addEventListener('pointerdown',e=>{if(e.target.closest('[data-do="reactTap"]')){e.preventDefault();tapReaction()}})
app.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&e.target.closest('[data-do="reactTap"]')){e.preventDefault();tapReaction()}})
document.addEventListener('submit',async event=>{
 event.preventDefault();const form=event.target,submit=form.querySelector('[type="submit"],button:not([type])')
 if(submit?.disabled)return
 if(submit)submit.disabled=true
 try{
  if(form.id==='join')await connect(E.norm($('#room-code').value))
  else if(form.id==='projection'){const c=E.norm($('#screen-code').value);pop.close();await connect(c,true)}
  else if(form.id==='identity')await join($('#nickname').value)
  else if(form.id==='resume')await lead(E.norm($('#resume-code').value))
  else if(form.id==='setup'){
   const seats=Number($('#seats').value),teamSize=Number($('#team-size').value),format=$('#format').value,formation=E.formation(seats,teamSize)
   if(formation.error)throw Error(formation.error)
   const minutes=Number($('#minutes').value)
   if(!Number.isInteger(minutes)||minutes<1||minutes>120)throw Error('Escolha um tempo inteiro entre 1 e 120 minutos.')
   const cfg={seats,teamSize,format,minutes,questions:Number($('#questions').value),sec:Number($('#sec').value),review:15,auto:$('#auto').value==='1',tie:$('#tie').value,stimulus:$('#stimulus').value,display:$('#display').value}
   if(E.roundsFor(formation.teams,format)*(cfg.questions+1)>36)throw Error('Para esta quantidade de equipes, escolha 2 questões por rodada ou aumente o tamanho das equipes.')
   const c=await N.create(cfg,uid);await lead(c)
  }
 }catch(e){fail(e)}finally{if(submit?.isConnected)submit.disabled=false}
})
const displayHelp={celular:'Você comanda pelo celular. A sala já nasce aberta; QR e código ficam aqui.',telao:'Esta tela é o painel e o telão. A sala nasce aberta; QR e código aparecem aqui para projetar.',ambos:'Você comanda pelo celular e a turma vê o telão. A sala nasce travada: conecte o telão e toque em Liberar entrada.'}
new MutationObserver(()=>{const d=$('#display'),t=$('#display-help');if(d&&t&&!t.textContent)t.textContent=displayHelp[d.value]}).observe(document.body,{childList:true,subtree:true})
document.addEventListener('change',event=>{
 if(event.target.id==='display'&&$('#display-help'))$('#display-help').textContent=displayHelp[event.target.value]
 const el=event.target
 if(el.matches('[data-person]')){
  if(el.value)host?.command('swap',{id:el.dataset.person,team:el.value})
 }else if(mode==='setup'&&el.closest('#setup'))estimate()
})
document.addEventListener('input',event=>{
 if(event.target.id==='reflection')save('reflection.'+code+'.'+uid,event.target.value)
 if(mode==='setup'&&event.target.closest('#setup'))estimate()
 if(event.target.id==='lobby-team-size'){
  const size=Number(event.target.value),preview=E.formation(projection().size,size),el=$('#lobby-preview')
  if(el)el.textContent=preview.error||`Após aplicar e sortear: ${sizeDescription(preview.sizes)} alunos.${preview.warning?' '+preview.warning:''}`
 }
})
window.addEventListener('pagehide',()=>{clearReaction();host?.close()})
const initial=E.norm(params.get('sala')||params.get('codigo')||params.get('telao'))
if(params.has('professor')){home();save('host',E.norm(params.get('professor')));notify('Entre como professor e use Retomar sala para recuperar a condução.')}
else if(initial)connect(initial,params.has('telao'))
else home()



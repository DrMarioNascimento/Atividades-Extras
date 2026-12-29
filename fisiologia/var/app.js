import {animate} from './scene.js'
import * as E from './engine.js'
import * as Real from './network.js'
import * as Fake from './simnet.js'
const SIM=new URLSearchParams(location.search).has('sim')&&window.parent!==window
const N=SIM?Fake:Real
import {codeSVG} from '../ion-race/qr.js'
const $=s=>document.querySelector(s), app=$('#app'),unit=+document.body.dataset.unit,heart=unit===4
// Textos próprios de cada unidade. O resto do jogo é igual nas três.
const U={
 2:{nome:'Músculo',chamada:'Nervo, fibra e força',tema:'os músculos',varia:'a força de cada unidade motora',rever:'número de unidades e força de cada uma',relogio:'a contagem de unidades motoras sozinha'},
 4:{nome:'Coração',chamada:'Pressão, fluxo e batimentos',tema:'o coração',varia:'o volume por batimento',rever:'frequência e volume',relogio:'o relógio sozinho'},
 5:{nome:'Fôlego',chamada:'Ventilação, gases e exercício',tema:'a respiração',varia:'o volume por ciclo',rever:'frequência e volume',relogio:'o relógio sozinho'}
}[unit]
const title='VAR do '+U.nome,base=location.href.split(/[?#]/)[0],last='varTeacher'+unit
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,t,style='',val='')=>'<button type="button" class="'+style+'" data-a="'+a+'" data-v="'+esc(val)+'">'+t+'</button>'
const box=x=>'<section class="panel stack">'+x+'</section>',tag=t=>'<div class="kicker">'+t+'</div>'
const row=x=>'<div class="row">'+x+'</div>'
let reportState,seen=new Map(),exchangeFrom=''
let role='',uid='',code='',host,s,me,draft=null,pending=false,prev='',audio,notice,qr='',uidTeacher
let clock=Date.now
const home0=SIM?base+'?sim&u='+encodeURIComponent(new URLSearchParams(location.search).get('u')||'x'):base
function tell(x){clearTimeout(notice);$('#notice').hidden=false;$('#notice').textContent=x;notice=setTimeout(()=>$('#notice').hidden=true,5400)}
function fail(e){pending=false;console.error(e);tell(e.code?'Falha de conexão ou permissão. Confira sua conta e a rede. '+e.code:e.message)}
function page(html,cls='narrow',key=''){
 let focus=document.activeElement,ref=focus?.dataset?.a,v=focus?.dataset?.v
 const managing=$('#management')?.open
 const open=[...app.querySelectorAll('details')].map(x=>x.open)
 app.className=cls;app.innerHTML=html
 if(prev!==key){
  prev=key;draft=null
  const h=app.querySelector('h1,h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
  scrollTo(0,0)
  if(audio&&audio.state==='running'){let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=530;o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(.045,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.25);o.start();o.stop(audio.currentTime+.3)}
 }else{
  app.querySelectorAll('details').forEach((x,i)=>{if(open[i])x.open=true})
  if(ref)[...app.querySelectorAll('button')].find(x=>x.dataset.a===ref&&x.dataset.v===v)?.focus({preventScroll:true})
 }
 if(managing&&$('#management'))$('#management').open=true
 tick();signals();animate()
}
const pitch=`<div class="stadium"><svg class="pitch" viewBox="0 0 540 225" aria-hidden="true">
<defs><linearGradient id="grass" x2="0" y2="1"><stop stop-color="#133856"/><stop offset="1" stop-color="#0c6472"/></linearGradient>
<radialGradient id="leather" cx=".28" cy=".2" r=".85"><stop stop-color="white"/><stop offset=".6" stop-color="#e0f5ff"/><stop offset="1" stop-color="#44779a"/></radialGradient>
<filter id="soft"><feGaussianBlur stdDeviation="8"/></filter></defs>
<path d="M10 195L116 52H440L532 195Z" fill="url(#grass)" stroke="#93fff1" stroke-width="2"/>
<g stroke="#cafffa" fill="none" opacity=".65"><path d="M270 52V195M85 95H165L137 154H40M466 95H381L411 154H505"/><ellipse cx="270" cy="120" rx="79" ry="31"/></g>
<ellipse cx="274" cy="161" rx="86" ry="16" fill="#001426" filter="url(#soft)"/>
<path d="M22 125H105L120 98L132 144L149 60L165 125H366L382 90L395 137L419 68L436 125H524" stroke="var(--a)" stroke-width="5" fill="none"/>
</svg><canvas class="mesh" width="400" height="400" data-kind="ball" aria-hidden="true"></canvas></div>`
function form(screen=false){return `<form id="${screen?'screen':'join'}" class="stack"><label>Código da sala<input name="code" required maxlength="5" minlength="5" placeholder="ABCDE" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase"></label><button class="primary">${screen?'Projetar sala':'Entrar com o código'}</button></form>`}
function home(){
 $('#label').textContent='Fisiologia Humana'
 page(`<section class="hero">${tag('Fisiologia Humana · Unidade 0'+unit)}<h1>VAR <span>do ${U.nome}</span></h1><p>${U.chamada} em campo. Convença os rivais ou descubra o blefe.</p>${pitch}</section><div class="stack">${box('<h2>Participar</h2>'+form())}${box('<h2>Conduzir</h2>'+btn('teacher','🔒 Só o Professor tem a chave','teacherkey')+btn('screen','Abrir telão'))}</div>`,'home','home')
 N.boot().catch(()=>{})
}
function settings(){
 $('#label').textContent='Painel do professor'
 const saved=localStorage.getItem(last)||''
 page(box(`<div class="spread"><h2>Preparar a partida</h2>${btn('logout','Sair da conta')}</div>
 <form id="config" class="stack"><div class="cols"><label>Limite de alunos<input id="seats" type="number" min="4" max="70" value="35" required></label><label>Times<select id="n">${[7,6,5,4,3,2].map(n=>'<option>'+n+'</option>').join('')}</select></label>
 <label>Como você conduz<select id="display"><option value="celular">Só celular</option><option value="telao">Só telão</option><option value="ambos" selected>Celular + telão</option></select></label>
 <label>Ritmo<select id="preset"><option>Rápido</option><option selected>Confortável</option><option>Ampliado</option><option>Personalizado</option></select></label>
 <label>Avanço das fases<select id="auto"><option value="manual">Manual · primeira aula</option><option value="timed">Automático</option><option value="guided">Manual só no VAR</option></select></label></div>
 <div class="hint" id="displayHelp"></div>
 <div class="hint" id="guidance"></div>
 ${tag('Tempo por etapa • segundos')}<div class="cols">${E.steps.map((f,i)=>`<label>${E.labels[f]}<input type="number" class="time" min="${f==='act'?30:5}" max="600" value="${E.presets[1][i]}" required></label>`).join('')}</div>
 <div class="spread"><label>Meta total (min)<input type="number" id="goal" min="6" max="100" value="20"></label>${btn('fit','Distribuir tempo')}<b id="estimate" class="ok"></b></div>
 <small>Inclui 4 min para entrada e fechamento, mais a eleição e um ataque por time. Pausas e revisão manual podem ampliar a duração. Mantenha o painel ativo. Acrescente 3 a 5 minutos para a reflexão escrita.</small>
 <button class="primary">Criar sala</button></form>
 <details ${saved?'open':''}><summary>Retomar sala</summary><form class="stack" id="resume"><label>Código<input name="code" maxlength="5" required value="${esc(saved)}"></label><button>Retomar</button></form></details>`),'','config')
 $('#config').oninput=e=>{if(e.target.id==='preset'&&E.presets[e.target.selectedIndex])times().forEach((x,i)=>x.value=E.presets[e.target.selectedIndex][i]);if(e.target.className==='time')$('#preset').selectedIndex=3;estimate()}
 estimate()
}
const times=()=>[...document.querySelectorAll('.time')]
function estimate(){
 $('#displayHelp').textContent=$('#display').value==='celular'?'Você comanda pelo celular, sem telão. A sala já nasce aberta. O QR e o código ficam no seu celular.':$('#display').value==='telao'?'Esta tela é o painel e o telão. A sala já nasce aberta. O QR e o código aparecem aqui para projetar.':'Você comanda pelo celular e a turma vê o telão. A sala nasce fechada. Abra o telão e toque em Liberar entrada.'
 $('#guidance').textContent=({manual:'Você avança cada fase. O relógio é uma sugestão. A turma continua interagindo depois do zero.',timed:'O relógio encerra cada fase. Você pode pausar, dar mais tempo ou voltar ao manual.',guided:'Avanço automático até a revisão do VAR. Só você inicia o próximo lance.'})[$('#auto').value]+' A frase e os votos só aparecem aos defensores depois da encenação (sugestão de 40 s).'

 const a=times().map(x=>+x.value),seconds=240+a[0]+Number($('#n').value)*a.slice(1).reduce((a,b)=>a+b,0)
 $('#estimate').textContent='≈ '+Math.floor(seconds/60)+' min '+seconds%60+' s'
}
function fit(){
 const a=times(),target=Math.round((60*Number($('#goal').value)-240-a[0].value)/Number($('#n').value))
 const parts=a.slice(1)
 const min=parts.reduce((v,x)=>v+Number(x.min),0)
 if(!$('#goal').checkValidity()||!Number.isFinite(target)||target<min||target>3600)return tell('Aumente a meta para acomodar as etapas e os 30 s mínimos de encenação.')
 const total=parts.reduce((v,x)=>v+Math.max(+x.min,+x.value),0)
 for(const x of parts)x.value=Math.min(600,Math.max(+x.min,Math.round(target*Math.max(+x.min,+x.value)/total)))
 let diff=target-parts.reduce((v,x)=>v+Number(x.value),0)
 while(diff)for(const x of parts){const n=+x.value+Math.sign(diff);if(n>=+x.min&&n<=600){x.value=n;diff-=Math.sign(diff)}}
 $('#preset').selectedIndex=3;estimate()
}
const link=()=>base+'?sala='+code
const screenLink=()=>SIM||s?.cfg.display==='celular'||s?.cfg.display==='telao'?'':'<a class="btn" target="_blank" rel="noopener" href="?telao='+code+'">Abrir telão ↗</a>'
function invite(){
 qr ||= codeSVG(link())
 return '<div class="center stack">'+tag(title+' · Código da sala')+'<div class="digits">'+code+'</div>'+qr+(role==='host'?row(btn('copy','Copiar link')+screenLink()):'')+'</div>'
}
async function teacher(){await N.boot();uidTeacher=await N.teacher();settings()}
async function conduct(c){
 code=c;role='host';if(!SIM)localStorage.setItem(last,c);history.replaceState({},'',base+'?professor='+c)
 host=await N.host(c,uidTeacher,(state,now,signals)=>{seen=signals;clock=now;s=E.project(state);render(state)},fail)
}
async function connect(c,tv){
 uid=await N.identify();await N.check(c);code=c
 history.replaceState({},'',base+(tv?'?telao=':'?sala=')+c)
 role=tv?'tv':'player'
 N.watch(N.pub(c),x=>{if(x){s=x;render()}},fail)
 if(!tv){
  let sending=false
  const ping=async()=>{
   if(sending||!navigator.onLine||!me?.name||s?.phase==='end')return
   sending=true
   try{await N.request(c,uid,{cmd:'ping'})}catch{}finally{sending=false}
  }
  setInterval(ping,40000)
  window.addEventListener('online',ping)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)ping()})
 }
 if(!tv)N.watch(N.view(c,uid),x=>{me=x;pending=false;if(me?.rejected)tell('Escolha fora do prazo ou já registrada. Confira o estado do lance.');render()},fail)
}
let icon=-1
function updateIcons(){
 const occupied=s.count<E.icons.length?s.taken:[]
 if(occupied.includes(icon))icon=-1
 for(const b of document.querySelectorAll('[data-a="icon"]')){
  const i=+b.dataset.v
  b.disabled=occupied.includes(i)
  b.setAttribute('aria-pressed',String(icon===i))
  b.setAttribute('aria-label',E.iconNames[i]+(b.disabled?' · em uso':''))
  b.title=b.getAttribute('aria-label')
 }
 $('#identity button.primary').disabled=icon<0
 $('#chosen').textContent=icon<0?'Escolha sua figurinha':E.icons[icon]+' '+E.iconNames[icon]
 $('#warning').textContent=me?.error||(s.phase==='end'?'Partida encerrada. Peça um novo código.':s.phase==='lobby'&&s.count>=s.cfg.seats?'Sala lotada. Consulte o professor.':'')||(me?.out?'Você foi retirado da sala.':s.phase!=='lobby'?'Novas entradas fechadas.':s.locked?'Aguarde o professor liberar a entrada.':'')
}
function identify(){
 if(!$('#identity'))page(box(`<h2>Sala ${code}</h2><div class="warn" role="status" id="warning"></div>
 <form id="identity" class="stack"><label>Apelido<input minlength="2" maxlength="16" required name="name" autocomplete="nickname" placeholder="Como quer aparecer?"></label>
 <strong id="chosen" aria-live="polite"></strong>
 <div class="stickers" role="group" aria-label="Escolha uma figurinha">${E.icons.map((v,i)=>btn('icon',v,'',i)).join('')}</div>
 <button class="primary">Confirmar entrada</button>
 <small>Seu apelido e sua figurinha aparecem para a turma. Evite dados pessoais. Os votos individuais ficam no painel docente. A sala permanece salva no Firebase.</small></form>`),'narrow','id')
 updateIcons()
}
function tick(){
 const el=$('.clock');if(!el||!s)return
 let left=Math.max(0,E.left(s,clock()))
 el.textContent=s.paused?'Pausa':E.waits(s)?(left>0?'Manual · '+Math.ceil(left/1000)+' s':'Manual · tempo livre'):Math.ceil(left/1000)+' s'
 $('progress').value=Math.max(0,Math.min(1,left/s.limit))
}
setInterval(tick,200)
const tones=['#ff717f','#70b5ff','#cf97ff','#ffda69','#60edaa','#ffab62','#58e7fa']
function badge(team,size=''){
 const i=E.teamNames[unit].indexOf(team.name)
 if(i<0)return esc(team.name)
 const color=tones[unit===5?[1,4,5,2,3,6,0][i]:i]
 return '<span class="club '+size+'" style="--club:'+color+';--pos:'+(i*100/6)+'%"><span class="crest" aria-hidden="true"></span><span>'+esc(team.name)+'</span></span>'
}
function teams(){
 return '<div class="teams">'+s.teams.map((t,i)=>`<div class="tile squad${i===me?.team?' mine':''}">${badge(t,'shield')}${i===me?.team?'<small>★ Seu time</small>':''}<div>${t.names.map((x,j)=>(!j&&!['formation','election'].includes(s.phase)?'Cap. ':'')+esc(x)).join('<br>')}</div></div>`).join('')+'</div>'
}
function signals(){
 if(role!=='host'||!reportState)return
 let offline=0
 for(const el of app.querySelectorAll('[data-signal]')){
  const k=el.dataset.signal,last=Math.max(seen.get(k)||0,reportState.people[k]?.last||0)
  const status=E.signal(last,clock())
  el.textContent=status;el.className=status==='Sem sinal'?'warn':'ok'
  if(status==='Sem sinal')offline++
 }
 if($('#absent'))$('#absent').textContent=offline?' · '+offline+' sem sinal':''
}
setInterval(signals,3000)
function roster(state,lobby=false){
 const list=Object.values(state.people)
 return '<details id="management"><summary>'+(lobby?'Conferir ou retirar participantes':'Gerenciar participantes')+'<span id="absent"></span></summary><small>Sem sinal após 90 s sem contato. A vaga permanece reservada. '+(lobby?'':'Retirar cancela o voto da fase e mantém o histórico. O próximo da equipe assume a função. Ao liberar a volta, o aluno retorna no mesmo navegador, no fim da lista.')+'</small>'+list.map(p=>{
  const team=state.teams[p.team],rank=team?.ids.indexOf(p.k)
  const title=team?team.name+(s.phase==='election'?'':rank===0?' · Capitão':rank===1?' · Suplente':''):''
  return '<div class="spread member"><div>'+esc(p.name)+'<small>'+title+' '+(p.out?'Vaga reservada':'<span data-signal="'+esc(p.k)+'"></span>')+'</small></div>'+
  (p.out?btn('restore','Liberar volta','',p.k):team?.ids.length===1?'<small>Último do time</small>':btn('out','Retirar','',p.k))+'</div>'
 }).join('')+'</details>'
}
function formation(state){
 const a=state.people[exchangeFrom]
 return '<details><summary>Ajustar equipes</summary><small>Escolha um aluno e depois outro de uma equipe diferente. A troca preserva o tamanho dos times.</small>'+
 (a?row('Trocar '+esc(a.name)+btn('exchange','Cancelar')):'')+
 state.teams.map((t,i)=>a?.team===i?'':'<h3>'+badge(t)+'</h3>'+row(t.ids.map(k=>btn('exchange',esc(state.people[k].name),'',k)).join(''))).join('')+'</details>'
}
function lobby(state){
 if(role==='player')return box('<h2>'+esc(me.name)+', você entrou!</h2><p>Aguarde o sorteio. A votação para capitão será no seu celular.</p>'+tag(s.count+' participantes'))
 const admin=role==='host'
 return '<div class="two">'+box(invite())+box(`<h2>${s.count} / ${s.cfg.seats} participantes</h2><p>${s.cfg.n} times · ${s.locked?'Entrada fechada':'Entrada aberta'}</p>`+(admin?btn('lock',s.locked?(s.count?'Reabrir entrada':'Liberar entrada'):'Fechar novas entradas',s.locked?'primary':'')+btn('draw','Sortear times','primary')+'<small>Mínimo de '+s.cfg.n*2+' alunos. Confira os times antes de iniciar.</small>'+roster(state,true)+btn('quit','Sair sem encerrar'):'<p>Leia o QR ou informe o código no seu celular. Fique com a equipe sorteada.</p>'))+'</div>'
}
const signed=v=>v<0?'−'+Math.abs(v):'+'+v
const cardLabel=v=>v===1?'🟨 Amarelo −1':'🟥 Vermelho −2'
const phaseButton={election:'Concluir eleição',theme:'Abrir leitura',read:'Abrir estratégia',prepare:'Iniciar encenação',act:'Liberar votação',vote:'Revelar VAR',feedback:'Concluir revisão'}
function mission(m){
 if(!m)return ''
 return '<div class="mission"><b>'+(m.truth?'✓ Verdadeira · faça parecer falsa':'× Falsa · faça parecer verdadeira')+'</b><p>“'+esc(m.phrase)+'”</p><strong>Ganhe 1 ponto por time que votar em '+(m.truth?'Bola Fora':'Gol')+'.</strong><small>'+(m.fallback?'Escolha de reserva. ':'')+'Mantenha a frase exata. Não revele a missão.</small></div>'
}
function referee(state){
 if(!['act','vote','feedback'].includes(s.phase))return ''
 const pen=state.penalty,t=s.teams[s.home].name
 const secret=E.personal(state,state.people[state.teams[s.home].ids[0]]).mission
 return '<div class="referee">'+(secret?'<small>Privado · missão de '+t+'</small>'+mission(secret):'')+
 row('<b>Arbitragem · '+t+'</b>'+btn('penalty','🟨 Amarelo −1','yellow',1)+btn('penalty','🟥 Vermelho −2','red',2)+(pen?btn('penalty','Desfazer cartão','',0):''))+
 '<small>'+(pen?cardLabel(pen.points)+' · '+pen.reason+'. ':'')+'Um cartão por lance. A troca substitui o anterior. O ataque perde os ganhos do lance e fica com −1 ou −2. Cada defesa soma +1 ou +2 além do ponto por acerto. Blefe frustrado não é infração.</small></div>'
}
function controls(state){
 const f=s.phase
 if(f==='formation')return row(btn('next','Iniciar eleição','primary')+btn('reset','Voltar ao sorteio')+btn('turma','Turma · relatórios')+screenLink()+btn('quit','Sair sem encerrar'))+formation(state)
 if(f==='end')return row(btn('turma','Turma · relatórios','primary')+btn('csv','Exportar CSV')+btn('back','Nova partida')+btn('logout','Sair da conta'))
 return row(btn('pause',s.paused?'Retomar':'Pausar','primary')+(f==='act'&&s.limit<=30000?'':btn('minus','−10 s'))+btn('plus','+15 s')+btn('minute','+1 min')+(!s.paused?btn('next',phaseButton[f],'primary'):'')+btn('mode',s.cfg.manual?'Ativar automático':'Ativar manual','',s.cfg.manual?'timed':'manual'))+
 row((['theme','read','prepare'].includes(f)?btn('swap','Passar ao suplente'):'')+(f==='feedback'&&state.pool.length>=s.cfg.n-s.round+2?btn('redo','Anular e repor'):'')+btn('turma','Turma · relatórios')+screenLink()+btn('quit','Sair sem encerrar')+btn('end','Encerrar partida'))+
 referee(state)+roster(state)+'<details><summary>Sala · '+code+' · participantes e convite</summary>'+invite()+teams()+'</details>'
}
function verdict(n){return n===1?'Gol':n===0?'Bola Fora':'Sem decisão'}
const paths=heart?['Raio ↑|Resistência ↓','70 → 100 bpm|4,9 → 7 L/min','Valvas fechadas|Pressão ↑','Atraso no nó AV|Tempo para encher','Exercício dinâmico|Sistólica ↑','Compressão + valvas|Retorno favorecido','Distensão ↓|Descarga aferente ↓','Enchimento ↑|Ejeção ↑']:['Expansão|Pressão alveolar ↓|Ar entra','12 × 500|20 × 300|6 L/min','12 × 350|4,2 L/min','Recuo elástico|Volume ↓|Ar sai','PO₂ alveolar maior|O₂ difunde ao sangue','O₂ no sangue|Predomínio ligado à Hb','Produção de CO₂ ↑|PaCO₂ ↑','Resistência ↓|Fluxo ↑']
function replay(r,i){
 const h=me?.history?.[i],correct=r.goal?r.yes:r.no
 return `<div class="stack"><h2 class="${r.goal?'ok':'warn'}">${r.goal?'Gol confirmado':'Bola Fora · lance corrigido'}</h2>${s.phase==="feedback"?"<p>"+r.q+"</p>":""}<strong>${r.correct}</strong>
 <div class="visual"><canvas class="mesh" width="400" height="400" aria-hidden="true"></canvas><div class="replay">${(r.path||paths[r.idx]).split('|').map(x=>'<b>'+x+'</b>').join(' → ')}</div></div><p>${r.why}</p>
 ${r.penalty?'<div class="penalty">'+cardLabel(r.penalty.points)+' · '+badge(s.teams[r.home])+' · '+r.penalty.reason+(r.penalty.bonus?'<br>Cada defesa recebe +'+r.penalty.bonus+' de bônus, além de +1 se acertou.':'')+(r.penalty.cancelled!=null?'<br>Ganhos anulados · '+r.penalty.cancelled+' pts · Saldo do ataque no lance · '+signed(r.delta[r.home]):'')+'</div>':''}
 <small>${r.yes} Gol · ${r.no} Bola Fora · ${correct} acertos em ${r.yes+r.no} votos válidos</small>
 ${h?'<div class="tile">'+(h.host?'Sua previsão — '+(h.answer??'não registrada')+'<br>Sua sugestão — '+(h.aim??'não registrada')+'<br>O time defendeu — '+r.phrase:'Seu voto — '+verdict(h.answer)+' · Time — '+verdict(r.verdict[me.team]))+'<br>'+(h.answer==null?'Sem resposta individual':h.hit?'Você acertou':'Reveja sua previsão')+' · Time '+signed(r.delta[me.team])+'</div>':''}</div>`
}
function exitTask(){
 const a=me.exit||[],stage=a.length,k=E.idFor(uid)
 let out=(me.review==='Rever mecanismo e evidência'?'<p class="warn">O professor pediu revisão. Retome a diferença entre '+U.rever+'. Que dado pode contrariar sua hipótese?</p>':'')+'<h2>Seu lance individual</h2><small>Sem pontos. Seu professor pode ler a justificativa. Evite dados pessoais.</small>'
 for(let i=0;i<=Math.min(stage,2);i++){
  const [q,r]=E.challenge(unit,k,i)
  const prompts=[['Sua previsão','Como a mudança causa esse efeito?','Que dado sustenta sua explicação e por quê?'],['O que manteria ou corrigiria no primeiro caso? Por quê?','Previsão para o novo caso','Qual mecanismo explica o resultado? Que parte da estrutura torna isso possível?','Compare os dados. Qual o limite da conclusão e como testaria outra hipótese?'],['O que manteria ou corrigiria? Identifique a fonte de um possível erro. Explique a um atleta, com dados, o que '+U.relogio+' não mostra.']][i]
  if(i<stage)out+='<details><summary>'+(i<2?'Caso '+(i+1):'Revisão final')+'</summary>'+(i<2?q:'')+a[i].map((w,j)=>'<p>'+prompts[j]+' — '+esc(w)+'</p>').join('')+'</details>'
  else out+='<form class="stack" id="exitForm">'+(i<2?'<b>'+q+'</b>':'')+prompts.map(x=>'<label>'+x+'<textarea required minlength="4" maxlength="400" rows="2"></textarea></label>').join('')+'<button class="primary">'+(i<2?'Registrar e comparar':'Concluir reflexão')+'</button></form>'
  if(i<stage&&i<2)out+='<p class="ok">'+r.replace(/(\d)\.(\d)/g,'$1,$2')+'</p>'
 }
 return box(out+(stage===3?'<b class="ok">Reflexão registrada. '+(me.review||'A análise das justificativas cabe ao professor.')+'</b>':''))
}
function ranking(){
 const a=[...s.teams].sort((a,b)=>b.score-a.score||b.away-a.away)
 const winners=a.filter(x=>x.score===a[0].score&&x.away===a[0].away)
 const log=s.log,total=log.reduce((v,r)=>v+r.yes+r.no,0),hits=log.reduce((v,r)=>v+(r.goal?r.yes:r.no),0),possible=log.reduce((v,r)=>v+(r.eligible??(s.count-s.teams[r.home].names.length)),0)
 const worst=log.filter(r=>r.yes+r.no).sort((a,b)=>(a.goal?a.yes:a.no)/(a.yes+a.no)-(b.goal?b.yes:b.no)/(b.yes+b.no))[0]
 return box(tag((log.length===s.cfg.n?'Tempo regulamentar':'Encerrada pelo professor')+' · '+log.length+' de '+s.cfg.n+' lances')+
 (!log.length?'<h2>Partida sem lances concluídos</h2>':'<h2>'+(a.some(t=>t.score)?(winners.length>1?'Empate · ':'Vitória · ')+winners.map(x=>badge(x,'winner')).join(' e '):'Sem pontos distribuídos')+'</h2><small>Pontos totais, depois acertos na defesa. Igualdade nos dois critérios divide a posição.</small>'+
 '<div class="teams">'+a.map(t=>'<div class="tile squad">'+badge(t,'shield')+'<br>'+t.score+' pts · '+t.away+' na defesa<div class="bar" style="width:'+Math.max(0,t.score)/Math.max(1,a[0].score)*100+'%"></div></div>').join('')+'</div>'+
 '<p>Julgamentos individuais · '+hits+' acertos em '+total+' votos. '+(possible-total)+' sem voto em '+possible+' oportunidades. O placar também premia a persuasão.</p>'+
 (worst?'<details><summary>Menor proporção de acertos · '+worst.topic+'</summary>'+worst.q+replay(worst,log.indexOf(worst))+'</details>':'')+
 '<details><summary>Rever todos os lances</summary>'+log.map((r,i)=>'<details><summary>'+(i+1)+' · '+r.topic+'</summary>'+r.q+'<p>Frase defendida — '+r.phrase+'</p>'+replay(r,i)+'</details>').join('')+'</details>'))+
 (role==='player'&&log.length?exitTask():role!=='player'&&log.length?box('<h2>Agora, cada um por si</h2><p>Abra o caso final no celular. O que muda quando '+U.varia+' também varia? Registre sua previsão antes de conferir.</p>'):'')
}
function actions(){
 const f=s.phase,team=s.teams[me.team],captain=team.names[0]===me.name
 if(me.seq!==s.seq)return '<p>Sincronizando…</p>'
 if(me.pick!=null)return '<div class="tile ok">Registrado · '+esc(me.selected)+'</div>'
 if(!me.opts.length)return ''
 const instruction={election:'Vote em um colega para capitão.',theme:'Escolha o tema do lance.',read:'Escolha uma afirmação que você considera verdadeira.',prepare:captain?'Escolha a frase que o time vai encenar.':'Sugira uma frase ao capitão.',vote:'Julgue a frase projetada.'}[f]
 const paint=f==='prepare'&&me.marks?.length
 return '<strong>'+instruction+'</strong>'+(paint?'<small>✓ Verde · '+me.marks.filter(Boolean).length+(me.marks.filter(Boolean).length===1?' verdadeira':' verdadeiras')+' &nbsp; × Vermelho · '+me.marks.filter(v=>!v).length+' falsas. Faça os rivais votarem no oposto.</small>':'')+
 me.opts.map(([k,v],i)=>{
  const truth=paint&&me.marks[i]
  const badge=paint?'<small>'+(truth?'✓ VERDADEIRA':'× FALSA')+' · '+me.suggestions[i]+(me.suggestions[i]===1?' sugestão':' sugestões')+'</small>':''
  return btn('option',badge+esc(v),paint?'choice '+(truth?'truth':'bluff')+(draft===i?' picked':''):draft===i?'primary':'',i)
 }).join('')+
 (pending?'<p>Enviando…</p>':draft!=null?btn('send','Confirmar escolha','primary'):'<small>Selecione e confirme.</small>')
}
function render(state){
 if(!s)return
 const f=s.phase,player=role==='player',admin=role==='host'
 if(player&&me?.reserved)return page(box('<h2>Vaga reservada</h2><p>Você foi retirado da partida. Peça ao professor para liberar sua volta e mantenha esta página aberta.</p>'),'narrow','reserved')
 if(player&&(!me||me.out||me.error))return identify()
 if(player&&f!=='end')manualOnce()
 if(player&&me.seq!==s.seq)return
 if(prev!==f+s.seq){draft=null;pending=false}
 $('#label').textContent=title+' · '+code
 let html='',team=s.teams[me?.team],own=team&&me.team===s.home,homeTeam=s.teams[s.home]
 if(f==='lobby')html=lobby(state)
 else if(f==='formation')html=box('<h2>Encontre seu time'+(team?' · '+badge(team):'')+'</h2><p>Fiquem juntos. A seguir, votem pelo celular.</p><div class="hint">O atacante tenta enganar. Cada time defensor que acertar o julgamento coletivo ganha 1 ponto. Se o time errar, o ponto vai ao atacante. A frase aparece para a defesa só na votação. Se o ataque receber cartão, perde os ganhos do lance e termina a rodada com −1 (amarelo) ou −2 (vermelho). Cada defesa soma +1 no amarelo ou +2 no vermelho, além do ponto por acerto.</div>'+teams())
 else if(f==='end')html=ranking()+(admin?box('<h2>Reflexões individuais</h2>'+Object.values(state.people).filter(p=>p.exit?.length===3).length+' de '+s.count+' concluídas. Mantenha o painel aberto até a entrega. As respostas ficam no CSV privado. Reserve 3 a 5 minutos extras. Considere a tarefa demonstrada apenas se mecanismo, evidência, revisão e aplicação ao novo caso forem coerentes. Respostas copiadas ou sem justificativa pedem retomada.'):'')
 else{
 const intro=team?tag(esc(me.name)+' · '+badge(team)+(f!=='election'?(team.names[0]===me.name?' · Capitão':team.names[1]===me.name?' · Suplente':'') :'')):''
 const head='<div class="spread"><h2>'+E.labels[f]+(homeTeam?' · '+(f==='theme'?'':badge(homeTeam)+' · ')+(s.round+1)+'/'+s.cfg.n:'')+'</h2><span class="clock"></span></div><progress max="1" aria-label="Tempo restante"></progress>'
 let body=''
 if(f==='election')body='<p>Sem voto em si mesmo. Empate entre líderes ou falta de quórum leva a sorteio. '+s.done+'/'+s.count+' votos.</p>'+(player?'':teams())
 else if(f==='theme')body='<div class="attack">'+badge(homeTeam,'heroClub')+'<div>'+tag('Atacante da rodada')+'<strong>Capitão · '+esc(homeTeam.names[0])+'</strong><p>Escolham o tema e preparem a encenação.</p></div></div>'+(player?
  (s.round===0&&me.electionVote!==undefined?'<p class="hint">Seu voto · '+(me.electionVote?esc(me.electionVote):'não registrado')+'<br>'+(team.lottery?'Sorteio por empate ou falta de quórum.':'Resultado da votação da equipe.')+'</p>':'')+
  '<p>Seu capitão · '+esc(team.names[0])+' · Suplente · '+esc(team.names[1]||'Sem suplente')+'</p>':teams())
 else if(f==='feedback')body=replay(s.log.at(-1),s.log.length-1)+'<div class="teams">'+s.teams.map((t,i)=>'<div class="tile squad">'+badge(t,'scoreClub')+'<br>'+t.score+' pts <b>'+signed(s.log.at(-1).delta[i])+'</b><br>'+(i===s.home?'Atacante':verdict(s.log.at(-1).verdict[i]))+'</div>').join('')+'</div>'
 else body=tag(s.topic)+'<h2 class="question">'+s.q+'</h2>'+(s.phrase?'<div class="visual"><canvas class="mesh" width="400" height="400" aria-hidden="true"></canvas><div class="quote">'+s.phrase+'</div></div>':'')+
 (f==='vote'?'<p>'+s.done+' / '+(s.count-homeTeam.names.length)+' votos · '+(own?'Aguarde o VAR.':'Gol = verdadeira · Bola Fora = falsa. Julgue a frase. Se o time errar, o ponto vai ao atacante.')+'</p>':
 f==='act'?(own?tag('Missão secreta · time atacante')+mission(me.mission):'<div class="hint">Encenação de '+homeTeam.name+' · Ouça a história. A frase e a votação serão liberadas na próxima fase.</div>'):
 !own?'<p>Qual seria sua resposta? O time atacante prepara o lance.</p>':'')
 html=box(intro+head+(s.paused?'<h2>Partida pausada</h2>':body+(player?actions():'')))
 }
 if(admin&&f!=='lobby')html=box(controls(state))+html
 if(admin&&f==='end'&&s.log.length)html+=box('<h2>Revisão docente · privada</h2><p>Confira previsão, mudança causal, dado e transferência. O envio sozinho não comprova compreensão.</p>'+Object.values(state.people).filter(p=>p.exit?.length).map(p=>'<details><summary>'+esc(p.name)+' · '+p.exit.length+'/3 · '+(p.review||'A analisar')+'</summary>'+p.exit.map((a,i)=>'<div class="tile">'+(i===2?'Revisão final':E.challenge(unit,p.k,i)[0])+a.map(w=>'<p>'+esc(w)+'</p>').join('')+'</div>').join('')+(p.exit.length===3?row(btn('accept','Raciocínio demonstrado','',p.k)+btn('retry','Pedir revisão','',p.k)):'')+'</details>').join(''))
 if(f==='end'&&!admin)html+=btn('back','Voltar à entrada')
 page('<div class="stack">'+html+'</div>',player?'narrow':role==='tv'?'tv':'',f+s.seq)
 if(admin)reportState=state
 if(admin)signals()
}
function abrirTurma(){
 if(!window.TurmaAoVivo||!reportState)return
 window.TurmaAoVivo.abrir({titulo:title,sala:code,encerrada:s.phase==='end',itens:()=>Object.values(reportState.people).map(p=>{
  const t=s.teams?.[p.team],hist=p.history||[],resp=hist.filter(h=>h.answer!=null),fim=s.phase==='end'
  const st=p.out?'Vaga reservada':fim?'Concluiu':t?'No time':'Na sala'
  const fig=E.icons[p.icon]||'👤',nm=String(p.name||'').startsWith(fig)?String(p.name).slice(fig.length).trim():p.name
  return {nome:nm,avatar:fig,situacao:st,resumo:t?t.name+(resp.length?' · '+resp.filter(h=>h.hit).length+' de '+resp.length:''):'Aguardando o sorteio',
   linhas:[['Time',t?.name||'—'],['Lances jogados',String(hist.length)],['Acertos',resp.filter(h=>h.hit).length+' de '+resp.length],['Vezes no ataque',String(hist.filter(h=>h.host).length)],['Pontos do time',t&&t.score!=null?String(t.score):'—'],['Reflexão final',p.exit?.length===3?'Entregue':fim?'Pendente':'—']]}
 })})
}
function csv(){
 const rows=[['Apelido','Time','Lance','Tema','Papel','Previsão ou voto','Sugestão','Gabarito','Acertou','Pontos líquidos do time','Caso individual','Respostas','Pergunta','Frase defendida','Veredito','Cartão do atacante','Desconto do time','Motivo','Pontos do ataque anulados','Bônus do time defensor']]
 for(const p of Object.values(reportState.people)){
 const name=[p.name,s.teams[p.team].name]
 p.history.forEach((h,i)=>rows.push([...name,i+1,s.log[i].topic,h.host?'Atacante':'Defensor',h.host?h.answer:verdict(h.answer),h.aim,s.log[i].correct,h.answer==null?'':h.hit?'Sim':'Não',s.log[i].delta[p.team],'','',s.log[i].q,s.log[i].phrase,verdict(s.log[i].goal),h.host&&s.log[i].penalty?cardLabel(s.log[i].penalty.points):"",h.host?-(s.log[i].penalty?.points||0):0,h.host?s.log[i].penalty?.reason||"":"",h.host?(s.log[i].penalty?.cancelled??0):0,h.host?0:(s.log[i].penalty?.bonus??0) ]))
 if(p.previous)rows.push([...name,'','','','','','','','','Revisão anterior',p.previous.join(' / ')])
 if(p.review)rows.push([...name,'','','','','','','','','Parecer',p.review])
 p.exit?.forEach((words,j)=>rows.push([...name,'','','','','','','','',j<2?E.challenge(unit,p.k,j)[0]:'Revisão final',words.join(' / ')]))
 }
 const data=rows.map(r=>rows[0].map((_,j)=>r[j]).map(v=>'"'+(typeof v==='number'?String(v):String(v??'').replace(/^(\s*[=+@-])/,"'$1")).replaceAll('"','""')+'"').join(';')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+data],{type:'text/csv;charset=utf-8'}));a.download='VAR-'+code+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
app.onsubmit=async e=>{
 e.preventDefault()
 const f=e.target,d=Object.fromEntries(new FormData(f)),c=d.code?.trim().toUpperCase(),b=f.querySelector('button:not([type=button])')
 b.disabled=true
 try{
 switch(f.id){
 case 'join':case 'screen':await connect(c,f.id==='screen');break
 case 'identity':
  if(!d.name.trim())throw Error('Informe o apelido.')
  await N.request(code,uid,{cmd:'enter',name:d.name.trim(),icon});tell('Entrada solicitada. Aguarde o painel do professor.');break
 case 'config':{
  const cfg={unit,display:$('#display').value,n:+$('#n').value,seats:+$('#seats').value,manual:$('#auto').value==='manual',auto:$('#auto').value==='timed',time:times().map(x=>+x.value)}
  if(cfg.seats<cfg.n*2)throw Error('Reserve no mínimo dois alunos por time.')
  await conduct(await N.create(cfg,uidTeacher));break
 }
 case 'resume':await conduct(c);break
 case 'exitForm':{
 const words=[...f.querySelectorAll('textarea')].map(el=>el.value.trim())
 if(words.some(w=>w.length<4||!/[a-zà-ú]/i.test(w)))throw Error('Complete cada resposta.')
 if(new Set(words.map(x=>x.toLowerCase())).size<words.length)throw Error('Diferencie sua previsão, o mecanismo e a evidência.')
 await N.request(code,uid,{cmd:'exit',stage:me.exit.length,words});tell('Aguardando registro do professor…');break
 }
 }
 }catch(err){fail(err)}finally{b.disabled=false}
}
app.onclick=async e=>{
 const b=e.target.closest('[data-a]');if(!b)return
 const {a,v}=b.dataset
 try{
 switch(a){
 case 'exchange':{
  const first=reportState.people[exchangeFrom]
  if(!first||!v){exchangeFrom=v;return render(reportState)}
  if(!confirm('Trocar '+first.name+' e '+reportState.people[v].name+' de equipe?'))return
  exchangeFrom=''
  return host.command('exchange',{a:first.k,b:v})
 }
 case 'restore':return host.command('restore',v)
 case 'icon':icon=+v;return updateIcons()
 case 'fit':return fit()
 case 'teacher':return await teacher()
 case 'screen':return page(box('<h2>Abrir telão</h2>'+form(true)+btn('back','Voltar')),'narrow','screen')
 case 'back':location.href=home0;return
 case 'quit':{
  if(!confirm('Sair sem encerrar? A sala '+code+' fica guardada e a partida fica pausada. Para voltar, entre como professor e toque em Retomar sala.'))return
  if(E.steps.includes(s.phase)&&!s.paused){host.command('pause');for(let i=0;i<30&&!s.paused;i++)await new Promise(ok=>setTimeout(ok,100))}
  location.href=home0;return
 }
 case 'logout':await N.signOut();location.href=home0;return
 case 'copy':await navigator.clipboard.writeText(link());return tell('Link copiado.')
 case 'csv':return csv()
 case 'turma':return abrirTurma()
 case 'accept':case 'retry':return host.command(a,v)
 case 'option':if(!pending){draft=+v;render();if(innerWidth<700)document.querySelector('[data-a=send]')?.scrollIntoView({block:'nearest'})}return
 case 'send':{
  if(pending||draft==null)return
  const key=me.opts[draft][0];pending=true;render()
  await N.request(code,uid,{cmd:'pick',key,seq:s.seq});return
 }
 case 'mode':
  if(v==='timed'&&!confirm('Ativar o avanço automático? O relógio desta fase será reiniciado.'))return
  return host.command('mode',v)
 case 'penalty':{
  const points=Number(v),round=s.round,t=s.teams[s.home].name
  if(!points){if(confirm('Retirar o cartão de '+t+'?'))host.command('penalty',{round,points:0,reason:E.reasons[0]});return}
  const pop=$('#pop')
  pop.innerHTML='<form class="stack" id="punish"><h2 id="popTitle">'+cardLabel(points)+' · '+t+'</h2><label>Motivo<select id="reason">'+E.reasons.map(x=>'<option>'+x+'</option>').join('')+'</select></label><p>Use o amarelo para uma infração leve e o vermelho para uma grave ou repetida. Todos os ganhos do ataque neste lance serão anulados. O saldo da rodada será −'+points+'. Cada time defensor soma +'+points+' de bônus, mesmo sem voto. Quem acertar mantém também o ponto pelo acerto. A troca substitui o cartão anterior. Não há expulsão.</p><button class="primary">Confirmar saldo de −'+points+' no lance</button><button type="button" id="cancelCard">Cancelar</button></form>'
  $('#cancelCard').onclick=()=>pop.close()
  $('#punish').onsubmit=e=>{e.preventDefault();pop.close();if(round!==s.round||!['act','vote','feedback'].includes(s.phase))return tell('Este lance já terminou.');host.command('penalty',{round,points,reason:$('#reason').value})}
  pop.showModal();return
 }
 case 'minus':case 'plus':case 'minute':return host.command('time',a==='minus'?-10:a==='minute'?60:15)
 case 'draw':exchangeFrom='';if(s.count<s.cfg.n*2)return tell('São necessários ao menos dois alunos por time.');break
 case 'next':if(['theme','prepare'].includes(s.phase)&&reportState.people[reportState.teams[s.home].ids[0]].pick==null&&!confirm('O capitão ainda não confirmou. Usar a escolha de reserva?'))return
 if(['vote','election'].includes(s.phase)&&s.done<(s.phase==='vote'?s.count-s.teams[s.home].names.length:s.count)&&(E.manual(s)||E.left(s,clock())>0)&&!confirm('Ainda há votos pendentes. Avançar?'))return;break
 case 'redo':case 'end':case 'out':if(!confirm(({redo:'Anular o lance e seus pontos?',end:'Encerrar agora e manter apenas lances concluídos?',out:'Retirar '+reportState.people[v]?.name+'? '+(s.phase==='lobby'?'Poderá entrar novamente se a sala estiver aberta.':'A escolha da fase será cancelada. O histórico será preservado.')})[a]))return;break
 }
 host?.command(a,v)
 }catch(err){fail(err);if(role==='player'&&me)render()}
}
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{document.body.classList.toggle('expanded');scrollTo(0,0);tell('Modo ampliado. Toque novamente para voltar.')}}
$('#audio').textContent='♪'
$('#audio').onclick=async()=>{audio??=new AudioContext();if($('#audio').getAttribute('aria-pressed')==='true')await audio.suspend();else await audio.resume();$('#audio').setAttribute('aria-pressed',audio.state==='running');tell(audio.state==='running'?'Som ligado':'Som desligado')}
// Manual curto: abre sozinho na primeira entrada do aluno e fica no "i". As regras completas ficam recolhidas.
function manual(){
 $('#pop').innerHTML='<div class="stack"><h2 id="popTitle">Como jogar</h2><p><strong>Nesta atividade você vive o papel de um membro de um time do '+title+'.</strong></p><ul class="rules"><li>⚽ <b>No ataque</b>, seu time recebe uma frase verdadeira ou falsa e encena uma história para fazer os rivais votarem errado.</li><li>🛡️ <b>Na defesa</b>, você ouve a história, lê a frase e vota. Gol é verdade. Bola Fora é blefe.</li><li>📺 <b>No VAR</b>, a resposta aparece com o motivo. Quem acerta pontua. Quem cai no blefe dá o ponto ao ataque.</li></ul><p>Será que você reconhece um blefe bem contado sobre '+U.tema+'?</p><details><summary>Regras completas</summary><p>Um celular por pessoa. Cada time vota em um colega para capitão. Sem maioria, o sistema sorteia. Empate entre líderes também vai a sorteio.</p><p>Cada time ataca uma vez. O capitão escolhe o tema e confirma a frase. O time sugere pelo celular.</p><p>O voto do time vale quando mais da metade vota. Em empate, vale o voto do capitão, depois o do suplente ou o do próximo da lista que votou.</p><p>Só o ataque recebe cartão, por mudar a frase, revelar a resposta ou inverter a missão. O amarelo deixa o lance em −1 e o vermelho em −2. Cada defesa ganha +1 ou +2, além do ponto por acerto. Blefe que não engana ninguém não é falta.</p><p>No final há um caso individual, sem pontos. Se a internet cair, volte pelo mesmo navegador.</p></details><form method="dialog"><button class="primary wide">Entendi</button></form></div>'
 if(!$('#pop').open)$('#pop').showModal()
 $('#pop').scrollTop=0
}
function manualOnce(){const k='var-manual-'+code;try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1')}catch{if(manualOnce.seen)return}manualOnce.seen=true;manual()}
$('#info').onclick=manual
window.addEventListener('offline',()=>tell('Sem conexão. Aguarde a rede antes de confirmar.'))
window.addEventListener('online',()=>tell('Rede disponível. Confira a confirmação da sua escolha.'))
const params=new URLSearchParams(location.search)
async function start(){
 if(params.has('professor')){await N.boot();uidTeacher=await N.teacher();return conduct(params.get('professor'))}
 if(params.has('sala')||params.has('telao'))return connect((params.get('sala')||params.get('telao')||'').toUpperCase(),params.has('telao'))
 home()
}
start().catch(e=>{home();fail(e)})

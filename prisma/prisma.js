import {mountCofre,cofreSnapshot} from './cofre-visual.js?v=1.5';
const $=id=>document.getElementById(id), panel=$('panel'), content=$('panelContent'), world=$('world'), stage=$('stage');
mountCofre($('cofreMount'));
const objects=[
{id:'cofre',label:'O Cofre',desc:'O cronógrafo da parede abre o acervo pessoal protegido.',x:53.6,y:37.4,w:17.7,h:31.5,entry:'cofre',course:'ef'},
{id:'livros',label:'Fisiologia · livros',desc:'Conteúdos na sequência do curso, sem numeração de unidades.',x:71.2,y:28.2,w:10.2,h:8.4,course:'ef'},
{id:'celula',label:'Fisiologia Celular',desc:'Aproxime-se da célula e explore membranas, transportes e sinais.',x:69.8,y:41.9,w:7.2,h:14,course:'ef',topic:'celular'},
{id:'coracao',label:'Sistema Cardiovascular',desc:'Explore circulação, fluxo e regulação cardiovascular.',x:78.5,y:41.4,w:6.5,h:15,course:'ef',topic:'cardiovascular'},
{id:'balanca',label:'Ética',desc:'Decisão, responsabilidade, dilemas e deliberação.',x:89.45,y:41.6,w:9.3,h:15.3,course:'etica'},
{id:'livros-fisio',label:'Fisioterapia e Educação Física',desc:'Escolha o percurso e encontre a sequência própria de cada curso.',x:79.8,y:26.05,w:6.4,h:13.4,course:'fisio'},
{id:'ampulheta',label:'DERIVA Fisiológico',desc:'Da areia da ampulheta à caravana entre oásis. Solo experimental; turma em desenvolvimento.',x:77.75,y:58.0,w:4.2,h:11.5,entry:'deriva-fisio',course:'ef',status:'experimental'},
{id:'prisma',label:'Atividades integrativas',desc:'Conecte mecanismos e sistemas de Fisiologia.',x:33.1,y:72.1,w:7.5,h:12.8,course:'ef',topic:'integrativas'},
{id:'barco',label:'DERIVA Ética',desc:'A travessia entre ilhas: acesse Tripulação ou Solo.',x:21,y:47.4,w:5.8,h:11.3,course:'etica',topic:'integrativas',entries:['deriva-etica','deriva-etica-solo']},
{id:'pulmoes',label:'Sistema Respiratório',desc:'Explore ventilação, trocas, biofeedback e integração.',x:70.2,y:71.3,w:9.3,h:17,course:'ef',topic:'respiratorio'},
{id:'microscopio',label:'Microscópio · Fisiologia Celular',desc:'Use a objetiva como entrada para o universo celular.',x:86.5,y:70.4,w:9.3,h:18.7,course:'ef',topic:'celular'},
{id:'computador',label:'Computador · Central docente',desc:'Busca, assuntos, jogos, favoritos e atividades recentes.',x:50.7,y:68.5,w:14.7,h:23.3,course:null},
{id:'sala-aula',label:'Sala de Aula',desc:'Atividades de grupo que você conduz na sala, organizadas por assunto de Fisiologia e Ética.',x:71.192,y:16.329,w:9.444,h:3.298,course:'ef',sala:true,art:'assets/livro-sala-aula.png'},
{id:'astrolabio',label:'Astrolábio · Ferramentas e experiências',desc:'Acesse as ferramentas transversais de aula e os demais projetos.',x:11.2,y:64.0,w:10.9,h:25.1,course:'ef',topic:'transversal'}
];
const state={auth:{state:'loading'},catalog:null,course:'ef',topic:'all',kind:'activities',status:'ready',view:'all',query:'',limitEntries:null,portal:null,favorites:[],recent:[],panelMode:null,authIssue:'',catalogIssue:''};
let authAPI=null,loadPromise=null,opening=null,lastFocus=null,revision=0;
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
const labelCourse={ef:'Educação Física',fisio:'Fisioterapia',etica:'Ética'};
const topicTones={celular:'teal',muscular:'violet',osteoarticular:'sand',cardiovascular:'coral',respiratorio:'blue',integracao:'teal',endocrino:'violet',linfatico:'green',urinario:'blue',digestorio:'amber',reprodutor:'rose',snp:'indigo',snc:'violet',tegumentar:'sand',termorregulacao:'coral',fundamentos:'violet',dilemas:'amber',profissional:'indigo',deliberacao:'rose',integrativas:'gold',transversal:'slate'};
const courseTone=c=>c==='etica'?'violet':c==='fisio'?'blue':'teal';
const topicTone=(topic,c)=>topicTones[topic]||courseTone(c);
const objectTone=o=>o.id==='cofre'?'gold':o.id==='computador'?'slate':o.id==='ampulheta'?'amber':o.id==='barco'?'indigo':o.id==='balanca'?'violet':topicTone(o.topic,o.course);
const objectGroups=[{title:'Sala de Aula',tone:'gold',ids:['sala-aula']},{title:'Fisiologia',tone:'teal',ids:['livros','livros-fisio','celula','microscopio','coracao','pulmoes','ampulheta']},{title:'Ética',tone:'violet',ids:['balanca','barco']},{title:'Integração e ferramentas',tone:'gold',ids:['prisma','astrolabio']},{title:'Central docente e acervo',tone:'slate',ids:['computador','cofre']}];
const statusLabels={ready:'Publicado',experimental:'Experimental',planned:'Em desenvolvimento',archived:'Arquivado'};
const isTeacher=()=>state.auth.state==='teacher';
const getStorage=(name,fallback,uid=state.auth.uid)=>{try{return JSON.parse(localStorage.getItem('prisma.v1.'+uid+'.'+name))??fallback}catch{return fallback}};
const saveStorage=(name,value)=>{try{localStorage.setItem('prisma.v1.'+state.auth.uid+'.'+name,JSON.stringify(value))}catch{}};
function el(tag,attrs={},txt){const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')n.className=v;else if(k==='hidden')n.hidden=v;else n.setAttribute(k,String(v))}if(txt!==undefined)n.textContent=txt;return n}
function btn(txt,cls,fn,attrs={}){const b=el('button',{type:'button',class:cls,...attrs},txt);b.addEventListener('click',fn);return b}
function title(t,k='PRISMA'){ $('panelTitle').textContent=t;$('panelKicker').textContent=k}
function announce(s){$('status').textContent=s}
function openPanel(mode){state.panelMode=mode;if(!panel.open){lastFocus=document.activeElement;panel.showModal()}renderPanel();requestAnimationFrame(()=>{if(panel.open)$('panelTitle').focus({preventScroll:true})})}
function closePanel(){revision++;clearTimeout(opening);opening=null;if(panel.open)panel.close();world.classList.remove('zoom');state.panelMode=null;state.portal=null;content.replaceChildren();if(lastFocus?.isConnected&&lastFocus.offsetParent!==null)lastFocus.focus({preventScroll:true});else $('catalogButton').focus({preventScroll:true})}
panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()});panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel()}});
$('closePanel').onclick=closePanel;
function defaultCourse(){return ['ef','fisio','etica'].includes(state.course)?state.course:'ef'}
function selectPortal(o,animate=true){state.portal=o;state.course=o.course||defaultCourse();state.topic=o.topic||'all';state.kind='activities';state.status=o.status||'ready';state.view='all';state.query='';state.limitEntries=o.entries||(o.entry?[o.entry]:null);if(o.entry==='cofre')state.kind='all';if(animate&&!panel.open&&!matchMedia('(prefers-reduced-motion: reduce)').matches){clearTimeout(opening);world.style.transformOrigin=o.x+'% '+o.y+'%';world.classList.add('zoom');opening=setTimeout(()=>{opening=null;openPanel('catalog')},420)}else{openPanel('catalog')}}
function selectCatalog(){state.portal=null;state.course=defaultCourse();state.topic='all';state.kind='activities';state.status='ready';state.view='all';state.query='';state.limitEntries=null;world.classList.remove('zoom');openPanel('catalog')}
for(const o of objects){
 const h=btn('', 'hotspot',()=>selectPortal(o),{'aria-label':o.label,'data-label':o.label,'data-object':o.id,title:o.label});
 Object.assign(h.style,{left:o.x+'%',top:o.y+'%',width:o.w+'%',height:o.h+'%'});
 if(o.art)h.append(el('img',{class:'fx-book',src:o.art,alt:'',draggable:'false','aria-hidden':'true'}));
 $('hotspots').append(h)
}
$('catalogButton').onclick=selectCatalog;$('objectsButton').onclick=()=>openPanel('objects');$('helpButton').onclick=()=>openPanel('help');
$('presentation').onclick=()=>{const on=$('app').classList.toggle('presentation');$('presentation').setAttribute('aria-pressed',String(on));announce(on?'Modo apresentação ativo.':'Modo docente visual.');};
// Padrão do Dilema do Bonde (API nativa + prefixo WebKit) e do Biofeedback
// Respiratório (layout focado imediato e ícones de entrada/saída de quatro cantos).
const root=document.documentElement, app=$('app'), scene=$('scene'), viewport=$('stageViewport');
const mobilePortrait=matchMedia('(max-width:480px) and (orientation:portrait)');
const fullscreenEnter='M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5';
const fullscreenExit='M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5';
const nativeFullscreen=()=>document.fullscreenElement||document.webkitFullscreenElement||document.msFullscreenElement;
let focusActive=false,nativeActive=false;
function roomZoom(on,center=true){scene.classList.toggle('explore-zoom',on);$('zoomRoom').setAttribute('aria-pressed',String(on));$('zoomRoom').textContent=on?'Ver sala inteira':'Aproximar sala';$('sceneHint').textContent=on?'Deslize para explorar e toque nos objetos':'Toque nos objetos da sala';if(on&&center)requestAnimationFrame(()=>{viewport.scrollLeft=Math.max(0,(stage.clientWidth-viewport.clientWidth)/2)});else if(!on)viewport.scrollLeft=0;}
$('zoomRoom').onclick=()=>roomZoom(!scene.classList.contains('explore-zoom'));
function setFocusMode(on){if(focusActive===on)return;focusActive=on;app.classList.toggle('immersive',on);for(const id of ['fullscreen','panelFullscreen']){const b=$(id);b.setAttribute('aria-label',on?'Sair da tela cheia':'Tela cheia');b.title=on?'Sair da tela cheia':'Tela cheia';b.setAttribute('aria-pressed',String(on));b.querySelector('[data-full-icon]').setAttribute('d',on?fullscreenExit:fullscreenEnter)}announce(on?'Modo tela cheia ativo.':'Modo tela cheia encerrado.')}
async function exitFullscreen(){setFocusMode(false);if(nativeFullscreen()){const exit=document.exitFullscreen||document.webkitExitFullscreen||document.msExitFullscreen;try{if(exit)await exit.call(document)}catch{announce('Use o comando do navegador para encerrar a tela cheia.')}}}
async function toggleFullscreen(){if(focusActive)return exitFullscreen();setFocusMode(true);const enter=root.requestFullscreen||root.webkitRequestFullscreen||root.msRequestFullscreen;if(!enter){announce('Modo imersivo ativo. Este navegador controla as barras do sistema.');return}try{await enter.call(root)}catch{announce('Modo imersivo ativo. Este navegador controla as barras do sistema.')}}
function syncFull(){const on=!!nativeFullscreen();if(on){nativeActive=true;if(!focusActive)setFocusMode(true)}else if(nativeActive){nativeActive=false;setFocusMode(false)}}
for(const id of ['fullscreen','panelFullscreen'])$(id).addEventListener('click',toggleFullscreen);
for(const event of ['fullscreenchange','webkitfullscreenchange','MSFullscreenChange'])document.addEventListener(event,syncFull);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&focusActive&&!nativeFullscreen()&&!panel.open){e.preventDefault();void exitFullscreen()}});
// A orientação e a tela cheia nunca acionam a aproximação automaticamente.
mobilePortrait.addEventListener?.('change',e=>{if(!e.matches)roomZoom(false)});
$('authButton').onclick=()=>{if(isTeacher()){openPanel('account')}else{state.portal=null;openPanel('auth')}};
function setAuth(a){const was=isTeacher();state.auth=a;state.authIssue=a.message||'';$('authLabel').textContent=isTeacher()?'Docente':a.state==='checking'?'Verificando…':'Google';$('authButton').setAttribute('aria-label',isTeacher()?'Conta docente':'Entrar com Google');if(isTeacher()){state.favorites=getStorage('favorites',[]).filter(x=>typeof x==='string');state.recent=getStorage('recent',[]).filter(x=>typeof x==='string');if(panel.open&&['auth','catalog'].includes(state.panelMode)){state.panelMode='catalog';renderPanel()}}else{state.catalog=null;state.favorites=[];state.recent=[];if(was&&state.panelMode==='account'){state.panelMode='auth'}if(panel.open&&['auth','catalog','account'].includes(state.panelMode))renderPanel()}announce(isTeacher()?'Acesso docente autorizado.':a.state==='denied'?'Conta não autorizada.':'') }
async function initAuth(){if(authAPI)return authAPI;try{authAPI=await import('./auth.js');authAPI.subscribe(setAuth);return authAPI}catch(e){state.authIssue='Serviço de autenticação indisponível. Confira a conexão e tente novamente.';setAuth({state:'error',message:state.authIssue});throw e}}
initAuth().catch(()=>{});
async function signin(){state.authIssue='';const b=$('signInGoogle');if(b){b.disabled=true;b.textContent='Conectando…'}try{const a=await initAuth();await a.enter()}catch(e){state.authIssue=e?.code==='auth/popup-closed-by-user'?'Entrada cancelada; você pode tentar novamente.':'Não foi possível entrar com Google. Confira a conexão ou as permissões de cookies e pop-ups.';if(panel.open)renderPanel()}finally{const el=$('signInGoogle');if(el){el.disabled=false;el.textContent='Entrar com Google'}}}
function signout(){if(authAPI)authAPI.leave().catch(()=>{state.authIssue='Não foi possível sair. Tente novamente.';renderPanel()})}
async function loadCatalog(){if(state.catalog)return state.catalog;if(!loadPromise){loadPromise=fetch('./catalog.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).finally(()=>loadPromise=null)}const uid=state.auth.uid;const d=await loadPromise;if(!isTeacher()||uid!==state.auth.uid)throw Error('signedout');state.catalog=d;return d}
function appendPortal(container){if(!state.portal)return;const o=state.portal;const thumb=el('div',{class:'portal-shot','aria-hidden':'true'});thumb.style.backgroundImage='url("assets/sala-prisma-v1.4.webp")';thumb.style.backgroundPosition=o.x+'% '+o.y+'%';if(o.id==='cofre'){thumb.classList.add('cofre-shot');const src=cofreSnapshot();if(src)thumb.append(el('img',{src,alt:'',draggable:'false'}))}else if(o.id==='computador'){thumb.classList.add('monitor-shot');thumb.style.backgroundImage='none';const monitor=$('monitorScreen').cloneNode(true);monitor.removeAttribute('id');monitor.classList.add('monitor-portrait');thumb.append(monitor)}container.append(thumb,el('p',{class:'lead'},o.desc));}
function showGate(){title(state.portal?.label||'Acesso docente','Ciência · Arte · Tecnologia');appendPortal(content);const c=el('section',{class:'auth-card'});c.append(el('h2',{},'Acesso reservado'),el('p',{class:'lead'},'Entre com a conta Google autorizada para localizar e conduzir suas atividades. Os alunos continuam entrando nas salas pelo código ou QR de cada jogo.'),btn('Entrar com Google','action',signin,{id:'signInGoogle'}));if(state.auth.state==='denied'||state.auth.state==='error')c.append(btn('Trocar de conta / sair','secondary',signout));c.append(el('p',{class:'auth-status',role:'status'},state.auth.state==='checking'?'Conferindo autorização docente…':state.authIssue||'A pintura da sala pode ser explorada sem login.'));content.append(c)}
function renderPanel(){const n=++revision;panel.dataset.tone=state.portal?objectTone(state.portal):state.panelMode==='objects'?'slate':topicTone(state.topic,state.course);content.replaceChildren();content.scrollTop=0;if(state.panelMode==='objects'){title('Explore a sala');content.append(el('p',{class:'lead'},'Selecione um objeto para se aproximar dele e abrir suas atividades.'));for(const group of objectGroups){const section=el('section',{class:'object-group','data-tone':group.tone});section.append(el('h2',{},group.title));const grid=el('div',{class:'object-grid'});for(const id of group.ids){const o=objects.find(x=>x.id===id);let b=btn('','object-choice',()=>selectPortal(o,false),{'data-tone':objectTone(o)});b.append(el('strong',{},o.label),el('small',{},o.desc));grid.append(b)}section.append(grid);content.append(section)}return}if(state.panelMode==='help'){title('Como navegar');content.append(el('p',{class:'lead'},'Os objetos da sala são acessos. Toque no microscópio, nos livros, no relógio ou em outro objeto. No celular vertical, toque diretamente nos objetos ou use “Aproximar sala” e deslize horizontalmente. “Acessos da sala” oferece botões grandes por assunto.'));let list=el('ul');for(const line of ['O computador abre a central docente por assunto.','A conta Google autorizada mantém a condução protegida.','Favoritos e recentes são salvos neste navegador, por conta.','O relógio abre o Cofre; o barco leva ao DERIVA Ética; a ampulheta ao DERIVA Fisiológico.','Os protótipos têm uma aba separada e não são apresentados como homologados.','Tela cheia prioriza a sala e usa a API nativa quando disponível. No iPhone, as barras do navegador podem permanecer. O modo apresentação privilegia a imagem.'])list.append(el('li',{},line));content.append(list,btn('Abrir catálogo docente','action',selectCatalog),el('p',{class:'info'},'A entrada anterior continua preservada enquanto a nova autenticação é homologada.'));const legacy=el('a',{class:'secondary',href:'../entrada-anterior.html'},'Entrada anterior');content.append(legacy);return}if(state.panelMode==='account'&&isTeacher()){title('Conta docente');content.append(el('p',{class:'lead'},'Conta Google autorizada pelo projeto Atividades Extras. Os jogos continuam aplicando seus próprios controles de acesso.'),btn('Sair da conta','secondary',signout));return}if(!isTeacher()){showGate();return}title(state.portal?.label||'Catálogo docente','Área docente autorizada');if(state.catalog){state.portal?.sala?buildSala():buildCatalog();return}content.append(el('p',{class:'lead',role:'status'},'Carregando o catálogo…'));loadCatalog().then(()=>{if(n===revision&&panel.open&&isTeacher())renderPanel()}).catch(()=>{if(n!==revision||!isTeacher())return;content.replaceChildren(el('p',{class:'lead'},'Não foi possível carregar o catálogo. Confira a conexão.'),btn('Tentar novamente','action',renderPanel))})}
function buildCatalog(){
 const catalog=state.catalog,course=state.course;appendPortal(content);
 const profile=el('div',{class:'profile-bar'});profile.append(el('span',{},'Acesso docente · autorizado'),btn('Todos os acessos da sala','text-button',()=>openPanel('objects')));content.append(profile);
 const controls=el('div',{class:'catalog-controls','data-tone':courseTone(course)});
 const courseSelect=el('select',{id:'courseSelect'});for(const [key,label] of Object.entries(labelCourse))courseSelect.append(el('option',{value:key},label));courseSelect.value=course;
 const subjectSelect=el('select',{id:'subjectSelect'});const subjects=catalog.courses[course]||[];subjectSelect.append(el('option',{value:'all'},'Todos os assuntos'));for(const x of subjects)subjectSelect.append(el('option',{value:x.id},x.title));
 if(subjects.some(t=>t.id===state.topic))subjectSelect.value=state.topic;else{state.topic='all';subjectSelect.value='all'}
 function field(label,id,control,extra=''){const f=el('div',{class:'control-group '+extra,...(id==='subjectSelect'?{'data-tone':topicTone(state.topic,course)}:{})});f.append(el('label',{for:id},label),control);return f}
 const search=el('input',{id:'search',type:'search',placeholder:'Buscar pelo nome ou assunto…',autocomplete:'off',value:state.query});
 controls.append(field('Disciplina / curso','courseSelect',courseSelect),field('Assunto','subjectSelect',subjectSelect),field('Busca','search',search,'search-group'));content.append(controls);
 const filters=el('div',{class:'filters','aria-label':'Lista'});const statusFilter=el('div',{class:'filters','aria-label':'Disponibilidade'});const kindFilter=el('div',{class:'filters','aria-label':'Tipo'});
 const drawChips=(parent,items,key)=>{parent.replaceChildren();for(const [v,l] of items){let b=btn(l,'chip',()=>{state[key]=v;state.limitEntries=null;state.portal=null;drawChips(parent,items,key);updateResults();}, {'aria-pressed':state[key]===v,'data-value':v,'data-filter':key});parent.append(b)}}
 drawChips(filters,[['all','Todos'],['favorites','★ Favoritos'],['recent','Recentes']], 'view');
 drawChips(statusFilter,[['ready','Publicados'],['experimental','Em teste'],['planned','Em desenvolvimento'],['archived','Arquivados']],'status');
 drawChips(kindFilter,[['activities','Jogos e atividades'],['simulador','Simuladores'],['all','Todos os tipos']],'kind');
 const filterGroups=el('div',{class:'filter-groups'});for(const [title,tone,buttons] of [['Exibição','slate',filters],['Disponibilidade','gold',statusFilter],['Tipo de atividade','blue',kindFilter]]){const group=el('section',{class:'filter-group','data-tone':tone});group.append(el('h2',{},title),buttons);filterGroups.append(group)}content.append(filterGroups);
 const count=el('p',{class:'results-count',id:'resultCount',role:'status'}),results=el('div',{id:'results'});content.append(count,results);
 if(state.limitEntries){const reset=btn('Ver todos deste assunto','secondary',()=>{state.limitEntries=null;state.portal=null;updateResults();reset.remove()});content.append(reset)}
 courseSelect.onchange=()=>{state.course=courseSelect.value;state.topic='all';state.limitEntries=null;state.portal=null;renderPanel();requestAnimationFrame(()=>$('courseSelect')?.focus())};
 subjectSelect.onchange=()=>{state.topic=subjectSelect.value;state.limitEntries=null;state.portal=null;updateResults()};
 search.oninput=()=>{state.query=search.value;state.limitEntries=null;state.portal=null;updateResults()};
 function updateResults(){
  if(!isTeacher())return;
  subjectSelect.parentElement.dataset.tone=topicTone(state.topic,course);if(!state.portal)panel.dataset.tone=topicTone(state.topic,course);
  const terms=normalize(state.query).trim().split(/\s+/).filter(Boolean);
  let rows=catalog.entries.filter(e=>e.courses.includes(state.course)&&(state.topic==='all'||e.topic===state.topic)&&e.status===state.status&&(state.kind==='all'||(state.kind==='simulador'?e.kind==='simulador':e.kind!=='simulador'))&&(!state.limitEntries||state.limitEntries.includes(e.id))&&(state.view==='all'||(state.view==='favorites'?state.favorites.includes(e.id):state.recent.includes(e.id)))&&terms.every(t=>normalize([e.title,e.description,e.topic,subjects.find(s=>s.id===e.topic)?.title,e.kind,e.mode,e.source].join(' ')).includes(t)));
  if(state.view==='recent')rows.sort((a,b)=>state.recent.indexOf(a.id)-state.recent.indexOf(b.id));
  count.textContent=rows.length+' '+(rows.length===1?'atividade encontrada':'atividades encontradas');results.replaceChildren();
  if(!rows.length){results.append(el('div',{class:'empty'},'Nenhuma atividade corresponde aos filtros. Experimente outro assunto, busca ou estado de publicação.'));return}
  const order=state.view==='recent'?[...new Set(rows.map(e=>e.topic))]:subjects.map(s=>s.id);
  for(const k of order){const es=rows.filter(e=>e.topic===k);if(!es.length)continue;const s=el('section',{class:'subject','data-topic':k,'data-tone':topicTone(k,course)});s.append(el('h2',{},subjects.find(t=>t.id===k)?.title||k));const grid=el('div',{class:'entry-list'});for(const e of es)grid.append(card(e,updateResults));s.append(grid);results.append(s)}
 }
 updateResults();
}
function buildSala(){
 const catalog=state.catalog;appendPortal(content);
 const profile=el('div',{class:'profile-bar'});profile.append(el('span',{},'Acesso docente · autorizado'),btn('Todos os acessos da sala','text-button',()=>openPanel('objects')));content.append(profile);
 const rows=catalog.entries.filter(e=>e.mode==='sala'&&e.status==='ready');
 const titles={};for(const c of ['ef','fisio','etica'])for(const s of catalog.courses[c]||[])if(!titles[s.id])titles[s.id]=s.title;
 const order=[];for(const c of ['ef','fisio'])for(const s of catalog.courses[c]||[])if(!order.includes(s.id)&&rows.some(e=>e.topic===s.id&&!e.courses.every(x=>x==='etica')))order.push(s.id);
 content.append(el('p',{class:'results-count',role:'status'},rows.length+' atividades de grupo, conduzidas por você'));
 const results=el('div',{id:'results'});content.append(results);
 const noop=()=>{};
 for(const k of order){const es=rows.filter(e=>e.topic===k&&!e.courses.every(x=>x==='etica'));if(!es.length)continue;const s=el('section',{class:'subject','data-topic':k,'data-tone':topicTone(k,'ef')});s.append(el('h2',{},titles[k]||k));const grid=el('div',{class:'entry-list'});for(const e of es)grid.append(card(e,noop));s.append(grid);results.append(s)}
 const et=rows.filter(e=>e.courses.every(x=>x==='etica'));
 if(et.length){const s=el('section',{class:'subject','data-topic':'etica','data-tone':'violet'});s.append(el('h2',{},'Ética'));const grid=el('div',{class:'entry-list'});for(const e of et)grid.append(card(e,noop));s.append(grid);results.append(s)}
}
function card(e,update){
 const c=el('article',{class:'entry','data-entry':e.id,'data-tone':topicTone(e.topic,state.course)});
 c.append(el('span',{class:'meta status-'+e.status},statusLabels[e.status]+' · '+e.kind+' · '+(e.mode==='sala'?'em grupo'+(e.access?' · '+e.access:''):e.mode)),el('h3',{},e.title),el('p',{class:'desc'},e.description||e.source));
 const actions=el('div',{class:'card-actions'}), fav=state.favorites.includes(e.id);
 const star=btn(fav?'★':'☆','star',()=>{state.favorites=state.favorites.includes(e.id)?state.favorites.filter(x=>x!==e.id):[...state.favorites,e.id];saveStorage('favorites',state.favorites);star.textContent=state.favorites.includes(e.id)?'★':'☆';star.setAttribute('aria-pressed',String(state.favorites.includes(e.id)));star.setAttribute('aria-label',(state.favorites.includes(e.id)?'Remover dos favoritos: ':'Adicionar aos favoritos: ')+e.title);if(state.view==='favorites')update();announce(state.favorites.includes(e.id)?'Adicionado aos favoritos.':'Removido dos favoritos.');},{'aria-pressed':fav,'aria-label':(fav?'Remover dos favoritos: ':'Adicionar aos favoritos: ')+e.title});
 if(e.url){const b=btn(e.status==='experimental'?'Experimentar':e.status==='archived'?'Consultar':['var-musculo','var-coracao','var-folego','tr-lab-sala'].includes(e.id)?'Abrir atividade 🔒':'Abrir atividade','action',()=>{if(!isTeacher())return;state.recent=[e.id,...state.recent.filter(x=>x!==e.id)].slice(0,50);saveStorage('recent',state.recent);const w=window.open(e.url,'_blank','noopener,noreferrer');announce('Abrindo '+e.title);if(state.view==='recent')update()},{'aria-label':(e.status==='experimental'?'Experimentar: ':'Abrir: ')+e.title+(['var-musculo','var-coracao','var-folego','tr-lab-sala'].includes(e.id)?' · Condução restrita ao professor':'')});actions.append(b)}else actions.append(el('span',{class:'not-ready'},'Indisponível para aplicação'));
 actions.append(star);c.append(actions);return c;
}


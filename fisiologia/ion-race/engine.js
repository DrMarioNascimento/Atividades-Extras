// Os dois índices físicos são independentes da posição desenhada: 0 dentro, 1 fora.
// Rotas: '01' sai, '10' entra, '00' ou '11' fica no compartimento de origem.
export const atoms={n:'Na⁺',k:'K⁺',w:'H₂O',g:'Glicose',p:'Proteína',o:'O₂',c:'CO₂',a:'Ca²⁺'}
export const names={n:'sódio',k:'potássio',w:'água',g:'glicose',p:'proteína',o:'oxigênio',c:'gás carbônico',a:'cálcio'}
export const icons=['🦊', '🐨', '🦉', '🐙', '🦁', '🐼', '🐝', '🐯', '🐱', '🐰', '🐻', '🐧', '🦋', '🐢', '🐬', '🦈', '🦅', '🐘', '🦒', '🐵', '🦄', '🐞', '🦜', '🐳', '🔬', '🧬', '🦴', '💪', '⚡', '🧠', '🫀', '🫁', '🧪', '🚀', '🌟', '🔥', '🏆', '⚽', '🏀', '🍀']
export const labels=['Raposa', 'Coala', 'Coruja', 'Polvo', 'Leão', 'Panda', 'Abelha', 'Tigre', 'Gato', 'Coelho', 'Urso', 'Pinguim', 'Borboleta', 'Tartaruga', 'Golfinho', 'Tubarão', 'Águia', 'Elefante', 'Girafa', 'Macaco', 'Unicórnio', 'Joaninha', 'Papagaio', 'Baleia', 'Microscópio', 'DNA', 'Osso', 'Braço', 'Raio', 'Cérebro', 'Coração', 'Pulmões', 'Tubo de ensaio', 'Foguete', 'Estrela', 'Fogo', 'Troféu', 'Bola de futebol', 'Bola de basquete', 'Trevo']
export const modes=['Hipotônico','Hipertônico']
export const sides=['Esquerda','Direita'],volumes=['Aumenta','Diminui','Fica igual']
const leak={n:'10',k:'01'},stop={n:'11',k:'00'},pump={n:'01',k:'10'}
const ions=['K⁺ alto · Na⁺ baixo','Na⁺ alto · K⁺ baixo']
const q=(title,gate,values,paths,targets,why,volume=null,outside='Exterior',inside='Interior')=>({title,gate,values,paths,targets,why,volume,places:[inside,outside]})
export const bank=[
 q('Fibra muscular antes do aquecimento','Canais de fuga abertos · −70 mV',ions,leak,'kn','Em repouso, o gradiente eletroquímico favorece a saída de K⁺ e a entrada de Na⁺. O volume se mantém no intervalo observado.',2),
 q('Treino no calor sem repor água','Só a água passa · solutos retidos',['300 mOsm/L','330 mOsm/L'],{...stop,w:'01'},'w','O meio externo é hipertônico. A água sai, os íons ficam e o volume celular diminui.',1),
 q('Início do treino · ATP disponível','Bomba Na⁺/K⁺ ativa · ATP disponível',ions,pump,'nk','A cada ATP, a bomba leva três Na⁺ para fora e dois K⁺ para dentro, contra seus gradientes.'),
 q('Na largada, antes do estímulo','Canal de Na⁺ fechado · K⁺ sem via',ions,stop,'nk','O gradiente favorece a entrada de Na⁺, mas o canal está fechado. Sem via, nenhum dos íons atravessa.'),
 q('Largada · começa o impulso','Canal de Na⁺ aberto · K⁺ fechado · −55 mV',ions,{n:'10',k:'00'},'n','O Na⁺ entra pelo canal aberto. A entrada de carga positiva despolariza a membrana. Aqui o canal de K⁺ ainda está fechado.'),
 q('Excesso de água na maratona','Só a água passa · solutos retidos',['300 mOsm/L','255 mOsm/L'],{n:'00',k:'11',w:'10'},'w','A água entra na célula porque há mais solutos efetivos em seu interior. Os íons retidos não cruzam. O volume aumenta.',0),
 q('Isotônico no treino · absorção','Só SGLT1 ativo · gradiente de Na⁺ favorável',['Na⁺ baixo · glicose alta','Na⁺ alto · glicose baixa'],{n:'10',k:'00',g:'10'},'gn','A entrada de Na⁺ fornece energia para captar glicose até contra seu gradiente. K⁺ não é transportado pelo SGLT1.',null,'Luz intestinal','Enterócito'),
 q('Fibra muscular logo após o pico','Canal de K⁺ aberto · Na⁺ inativado · +30 mV',ions,{k:'01',n:'11'},'k','O K⁺ sai e o interior perde carga positiva. Isso favorece a repolarização. O canal de Na⁺ permanece inativado.'),
 q('Lanche pós-treino · músculo','Insulina presente · só GLUT4 inserido',['Glicose livre baixa','Glicose alta'],{n:'11',k:'00',g:'10'},'g','A insulina aumenta a presença de GLUT4 na membrana. A glicose entra por difusão facilitada. O GLUT4 não conduz íons.'),
 q('Célula que incha · proteínas retidas','Só a água passa · proteína presa dentro',['320 mOsm/L','300 mOsm/L'],{n:'00',k:'11',w:'10',p:'00'},'pw','A proteína e os íons ficam retidos. Há mais partículas osmoticamente efetivas dentro, por isso a água entra e a célula cresce.',0),
 q('Segundo comando logo em seguida','Refratário absoluto · Na⁺ inativado · K⁺ aberto',['K⁺ alto · +10 mV','Na⁺ alto · 0 mV'],{n:'11',k:'01'},'n','Um novo estímulo ainda não reabre canais de Na⁺ inativados. Nesta fase, o K⁺ continua saindo.'),
 q('Mesma osmolaridade','X se equilibra antes da passagem de água',['300 retidos','200 retidos + 100 X'],{...stop,w:'10'},'w','Os valores iniciais estão em mOsm/L. X se distribui e não sustenta a diferença. Os solutos retidos favorecem a entrada de água e o aumento do volume.',0),
 q('Corrida · O₂ chegando ao músculo','Só O₂ atravessa a bicamada',['PO₂ 20 mmHg','PO₂ 40 mmHg'],{n:'00',k:'11',o:'10'},'o','O oxigênio se difunde para a menor pressão parcial, no músculo que o consome. Os íons não cruzam a região sem canais.'),
 q('Corrida · CO₂ saindo do músculo','Só CO₂ atravessa a bicamada',['PCO₂ 48 mmHg','PCO₂ 40 mmHg'],{n:'11',k:'00',c:'01'},'c','O CO₂ produzido pelo músculo difunde-se para o exterior pela diferença de pressão parcial. Na⁺ e K⁺ precisam de vias próprias.'),
 q('ATP esgotado','Só a bomba Na⁺/K⁺ · sem ATP',ions,{n:'00',k:'11'},'nk','Sem ATP a bomba para. Os íons marcados não trocam de lado por ela. Os gradientes não desaparecem instantaneamente.'),
 q('Descanso entre séries · gradiente','ATP restaurado · só bomba Na⁺/K⁺',ions,pump,'kn','O transporte ativo volta a retirar Na⁺ e trazer K⁺. A recuperação dos gradientes é progressiva.'),
 q('Sentido invertido','GLUT livre · sem canais de íons',['Glicose livre alta','Glicose baixa'],{n:'00',k:'11',g:'01'},'g','Um GLUT permite fluxo nos dois sentidos. Com mais glicose livre dentro, o fluxo líquido é de saída. Os íons ficam.'),
 q('Outra solução isosmótica','X se equilibra antes da passagem de água',['210 retidos + 90 X','300 retidos'],{n:'00',k:'11',w:'01'},'w','As concentrações iniciais estão em mOsm/L. Depois que X se distribui, o exterior tem mais soluto efetivo. Água sai e o volume cai.',1),
 q('Sinal de cálcio para contrair','Só canal de Ca²⁺ aberto · −50 mV',['Ca²⁺ livre baixo','Ca²⁺ alto'],{...stop,a:'10'},'a','Concentração e força elétrica favorecem a entrada de Ca²⁺. O canal seletivo do modelo não conduz Na⁺ ou K⁺.'),
 q('Último impulso do sprint','Na⁺ e K⁺ abertos · +20 mV',['K⁺ alto · Na⁺ baixo','Na⁺ alto · K⁺ baixo'],leak,'nk','A +20 mV, abaixo do equilíbrio do Na⁺ e acima do equilíbrio do K⁺, Na⁺ entra e K⁺ sai. Cada íon responde à própria força eletroquímica.')
]
export const hasVolume=b=>b.volume!==null
export const norm=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5)
export const clean=s=>String(s??'').normalize('NFC').replace(/[\x00-\x1f\x7f<>‌​‍‎‏‪-‮⁦-⁩]/gu,'').trim().replace(/\s+/g,' ').slice(0,18)
export const okName=s=>typeof s==='string'&&(clean(s).match(/[\p{L}\p{N}]/gu)||[]).length>=2
export const UNIQUE=40
export function fresh(cfg,seed) {
  const order=Array.from({length:cfg.count},(_,i)=>i)
  // Mantém os pares de comparação em ordem e alterna a orientação da membrana.
  let x=seed
  const flips=order.map((_,i)=>{ if(i%2===0)x=(Math.imul(x,1664525)+1013904223)>>>0;return ((x>>>26)&1)^(i%2) })
  return {cfg,seed,order,flips,people:{},barred:{},phase:'lobby',r:-1,rev:0,seq:0,open:cfg.display!=='ambos',draw:0,paused:false,done:[],began:0,limit:0,spent:0,reason:''}
}
export const roster=s=>Object.values(s.people)
export const idFor=u=>'u_'+u
export const round=(s,r=s.r)=>bank[s.order[r]]
export function role(s,p,r=s.r){
  if(!s.cfg.mode)return p.atom
  // Não repetir o mesmo papel quando a rodada admite mais de uma espécie.
  let prev=''
  for(let i=0;i<=r;i++){
    let a=round(s,i).targets
    let pool=a.length>1?a.replace(prev,''):a
    prev=pool[(p.lane+i+s.seed)%pool.length]
  }
  return prev
}
export function task(s,p,r=s.r,v=s.phase==='volume'){
  let b=round(s,r),atom=role(s,p,r),path=b.paths[atom],flip=s.flips[r]
  return {atom,path,origin:Number(path[0])^flip,expected:v?b.volume:Number(path[1])^flip,options:v?volumes:sides,key:r+(v?'v':'s'),v,r}
}
export function enter(s,uid,msg,now){
  let key=idFor(uid),p=s.people[key]
  if(s.phase==='end')return 'A partida terminou. Peça o código da próxima sala.'
  if(s.barred?.[key])return 'O professor retirou você da sala. Peça a ele para liberar sua volta.'
  if(p){
    if(p.out)return 'O professor retirou você da sala. Peça a ele para liberar sua volta.'
    p.last=now;return ''
  }
  if(!s.open||s.phase!=='lobby')return 'Sala fechada para novas entradas. Quem já entrou pode voltar.'
  if(roster(s).length>=s.cfg.seats)return 'Sala lotada. Peça ao professor para conferir as vagas.'
  if(!okName(msg.name)||!Number.isInteger(msg.icon)||!icons[msg.icon])return 'Informe um nome com pelo menos 2 letras e escolha uma figurinha.'
  const name=clean(msg.name)
  if(roster(s).length<UNIQUE&&roster(s).some(v=>v.icon===msg.icon))return 'Essa figurinha já foi escolhida. Escolha outra.'
  if(roster(s).some(v=>v.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')&&v.icon===msg.icon))return 'Esse apelido com essa figurinha já está em uso. Troque um dos dois.'
  s.people[key]={name,icon:msg.icon,lane:roster(s).length,atom:'',last:now,since:now,out:false,log:{}}
  return ''
}
export const active=s=>s.phase==='side'||s.phase==='volume'
export const elapsed=(s,t)=>s.spent+(s.paused?0:Math.max(0,t-s.began))
export const left=(s,t)=>Math.max(0,s.limit-elapsed(s,t))
// Intervalos ativos desta pergunta. O carimbo do servidor precede a entrega
// ao painel, que pode já ter pausado e retomado a sala.
function timeOfPick(s,at){
  if(!Number.isFinite(at))return null
  if(!s.paused&&at>=s.began)return elapsed(s,at)
  const span=s.intervals?.find(x=>at>=x.from&&at<=x.to)
  return span?span.spent+at-span.from:null
}
export function answer(s,uid,msg,at){
  const ms=timeOfPick(s,at)
  const p=s.people[idFor(uid)]
  if(!p||p.out||!active(s)||ms===null||at<p.since||ms>s.limit||!Number.isInteger(msg.pick))return false
  const t=task(s,p)
  if(msg.key!==t.key||p.log[t.key]||!t.options[msg.pick])return false
  p.log[t.key]={pick:msg.pick,ms}
  p.last=Math.max(p.last,at)
  return true
}
function phase(s,to,now,seconds=0){
  s.intervals=[];s.phase=to;s.began=now;s.paused=false;s.spent=0;s.limit=seconds*1000;s.seq++
}
export function control(s,cmd,now,arg){
  if(s.phase==='end')return false
  const lobby=s.phase==='lobby'
  if(cmd==='gate'&&lobby){s.open=!s.open;return true}
  if(cmd==='draw'&&lobby&&roster(s).length){
    let a=roster(s).sort((a,b)=>a.lane-b.lane)
    let x=(s.seed+ ++s.draw)>>>0
    for(let i=a.length-1;i>0;i--){x=(Math.imul(x,1664525)+1013904223)>>>0;let j=x%(i+1);[a[i],a[j]]=[a[j],a[i]]}
    a.forEach((p,i)=>{p.lane=i;p.atom='nk'[(i+x)%2]})
    return true
  }
  if(cmd==='swap'&&lobby&&!s.cfg.mode&&s.people[arg]?.atom){
    s.people[arg].atom=s.people[arg].atom==='k'?'n':'k';return true
  }
  if(cmd==='out'&&s.people[arg]){
    const {name,icon}=s.people[arg]
    s.barred??={};s.barred[arg]={name,icon}
    if(lobby)delete s.people[arg]
    else s.people[arg].out=true
    return true
  }
  if(cmd==='readmit'&&(s.barred?.[arg]||s.people[arg]?.out)){
    if(s.barred)delete s.barred[arg]
    if(s.people[arg]){s.people[arg].out=false;s.people[arg].since=now;s.people[arg].last=now}
    return true
  }
  if(cmd==='finish'){
    if(active(s))s.done.push(task(s,roster(s)[0]).key)
    s.reason='Encerrada pelo professor';phase(s,'end',now);s.open=false;return true
  }
  if(lobby){
    if(cmd!=='start'||!roster(s).length||roster(s).some(p=>!p.atom))return false
    s.open=false;s.r=0;phase(s,'read',now,s.cfg.read);return true
  }
  if(cmd==='pause'&&!s.paused){
    if(active(s))(s.intervals??=[]).push({from:s.began,to:now,spent:s.spent})
    s.spent=elapsed(s,now);s.paused=true;return true
  }
  if(cmd==='resume'&&s.paused){s.began=now;s.paused=false;return true}
  if(cmd!=='next'||s.paused)return false
  if(active(s))s.done.push(task(s,roster(s)[0]).key)
  if(s.phase==='read')phase(s,'side',now,s.cfg.sec)
  else if(s.phase==='side'&&hasVolume(round(s)))phase(s,'volume',now,s.cfg.sec)
  else if(active(s))phase(s,'feedback',now,s.cfg.review)
  else if(s.r+1<s.order.length){s.r++;phase(s,'read',now,s.cfg.read)}
  else {s.reason='Percurso concluído';phase(s,'end',now)}
  return true
}
export function record(s,p,key){
  const t=task(s,p,parseInt(key),key.endsWith('v')),a=p.log[key]
  return {...t,choice:a?t.options[a.pick]:'Sem resposta',right:t.options[t.expected],ms:a?.ms??null,hit:!!a&&a.pick===t.expected}
}
export function score(s,p){
  const data=s.done.map(k=>record(s,p,k)),sent=data.filter(a=>a.ms!==null)
  return {hits:sent.filter(a=>a.hit).length,total:data.length,sent:sent.length,avg:sent.length?sent.reduce((a,b)=>a+b.ms,0)/sent.length:null}
}
export function rank(s){
  let rows=roster(s).map(p=>({name:p.name,icon:p.icon,lane:p.lane,...score(s,p)}))
  rows.sort((a,b)=>b.hits-a.hits||((a.avg??Infinity)-(b.avg??Infinity))||a.lane-b.lane)
  rows.forEach((p,i)=>p.place=!p.sent?null:(i&&p.hits===rows[i-1].hits&&p.avg===rows[i-1].avg?rows[i-1].place:i+1))
  return rows
}
export function stats(s){
  return s.done.map(key=>{
    const data=roster(s).map(p=>record(s,p,key)),sent=data.filter(d=>d.ms!==null),n=sent.length,hits=sent.filter(d=>d.hit).length
    const {r,v}=data[0]
    return {key,r,v,hits,n,errors:n-hits,missing:data.length-n,distribution:(v?volumes:sides).map(o=>sent.filter(d=>d.choice===o).length)}
  })
}
export function project(s){
  const {cfg,seed,order,flips,phase,r,open,seq,began,spent,limit,paused,done,reason}=s
  const result={cfg,seed,order,flips,phase,r,open,seq,began,spent,limit,paused,done,reason,size:roster(s).length}
  if(phase==='lobby')result.list=roster(s).map(({name,icon})=>({name,icon}))
  if(phase==='feedback'||phase==='end'){
    result.stats=stats(s)
    result.ranking=rank(s)
    if(r>=0)result.atoms=[...new Set(roster(s).map(p=>role(s,p)))]
  }
  return result
}
export function csv(s){
  const row=a=>a.map(v=>'"'+String(v).replace(/^[\s]*[=+\-@]/,"'$&").replaceAll('"','""')+'"').join(';')
  let lines=[row(['Rodada','Cenário','Etapa','Acertos','Erros','Sem resposta','Envios','Turma','Nível','Motivo'])]
  for(const a of stats(s))lines.push(row([a.r+1,round(s,a.r).title,a.v?'Volume':'Lado',a.hits,a.errors,a.missing,a.n,roster(s).length,modes[s.cfg.mode],s.reason]))
  lines.push('',row(['Participante','Rodada','Papel','Etapa','Escolha','Esperado','Ponto','Tempo (ms)']))
  for(const p of roster(s))for(const key of s.done){const a=record(s,p,key);lines.push(row(['P'+(p.lane+1),a.r+1,atoms[a.atom],a.v?'Volume':'Lado',a.choice,a.right,Number(a.hit),a.ms??'']))}
  return '\ufeff'+lines.join('\r\n')
}

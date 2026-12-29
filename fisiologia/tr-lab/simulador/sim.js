// TR Lab · /simulador. Telão em cima, turma embaixo, painel do professor ao lado.
// As telas são a própria atividade em iframes com ?sim; a sala mora no localStorage deste navegador (simulador/rede.js).
// O piloto automático faz o que um aluno faria: entra, treina e responde aos estímulos com um tempo de reação de mentira.
(function(){
  'use strict'
  const $=s=>document.querySelector(s)
  const NOMES=['Ana','Beto','Caio','Duda','Edu','Fê','Gabi','Hugo']
  let codigo='',auto=true,n=4
  const bots=[]
  // sala nova a cada abertura: apaga as salas de ensaio antigas deste navegador
  try{Object.keys(localStorage).filter(k=>k.startsWith('tr-fake:')).forEach(k=>localStorage.removeItem(k))}catch(e){}
  const sala=()=>{try{return JSON.parse(localStorage.getItem('tr-fake:'+codigo)||'null')}catch(e){return null}}
  function acharSala(){
    if(codigo)return
    const k=Object.keys(localStorage).find(x=>x.startsWith('tr-fake:'))
    if(!k)return
    codigo=k.slice(8)
    $('#vazio').hidden=true;$('#telao').hidden=false;$('#telao').src='../?telao='+codigo+'&sim&u=tv'
    $('#nota').textContent='Sala '+codigo+' em preparo. Toque em Liberar entrada no painel do professor para a turma entrar.'
  }
  function abrirCelulares(){
    const d=sala();if(!d||d.session.entry===false||bots.length)return
    for(let i=0;i<n;i++){
      const b={u:'a'+(i+1),nome:NOMES[i],icone:(i*7+3)%40,tr:230+i*35,passo:0,treinou:-1}
      const el=document.createElement('div');el.className='ph'
      el.innerHTML='<div><b>'+b.nome+'</b><span>piloto</span></div><iframe title="Celular de '+b.nome+'" src="../?sala='+codigo+'&sim&u='+b.u+'"></iframe>'
      $('#phones').appendChild(el);b.quadro=el.querySelector('iframe');bots.push(b)
    }
    $('#nota').textContent='Mostrando '+n+' celulares. Com o piloto ligado, cada um entra, treina e responde sozinho. Desligue o piloto para tocar você mesmo.'
  }
  const visivel=e=>!!e&&!e.hidden&&e.offsetParent!==null&&!e.disabled
  function pilotar(b){
    let w,doc
    try{w=b.quadro.contentWindow;doc=w.document}catch(e){return}
    if(!doc||doc.readyState!=='complete')return
    const q=id=>doc.getElementById(id)
    // 1. entrar: nome, figurinha e Entrar
    if(visivel(q('joinBtn'))&&visivel(q('name'))){
      if(b.passo>6)return   // já tentou: não insiste (sala em preparo ou encerrada)
      b.passo++
      q('name').value=b.nome;q('name').dispatchEvent(new w.Event('input',{bubbles:true}))
      const fig=doc.querySelectorAll('#icons button')[b.icone];if(fig)fig.click()
      q('joinBtn').click();return
    }
    // 2. dentro do motor (preparação, treino e coleta)
    const motor=[...doc.querySelectorAll('iframe')].find(f=>/\/motor\//.test(f.src)&&f.offsetParent!==null)
    if(motor){
      let mw,md,st
      try{mw=motor.contentWindow;md=mw.document;st=mw.eval('({screen,phase,expected:current&&current.trial?current.trial.expected:null,recorded:current?current.recorded:null,rt:t0===null?null:performance.now()-t0})')}catch(e){return}
      const m=id=>md.getElementById(id)
      if(st.screen==='prep'){if(visivel(m('readyPosition')))m('readyPosition').click();if(visivel(m('start')))m('start').click();return}
      if(st.screen==='intro'){
        const bloco=(sala()||{session:{block:0}}).session.block
        if(b.treinou!==bloco&&visivel(m('train'))){b.treinou=bloco;m('train').click()}
        return
      }
      if(st.screen==='test'&&st.phase==='active'&&!st.recorded&&st.expected!==null&&st.expected!==undefined&&st.rt!==null&&st.rt>=b.tr+Math.random()*90){
        try{mw.eval('response('+JSON.stringify(st.expected)+',performance.now())')}catch(e){}
      }
      return
    }
    // 3. na espera: abrir a preparação do bloco
    const acao=doc.querySelector('#studentActions button')
    if(visivel(acao)&&visivel(q('student')))acao.click()
  }
  setInterval(()=>{acharSala();if(codigo)abrirCelulares()},400)
  setInterval(()=>{if(auto)bots.forEach(pilotar)},70)
  $('#n').oninput=e=>{n=+e.target.value;$('#nv').textContent=n}
  $('#auto').onclick=e=>{auto=!auto;e.target.classList.toggle('on',auto);e.target.textContent='Piloto automático: '+(auto?'ligado':'desligado')}
  $('#reset').onclick=()=>location.reload()
  const tv=$('#tv')
  $('#fs').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(tv.requestFullscreen)tv.requestFullscreen()}
  document.addEventListener('fullscreenchange',()=>{$('#fs').textContent=document.fullscreenElement?'✕ Sair da tela cheia':'⛶ Tela cheia'})
})()

// O painel do professor recebe as sessões concluídas. O telão só deve receber
// os agregados autorizados pela sala, nunca a lista de identificadores.
const outcomes = {
  hit:'Acerto', correct_rejection:'Contenção correta', omission:'Omissão',
  commission:'Comissão', choice_error:'Erro de escolha', late:'Resposta tardia',
  anticipation:'Antecipação', interrupted:'Interrupção', technical:'Falha técnica'
}
const errors = ['omission','commission','choice_error','late']
const finite = Number.isFinite
const number = new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1})
const fmt = x => finite(x) ? number.format(x) : '—'
const percent = x => finite(x) ? fmt(100*x)+'%' : '—'
const ms = x => finite(x) ? fmt(x)+' ms' : '—'
const pvalue = p => p == null ? '—' : p < .001 ? '< 0,001' : p.toFixed(3).replace('.',',')
const esc = x => String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const sort = a => a.sort((x,y)=>x-y)
function q(a,p){
  if (!a.length) return null
  const x=(a.length-1)*p, i=Math.floor(x)
  return a[i]+(a[Math.ceil(x)]-a[i])*(x-i)
}
const med = a => q(sort(a),.5)
const valid = r => r.outcome==='hit' && finite(r.rt)
const blocks = s => Array.isArray(s?.blocks) ? s.blocks : []
const records = b => (b.records||[]).filter(r=>r.phase!=='train')
const measure = s => blocks(s).flatMap(records)
function describe(rows) {
  const count = Object.fromEntries(Object.keys(outcomes).map(k=>[k,0]))
  for (const r of rows) if (Object.hasOwn(count,r.outcome)) count[r.outcome]++
  const rt=sort(rows.filter(valid).map(r=>r.rt)), correct=count.hit+count.correct_rejection
  const mistakes=errors.reduce((n,k)=>n+count[k],0), eligible=correct+mistakes
  return {n:rows.length,valid:rt.length,errors:mistakes,median:q(rt,.5),accuracy:eligible?correct/eligible:null,
    count,eligible,iqr:rt.length ? q(rt,.75)-q(rt,.25) : null}
}
export function summary(session) {
  const {n,valid,errors,median,accuracy}=describe(measure(session))
  return {n,valid,errors,median,accuracy}
}

// Teste bilateral de sinais sob probabilidade 1/2. Avalia a direção das
// diferenças intrapessoais. Os empates entram na mediana, mas saem do teste.
function signs(positive,negative) {
  const n=positive+negative
  if (!n) return null
  let term=2**(-n), total=term
  for(let i=1; i<=Math.min(positive,negative); i++) {
    term*=(n-i+1)/i
    total+=term
  }
  return Math.min(1,2*total)
}
function comparisons(groups){
  const pairs=[]
  for(let i=0;i<groups.length;i++) for (const b of groups.slice(i+1)) {
    const a=groups[i]
    if(a.type!==b.type) continue
    // No teste de escolha, evite trocar a alternativa e a modalidade ao
    // mesmo tempo. Dentro do bloco, as alternativas podem ser comparadas.
    if(a.type==='TRE'&&a.block!==b.block&&a.key!==b.key) continue
    const d=[]
    for(const [id,l] of a.paired) {
      const r=b.paired.get(id)
      if(!r || l.method!==r.method) continue
      d.push(Math.round((r.value-l.value)*1e6)/1e6)
    }
    if(!d.length) continue
    const up=d.filter(x=>x>0).length, down=d.filter(x=>x<0).length
    pairs.push({a:a.label,b:b.label,n:d.length,delta:med(d),up,down,ties:d.length-up-down,p:signs(up,down),adjusted:null})
  }
  // Holm para toda a família de contrastes exibidos com p calculável.
  const ordered=pairs.filter(c=>finite(c.p)).sort((a,b)=>a.p-b.p)
  let last=0
  ordered.forEach((c,i)=>{ last=c.adjusted=Math.min(1,Math.max(last,(ordered.length-i)*c.p)) })
  return pairs
}

function analyze(rows){
  const people=new Map(), conditions=new Map(), all=[], individual=[]
  for(const [index,row] of [...rows].sort((a,b)=>a.block-b.block||String(a.name).localeCompare(String(b.name),'pt-BR')).entries()){
    const {session:s,block}=row, cfg=s.config||{}
    // Sem identificador pessoal, a linha pode constar no resumo, mas nunca
    // constitui um pareamento com outro registro sem identificador.
    const id=row.uid||Symbol(index)
    if(!people.has(id)) people.set(id,'P'+String(people.size+1).padStart(2,'0'))
    const attempts=measure(s)
    all.push(...attempts)
    individual.push({row,code:people.get(id),stats:describe(attempts),task:blocks(s).map(b=>b.title||b.type).join(' / ')})
    for (const [sub,b] of blocks(s).entries()){
      const data=records(b), type=b.type||cfg.type, heading=b.title||type||'Estímulo'
      const keys=Array.isArray(b.conditions)&&b.conditions.length?b.conditions:[...new Set(data.map(r=>r.stratum).filter(Boolean))]
      if(!keys.length) keys.push(null)
      for(const key of keys) {
        const alternate=(b.presentation||cfg.presentation)==='alternada'
        const desc=alternate?type+' · '+(type==='TRD'?'Alvo ':'')+(key||heading):heading+(keys.length>1?' · '+key:'')
        const label='B'+(block+1)+' · '+desc
        const ref=JSON.stringify([block,sub,type,heading,key])
        if(!conditions.has(ref)) conditions.set(ref,{label,type,block,key,values:new Map(),paired:new Map(),n:0,errors:0,eligible:0})
        const group=conditions.get(ref)
        const stat=describe(keys.length===1?data:data.filter(r=>r.stratum===key))
        group.errors+=stat.errors
        group.eligible+=stat.eligible
        if(!stat.valid) continue
        const value=stat.median
        group.n+=stat.valid
        group.values.set(id,value)
        if(s.status!=='interrompida'&&b.endReason!=='interrompida'&&row.uid) {
          const method=JSON.stringify([cfg.input,cfg.protocol,b.presentation||cfg.presentation])
          group.paired.set(id,{value,method})
        }
      }
    }
  }
  const groups=[...conditions.values()]
  for(const g of groups) {
    const values=sort([...g.values.values()])
    Object.assign(g,{people:values.length,median:q(values,.5),q1:q(values,.25),q3:q(values,.75),accuracy:g.eligible?1-g.errors/g.eligible:null})
  }
  return {people:people.size,individual,groups,pairs:comparisons(groups),stats:describe(all)}
}

function* rawData(individual){
  for (const {row:{session:s,block,name},code} of individual) {
    const c=s.config||{}
    for(const b of blocks(s)) for(const phase of ['training','records']) for(const r of b[phase]||[]){
      const g=r.displayGeometry||{}
      yield [code,name,block+1,b.title,phase==='training'||r.phase==='train'?'Treino':'Avaliação',r.trial,r.cycle,r.modalities,r.stratum,
        r.stimulus,r.expected,r.response,outcomes[r.outcome]||r.outcome,r.rt,r.presented==null?null:r.presented?'Sim':'Não',
        r.commandAt,r.plannedOnset,r.dispatchJitterMs,r.onsetEstimate,r.onsetBasis,r.audioOutputEstimate,r.inputAt,r.lateInput,r.recordedAt,
        r.reason||r.error,c.input,c.audioRoute,c.visual,c.colorSize,g.style,g.widthCssPx,g.heightCssPx,g.arenaWidthCssPx,g.arenaHeightCssPx,
        g.viewportWidthCssPx,g.viewportHeightCssPx,g.dpr,g.fullscreen,b.type,b.presentation,c.protocol,r.id,s.id,s.version]
    }
  }
}
const metricsNote='Acurácia = acertos e contenções corretas sobre ensaios elegíveis. Antecipações, interrupções e falhas técnicas ficam fora desse cálculo. O treino fica fora de todas as análises.'
const groupNote='O gráfico mostra a mediana da turma a partir de uma mediana por pessoa e condição. Só entram tempos de respostas corretas. Q1 e Q3 delimitam os 50% centrais. A acurácia considera todos os ensaios elegíveis de cada condição.'
const pairedNote='Diferença B − A entre as medianas de cada participante. Valor positivo indica mais tempo em B. Comparamos a mesma tarefa, apresentação, protocolo e forma de resposta em sessões sem interrupção final.'
const testNote='Teste exato de sinais bilateral, sem empates, com ajuste de Holm. Análise exploratória. Ordem, treino e latência dos aparelhos podem influenciar as diferenças.'
async function excel(data,title,room,partial){
  const {workbook}=await import('./reports/xlsx.js')
  const {people,stats:s,individual,groups,pairs}=data
  const sheets=[
    {name:'Resumo',header:['TR Lab','Resultado'],widths:[32,84],filter:false,rows:[
      ['Atividade',title],['Sala',room],['Situação',partial?'Parcial · coleta em andamento':'Sala encerrada'],['Gerado em',new Date().toLocaleString('pt-BR')],['Participantes',people],
      ['Ensaios avaliativos',s.n],['TR válidos',s.valid],['Erros',s.errors],['Ensaios elegíveis',s.eligible],
      ['Acurácia',percent(s.accuracy)],...Object.keys(outcomes).map(k=>[outcomes[k],s.count[k]]),
      ['Critérios',metricsNote],['Condições',groupNote],['Comparações',pairedNote],['Teste',testNote],
      ['Dados brutos','Os índices de resposta começam em 0. Uma célula vazia indica ausência de resposta ou dado não aplicável.'],
      ['Uso docente','Arquivo com registros individuais. Preserve o sigilo dos participantes.']]},
    {name:'Condições',header:['Condição','Participantes com TR','TR válidos','Mediana (ms)','Q1 (ms)','Q3 (ms)','IIQ (ms)','Elegíveis','Erros','Acurácia (%)'],widths:[56],
      rows:groups.map(g=>[g.label,g.people,g.n,g.median,g.q1,g.q3,g.people?g.q3-g.q1:null,g.eligible,g.errors,g.accuracy])},
    {name:'Comparações',header:['A','B','Pares','Mediana B − A (ms)','B maior','B menor','Empates','p bilateral','p de Holm'],widths:[50,50],
      rows:pairs.map(p=>[p.a,p.b,p.n,p.delta,p.up,p.down,p.ties,p.p,p.adjusted])},
    {name:'Participantes',header:['Código','Participante','Bloco','Tarefa','Ensaios','TR válidos','Mediana (ms)','IIQ (ms)','Erros','Acurácia (%)',...Object.values(outcomes),
      'Protocolo','Estímulos','Forma de resposta','Áudio','Início','Fim','Estado','Encerramento','Duração (ms)','Critério adaptativo','Ciclos fixos','Tolerância (ms)','Limite (s)','Ensaios CPT'],widths:[13,26,12,42],
      rows:individual.map(({row:{name,block,session:s},code,task,stats:a})=>{
        const c=s.config||{}, b=blocks(s)[0]||{}
        return [code,name,block+1,task,a.n,a.valid,a.median,a.iqr,a.errors,a.accuracy,...Object.values(a.count),
          c.protocol,c.presentation,c.input,c.audioRoute,s.createdAt,s.endAt,s.status,b.endReason,b.durationMs,b.finalCheck?b.finalCheck.ready?'Atingido':'Não atingido':null,
          c.protocol==='fixed'&&c.type!=='CPT'?c.fixed:null,c.protocol==='adaptive'?c.tolerance:null,c.type!=='CPT'?c.limit:null,c.type==='CPT'?c.cptTrials:null]
      })},
    {name:'Tentativas',header:['Código','Participante','Bloco','Tarefa','Fase','Ensaio','Ciclo','Modalidade','Condição','Estímulo','Esperada (0+)','Resposta (0+)','Desfecho','TR (ms)','Apresentado',
      'Comando (ms)','Planejado (ms)','Desvio (ms)','Início estimado (ms)','Base da estimativa','Áudio estimado (ms)','Entrada (ms)','Entrada tardia (ms)','Registrado em','Observação',
      'Forma de resposta','Áudio','Visual','Área da cor','Estilo','Largura CSS','Altura CSS','Largura da arena','Altura da arena','Largura da janela','Altura da janela','DPR','Tela cheia',
      'Teste','Apresentação','Protocolo','ID do ensaio','ID da sessão','Versão'],widths:[13,26,12,42,16,10,10,16,28,32,19,19,26],
      rows:rawData(individual)}
  ]
  const url=URL.createObjectURL(await workbook(sheets)), link=document.createElement('a')
  link.href=url
  link.download='TR-Lab-'+String(room||'Turma').replace(/[^A-Za-z0-9_-]/g,'')+(partial?'-parcial':'')+'.xlsx'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}

function chart(groups) {
  const upper=Math.max(100,Math.ceil(Math.max(0,...groups.map(g=>g.q3||0))/100)*100)
  const pos=x=>100*x/upper+'%'
  const axes=`<div class="trr-axis" aria-hidden="true">${[0,.25,.5,.75,1].map(v=>`<span>${fmt(upper*v)}</span>`).join('')}</div>`
  return `<div class="trr-range">${groups.map(g=>`<div class="trr-strip">
    <div><strong>${esc(g.label)}</strong><small>${fmt(g.people)} com TR válido</small><small>Acurácia · ${percent(g.accuracy)}</small></div>
    <div class="trr-axisbox" aria-hidden="true">${g.people?`<i style="left:${pos(g.q1)};width:${pos(g.q3-g.q1)}"></i><b style="left:${pos(g.median)}"></b>`:''}</div>
    <div><strong>${ms(g.median)}</strong><small>${g.people?'Q1–Q3 · '+fmt(g.q1)+'–'+ms(g.q3):'Sem TR válido'}</small></div>
  </div>`).join('')}<div class="trr-strip trr-scale"><span></span>${axes}<small>Tempo de reação (ms)</small></div></div>`
}
function pairedTable(pairs){
  if(!pairs.length) return '<p>Para comparar condições, é preciso que a mesma pessoa complete duas condições compatíveis e tenha tempo válido em ambas.</p>'
  return `<div class="trr-scroll" role="region" aria-label="Contrastes pareados" tabindex="0">
    <table><thead><tr><th scope="col">Condições A e B</th><th scope="col">Pares</th><th scope="col">Mediana de B − A</th><th scope="col">B maior</th><th scope="col">B menor</th><th scope="col">Empates</th><th scope="col">p de Holm</th></tr></thead>
      <tbody>${pairs.map(p=>`<tr><th scope="row"><span>A · ${esc(p.a)}</span><span>B · ${esc(p.b)}</span></th><td>${p.n}</td><td>${p.delta>0?'+':''}${ms(p.delta)}</td><td>${p.up}</td><td>${p.down}</td><td>${p.ties}</td><td>${esc(pvalue(p.adjusted))}</td></tr>`).join('')}</tbody>
    </table></div><p>${pairedNote}</p><p>${testNote} Se todos os pares empatarem, o teste fica sem valor de p.</p>`
}
function personTable(data) {
  return `<div class="trr-box trr-private">
    <div class="trr-head"><h3>Resultados individuais</h3><input type="search" class="trr-search" aria-label="Buscar participante" placeholder="Buscar participante"></div>
    <p>Abra o relatório de cada bloco. A coluna IIQ mostra a diferença entre o terceiro e o primeiro quartis dos tempos individuais.</p>
    <div class="trr-scroll" role="region" aria-label="Resultados individuais por bloco" tabindex="0">
      <table><thead><tr><th scope="col">Participante</th><th scope="col">Bloco</th><th scope="col">TR válidos</th><th scope="col">Mediana</th><th scope="col">IIQ</th><th scope="col">Erros</th><th scope="col">Acurácia</th></tr></thead>
      <tbody>${data.map(({row,code,stats:s,task},i)=>`<tr><th scope="row"><button type="button" class="trr-person" data-trr="${i}" aria-label="Relatório de ${esc(row.name||code)}, bloco ${row.block+1}">${esc(row.name||code)} <span aria-hidden="true">↗</span></button></th>
        <td>B${row.block+1} · ${esc(task)}${row.session.status==='interrompida'?'<small>Interrompido</small>':''}</td><td>${s.valid} / ${s.n}</td><td>${ms(s.median)}</td><td>${ms(s.iqr)}</td><td>${s.errors}</td><td>${percent(s.accuracy)}</td></tr>`).join('')}</tbody></table>
    </div><p class="trr-missing" hidden>Nenhum participante encontrado.</p></div>`
}
function printReport(root){
  // A cópia de impressão independe do scroll, dos filtros e do modo tela cheia.
  const print=root.cloneNode(true)
  print.classList.add('trr-paper')
  print.querySelectorAll('tr[hidden]').forEach(r=>r.hidden=false)
  print.querySelectorAll('.trr-tools,.trr-search,.trr-notice,.trr-missing,.trr-private p').forEach(el=>el.remove())
  print.querySelectorAll('.trr-person').forEach(el=>el.replaceWith(el.firstChild.textContent))
  if (print.querySelectorAll('.trr-private tbody tr').length>14) print.classList.add('trr-long')
  document.querySelectorAll('body > .trr-paper').forEach(el=>el.remove())
  document.body.append(print)
  const clean=()=>{print.remove();window.removeEventListener('afterprint',clean)}
  window.addEventListener('afterprint',clean,{once:true})
  try { window.print() } catch(e){ clean(); throw e }
}
export function renderReports(container,rows,onOpen,{code='',title='Relatório da turma',publicOnly=false,partial=false}={}){
  const old=container.querySelector('.trr')
  const prev=old?.dataset.room===String(code)?old.querySelector('.trr-search'):null
  const focused=prev && prev===document.activeElement
  const scroll=prev?[...old.querySelectorAll('.trr-scroll')].map(x=>[x.scrollLeft,x.scrollTop]):[]
  const root=document.createElement('div')
  root.className='trr'
  root.dataset.room=code
  container.replaceChildren(root)
  if(!rows.length) {
    root.innerHTML='<div class="trr-box"><h3>Relatório da turma</h3><p>Os resultados aparecem após a entrega do primeiro bloco.</p></div>'
    return
  }
  const data=analyze(rows), {stats:s,people,groups,pairs,individual}=data
  const metrics=[['Participantes',fmt(people),individual.length===1?'1 bloco recebido':fmt(individual.length)+' blocos recebidos'],['TR válidos',fmt(s.valid),s.n===1?'1 ensaio avaliativo':fmt(s.n)+' ensaios avaliativos'],['Acurácia',percent(s.accuracy),s.eligible===1?'1 ensaio elegível':fmt(s.eligible)+' ensaios elegíveis'],['Erros',fmt(s.errors),'Entre os elegíveis']]
  const cfg=rows[0].session.config||{}
  const type={TRS:'Reação simples',TRD:'Discriminação',TRE:'Escolha',CPT:'Atenção sustentada'}[cfg.type]||'Tempo de reação'
  const protocol=cfg.type==='CPT'?fmt(cfg.cptTrials)+' ensaios':cfg.protocol==='adaptive'?'adaptativo':cfg.protocol==='fixed'?fmt(cfg.fixed)+' ciclos':cfg.protocol==='duration'?fmt(cfg.limit)+' segundos':''
  root.innerHTML=`<div class="trr-head"><div><small class="trr-kicker">TR LAB · RELATÓRIO ${partial?'PARCIAL ':''}DA TURMA${code?' · '+esc(code):''}</small>
    <h2>${esc(title)}</h2><small>${[type,cfg.presentation,protocol,new Date().toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})].filter(Boolean).map(esc).join(' · ')}</small></div>
    ${publicOnly?'':`<div class="trr-tools"><button type="button" data-file="pdf">Imprimir / PDF</button><button type="button" data-file="xlsx">Baixar Excel</button></div>`}</div>
    ${partial?'<small>Coleta em andamento. Os resultados consideram apenas os blocos recebidos até agora.</small>':''}
    ${publicOnly?'':'<small class="trr-notice" role="status">Uso docente. Os arquivos incluem resultados individuais.</small>'}
    <div class="trr-stats">${metrics.map(([label,n,hint])=>`<div><small>${label}</small><strong>${n}</strong><small>${hint}</small></div>`).join('')}</div>
    <div class="trr-box"><div class="trr-head"><h3>Tempo por condição</h3><small class="trr-legend">Mediana <i></i> Q1 a Q3</small></div>${chart(groups)}<p>${groupNote}</p></div>
    <div class="trr-box"><h3>Desfechos dos ensaios</h3><div class="trr-counts">${Object.entries(outcomes).map(([k,v])=>`<span>${v} <b>${fmt(s.count[k])}</b></span>`).join('')}</div><p>${metricsNote}</p></div>
    ${groups.length>1?`<div class="trr-box"><h3>Comparação pareada</h3>${pairedTable(pairs)}</div>`:''}
    ${publicOnly?'':personTable(individual)}`
  for (const table of root.querySelectorAll('table')) {
    const labels=[...table.tHead.rows[0].cells].map(c=>c.textContent)
    for(const td of table.querySelectorAll('td')) td.dataset.key=labels[td.cellIndex]
  }
  if(publicOnly) return
  const search=root.querySelector('input'), lines=[...root.querySelectorAll('.trr-private tbody tr')]
  const normalize=x=>String(x).toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  search.oninput=()=>{
    const term=normalize(search.value.trim())
    lines.forEach((line,i)=>line.hidden=!normalize(individual[i].row.name||individual[i].code).includes(term))
    root.querySelector('.trr-missing').hidden=lines.some(x=>!x.hidden)
  }
  if(prev){
    search.value=prev.value
    search.oninput()
    if(focused){
      search.focus({preventScroll:true})
      search.setSelectionRange(prev.selectionStart,prev.selectionEnd)
    }
    root.querySelectorAll('.trr-scroll').forEach((el,i)=>{if(scroll[i]) el.scrollTo(...scroll[i])})
  }
  root.querySelectorAll('[data-trr]').forEach(b=>b.onclick=()=>onOpen(individual[Number(b.dataset.trr)].row))
  const msg=root.querySelector('.trr-notice')
  root.querySelector('[data-file=pdf]').onclick=()=>{
    try { printReport(root) } catch {msg.textContent='A impressão não abriu. Permita a impressão no navegador ou baixe a planilha.'}
  }
  const xls=root.querySelector('[data-file=xlsx]')
  xls.onclick=async()=>{
    xls.disabled=true
    msg.textContent='Preparando a planilha neste dispositivo…'
    try {await excel(data,title,code,partial);msg.textContent='Planilha gerada. Preserve a privacidade dos participantes.'}
    catch { msg.textContent='Não foi possível gerar a planilha. Verifique a conexão e tente novamente.' }
    finally {xls.disabled=false}
  }
}

// Rede do /simulador do TR Lab da sala. Entra no lugar do network.js quando o endereço tem ?sim:
// a sala fica guardada no localStorage deste navegador, sem Firebase e sem conta Google.
// Nada daqui chega à sala real nem aos relatórios de uma turma. Mesmo desenho de prisma/qa/tr_rede_sintetica.js.
const K=c=>'tr-fake:'+c, ler=c=>JSON.parse(localStorage.getItem(K(c))||'null'), gravar=(c,d)=>localStorage.setItem(K(c),JSON.stringify(d))
const CODE=/^[A-Z0-9]{5}$/
const meu=()=>{const q=window.__TR_SIM_U;if(q)return 'sim-'+q.replace(/[^a-z0-9]/gi,'').slice(0,12);let u=sessionStorage.getItem('tr-fake-uid');if(!u){u='u'+Math.random().toString(36).slice(2,10);sessionStorage.setItem('tr-fake-uid',u)}return u}
export const account={subscribe(cb){setTimeout(()=>cb({state:'teacher',uid:'prof'}),30);return()=>{}},async enter(){},async leave(){}}
export const makeCode=()=>'TS'+Array.from({length:3},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('')
export async function identify(){return meu()}
export async function create(uid,config){const code=makeCode(),initial={config,block:0,phase:'setup',rev:1,created:Date.now(),entry:false};gravar(code,{session:initial,pub:{...initial,stats:{total:0,ready:0,done:0,median:null}},p:{},r:{},visoes:{},partes:{}});return code}
export async function teacherRoom(uid,code){const d=ler(code);if(!d)throw Error('Sala não encontrada para esta conta.');return d.session}
export async function command(uid,code,current,action,stats){const d=ler(code),state=d.session
  if(state.rev!==current.rev||state.phase==='closed')throw Error('O painel mudou. Confira a etapa atual.')
  // mesmo desenho da rede real: finalizar a coleta abre o recebimento (20 s no mínimo), que pode ser reaberto ou fechado
  const ESPERA=Number(globalThis.localStorage?.getItem('tr-fake-espera')??20000)
  if(action==='closed'){
    if(state.phase!=='delivery')throw Error('Finalize a coleta antes de fechar as entregas.')
    const wait=Math.ceil((state.deliveryAt+ESPERA-Date.now())/1000)
    if(wait>0)throw Error('Aguarde mais '+wait+' s para receber os resultados.')
  }
  const transitions={setup:['run','next','delivery'],run:['pause','next','delivery'],pause:['run','next','delivery'],delivery:['closed','reopen']}
  if(!transitions[state.phase]?.includes(action))throw Error('A etapa mudou.')
  if(action==='next'){if(state.block+1>=state.config.blocks.length)throw Error('Último bloco.');state.block++;state.phase='setup';stats={total:stats.total,done:0,ready:0,median:null}}
  else if(action==='delivery'){state.previous=state.phase;state.phase='delivery';state.deliveryAt=Date.now()}
  else if(action==='reopen'){state.phase=state.previous;delete state.previous;delete state.deliveryAt}
  else state.phase=action
  state.rev++;d.pub={...state,stats};gravar(code,d)}
export async function openEntry(uid,code,current,stats){const d=ler(code),state=d.session;if(state.rev!==current.rev||state.phase==='closed')throw Error('O painel mudou. Confira a etapa atual.');state.entry=true;state.rev++;d.pub={...state,stats};gravar(code,d)}
export async function publish(code,rev,stats){const d=ler(code),s=d.session;if(s.rev===rev&&s.phase!=='closed'){d.pub={...s,stats};gravar(code,d)}}
export async function check(code,{readOnly=false}={}){if(!CODE.test(code))throw Error('Informe os cinco caracteres da sala.');const d=ler(code);if(!d)throw Error('Sala do TR Lab não encontrada.');if(!readOnly&&d.pub.phase==='closed')throw Error('Esta sala já foi encerrada.');return d.pub}
function vigia(pega,fn){let ant;const t=setInterval(()=>{const v=pega(),j=JSON.stringify(v);if(v!==undefined&&v!==null&&j!==ant){ant=j;fn(JSON.parse(j))}},120);return()=>clearInterval(t)}
export const watchPublic=(code,fn)=>vigia(()=>ler(code)?.pub,fn)
export async function ownReceipt(code){return ler(code)?.visoes[meu()]}
export const watchReceipt=(code,uid,fn)=>vigia(()=>ler(code)?.visoes[uid],fn)
export async function encode(session){return 'j'+JSON.stringify(session)}
export async function decode(data){return JSON.parse(data.slice(1))}
const phases=['training','ready','running','paused','unsupported','skipped','offline','waiting']
export async function post(code,uid,m){const d=ler(code);if(!d)throw Error('Entre na sala novamente.');const state=d.session,when=Date.now();let p=d.p[uid]
  if(state.phase==='closed'||m.block>state.block)return
  const current=m.block===state.block;let data
  if(m.kind==='result'){const k=uid+'|'+m.block+'|'+m.id;(d.partes[k]??={})[m.i]=m.part;if(Object.keys(d.partes[k]).length!==m.total){gravar(code,d);return}data=Array.from({length:m.total},(_,i)=>d.partes[k][i]).join('');delete d.partes[k]}
  if(m.kind==='join'&&!p&&current)p={uid,name:m.name.trim(),avatar:Number.isInteger(m.avatar)&&m.avatar>=0&&m.avatar<40?m.avatar:0,block:m.block,progress:0,status:'waiting',received:{},last:when}
  if(!p){gravar(code,d);return}
  if(m.kind==='result'){const session=JSON.parse(data.slice(1)),b=state.config.blocks[m.block];if(!b||(current&&state.phase==='setup')||session.config?.type!==state.config.type||session.blocks[0].id!==b.id){gravar(code,d);return}
    if(!p.received[m.block]){d.r['r_'+uid+'_'+m.block]={uid,block:m.block,data};p.received[m.block]=m.id;if(current){p.status='done';p.block=m.block;p.progress=100}}}
  else if(m.kind==='status'){if(!current||!phases.includes(m.status)||p.received[m.block]){gravar(code,d);return}p.block=m.block;p.status=m.status;p.progress=Math.min(99,Math.max(0,Math.round(Number(m.progress)||0)))}
  p.last=when;d.p[uid]=p;if(m.kind==='result'||m.kind==='join')d.visoes[uid]={uid,received:p.received,name:p.name,avatar:p.avatar};gravar(code,d)}
export async function transfer(code,uid,block,session){const data=await encode(session),size=15000,total=Math.ceil(data.length/size);for(let i=0;i<total;i++)await post(code,uid,{kind:'result',block,id:session.id,i,total,part:data.slice(i*size,(i+1)*size)})}
export function host(code,uid,onPrivate){return vigia(()=>{const d=ler(code);return d&&{s:d.session,p:Object.values(d.p),r:Object.entries(d.r).map(([key,v])=>({key,...v}))}},v=>onPrivate(v.s,v.p,v.r))}

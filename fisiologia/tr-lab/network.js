import { acompanhar, acompanharAluno } from '../inatividade.mjs'
import * as fs from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js'
// O acesso docente é o do próprio PRISMA. Alunos e telão usam outro app, anônimo.
// Em /jogos cada sessão tem documentos privados (kv), um painel público (pub)
// e recibos vinculados ao uid (visoes). O relógio de reação nunca passa por aqui.
import * as account from '../../prisma/auth.js'
import {initializeApp,getApp,getApps} from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-app.js'
import {getAuth,signInAnonymously} from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-auth.js'
import {getFirestore,doc,collection,addDoc,getDocsFromServer,query,orderBy,onSnapshot,getDocFromServer,writeBatch,serverTimestamp,runTransaction,deleteDoc} from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js'

export {account}
const app = getApp('ae-salas')
const db = getFirestore(app)
const guest = getApps().find(a=>a.name==='tr-aluno') || initializeApp(app.options,'tr-aluno')
const adb = getFirestore(guest), anon = getAuth(guest)
const anteriores = new Set()
const path = code => (anteriores.has(code) ? 'jogos/' : 'salas-tr-lab/') + code
async function localizar(code, client) {
  const atual = await getDocFromServer(doc(client,'salas-tr-lab',code))
  if (atual.exists()) { anteriores.delete(code); return atual.data() }
  const anterior = (await getDocFromServer(doc(client,'jogos',code))).data()
  if (isRoom(anterior)) anteriores.add(code)
  return anterior
}
const ref = (code,k) => doc(db,path(code)+'/kv/'+k)
const pub = code => doc(db,path(code)+'/pub/tr')
const room = (code,client=db) => doc(client,path(code))
// A sessão é privada. Somente o painel mais recente pode comandar a sala.
const panel=crypto.getRandomValues(new Uint32Array(4)).join('-')
const visible=({controller,...data},stats)=>({...data,stats})
function requirePanel(state){
  if(state?.controller!==panel)throw Error('Esta sala foi retomada em outro painel.')
}
const CODE = /^[A-Z0-9]{5}$/
const isTeacher = uid => {
  if(!uid || getAuth(app).currentUser?.uid!==uid) throw Error('Entre novamente com a conta docente.')
}
const validUID = uid => typeof uid==='string' && /^[a-zA-Z0-9_-]{1,128}$/.test(uid)
const isRoom = meta => meta?.jogo==='tr-lab'
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const makeCode = () => 'T'+Array.from(crypto.getRandomValues(new Uint8Array(4)),n=>alphabet[n%32]).join('')
export async function identify(){
  await anon.authStateReady()
  if (!anon.currentUser) await signInAnonymously(anon)
  return anon.currentUser.uid
}
export async function create(uid,config){
  isTeacher(uid)
  for (let i=0;i<8;i++){
    const code=makeCode(), main=room(code)
    const ok=await runTransaction(db,async tx=>{
      if (anteriores.has(code) || (await tx.get(main)).exists()) return false
      tx.set(main,{jogo:'tr-lab',dono:uid,em:serverTimestamp()})
      return true
    })
    if (!ok) continue
    const initial={config,block:0,phase:'setup',rev:1,created:Date.now(),entry:false}
    const batch=writeBatch(db)
    batch.set(ref(code,'session'),initial)
    batch.set(pub(code),{...initial,stats:{total:0,ready:0,done:0,median:null}})
    try{await batch.commit()}catch(e){await deleteDoc(main).catch(()=>{});throw e}
    return code
  }
  throw Error('Não foi possível reservar um código. Tente novamente.')
}
export async function teacherRoom(uid,code){
  isTeacher(uid)
  if (!CODE.test(code)) throw Error('Informe os cinco caracteres da sala.')
  const info=await localizar(code,db)
  if(!isRoom(info)||info.dono!==uid) throw Error('Sala não encontrada para esta conta.')
  return runTransaction(db,async tx=>{
    const key=ref(code,'session'),state=(await tx.get(key)).data()
    if(!state)throw Error('Sala sem protocolo. Crie outra sessão.')
    if(state.phase!=='closed'){state.controller=panel;tx.set(key,state)}
    return state
  })
}
export async function command(uid,code,current,action,stats){
  isTeacher(uid)
  if(action==='closed'){
    if(current.phase!=='delivery')throw Error('Finalize a coleta antes de fechar as entregas.')
    // O relógio comum não interfere na medição de reação do aparelho.
    const marker=ref(code,'clock')
    await runTransaction(db,async tx=>{
      const state=(await tx.get(ref(code,'session'))).data()
      requirePanel(state)
      if(current.rev!==state.rev)throw Error('Etapa modificada.')
      tx.set(marker,{at:serverTimestamp()})
    })
    const end=(await getDocFromServer(marker)).data().at.toMillis()
    const start=current.deliveryAt?.toMillis?.()
    if(!Number.isFinite(start))throw Error('Aguarde a confirmação do fim da coleta.')
    const wait=Math.ceil((start+20000-end)/1000)
    if(wait>0)throw Error('Aguarde mais '+wait+' s para receber os resultados.')
    // Buscar as partes já gravadas mesmo que o listener ainda não tenha avisado.
    const drain=drains.get(code)
    if(!drain)throw Error('Retome o painel para conferir as entregas.')
    const pending=await drain()
    if(pending && !confirm(pending+' envio(s) incompleto(s). Fechar mesmo assim?'))return
  }
  return runTransaction(db,async tx=>{
    const state=(await tx.get(ref(code,'session'))).data()
    if (state.rev!==current.rev||state.phase==='closed') throw Error('O painel mudou. Confira a etapa atual.')
    requirePanel(state)
    const transitions={setup:['run','next','delivery'],run:['pause','next','delivery'],pause:['run','next','delivery'],delivery:['closed','reopen']}
    if(!transitions[state.phase]?.includes(action))throw Error('A etapa mudou.')
    if (action==='next'){
      if(state.block+1>=state.config.blocks.length) throw Error('Último bloco.')
      state.block++
      state.phase='setup'
      stats={total:stats.total,done:0,ready:0,median:null}
    }else if(action==='delivery'){
      state.previous=state.phase
      state.phase='delivery'
      state.deliveryAt=serverTimestamp()
    }else if(action==='reopen'){
      state.phase=state.previous
      delete state.previous
      delete state.deliveryAt
    }else state.phase=action
    state.rev++
    tx.set(ref(code,'session'),state)
    tx.set(pub(code),visible(state,stats))
  })
}
// A sala nasce em preparo. Só depois deste comando os pedidos de entrada são aceitos.
// Salas antigas, sem o campo entry, seguem abertas.
export function openEntry(uid,code,current,stats){
  isTeacher(uid)
  return runTransaction(db,async tx=>{
    const state=(await tx.get(ref(code,'session'))).data()
    if(state.rev!==current.rev||state.phase==='closed') throw Error('O painel mudou. Confira a etapa atual.')
    state.entry=true
    state.rev++
    tx.set(ref(code,'session'),state)
    tx.set(pub(code),{...state,stats})
  })
}
export async function publish(code,rev,stats){
  await runTransaction(db,async tx=>{
    const s=(await tx.get(ref(code,'session'))).data()
    if(s.controller===panel && s.rev===rev && s.phase!=='closed') tx.set(pub(code),visible(s,stats))
  })
}
export async function check(code,{readOnly=false}={}){
  if (!CODE.test(code)) throw Error('Informe os cinco caracteres da sala.')
  const meta=await localizar(code,adb)
  if(!isRoom(meta)) throw Error('Sala do TR Lab não encontrada.')
  const state=(await getDocFromServer(doc(adb,path(code)+'/pub/tr'))).data()
  if(!state||(!readOnly&&state.phase==='closed'))throw Error('Esta sala já foi encerrada.')
  return state
}
function watch(key,fn,fail){
  return onSnapshot(doc(adb,key),{includeMetadataChanges:true},s=>{
    if(!s.metadata.fromCache&&!s.metadata.hasPendingWrites)fn(s.data())
  },fail)
}
export function watchPublic(code, fn, fail) {
  const parar = acompanharAluno(fs, adb, path(code), anon.currentUser.uid)
  const sair = watch(path(code)+'/pub/tr', state => {
    if (!state || state.phase === 'closed') parar()
    fn(state)
  }, fail)
  return () => { parar(); sair() }
}
export async function ownReceipt(code){
  const uid=anon.currentUser?.uid
  if(!CODE.test(code)||!validUID(uid))return null
  return (await getDocFromServer(doc(adb,path(code)+'/visoes/'+uid))).data()
}
export const watchReceipt=(code,uid,fn,fail)=>watch(path(code)+'/visoes/'+uid,fn,fail)
export async function post(code,uid,msg){
  if(!CODE.test(code)||anon.currentUser?.uid!==uid) throw Error('Entre na sala novamente.')
  const j=JSON.stringify(msg)
  if(j.length>=20000)throw Error('Envio maior que o permitido.')
  await addDoc(collection(adb,path(code)+'/pedidos'),{uid,tipo:msg.kind==='join'?'entrar':'aluno',j,em:serverTimestamp()})
}

// A fila pode ser relida após uma queda ou em outra aba. O recibo e o resultado
// são gravados na mesma transação em que o pedido é retirado da fila.
const phases=['training','ready','running','paused','unsupported','skipped','offline','waiting']
const nameOK = s => typeof s==='string' && s.trim().length>0 && s.length<=32 && !/[<>\u0000-\u001f]/.test(s)
const validPacket=m=>Number.isInteger(m?.block)&&m.block>=0&&m.block<4
const safe = (k,v)=>{
  if(['__proto__','constructor','prototype'].includes(k) || /[<>]/.test(k) || (typeof v==='string' && /[<>]/.test(v))) throw Error('Dado inválido.')
  return v
}
export async function encode(session){
  const source=JSON.stringify(session)
  if(!globalThis.CompressionStream)return 'j'+source
  const buf=await new Response(new Blob([source]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()
  let bytes=new Uint8Array(buf),str=''
  for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return 'g'+btoa(str)
}
export async function decode(data){
  if(data[0]==='j')return JSON.parse(data.slice(1),safe)
  if(data[0]!=='g')throw Error('Formato inválido.')
  const bytes=Uint8Array.from(atob(data.slice(1)),x=>x.charCodeAt(0))
  const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  const chunks=[]
  let length=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    if((length+=value.length)>6e6){await reader.cancel();throw Error('Dados em excesso.')}
    chunks.push(value)
  }
  return JSON.parse(await new Blob(chunks).text(),safe)
}
export async function transfer(code,uid,block,session){
  const data=await encode(session)
  if(data.length>960000)throw Error('Bloco muito grande para envio. Salve o relatório local.')
  const size=15000,total=Math.ceil(data.length/size)
  for(let i=0;i<total;i+=6){
    await Promise.all(Array.from({length:Math.min(6,total-i)},(_,j)=>post(code,uid,{
      kind:'result',block,id:session.id,i:i+j,total,part:data.slice((i+j)*size,(i+j+1)*size)
    })))
  }
}
const validResult=(session,id)=>{
  const block=session?.blocks?.[0]
  return session?.id===id && session?.blocks?.length===1 && Array.isArray(block.records)
    && Array.isArray(block.training) && block.records.length<=6000
    && block.records.every(r=>r?.phase==='eval' && (r.rt==null||Number.isFinite(r.rt)) && typeof r.outcome==='string')
}
async function process(code,refs,uid,m,when,data,session){
  const who=ref(code,'p_'+uid), receipt=doc(db,path(code)+'/visoes/'+uid)
  await runTransaction(db,async tx=>{
    if(!(await tx.get(refs[0])).exists())return
    const state=(await tx.get(ref(code,'session'))).data()
    let p=(await tx.get(who)).data()
    const drop=()=>refs.forEach(d=>tx.delete(d))
    if(!state||state.phase==='closed'||m.block>state.block)return drop()
    requirePanel(state)
    if(state.phase==='delivery'&&!p)return drop()
    const current=m.block===state.block
    if(m.kind==='join' && !p && current && nameOK(m.name) && state.entry!==false){
      p={uid,name:m.name.trim(),avatar:Number.isInteger(m.avatar)&&m.avatar>=0&&m.avatar<40?m.avatar:0,
        block:m.block,progress:0,status:'waiting',received:{},last:when}
    }
    if(!p)return drop()
    if(m.kind==='result'){
      const b=state.config.blocks[m.block]
      if(!b || (current && (state.phase==='setup'||(state.phase==='delivery'&&state.previous==='setup'))) || session.config?.type!==state.config.type || session.blocks[0].id!==b.id)return drop()
      if(!p.received[m.block]){
        tx.set(ref(code,'r_'+uid+'_'+m.block),{uid,block:m.block,data})
        p.received[m.block]=m.id
        if(current){p.status='done';p.block=m.block;p.progress=100}
      }
    }else if(m.kind==='status'){
      if(!current || when<p.last || !phases.includes(m.status) || p.received[m.block])return drop()
      p.block=m.block
      p.status=m.status
      p.progress=Math.min(99,Math.max(0,Math.round(Number(m.progress)||0)))
    }else if(m.kind!=='join' && m.kind!=='ping') return drop()
    p.last=Math.max(when,p.last)
    tx.set(who,p)
    if(m.kind==='result'||m.kind==='join')tx.set(receipt,{uid,received:p.received,name:p.name,avatar:p.avatar})
    drop()
  })
}
const drains=new Map()
export function host(code,uid,onPrivate,fail){
  isTeacher(uid)
  const parar = acompanhar(fs, db, path(code), uid, 'dono')
  let disposed=false,listen,stopped=false
  const queues=new Map(),groups=new Map(),seen=new Set()
  function accept(d){
    if(disposed||seen.has(d.id))return
    seen.add(d.id)
    const {uid,j,em}=d.data()
    let m
    try{m=JSON.parse(j)}catch{}
    const discard=()=>deleteDoc(d.ref).catch(fail)
    if(!validUID(uid)||!validPacket(m))return discard()
    let refs=[d.ref],data
    if(m.kind==='result'){
      if(typeof m.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(m.id)||!Number.isInteger(m.i)||!Number.isInteger(m.total)||
        m.total>64||m.i<0||m.i>=m.total||typeof m.part!=='string'||m.part.length>15000)return discard()
      const key=JSON.stringify([uid,m.block,m.id,m.total])
      if(!groups.has(key))groups.set(key,new Map())
      const chunks=groups.get(key)
      if(chunks.has(m.i))return discard()
      chunks.set(m.i,{ref:d.ref,part:m.part})
      if(chunks.size!==m.total)return
      groups.delete(key)
      const all=Array.from({length:m.total},(_,i)=>chunks.get(i))
      data=all.map(a=>a.part).join('')
      refs=all.map(a=>a.ref)
    }
    const handle=async()=>{
      if(disposed)return
      let s
      if(data!==undefined){
        try{s=await decode(data)}catch{}
        if(!validResult(s,m.id)){const batch=writeBatch(db);refs.forEach(r=>batch.delete(r));await batch.commit();return}
      }
      await process(code,refs,uid,m,em?.toMillis?.()||Date.now(),data,s)
    }
    const job=(queues.get(uid)||Promise.resolve()).then(handle).catch(e=>{
      // Uma publicação que falhou continua elegível para nova conferência.
      for(const r of refs)seen.delete(r.id)
      fail(e)
    })
    queues.set(uid,job)
  }
  const requests=collection(db,path(code)+'/pedidos')
  async function drain(){
    const snap=await getDocsFromServer(query(requests,orderBy('em')))
    if(disposed)throw Error('O painel foi encerrado.')
    for(const d of snap.docs)accept(d)
    await Promise.all([...queues.values()])
    if(disposed)throw Error('O painel foi encerrado.')
    const check=await getDocsFromServer(query(requests,orderBy('em')))
    const parts=new Set()
    for(const d of check.docs){
      let m
      try{m=JSON.parse(d.data().j)}catch{continue}
      if(m?.kind!=='result')continue
      if(!seen.has(d.id)||!snap.docs.some(old=>old.id===d.id))
        throw Error('Há resultados em trânsito. Confira as entregas e tente de novo.')
      parts.add(JSON.stringify([d.data().uid,m.id,m.block]))
    }
    if(!parts.size && snap.docs.some(d=>{
      try{return JSON.parse(d.data().j).kind==='result'}catch{return false}
    }))throw Error('Entregas atualizadas. Confira o painel e confirme o fechamento.')
    return parts.size
  }
  drains.set(code,drain)
  const unsubscribe=onSnapshot(collection(db,path(code)+'/kv'),{includeMetadataChanges:true},snap=>{
    if(disposed||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return
    const state=snap.docs.find(d=>d.id==='session')?.data()
    if(!state)return
    if(state.phase!=='closed'&&state.controller!==panel){
      disposed=true;listen?.();fail(Error('Sala retomada em outro painel.'));return
    }
    if(state.phase==='closed'){stopped=true;listen?.();listen=null}
    else if(!listen&&!stopped){
      listen=onSnapshot(requests,{includeMetadataChanges:true},snap=>{
        if(snap.metadata?.fromCache)return
        for(const d of snap.docs)if(!d.metadata.hasPendingWrites)accept(d)
      },fail)
    }
    onPrivate(state,snap.docs.filter(d=>d.id.startsWith('p_')).map(d=>d.data()),
      snap.docs.filter(d=>d.id.startsWith('r_')).map(d=>({key:d.id,...d.data()})))
  },fail)
  return ()=>{parar();disposed=true;if(drains.get(code)===drain)drains.delete(code);unsubscribe();listen?.();queues.clear();groups.clear();seen.clear()}
}

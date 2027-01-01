import * as E from './engine.js'
const unit=Number(document.body.dataset.unit)
const game=({2:'var-musculo',4:'var-coracao',5:'var-folego'})[unit]
const CONFIG = {
  apiKey: 'AIzaSyCDpYpar6S9X1uQvjm8yf4WXJGxXHxZLNM',
  authDomain: 'atividades-extras-e40b6.firebaseapp.com',
  projectId: 'atividades-extras-e40b6',
  storageBucket: 'atividades-extras-e40b6.firebasestorage.app',
  messagingSenderId: '220943378937',
  appId: '1:220943378937:web:7c24574644d58a760bf528',
}
const sdk='https://www.gstatic.com/firebasejs/11.10.0/firebase-'
let fs,db,au,auth,ready
export function boot(){
  if(!ready)ready=Promise.all(['app','auth','firestore'].map(lib=>import(sdk+lib+'.js'))).then(async ([apps,a,f])=>{
    const app=apps.initializeApp(CONFIG,game)
    au=a;fs=f;db=f.initializeFirestore(app,{experimentalAutoDetectLongPolling:true})
    auth=a.getAuth(app)
    await auth.authStateReady()
  }).catch(err=>{ready=null;throw err})
  return ready
}
const doc=path=>fs.doc(db,path)
const get=async path=>(await fs.getDocFromServer(doc(path))).data()
export const signOut=()=>au.signOut(auth)
export async function teacher(){
  let u=auth.currentUser
  if(!u||u.isAnonymous)u=(await au.signInWithPopup(auth,new au.GoogleAuthProvider())).user
  const allowed=await get('config/mestres').catch(e=>{if(e.code!=='permission-denied')throw e})
  if(!u.emailVerified||!allowed?.emails?.includes(u.email)){
    await signOut()
    throw Error('Conta sem autorização para conduzir. Entre com a conta Google docente cadastrada.')
  }
  if(typeof window !== 'undefined') await import('../inatividade.mjs').then(m => m.limparSalas(fs, db, u.uid))
  return u.uid
}
export async function identify(){
  await boot()
  if(!auth.currentUser)await au.signInAnonymously(auth)
  return auth.currentUser.uid
}
const colecao = 'salas-' + game
const anteriores = new Set()
const root = codigo => (anteriores.has(codigo) ? 'jogos' : colecao) + '/' + codigo
export const pub=c=>root(c)+'/pub/var'
export const view=(c,u)=>root(c)+'/visoes/'+u
const mem=c=>root(c)+'/kv/var'
const nowStamp=()=>fs.serverTimestamp()
const encode=s=>({j:JSON.stringify(s)})
const decode=d=>d?.j?JSON.parse(d.j):null
export async function check(c){
  if(!/^[A-Z0-9]{5}$/.test(c))throw Error('Código incompleto. Confira os cinco caracteres.')
  const atual = await get(colecao + '/' + c)
  const meta = atual || await get('jogos/' + c)
  if(!meta||meta.jogo!==game)throw Error('Sala desta unidade não encontrada. Confira o código.')
  if (!atual) anteriores.add(c)
  else anteriores.delete(c)
  return meta
}
export async function request(c,uid,m){
  const ref=fs.collection(db,root(c)+'/pedidos')
  await fs.addDoc(ref,{uid,tipo:m.cmd==='enter'?'entrar':'aluno',...encode(m),em:nowStamp()})
}
export function watch(path,cb,fail){
  return fs.onSnapshot(doc(path),{includeMetadataChanges:true},s=>{
    if(!s.metadata.fromCache&&!s.metadata.hasPendingWrites)cb(decode(s.data()))
  },fail)
}
export async function create(cfg,uid){
  for(let i=0;i<6;i++){
    const bytes=crypto.getRandomValues(new Uint32Array(5))
    const c=({2:'M',4:'C',5:'F'})[unit]+[...bytes.slice(1)].map(v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join('')
    const s=E.fresh(cfg,bytes[0])
    const ok=await fs.runTransaction(db,async t=>{
      if (anteriores.has(c)) return false
      const ref=doc(root(c))
      if((await t.get(ref)).exists())return false
      t.set(ref,{jogo:game,dono:uid,em:nowStamp()})
      return true
    })
    if(!ok)continue
    const b=fs.writeBatch(db)
    b.set(doc(mem(c)),encode(s));b.set(doc(pub(c)),encode(E.project(s)))
    await b.commit()
    return c
  }
  throw Error('Tente criar a sala novamente.')
}
// As solicitações passam pela fila do dono. Cada lote e suas confirmações
// compartilham uma transação. Uma nova condução revoga a aba anterior.
export async function host(c,uid,onState,fail){
  const meta=await check(c)
  if(meta.dono!==uid)throw Error('Só o professor que criou a sala pode retomá-la.')
  const ref=doc(mem(c)),session=crypto.getRandomValues(new Uint32Array(4)).join('-')
  const marker=doc(root(c)+'/presenca/relogio')
  const a=Date.now();await fs.setDoc(marker,{em:nowStamp()});const b=Date.now()
  const offset=(await fs.getDocFromServer(marker)).data().em.toMillis()-(a+b)/2
  const clock=()=>Math.round(Date.now()+offset)
  let state=await fs.runTransaction(db,async t=>{
    const d=(await t.get(ref)).data(),s=decode(d)
    if(!s)throw Error('A sala ainda está sendo preparada. Tente retomar em alguns segundos.')
    if(!['end','lobby','formation'].includes(s.phase)&&!s.paused)E.control(s,'pause',clock())
    t.set(ref,{...encode(s),session})
    t.set(doc(pub(c)),encode(E.project(s)))
    return s
  })
  let running=false,closed=false,wakeup,stop=()=>{},automatic=false
  const inbox=new Map(),commands=[],seen=new Map()
  const report=()=>onState(state,clock,seen)
  function schedule(ms=100){if(!wakeup&&!closed)wakeup=setTimeout(()=>{wakeup=null;flush()},ms)}
  function command(cmd,arg,auto=false){
    if(closed)return
    if(commands.some(q=>q.cmd===cmd&&q.arg===arg&&q.seq===state.seq))return
    commands.push({cmd,arg,seq:state.seq,auto})
    schedule(0)
  }
  async function flush(){
    if(closed||running||(!commands.length&&!inbox.size))return
    running=true
    const pending=commands[0]
    try{
      // O corte considera a fila confirmada, mesmo se o listener estiver atrasado.
      // Não avance enquanto houver outro lote. Presenças não substituem escolhas.
      if(pending){
        const snapshot=await fs.getDocsFromServer(confirmed)
        if(closed)return
        for(const item of snapshot.docs)remember(item)
      }
      const packets=[...inbox.values()].sort((a,b)=>a.at-b.at).slice(0,90)
      const action=inbox.size<=90?pending:null
      const updated=await fs.runTransaction(db,async t=>{
        const [saved,...reads]=await Promise.all([t.get(ref),...packets.map(p=>t.get(p.ref))])
        const d=saved.data()
        if(d?.session!==session)throw Error('O painel foi retomado em outra aba.')
        const s=decode(d),views=new Map()
        let changed=false,shared=false
        for(const read of reads){
          if(!read.exists())continue // notificação antiga ou tentativa já consumida
          const data=read.data(),at=data.em?.toMillis?.()
          t.delete(read.ref)
          if(typeof data.uid!=='string'||!data.uid||data.uid.includes('/'))continue
          const id=data.uid,k=E.idFor(id),p=s.people[k]
          let msg
          try{msg=decode(data)}catch{continue}
          if(!msg||!Number.isFinite(at))continue
          if(p&&!p.out)seen.set(k,Math.max(seen.get(k)||0,at))
          if(msg.cmd==='enter'){
            const error=E.enter(s,id,msg,at)
            views.set(id,error?{error}:s.people[k])
            if(!error){changed=true;if(!p)shared=true}
          }else if(msg.cmd==='exit'&&p){
            if(E.exitAnswer(s,id,msg))changed=true
            views.set(id,p)
          }else if(msg.cmd==='ping'){
            continue
          }else if(msg.cmd==='pick'&&p&&!p.out){
            const sent=E.answer(s,id,msg,at)
            if(sent)changed=shared=true
            views.set(id,sent||p.pick!=null?p:{...p,rejected:String(msg.key).slice(0,6)})
          }
        }
        if(action&&action.seq===s.seq){
          const {cmd,arg,auto}=action
          const stale=auto&&!E.due(s,clock())
          if(!stale&&E.control(s,cmd,clock(),arg)){
            changed=true
            if(['accept','retry'].includes(cmd))views.set(arg.slice(2),s.people[arg]);else shared=true
            // Durante o jogo, retirar alguém muda a sequência e pode trocar o capitão
            // ou invalidar votos. Todos precisam receber suas opções atualizadas.
            const removedFromLobby=cmd==='out'&&s.phase==='lobby'
            if(!removedFromLobby&&!['lock','mode','time','penalty','accept','retry'].includes(cmd))for(const [key,p] of Object.entries(s.people))views.set(key.slice(2),p)
            if(cmd==='out')views.set(arg.slice(2),s.people[arg]||{out:true})
          }
        }
        if(changed){s.rev++;t.set(ref,{...encode(s),session})}
        if(shared)t.set(doc(pub(c)),encode(E.project(s)))
        if(shared&&s.phase==='prepare')for(const k of s.teams[s.home].ids)views.set(k.slice(2),s.people[k])
        for(const [id,value] of views){
          const data=value.error?value:E.personal(s,s.people[E.idFor(id)])
          if(value.rejected)data.rejected=true
          t.set(doc(view(c,id)),{uid:id,...encode(data)})
        }
        return s
      })
      const refresh=updated.rev!==state.rev
      state=updated
      for(const p of packets)inbox.delete(p.ref.id)
      if(action)commands.shift()
      if(refresh)report()
    }catch(e){
      if(/outra aba/.test(e.message)||e.code==='permission-denied'){closed=true;stop()}
      fail(e)
      if(!closed)schedule(1800)
    }finally{running=false;if(inbox.size||commands.length)schedule(50)}
  }
  const q=fs.collection(db,root(c)+'/pedidos')
  const confirmed=fs.query(q,fs.orderBy('em'))
  function remember(item){
    const at=item.data().em?.toMillis?.()
    if(Number.isFinite(at))inbox.set(item.id,{ref:item.ref,at})
  }
  stop=fs.onSnapshot(q,snap=>{
    for(const change of snap.docChanges()){
      // Remoção local pode ser revertida quando uma transação falha.
      if(change.type==='removed')continue
      remember(change.doc)
    }
    schedule()
  },fail)
  const monitor=fs.onSnapshot(ref,s=>{
    if(!s.metadata.fromCache&&!s.metadata.hasPendingWrites&&s.data()?.session!==session&&!closed){
      closed=true;stop();fail(Error('O painel foi retomado em outra aba.'))
    }
  },fail)
  if(typeof window !== 'undefined') import('../inatividade.mjs').then(m =>
    m.acompanhar(fs, db, root(c), uid, 'dono', () => !closed && state.phase !== 'end'))
  const tick=setInterval(()=>{
    if(closed||running||state.paused||['end','lobby','formation'].includes(state.phase))return
    if(E.due(state,clock()))command('next',null,true)
  },150)
  report()
  return {command,close(){closed=true;stop();monitor();clearInterval(tick);clearTimeout(wakeup)}}
}

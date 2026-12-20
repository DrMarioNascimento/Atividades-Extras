// Rede de mentira do /simulador: nada vai ao Firebase. A página do simulador (pai) guarda a sala e as telas
// (telão, painel do professor e celulares dos alunos) conversam com ela por mensagens.
const params=new URLSearchParams(location.search)
const me=params.get('u')||'x'
let pushed=null,seq=0
const watchers=new Set(),waits=new Map()
window.addEventListener('message',e=>{
  const m=e.data
  if(!m||m.ion==null)return
  if(m.ion==='push'){pushed=m;watchers.forEach(f=>f())}
  if(m.ion==='res'){const w=waits.get(m.id);if(w){waits.delete(m.id);m.error?w.rej(Error(m.error)):w.ok(m.result)}}
})
const call=(op,args={})=>new Promise((ok,rej)=>{const id=++seq;waits.set(id,{ok,rej});parent.postMessage({ion:'req',id,op,args,u:me},'*')})
parent.postMessage({ion:'hello',u:me},'*')
export const boot=async()=>{}
export const signOut=async()=>{location.assign('./?sim&u='+me)}
export const teacher=async()=>'prof'
export const identify=async()=>me
export const pub=c=>'pub'
export const view=(c,u)=>'view'
export const check=async c=>({jogo:'ion-race',dono:'prof'})
export const beacon=async()=>{}
export function watchTelao(c,cb){cb(Date.now());return()=>{}}
export const request=(c,uid,m)=>call('request',{m})
export const create=async cfg=>(await call('create',{cfg})).code
export function watch(path,cb){
  let last=''
  const f=()=>{
    if(!pushed)return
    const v=path==='pub'?pushed.pub:pushed.views?.[me]
    const j=JSON.stringify(v??null)
    if(j===last)return;last=j
    cb(v??null)
  }
  watchers.add(f);f();return()=>watchers.delete(f)
}
export async function host(c,uid,onState,fail){
  const clock=()=>Date.now()
  let last=''
  const f=()=>{
    if(!pushed?.host)return
    const j=pushed.host;if(j===last)return;last=j
    onState(JSON.parse(j),clock)
  }
  watchers.add(f);f()
  return {command(cmd,arg){call('command',{cmd,arg}).catch(fail)},close(){watchers.delete(f)}}
}

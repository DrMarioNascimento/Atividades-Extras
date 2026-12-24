import * as E from './engine.js'
import assert from 'node:assert/strict'
import {cards} from './cards.js'
const profiles=['iniciante','primeira posição','sequência fixa','número maior','segunda tentativa','rival plausível','cópia','representação','condição alterada','transferência']
const results=[]
for(const unit of [2,4,5])for(const series of [1,2])for(const role of ['capitão','suplente','integrante'])for(let j=0;j<10;j++){
 const seed=unit*811+series*507+j*103+role.length
 let t=1,s=E.fresh({n:7,seats:35,unit,time:E.presets[j%3],auto:j%2===1},seed)
 const cmd=(c,a)=>assert(E.control(s,c,t+=100,a))
 for(let i=0;i<35;i++)assert(!E.enter(s,''+i,{name:'Aluno '+i,icon:i},t))
 assert(E.enter(s,'extra',{name:'Extra',icon:36},t))
 cmd('draw');cmd('next')
 let id=s.teams[j%7].ids[0],user=id.slice(2)
 const vote=(p,key)=>E.answer(s,p.k.slice(2),{seq:s.seq,key},t+1)
 for(const team of s.teams)for(const k of team.ids){
  const p=s.people[k],a=team.ids
  assert(!vote(p,k))
  const i=a.indexOf(k),rank=role==='capitão'?0:role==='suplente'?1:2
  const sorted=a.slice();[sorted[rank],sorted[0]]=[sorted[0],sorted[rank]]
  const ix=sorted.indexOf(k)
  assert(vote(p,sorted[[1,0,0,0,1][ix]]))
 }
 let observed=0,pivotal=0,votes=0
 function contrast(){
  const pp=s.people[id],f=s.phase
  if(pp.pick==null)return
  function effect(z){
   const q=z.people[id]
   if(f==='prepare'&&z.teams[q.team].ids[0]!==id)return E.personal(z,z.people[z.teams[q.team].ids[0]]).suggestions
   assert(E.control(z,'next',t+100))
   if(f==='election')return z.teams[q.team].ids.slice(0,2)
   if(f==='theme')return z.idx
   if(f==='prepare')return z.chosen
   if(f==='read')return z.perm[z.predictions[id]]<2
   return [q.history.at(-1).hit,z.log.at(-1).delta]
  }
  let base=effect(structuredClone(s))
  if(f==='vote')votes++
  for(let [key] of E.choices(s,pp)){
   if(key===pp.pick)continue
   let z=structuredClone(s);delete z.people[id].pick
   assert(E.answer(z,user,{seq:z.seq,key},t+1))
   const change=effect(z)
   if(f==='vote'&&JSON.stringify(change[1])!==JSON.stringify(base[1]))pivotal++
   if(JSON.stringify(change)!==JSON.stringify(base)){observed++;break}
  }
 }
 contrast()
 cmd('next')
 assert.equal(s.teams[j%7].ids[role==='capitão'?0:role==='suplente'?1:2]===id,role!=='integrante'||s.teams[j%7].ids.indexOf(id)===2)
 let opportunities=1,recorded=1,variants=1,returns=1,types=new Set(['eleição']),backup=0
 while(s.phase!=='end'){
  const f=s.phase
  if(j===3&&s.round===1&&f==='theme'){cmd('pause');assert(!E.control(s,'next',t));cmd('time',15);cmd('pause')}
  if(j===5&&f==='prepare'&&s.home!==j%7)cmd('swap')
  if(f==='feedback'&&j===8&&!backup&&s.home!==j%7){cmd('redo');backup++;continue}
  for(const p of Object.values(s.people)){
   const opts=E.choices(s,p)
   if(!opts.length)continue
   const yours=p.k===id
   let index=(j+series+s.round+p.name.length)%opts.length
   if(yours){
    opportunities++;types.add(f)
    if(j===1||j===6)index=0
    if(j===2)index=s.round%opts.length
    if(j===3)index=opts.map(o=>Number(o[1].match(/\d+/)?.[0]||0)).indexOf(Math.max(...opts.map(o=>Number(o[1].match(/\d+/)?.[0]||0))))
    if(j===5&&f==='prepare')index=s.perm.findIndex(x=>x>=2)
    if(j===0&&f==='vote'&&!s.people[id].missed){s.people[id].missed=true;continue}
    const other=structuredClone(s)
    assert(E.answer(other,user,{seq:s.seq,key:opts[(index+1)%opts.length][0]},t+1))
    assert.equal(p.pick,undefined)
    assert.notEqual(E.personal(other,other.people[id]).selected,opts[index][1]);variants++
   }
   assert(vote(p,opts[index][0]))
   if(yours){
    recorded++
    assert(!vote(p,opts[(index+1)%opts.length][0]))
    assert.equal(E.personal(s,p).selected,opts[index][1])
    returns++
   }
  }
  contrast();const clone=JSON.parse(JSON.stringify(s))
  assert.deepEqual(E.personal(clone,clone.people[id]),E.personal(s,s.people[id]))
  s=clone
  const pub=E.project(s)
  assert(!('people'in pub||'perm'in pub||'chosen'in pub))
  if(f==='feedback')assert.equal(s.log.at(-1).delta.reduce((a,b)=>a+b),6)
  cmd('next')
 }
 const p=s.people[id]
 assert.equal(new Set(s.log.map(x=>x.idx)).size,7)
 assert.equal(new Set(s.log.map(x=>x.home)).size,7)
 assert.equal(E.project(s).teams.reduce((a,b)=>a+b.score,0),42)
 assert.equal(p.history.length,7)
 assert.equal(s.log.reduce((a,r)=>a+r.yes+r.no,0),j===0?209:210)
 for(const [i,h] of p.history.entries())assert.equal(h.hit,h.host?s.log[i].truths.includes(h.answer):h.answer===s.log[i].goal)
 assert(!E.exitAnswer(s,user,{stage:0,words:['cópia','cópia','cópia']}))
 assert(!E.exitAnswer(s,user,{stage:0,words:['9999','1111','2222']}))
 const [qa,ra]=E.challenge(unit,id,0),[qb,rb]=E.challenge(unit,id,1)
 assert(qa!==qb&&ra!==rb)
 const first=['Prevejo aumento','A frequência aumenta com volume fixo','O volume por ciclo permanece fixo']
 const attempts=['Ainda não sei','Escolhi a primeira','Repito a direção','Só calculei a frequência','Troquei por outra','O pulso basta','Copiei o time','Comparei os dois produtos','Fixei o volume inicial','Preciso medir o volume por ciclo']
 first[0]=attempts[j]
 const exit=(stage,words)=>E.exitAnswer(s,user,{stage,words})
 assert(exit(0,first));assert(!exit(0,first))
 assert(exit(1,['Revejo o volume por ciclo','Prevejo uma mudança','Comparo os mecanismos','Falta uma medida de volume']))
 assert(exit(2,['Revisar o efeito da frequência']))
 cmd('retry',id);assert.equal(p.exit.length,2)
 assert(exit(2,['Preciso confrontar o volume por ciclo com a frequência.']))
 assert.equal(p.review,'Reenviado para análise')
 assert.equal(p.exit[0][0],attempts[j]);assert(!JSON.stringify(E.project(s)).includes(attempts[j]))
 const c1=(recorded+observed*2+returns)/opportunities+Math.min(1,types.size/4)
 results.push({unit,series,role,profile:profiles[j],seed,opportunities,recorded,variants,returns,observed,votes,pivotal,c1})
}
for(const unit of [2,4,5]){
 for(const c of cards[unit])assert.equal(new Set(c.a).size,5)
 for(const n of [4,34,35,36,70]){
  const s=E.fresh({unit,n:n===4?2:7,seats:n,time:E.presets[1]},n)
  for(let i=0;i<n;i++)E.enter(s,''+i,{name:'Nome'+i,icon:i%40},0)
  for(const cmd of ['draw','reset','draw','next','next','next','next','next','next','next'])assert(E.control(s,cmd,5))
  assert(s.teams.every(t=>t.lottery))
  assert(s.log[0].delta.every(x=>x===0))
  assert(E.control(s,'end',10));assert(!E.control(s,'next',11))
 }
}
console.log(JSON.stringify(results))

const room=E.fresh({unit:4,n:7,seats:45,time:E.presets[1]},55)
assert(E.enter(room,'x',{name:'Aluno',icon:40},0))
for(let i=0;i<40;i++){
 assert(!E.enter(room,String(i),{name:'Aluno '+i,icon:i},0))
 if(i<39)assert(E.enter(room,'outro',{name:'Outro',icon:i},0))
}
assert(!E.enter(room,'41',{name:'Outro',icon:0},0))
assert.equal(E.project(room).taken.length,41)

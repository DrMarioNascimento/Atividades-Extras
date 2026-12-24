import * as E from './engine.js'
import assert from 'node:assert/strict'
assert.equal(E.signal(1000,91001),'Sem sinal')
assert.equal(E.signal(92000,92001),'Conectado')
let tested=0
for(const unit of [2,4,5]) for(const n of [4,35]) for(const phase of E.steps){
 const s=E.fresh({unit,seats:n,n:n===4?2:7,time:E.presets[1],manual:true},423)
 for(let i=0;i<n;i++)assert(!E.enter(s,i,{name:'Aluno '+i,icon:i},1))
 let t=10
 const cmd=(c='next',arg)=>assert(E.control(s,c,t+=5,arg))
 cmd('draw')
 const [a,b]=s.teams.map(team=>team.ids[0])
 cmd('exchange',{a,b})
 assert.equal(s.people[a].team,1)
 const ids=s.teams.map(team=>team.ids.slice())
 cmd()
 assert.deepEqual(ids,s.teams.map(team=>team.ids))
 while(s.phase!==phase)cmd()
 const team=s.teams[phase==='vote'?1-s.home%2:s.home??0]
 const [k,backup]=team.ids,p=s.people[k],seq=s.seq
 const opts=E.choices(s,p)
 if(opts.length)assert(E.answer(s,k.slice(2),{key:opts[0][0],seq},t+1))
 const log=JSON.stringify(s.log)
 cmd('out',k)
 assert.equal(E.project(s).count,n-1)
 assert.equal(team.ids[0],backup)
 assert(!E.choices(s,p).length&&E.personal(s,p).reserved&&p.pick==null)
 assert(!E.answer(s,k.slice(2),{seq:s.seq,key:1},t+1))
 assert(!E.control(s,'out',t,k))
 if(n===4)assert(!E.control(s,'out',t,backup))
 assert.equal(JSON.stringify(s.log),log)
 const other=structuredClone(s)
 while(other.phase!=='end')assert(E.control(other,'next',++t))
 assert.equal(other.people[k].history.length,s.cfg.n)
 cmd('restore',k)
 assert.equal(team.ids[0],backup)
 assert(!E.control(s,'restore',t,k))
 assert.equal(new Set(s.teams.flatMap(t=>t.ids)).size,n)
 assert.equal(E.project(s).count,n)
 assert(!E.answer(s,k.slice(2),{seq,key:1},t+1))
 tested++
}
console.log(tested,'cenários de troca, retirada e retorno')

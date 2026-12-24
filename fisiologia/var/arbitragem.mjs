import assert from 'node:assert/strict'
import * as E from './engine.js'
import {cards} from './cards.js'
let tested=0
for(const unit of [2,4,5]) for(const idx of cards[unit].keys()) for(let k=0;k<5;k++)for(let v=0;v<=1;v++){
 const s=E.fresh({unit,seats:4,n:2,time:E.presets[1],manual:true,auto:false},(idx+1)*100+k)
 let time=100
 for(let i=0;i<4;i++)assert(!E.enter(s,i,{name:'Aluno '+i,icon:i},time))
 const command=(c='next',arg)=>assert(E.control(s,c,time+=100,arg))
 command('draw');command()
 assert(!E.due(s,time+120000))
 command()
 const attack=s.teams[s.home].ids,def=s.teams[1-s.home].ids
 const send=(id,key)=>E.answer(s,id.slice(2),{seq:s.seq,key},time+=100)
 s.options[0]=idx
 assert(send(attack[0],idx));command()
 assert.equal(E.personal(s,s.people[attack[0]]).marks.length,0)
 command()
 assert.equal(E.personal(s,s.people[attack[0]]).marks.filter(Boolean).length,2)
 assert(send(attack[0],s.perm.indexOf(k)));command()
 const pen=points=>command('penalty',{round:s.round,points,reason:E.reasons[0]})
 pen(1)
 const mission=E.personal(s,s.people[attack[0]]).mission
 assert.equal(mission.truth,k<2)
 assert.equal(mission.phrase,cards[unit][idx].a[k])
 const defender=E.personal(s,s.people[def[0]])
 assert(!defender.mission&&!defender.opts.length&&!E.project(s).phrase)
 assert(!send(def[0],v))
 time+=60000
 assert(!E.due(s,time))
 command()
 assert.equal(E.project(s).phrase,mission.phrase)
 time+=60000
 for(const key of def)assert(send(key,v))
 command()
 const score=()=>E.project(s).teams[s.home].score,win=Number((k<2)!==Boolean(v))
 assert.equal(score(),-1);assert.equal(E.project(s).teams[1-s.home].score,2-win)
 pen(2);pen(2);assert.equal(score(),-2);assert.equal(E.project(s).teams[1-s.home].score,3-win)
 pen(0);assert.equal(score(),win)
 assert.equal(E.project(s).teams[1-s.home].score,1-win)
 pen(2);command('redo');assert.equal(score(),0);assert(!s.penalty)
 command('mode','timed')
 assert(E.due(s,time+120000))
 command();command();command()
 assert.equal(s.phase,'act');assert(!E.due(s,time+29999));assert(E.due(s,time+45000))
 command('pause');assert(!E.due(s,time+99999));command('pause');command();command()
 command('mode','guided');assert(!E.due(s,time+120000))
 tested++
}
console.log(tested,'combinações de carta, alternativa e voto verificadas')

for(const unit of [2,4,5])for(const phase of ['act','vote','feedback'])for(let fooled=0;fooled<=6;fooled++){
 const s=E.fresh({unit,seats:35,n:7,time:E.presets[1],manual:true},42)
 let t=0
 for(let i=0;i<35;i++)assert(!E.enter(s,i,{name:'Aluno '+i,icon:i},t))
 const cmd=(c='next',arg)=>assert(E.control(s,c,++t,arg))
 const pen=points=>cmd('penalty',{round:s.round,points,reason:E.reasons[0]})
 cmd('draw')
 // Uma rodada anterior com um ponto por defensor.
 for(let round=0;round<2;round++){
  while(s.phase!=='act')cmd()
  const before=E.project(s).teams.map(t=>t.score)
  if(round&&phase==='act')pen(1)
  const truth=Number(E.personal(s,s.people[s.teams[s.home].ids[0]]).mission.truth)
  cmd()
  if(round&&phase==='vote')pen(1)
  const defense=s.teams.filter((_,i)=>i!==s.home)
  defense.forEach((team,i)=>{
   for(const id of team.ids)assert(E.answer(s,id.slice(2),{seq:s.seq,key:round&&i<fooled?1-truth:truth},++t))
  })
  cmd()
  if(!round){cmd();continue}
  if(phase==='feedback')pen(1)
  for(const points of [1,2,2,1,0,2,0]){
   pen(points)
   for(const [i,team] of defense.entries()){
    const j=s.teams.indexOf(team)
    assert.equal(E.project(s).teams[j].away,Number(j!==s.log[0].home)+Number(i>=fooled))
   }
   const r=s.log.at(-1)
   assert.equal(r.delta[s.home],points?-points:fooled)
   assert.equal(r.penalty?.cancelled??0,points?fooled:0)
   assert.equal(E.project(s).teams[s.home].score,before[s.home]+r.delta[s.home])
   assert.deepEqual(r.delta.filter((_,i)=>i!==s.home),defense.map((_,i)=>points+Number(i>=fooled)))
  }
 }
}
console.log('42 cenários de arbitragem em turmas de 35 alunos')
for(const unit of [2,4,5]){
 const s=E.fresh({unit,seats:35,n:7,time:E.presets[1],manual:true},23)
 for(let i=0;i<35;i++)E.enter(s,i,{name:'Jogador '+i,icon:i},0)
 let t=1
 assert(E.control(s,'draw',t))
 while(s.phase!=='vote')assert(E.control(s,'next',++t))
 assert(E.control(s,'next',++t))
 for(const points of [1,2,0]){
  assert(E.control(s,'penalty',++t,{round:s.round,points,reason:E.reasons[0]}))
  E.project(s).teams.forEach((team,i)=>{
   assert.equal(team.away,0)
   assert.equal(team.score,i===s.home&&points?-points:points)
  })
 }
}

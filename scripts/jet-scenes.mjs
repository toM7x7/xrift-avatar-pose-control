// Fixed storyboards for the gallery. These are a local rehearsal, not a
// test of unseen prompts. Four prompts also occur in the language checks.
import assert from 'node:assert/strict'
import stories from './air-jetstage.json' with {type:'json'}
import {readRequest} from '../service/request.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {jetMarks} from './jet-gallery.mjs'

const frame=t=>Math.round(t*60)/60
const pose=(part,label)=>[part.start+(part.peak??.5)*part.length,label]
const moment=(part,i)=>{
 const {seconds,phases}=jetMarks(part)
 return [seconds[i],phases[i]]
}
const shots={
 'wave-glide':([a,b])=>[pose(a,'友達に手を振る'),...[0,1,2,4].map(i=>moment(b,i))],
 'clap-glide-bow':([a,b,c])=>[pose(a,'拍手'),...[1,2,3].map(i=>moment(b,i)),pose(c,'一礼')],
 'release-airdash-release':([a,b,c])=>[pose(a,'一発目'),...[1,2,3].map(i=>moment(b,i)),pose(c,'二発目')],
 'airswim-worry':([a,b])=>[...[0,1,2,3].map(i=>moment(a,i)),pose(b,'頭を抱える')],
 'airswim-scratch':([a,b])=>[...[0,1,2,4].map(i=>moment(a,i)),pose(b,'照れ隠し')],
 'proud-airdash-stomp':([a,b,c])=>[pose(a,'得意顔'),...[1,2,3].map(i=>moment(b,i)),pose(c,'地団駄')],
 'glide-flip-bow':([a,b,c])=>[...[0,2,3].map(i=>moment(a,i)),pose(b,'後方宙返り'),pose(c,'一礼')],
 'airswim-airdash-bow':([a,b,c])=>[moment(a,1),moment(a,2),moment(b,2),moment(b,3),pose(c,'一礼')],
 'knock-glide-dogeza':([a,b,c])=>[pose(a,'ノック'),...[1,2,3].map(i=>moment(b,i)),pose(c,'土下座')]
}
function landing(parts){
 const [a,b]=parts,seg=a.air.segments[0],last=parts.at(-1)
 const {length,skip}=last.arrival
 const at=u=>last.start-skip+u*length
 const react=parts.length===2?[at(.149),'踏ん張る']:pose(b,b.row[0]==='tilt'?'足元を見る':'両手を上げる')
 return [moment(a,a.row[0]==='airswim'?4:2),[seg.end,'着地'],react,[at(.206),'支えに移る'],[at(.36),'尻もち']]
}

export function jetScenes(){
 return stories.flatMap(([group,prompt,plan,options])=>{
  const {intent,takes}=readRequest(prompt)
  assert.deepEqual(intent,{motion:'routine',plan,...options},prompt)
  assert.equal(takes.length,3,prompt)
  return (group==='landing'?takes:takes.slice(0,1)).map(({intent:r,label},n)=>{
   const expected=group==='landing'&&n?plan.replace('-plop',n===1?'-shock-plop':'-tilt-plop'):plan
   assert.deepEqual(r,{...intent,plan:expected},prompt)
   const {idle}=makeRoutine(r)
   const marks=(group==='landing'?landing:shots[plan])(idle.routine)
   const seconds=marks.map(([s])=>frame(s))
   assert.equal(seconds.length,5)
   assert.ok(seconds.every((s,i)=>s>(seconds[i-1]??0)&&s<idle.duration),prompt+' '+seconds)
   return {intent:r,prompt,label,title:routineText(r),seconds,phases:marks.map(([,name])=>name)}
  })
 })
}

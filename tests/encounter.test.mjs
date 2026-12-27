import test from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'
import {encounterExamples} from '../service/stage-examples.mjs'
import {encounterReplies,reviseEncounter} from '../service/encounter-language.mjs'
import {encounterTakes} from '../scripts/encounter-gallery.mjs'
import {makeRoutine,routineFields,validateRoutine} from '../src/authoring/routine.mjs'
import {jogFoot} from '../src/authoring/encounter.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {canAnimate} from '../src/authoring/sprong.mjs'
const read=s=>readRequest(s).intent
const check=intent=>{
 validateRoutine(intent)
 assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
 assert.equal(canAnimate(intent),false)
}
test('the actor can run, greet someone and mime a teleport independently of the emotion model',()=>{
 const plans=['jog-highfive','highfive','jog','jog','warp','highfive-nuance','jog-nuance']
 assert.equal(plans.length,encounterExamples.length)
 for(const [i,[,phrase]] of encounterExamples.entries()){
  const intent=read(phrase)
  assert.equal(intent?.plan,plans[i],phrase)
  check(intent)
 }
 assert.equal(read('左足から8歩走って').beats1,'8')
 assert.equal(read('走れ').plan,'jog')
 assert.equal(read('ハイタッチ').plan,'highfive')
 assert.equal(read('テレポート').plan,'warp')
 assert.equal(read('びっくりしてからハイタッチ').plan,'nuance-highfive')
 assert.equal(read('左手でハイタッチ→照れる→駆け足').plan,'highfive-nuance-jog')
 assert.equal(read('おはようから土下座').plan,'wave-dogeza')
 assert.equal(read('うれしそうにジャンプしてからがっかり').plan,'jump-nuance')
 for(const s of ['ハイタッチの英語は？','走りたくない','走らないで','瞬間移動は禁止','ジャンプしてから瞬間移動','ハイタッチのやり方を教えて','走る人にハイタッチされた','両手でハイタッチ','左手で走れ','100歩走る','ワルツはあなたに任せてついて行くね']){
  assert.doesNotMatch(read(s)?.plan??'',/jog|highfive|warp|nuance/,s)
 }
})
test('one scene owns each control and a short reply respects the selected scene',()=>{
 const r=read(encounterExamples[0][1])
 const high=reviseEncounter('左手で',r,2).intent
 assert.deepEqual(high,{...r,hand2:'left'})
 assert.deepEqual(reviseEncounter('最初は6歩にして',high,2).intent,{...high,beats1:'6'})
 assert.deepEqual(reviseEncounter('二場面目は肩の高さで',high,1).intent,{...high,size2:'soft'})
 assert.equal(reviseEncounter('左足から',r,2),undefined)
 assert.equal(reviseEncounter('左手で',r,1),undefined)
 assert.equal(reviseEncounter('ゆっくり',r),undefined)
 for(const [i,intent] of [r,...encounterTakes].entries()){
  assert.equal(routineFields(intent).length,i?4:8)
  check(intent)
  for(const j of i?[1]:[1,2])for(const reply of encounterReplies(intent,j))check(reviseEncounter(reply,intent).intent)
 }
})
test('a jogging cycle alternates the leading foot, locks planted toes, clears both soles and returns to its mark',()=>{
 for(const intent of encounterTakes.filter(r=>r.plan==='jog')){
  const clip=makeRoutine(intent)
  const {encounter:e,length}=clip.idle.routine[0]
  const log=[],feet=[1,-1]
  let previous=[0,0],air=false,flights=0
  for(let i=0;i<=Math.round(length*240);i++){
   const t=i/240,trace=feet.map(s=>jogFoot(e,t,s)),lift=trace.map(f=>f.lift)
   for(const [k,f] of trace.entries()){
    if(f.lift>.001&&previous[k]<=.001)log.push(feet[k])
    if(!f.lift)assert(Math.abs(f.pos[1])<1e-9)
   }
   const above=Math.min(...lift)>.001
   if(above&&!air)flights++
   previous=lift
   air=above
  }
  assert.deepEqual(log,Array.from({length:e.count},(_,i)=>e.d*(-1)**i))
  assert.equal(flights,e.count-1)
  for(const s of feet)assert.deepEqual(jogFoot(e,0,s).pos,jogFoot(e,length,s).pos)
 }
})
test('adjacent gestures do not restart the hand from rest or jump between finger curls',()=>{
 for(const [role1,role2] of [['joy','pride'],['resolve','recoil'],['loss','resolve']]){
  const clip=makeRoutine({motion:'routine',plan:'nuance-nuance',role1,role2})
  const [a,b]=clip.idle.routine
  assert.ok(a.nuance.leaving&&b.nuance.arriving)
  assert.ok(!a.nuance.arriving&&!b.nuance.leaving)
  assert.equal(a.start+a.length,b.start)
  const report=reviewLoop(clip)
  assert.equal(report.failed,false)
  for(const body of Object.values(report.out.bodies)){
   assert(body.maxSpeed.value<1100)
   assert(body.maxSlide<1)
  }
 }
})

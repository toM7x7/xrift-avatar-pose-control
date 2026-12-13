import test from 'node:test'
import assert from 'node:assert/strict'
import {planText,choose} from '../planner/plan.mjs'
import {localPlan} from '../planner/local-plan.mjs'
import {storyPlan} from '../planner/story.mjs'
import {readRequest} from '../service/request.mjs'
import {validateMotion,makeMotion} from '../src/authoring/motion-intent.mjs'
import {names} from '../service/draft.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'

test('deterministic and prohibited requests do not touch the shared budget or AI',async()=>{
 for(const [text,plan] of [['地団駄を踏んでから土下座','stomp-dogeza'],['左手を振ってからジャンプ','wave-jump'],['ゆっくり手を振りながらゆっくりジャンプ','wave.jump']]){
  const [status,body]=await planText(text,{})
  assert.equal(status,200)
  assert.equal(body.intent.plan,plan)
  assert.deepEqual(body.intent,readRequest(text).intent)
 }
 assert.equal(readRequest('動かない引き戸').intent.motion,'A39')
 assert.equal(localPlan('腕を広げてジャンプ'),undefined)
 assert.equal(localPlan('左手を振ってからジャンプ').intent.hand1,'left')
 assert.equal(localPlan('ゆっくり手を振りながらゆっくりジャンプ').intent.rate1,'slow')
 assert.equal(localPlan('ゆっくり手を振りながら速くジャンプ'),undefined)
 for(const s of ['踊るな！','ジャンプ禁止','両手を上げずに踊らないで','手を振らずにジャンプ']){
  assert.equal(readRequest(s).intent,undefined,s)
  assert.equal((await planText(s,{}))[1].reason,'negative')
 }
 assert.equal(localPlan('おはようっていったと思ったら知らない人だった').intent.motion,'A51')
})
test('negative arm constraint changes the arm controls, not the dance request',async()=>{
 const text='両手を上げず踊る'
 const {intent}=readRequest(text)
 assert.equal(intent.motion,'compose')
 assert.equal(intent.leftArm,'down')
 assert.equal(intent.rightArm,'down')
 assert.deepEqual((await planText(text,{}))[1].intent,intent)
 assert.equal(reviewLoop(makeMotion(intent)).failed,false)
})
test('budget gate precedes inference, and the planner makes only one AI call',async()=>{
 let calls=0
 const env=reason=>({BUDGET:{getByName:()=>({take:async()=>({ok:!reason,reason})})},
  AI:{run:async()=>{calls++;return {response:'wave;shock;turn'}}}})
 const text='バイバイしたのに、帰り道が同じだった'
 for(const reason of ['quota','cooldown'])assert.deepEqual(await planText(text,env(reason)),[429,{reason}])
 assert.equal(calls,0)
 assert.equal((await planText(text,env()))[1].intent.plan,'wave-shock-turn')
 assert.equal(calls,1)
 const story=storyPlan('楽しみにしていたのに売り切れ')
 assert.equal(choose('R52',story).source,'story')
 assert.equal(choose('R52').intent.motion,'R52')
 assert.deepEqual(choose('bad',story).intent,story.intent)
 assert.equal(choose('none').reason,'unmatched')
})
test('lightweight checks and the renderer agree on defaults and invalid values',()=>{
 for(const motion of Object.keys(names)){
  const intent=motion==='routine'?{motion,plan:'wave-jump'}:{motion}
  validateMotion(intent)
  assert.ok(makeMotion(intent).idle)
 }
 for(const intent of [{motion:'unknown'},{motion:'bounce',count:12},{motion:'compose',bpm:500},{motion:'routine',plan:'bow.wave'},{motion:'standing',lift:'low'}]){
  assert.throws(()=>validateMotion(intent))
  assert.throws(()=>makeMotion(intent))
 }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {eventPlan} from '../planner/plan.mjs'
import {development,trial,roundThree,holdout} from '../scripts/audit-director.mjs'
import {grade} from '../scripts/audit-stories.mjs'
import {localPlan} from '../planner/local-plan.mjs'
import {criticBrief} from '../service/critic-brief.mjs'
import {directAndReview} from '../src/authoring/critic.mjs'
import {readFileSync} from 'node:fs'
import {readRequest} from '../service/request.mjs'
import {validateMotion,makeMotion} from '../src/authoring/motion-intent.mjs'
import {names} from '../service/draft.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'

test('explicit motion and negation have priority over inference',async()=>{
 for(const [text,plan] of [['地団駄を踏んでから土下座','stomp-dogeza'],['左手を振ってからジャンプ','wave-jump'],['ゆっくり手を振りながらゆっくりジャンプ','wave.jump']]){
  const body=localPlan(text)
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
  assert.equal(eventPlan(s),undefined)
 }
 assert.equal(localPlan('おはようっていったと思ったら知らない人だった').intent.motion,'A51')
})
test('negative arm constraint changes the arm controls, not the dance request',async()=>{
 const text='両手を上げず踊る'
 const {intent}=readRequest(text)
 assert.equal(intent.motion,'compose')
 assert.equal(intent.leftArm,'down')
 assert.equal(intent.rightArm,'down')
 assert.deepEqual(localPlan(text).intent,intent)
 assert.equal(reviewLoop(makeMotion(intent)).failed,false)
})
test('local generation has one submit path and no remote planner',()=>{
 const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 assert.doesNotMatch(source('service/index.html')+source('service/main.mjs'),/server-ai|direct-ai|workers\.dev|AIで演出/)
 assert.doesNotMatch(source('planner/worker.mjs')+source('planner/wrangler.jsonc'),/\.AI\.|"ai"|@cf\//)
 assert.match(source('planner/worker.mjs'),/status:410/)
})
test('infer an unpunctuated event, but abstain on explicit controls and non-motion prompts',()=>{
 assert.equal(readRequest('会心の一発ギャグで会場がシーン').intent.plan,'open.proud-shock-scratch.turn')
 for(const s of ['ギャグで会場がシーンという文章を翻訳','ドヤ顔で右手を振ったらミュート','絶望のどん底から2回ジャンプで大逆転','おはよう','あ'.repeat(81)])
  assert.equal(eventPlan(s),undefined)
})
test('the local director and independent critic can disagree and revise the actual baked performance',()=>{
 const text='ドヤ顔でステージに立ったらズボンの値札を見られた'
 const {intent}=readRequest(text)
 const result=directAndReview(intent,criticBrief(text,intent))
 assert.equal(result.failed,false)
 assert.equal(result.critic.changed,true)
 assert.deepEqual(result.critic.original,intent)
 assert.ok(result.critic.after-result.critic.before>=.25)
 assert.equal(result.intent.plan,'open.proud-shock-scratch.turn')
})
test('preserve measured openings and endings on the four event sets',()=>{
 for(const [rows,minimum] of [[development,15],[trial,12],[roundThree,18],[holdout,17]]){
  const hits=rows.filter(([text,a,b])=>grade(readRequest(text).intent,a,b))
  assert.ok(hits.length>=minimum)
 }
})
test('a conflicting clause guess cannot replace the event opening',()=>{
 const text='張り切って入場したら会場を間違えた'
 const {intent}=readRequest(text)
 assert.equal(intent.plan,'open.proud-shock-scratch.turn')
 const result=directAndReview(intent,criticBrief(text,intent))
 assert.equal(result.critic.changed,false)
 assert.equal(result.intent.plan,intent.plan)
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

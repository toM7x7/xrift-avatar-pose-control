import test from 'node:test'
import assert from 'node:assert/strict'
import {storyPlan} from '../planner/story.mjs'
import {readRequest} from '../service/request.mjs'
import {validateRoutine,routineFields} from '../src/authoring/routine.mjs'
import {grade,probes,fresh,novel} from '../scripts/audit-stories.mjs'

test('identical situations with reversed outcomes use different endings',()=>{
 const plan=s=>readRequest(s).intent.plan
 assert.equal(plan('テストが合格だと思ったら、不合格だった'),'cheer.proud-shock-sad')
 assert.equal(plan('テストが不合格だと思ったら、合格だった'),'sad-cheer.proud')
 const story=readRequest('楽しみにしていたのに売り切れ')
 assert.equal(story.mood,'期待 → 気づく → 落胆')
 assert.ok(routineFields(story.intent).some(f=>f.key==='beats1'))
 assert.equal(story.intent.rate3,'slow')
 assert.equal(readRequest('おはようっていったと思ったら知らない人だった').intent.motion,'A51')
})
test('do not invent an ending from a generic suffix, a negation or a conflicting command',()=>{
 for(const text of ['当たったと思ったら机だった','優勝したけど踊らないで','大喜び、その後は土下座禁止','天気を教えて、嬉しい','びっくりしたけど2回ジャンプ','喜び、怒り、驚き、悲しみ','落ち込んだけど喜ばずに','落ち込んだけど嬉しい'.repeat(12)])assert.equal(storyPlan(text),undefined,text)
})
test('narrative regression sets preserve opening and ending and use valid controls',()=>{
 for(const [samples,minimum] of [[probes,20],[fresh,17],[novel,14]]){
  let n=0
  for(const [s,a,b] of samples){
   const {intent}=readRequest(s)
   if(intent?.motion==='routine')validateRoutine(intent)
   if(grade(intent,a,b))n++
  }
  assert.ok(n>=minimum)
 }
})

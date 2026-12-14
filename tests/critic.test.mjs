import test from 'node:test'
import assert from 'node:assert/strict'
import {criticBrief} from '../service/critic-brief.mjs'
import {directAndReview,readPerformance} from '../src/authoring/critic.mjs'
import {storyPlan} from '../planner/story.mjs'

const original={motion:'routine',plan:'open.proud-shock-sad',rate2:'fast',rate3:'slow'}
test('same solved gesture is right for an empty audience and wrong for embarrassment',()=>{
 const first=directAndReview(original,criticBrief('得意げにネタを披露したら会場が無人だった'))
 assert.equal(first.critic.changed,false)
 const second=directAndReview(original,criticBrief('ドヤ顔でステージに立ったらズボンの値札を見られた'))
 assert.equal(second.critic.reading,'落胆')
 assert.equal(second.critic.title,'照れ隠し')
 assert.equal(second.critic.original.plan,'open.proud-shock-sad')
 assert.equal(second.intent.plan,'open.proud-shock-scratch.turn')
 assert.equal(second.intent.rate2,'fast')
 assert.equal(second.intent.rate3,undefined)
 assert.equal(second.critic.index,2)
 assert.ok(second.critic.after-second.critic.before>.25)
 assert.equal(second.failed,false)
 assert.deepEqual(second.issues,[])
 assert.equal(second.bodies.length,3)
})
test('manual changes, protected settings and unfamiliar gestures keep the original',()=>{
 const brief=criticBrief('ドヤ顔でステージに立ったらズボンの値札を見られた')
 assert.equal(directAndReview(original).critic,undefined)
 assert.equal(directAndReview(original,{...brief,locked:true}).intent,original)
 const s='天井からの物音にびっくり、ただの猫で安心'
 assert.equal(directAndReview(storyPlan(s).intent,criticBrief(s)).critic.checked,0)
 assert.throws(()=>readPerformance([NaN]))
 assert.throws(()=>readPerformance(Array(216).fill(Infinity)))
})

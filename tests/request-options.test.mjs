import test from 'node:test'
import assert from 'node:assert/strict'
import {requestOptions} from '../service/request-options.mjs'
import {readRequest} from '../service/request.mjs'
import {describe,interpret} from '../service/draft.mjs'

test('a sequence produces separate, named, executable alternatives in the requested order',()=>{
 for(const [text,order] of [
  ['手を振ってからお辞儀して',['wave','bow']],
  ['お辞儀してから手を振る',['bow','wave']],
  ['左手を振って、お辞儀して',['wave','bow']],
  ['右手を上げてから左手を上げて',['compose','compose']]
 ]){
  const {message,choices}=requestOptions(text)
  assert.match(message,/1つずつ/)
  assert.deepEqual(choices.map(c=>c.intent.motion),order,text)
  for(const {intent,label} of choices){
   assert.ok(label)
   assert.deepEqual(interpret(describe(intent)),intent)
  }
 }
})

test('jump and arm instructions survive together, sequential partials are labelled',()=>{
 for(const [text,arms] of [
  ['ジャンプしながら右手を上げる','right'],
  ['右手を上げてジャンプ','right'],
  ['ジャンプしながら右手と左手を上げる','both'],
  ['ジャンプしながら腕を上げる','both']
 ]){
  const {intent}=readRequest(text)
  assert.equal(intent.plan,'jump')
  assert.equal(intent.swing1??'both',arms)
 }
 const sequence='ジャンプして左手を上げる'
 assert.ok(readRequest(sequence).error)
 const {message,choices}=requestOptions(sequence)
 assert.match(message,/ジャンプ.*組み合わせ/)
 assert.deepEqual(choices.map(c=>c.intent),[{motion:'compose',leftArm:'up'}])
})

test('the out-of-range alternative preserves the requested pace without clamping silently',()=>{
 const {choices,message}=requestOptions('ゆっくり１０回屈伸')
 assert.match(message,/1〜8回/)
 assert.deepEqual(choices,[{label:'ゆっくり8回屈伸',intent:{motion:'bounce',count:8,pace:'slow'}}])
 assert.equal(requestOptions('屈伸10回').choices[0].intent.count,8)
 const last={motion:'bounce',count:2,depth:'low'}
 assert.deepEqual(requestOptions('9回にして',last).choices[0].intent,{...last,count:8})
 assert.equal(last.count,2)
})

test('no invented motion for ambiguous, negative, unknown or rejected requests',()=>{
 for(const text of ['','何か適当に','しゃがまず普通に歩く','土下座しないでから手を振る','ジャンプしながら右手を上げないで',
  '右腕を上げて右手を下げる','速くゆっくり10回屈伸','深く浅く10回屈伸','屈伸0回','屈伸1.5回','屈伸10回と2回','左手と右手'.repeat(20)]){
  const options=requestOptions(text)
  assert.ok(options.message)
  assert.deepEqual(options.choices,[],text)
 }
 const lessons={lookup:()=> 'reject'}
 assert.deepEqual(requestOptions('屈伸10回',undefined,lessons).choices,[])
})

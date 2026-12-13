import test from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {requestOptions} from '../service/request-options.mjs'
import {describe,interpret} from '../service/draft.mjs'
import {relatedReactions,sceneChoices} from '../service/reaction-plan.mjs'

test('short reactions keep the scene and the requested tempo',()=>{
 for(const [text,id,pace] of [['びっくりするリアクション','R33'],['驚いた感じで反応して','R33'],
  ['今日はもう限界だよ','R56'],['ゆっくりうんうん','R12','slow'],['ガーン','R34'],['それな','R12'],
  ['初めまして、よろしく','R03'],['素早く困惑する','R38','fast'],['おはよう、いい朝だね','R09']]){
  const {intent}=readRequest(text)
  assert.deepEqual(intent,{motion:id,...(pace&&{pace})},text)
  assert.deepEqual(interpret(describe(intent)),intent)
 }
})
test('uncertain interpretations offer distinct editable candidates',()=>{
 for(const s of ['まじかよ','おふざけ','リアクション','変な動き','なんでやねん','ゆっくりすごい！']){
  const {intent,choices}=readRequest(s)
  assert.equal(intent,undefined)
  assert.deepEqual(requestOptions(s).choices,choices)
  assert.equal(new Set(choices.map(x=>x.intent.motion)).size,3)
  for(const c of choices){
   assert.deepEqual(interpret(describe(c.intent)),c.intent)
   if(s.startsWith('ゆっくり'))assert.equal(c.intent.pace,'slow')
  }
 }
})
test('rejected phrases, negation, and invalid actions cannot become reactions',()=>{
 for(const s of ['驚かないで','ジャンプしてびっくり','右手を上げない','びっくりせずに','ガーンは禁止','反応しないで']){
  assert.equal(readRequest(s).choices,undefined,s)
  assert.equal(relatedReactions(s),undefined,s)
 }
 assert.equal(readRequest('おふざけ',undefined,{lookup:()=> 'reject'}).choices,undefined)
})

test('device inference returns only audited options and preserves a clear cue and pace',()=>{
 const ranks=[0,1,2,3,4,5]
 for(const [s,id] of [['明日の遠足が待ち遠しい','R40'],['仕事でくたくたになった','R56'],['先輩に褒められて顔が赤くなった','R32']]){
  const options=sceneChoices(s,ranks)
  assert.equal(options[0].intent.motion,id)
  assert.equal(new Set(options.map(c=>c.intent.motion)).size,3)
  for(const c of options)assert.deepEqual(interpret(describe(c.intent)),c.intent)
 }
 for(const scene of ['ずっと探していた指輪が出てきた','知らない番号から電話が来た','昨日から一睡もしてない'])assert.equal(sceneChoices(scene,ranks).length,3)
 assert.deepEqual(sceneChoices('指輪を見て右手を上げない',ranks),[])
 const approved=sceneChoices('ゆっくりおはよう',[999,1,4,12],readRequest('ゆっくりおはよう'))
 assert.deepEqual(approved[0].intent,{motion:'R09',pace:'slow'})
 assert.equal(approved.length,3)
 for(const s of ['右手を上げない','ジャンプして喜んで','しゃがんでから拍手','逆立ち',''])assert.deepEqual(sceneChoices(s,ranks),[])
 assert.equal(relatedReactions('感謝で胸がいっぱいです').choices[0].intent.motion,'R21')
})

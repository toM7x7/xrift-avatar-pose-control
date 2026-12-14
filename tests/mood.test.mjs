import test from 'node:test'
import assert from 'node:assert/strict'
import {readRequest,prioritize} from '../service/request.mjs'
import {describe,interpret} from '../service/draft.mjs'

test('a short mood description gives editable settings and a visible interpretation',()=>{
 const examples=[
  ['ライブで会場を盛り上げる感じ','会場を盛り上げる'],
  ['猫みたいなかわいいポーズ','かわいく揺れる'],
  ['めっちゃテンション上がったときのやつ','弾むように喜ぶ'],
  ['かっこいいポーズ','胸を張って決める'],
  ['恥ずかしそうな感じ','控えめに揺れる'],
  ['風になびく感じ','ゆったり揺れる']
 ]
 for(const [text,label] of examples){
  const {intent,mood,source}=readRequest(text)
  assert.equal(mood,label,text)
  assert.equal(source,'suggestion')
  assert.equal(intent.motion,'compose')
  const restored=interpret(describe(intent))
  for(const [key,value] of Object.entries(intent))assert.equal(restored[key],value,text+' '+key)
  const controls=prioritize(intent,text,true)
  assert.ok(controls.some(({key,mentioned})=>key==='sway'&&mentioned))
 }
})

test('a mood is not an excuse to ignore a forbidden, unknown or unsupported motion',()=>{
 assert.deepEqual(readRequest('かわいいジャンプ').intent,{motion:'routine',plan:'jump',beats1:'1',size1:'soft',landing1:'soft'})
 assert.equal(readRequest('ジャンプしながら腕を上げる').intent.plan,'jump')
 for(const text of ['手を振ってから宙返りして','盛り上げないで','課題をやって','おまかせ','かわいいピース','恥ずかしそうに走る','嬉しそうにその場でバク転してみて','この曲は落ち着くから好きだなあ']){
  assert.ok(readRequest(text).error,text)
 }
 assert.ok(readRequest('ライブで会場を盛り上げる感じ',undefined,{lookup:()=> 'reject'}).error)
 assert.equal(readRequest('右手を上げる').intent.rightArm,'up')
 assert.equal(readRequest('波のようにしなやかに踊る').intent.style,'wave')
})

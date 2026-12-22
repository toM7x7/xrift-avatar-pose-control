import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {readRequest,prioritize} from '../service/request.mjs'
import {createLearner} from '../service/learner.mjs'
import {describe,interpret,encodeDraft,decodeDraft} from '../service/draft.mjs'
import {predictParameters} from '../service/parameter-model.mjs'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import short from './fixtures/motion-ja-params.json' with {type:'json'}
import spoken from './fixtures/motion-ja-colloquial.json' with {type:'json'}
import cliTrial from './fixtures/motion-ja-cli.json' with {type:'json'}

const bytes=readFileSync(new URL('../service/motion-note-ja-v1.json',import.meta.url))
const model=JSON.parse(bytes)
const learner=createLearner()
const ask=text=>readRequest(text,undefined,learner)

test('Colab v1 coefficients and predictions match the notebook before Web guards',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'ca58be19aa541dd2650cdddc531250e23dbb6d85486fb79980905426a84be5ba')
 for(const [text,gold] of [...short,...cliTrial]){
  if(!gold)continue
  const {count,...learned}=gold
  assert.deepEqual(predictParameters(model,text),learned,text)
 }
 for(const text of ['しゃがみ歩きの後で直立する','しゃがまず普通の姿勢で歩いてほしい']){
  assert.equal(predictParameters(model,text).motion,'walk')
  assert.ok(ask(text).error)
 }
})

for(const [name,rows,min] of [['short',short,32],['spoken',spoken,10],['CLI trial',cliTrial,12]]){
 test(name+' prompts keep each setting or abstain; no silently changed requests',t=>{
  let good=0,missed=0,blocked=0
  for(const [text,gold] of rows){
   const {intent,error}=ask(text)
   if(text==='その場で小さくジャンプを二回'){
    assert.deepEqual(intent,{motion:'routine',plan:'jump',beats1:'2',size1:'soft'})
    continue
   }
   // Nine dips do not fit in one scene. They are now spread over three.
   if(text==='屈伸を九回お願い'){
    assert.deepEqual(intent,{motion:'routine',plan:'dip-dip-dip',beats1:'3',beats2:'3',beats3:'3'})
    continue
   }
   if(!gold){assert.ok(error&&!intent,text);blocked++;continue}
   if(!intent){assert.ok(error,text);missed++;continue}
   assert.deepEqual(intent,gold,text)
   assert.deepEqual(interpret(decodeDraft(encodeDraft(intent))),gold,text)
   good++
  }
  t.diagnostic(JSON.stringify({good,missed,blocked}))
  assert.ok(good>=min)
 })
}

test('free Japanese -> editable candidate -> three slow shallow dips in an exported VRMA',()=>{
 const text='腕を横に広げて、のんびり浅めに3回スクワット'
 const {source,intent}=ask(text)
 assert.equal(source,'suggestion')
 assert.deepEqual(intent,{motion:'bounce',arms:'open',count:3,depth:'high',pace:'slow'})
 const fields=prioritize(intent,text,true)
 assert.ok(fields.find(f=>f.key==='pace').mentioned)
 const clip=makeMotion(interpret(describe(intent)))
 assert.equal(clip.idle.duration,2.25)
 assert.equal(clip.idle.breath.depths.length,3)
 assert.equal(clip.keys.dip.pelvis.offset[1],-.24)
 const data=bakeVrma(clip)
 const size=new DataView(data.buffer,data.byteOffset).getUint32(12,true)
 const gltf=JSON.parse(new TextDecoder().decode(data.subarray(20,20+size)))
 assert.ok(gltf.extensions.VRMC_vrm_animation)
 const sampler=gltf.animations[0].samplers[0]
 assert.equal(gltf.accessors[sampler.input].max[0],2.25)
})

test('typed conditions, personal opt-outs and unsuitable motions cannot fall through',()=>{
 const text='腕を横に広げて、のんびり浅めに3回スクワット'
 const optOut=createLearner([{text,motion:'reject'}])
 assert.ok(readRequest(text,null,optOut).error)
 assert.equal(readRequest('ゆっくり2回屈伸',null,optOut).source,'direct')
 for(const input of ['ゆっくり速めに3回屈伸','腕は閉じて三回スクワット','立ってるのはパス',
  'かがんだ後で直立','屈伸は２回目だけ速く','一回おきに屈伸','しゃがんで頷く','右腕を開いて立つ',
  '足を上げて立ち待機','２ 回と３回、屈伸をお願い','足を低くしてしゃがみ歩き。それから立って']){
  assert.ok(ask(input).error,input)
 }
})

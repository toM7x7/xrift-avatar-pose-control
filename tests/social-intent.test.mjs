import test from 'node:test'
import assert from 'node:assert/strict'
import {makeMotion,parseMotion} from '../src/authoring/motion-intent.mjs'
import {adjustmentFields,applyChanges} from '../service/controls.mjs'
import {describe,interpret,encodeDraft,decodeDraft} from '../service/draft.mjs'
import {readRequest,prioritize} from '../service/request.mjs'
import {createLessons,labels} from '../service/lessons.mjs'
import {createLearner} from '../service/learner.mjs'

const learner=createLearner()
const ask=(text,current)=>readRequest(text,current,learner)
const motions={
 wave:['side','pace'],present:['side','height'],bow:['depth','pace'],welcome:['width'],cheer:['width']
}

test('five gestures recognize Japanese examples and unambiguously qualified requests',()=>{
 for(const [text,intent] of [
  ['手を振る',{motion:'wave'}],['お辞儀',{motion:'bow'}],['片手で案内',{motion:'present'}],
  ['両腕を広げて迎える',{motion:'welcome'}],['バンザイ',{motion:'cheer'}],
  ['ゆっくり、左手を振ってください。',{motion:'wave',side:'left',pace:'slow'}],
  ['右手で素早くバイバイしてほしい',{motion:'wave',side:'right',pace:'fast'}],
  ['立ったまま片手を振りたい',{motion:'wave'}],
  ['ちょっと深めにおじぎして',{motion:'bow',depth:'low'}],
  ['ゆっくり会釈してくれる？',{motion:'bow',depth:'high',pace:'slow'}],
  ['左手を高く上げて案内して',{motion:'present',side:'left',height:'high'}],
  ['低めに右手でご案内',{motion:'present',side:'right',height:'low'}],
  ['両腕を大きく広げて迎えて',{motion:'welcome',width:'wide'}],
  ['狭めにばんざい',{motion:'cheer',width:'narrow'}]
 ])assert.deepEqual(ask(text),{intent,source:'direct'},text)
})

test('all 33 gesture recipes preserve fields across hand editing, links and worker text',()=>{
 let count=0
 for(const [motion,keys] of Object.entries(motions)){
  const fields=adjustmentFields({motion})
  assert.deepEqual(fields.map(f=>f.key),keys)
  if(keys.includes('side'))assert.equal(fields[0].defaultValue,'right')
  let drafts=[{motion}]
  for(const field of fields){
   const values=new Set([null,...field.options.map(o=>o.value)])
   drafts=drafts.flatMap(draft=>[...values].map(value=>applyChanges(draft,{[field.key]:value})))
  }
  for(const draft of drafts){
   count++
   const text=decodeDraft(encodeDraft(draft))
   assert.equal(describe(draft),text)
   assert.deepEqual(parseMotion(text),draft,text)
   assert.deepEqual(interpret(text),draft,text)
  }
 }
 assert.equal(count,33)
})

test('follow-ups retain independent settings, prioritize edited fields and reset controls',()=>{
 const draft=interpret('左手で高めに案内')
 const right=ask('右手にして',draft).intent
 assert.deepEqual(right,{motion:'present',height:'high',side:'right'})
 assert.deepEqual(ask('もう少し低く',right).intent,{...right,height:'low'})
 assert.deepEqual(ask('もう少し手を低めにして',right).intent,{...right,height:'low'})
 assert.deepEqual(ask('反対の手にして',right).intent,draft)
 assert.deepEqual(ask('左手で',right).intent,draft)
 assert.deepEqual(ask('手の高さを戻して',right).intent,{motion:'present',side:'right'})
 const cheer=interpret('ばんざい')
 assert.deepEqual(ask('もっと広く',cheer).intent,{motion:'cheer',width:'wide'})
 assert.deepEqual(ask('腕を広げて',cheer).intent,{motion:'cheer',width:'wide'})
 assert.ok(ask('もう少し速く',cheer).error)
 assert.deepEqual(ask('ゆっくりお辞儀',draft).intent,{motion:'bow',pace:'slow'})
 for(const [text,first] of [['高めに左手で案内','height'],['ゆったりと手を振る','pace'],['狭めにバンザイ','width']]){
  const field=prioritize(interpret(text),text)[0]
  assert.equal(field.key,first)
  assert.equal(field.mentioned,true)
 }
})

test('unknown, contradictory and multi-action requests stay out of the legacy classifier',()=>{
 const stale=createLearner([{text:'立って案内してジャンプ',motion:'standing'}])
 for(const text of ['左手と右手を振る','ゆっくり速くお辞儀','広く狭くバンザイ','左手で右手を振って',
  '会釈を深く','バンザイのあとで立つ','2回手を振って','ジャンプしながら逆立ち','お辞儀はしないで',
  'しゃがんでから右手を振って','しゃがみ歩きで手を振る','立って案内してジャンプ',
  '案内をやめて立ち姿で待つ','片手でバンザイ','立ち姿で歓迎してから歩く']){
  assert.ok(readRequest(text,undefined,stale).error,text)
 }
 // The routine editor can raise both hands. The one-hand decoder below
 // must still reject an invalid side even after this request became valid.
 assert.deepEqual(readRequest('両手を振って',undefined,stale).intent,{motion:'routine',plan:'wave',hand1:'both'})
 for(const intent of [{motion:'bow',side:'right'},{motion:'wave',side:'both'},{motion:'present',pace:'slow'},
  {motion:'cheer',arms:'open'},{motion:'welcome',width:null},{motion:'standing',side:'left'}]){
  assert.throws(()=>makeMotion(intent))
  assert.throws(()=>encodeDraft(intent))
 }
 assert.throws(()=>decodeDraft('#v=1&motion=cheer&height=high'))
 const lessons=createLessons({getItem:()=>null,setItem:()=>{}})
 for(const motion of Object.keys(motions))assert.ok(!Object.hasOwn(labels,motion))
 assert.throws(()=>lessons.add('ばんざい','standing'))
 lessons.add('しゃがんで歓迎する','request')
 assert.equal(lessons.list()[0].motion,'request')
})

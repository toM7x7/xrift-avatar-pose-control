import test from 'node:test'
import assert from 'node:assert/strict'
import {decodeDraft,describe,encodeDraft,interpret} from '../service/draft.mjs'
import {adjustmentFields,applyChanges} from '../service/controls.mjs'
import {readRequest,prioritize} from '../service/request.mjs'
import {createLessons} from '../service/lessons.mjs'
import {createLearner} from '../service/learner.mjs'

function memory(){
 const map=new Map()
 return {getItem:key=>map.get(key),setItem:(key,value)=>map.set(key,value)}
}

test('typed settings come first and incompatible fields disappear',()=>{
 const fields=text=>prioritize(interpret(text),text).map(f=>f.key)
 assert.deepEqual(fields('腕を広げて浅くしゃがむ'),['arms','depth','breath'])
 assert.deepEqual(fields('呼吸を小さくして立ち待機'),['breath','arms'])
 assert.deepEqual(fields('足を高くして忍び足'),['lift','arms'])
 assert.deepEqual(fields('しゃがみ歩きで足を高く'),['lift','arms'])
 assert.deepEqual(fields('深く速く3回屈伸'),['depth','pace','count','rhythm','arms'])
 assert.deepEqual(fields('1回屈伸'),['count','pace','depth','arms'])
 const base=interpret('腕を広げて強弱をつけて3回屈伸')
 assert.deepEqual(interpret('１回にして',base),{motion:'bounce',count:1,arms:'open'})
 assert.deepEqual(applyChanges(base,{arms:null}),{motion:'bounce',count:3,rhythm:'accent'})
 assert.throws(()=>applyChanges(base,{count:1,rhythm:'accent'}))
 assert.throws(()=>applyChanges(base,{breath:null}))
})

test('every offered adjustment can be reloaded by a link and the worker grammar',()=>{
 for(const motion of ['bounce','standing','crouch','walk']){
  const base={motion}
  for(const field of adjustmentFields(base))for(const {value} of field.options){
   const current=applyChanges(base,{[field.key]:value})
   assert.deepEqual(interpret(decodeDraft(encodeDraft(current))),current)
  }
 }
})

test('language suggestions require confirmation, keep settings, and preserve explicit errors',()=>{
 const model=createLearner()
 const request=text=>readRequest(text,undefined,model)
 assert.deepEqual(request('ゆっくり3回膝を曲げ伸ばししたい'),{
  source:'suggestion',intent:{motion:'bounce',pace:'slow',count:3}
 })
 assert.equal(request('ちょっと浅めに2回しゃがんで').intent.depth,'high')
 assert.equal(request('手を広げて深くしゃがみたい').intent.arms,'open')
 assert.equal(request('しゃがんだまま会話したい').source,'direct')
 for(const text of ['1回均等に屈伸','100回屈伸','遅く歩く','3回3回屈伸','1.5回屈伸',
  'しゃがむのはやめて','ジャンプしてから瞬間移動','立ち待機としゃがみ待機','速くしゃがみ歩き']){
  assert.ok(request(text).error,text)
 }
 assert.equal(request('腕を広げてジャンプ').intent.plan,'open-jump')
})

test('teaching persists only selected lessons and requests do not train the model',()=>{
 const storage=memory()
 const model=createLessons(storage)
 const ask=(value,provider=model)=>readRequest(value,undefined,provider)
 assert.ok(ask('隠密ごっこ').error)
 model.add('隠密ごっこ','request')
 assert.ok(ask('隠密ごっこ').error)
 model.add('隠密ごっこ','walk')
 const reloaded=createLessons(storage)
 assert.equal(describe(ask('隠密ごっこしたい',reloaded).intent),'しゃがみ歩き')
 assert.equal(ask('足を高く隠密ごっこ',reloaded).intent.lift,'high')
 reloaded.add('足を高く隠密ごっこ','reject')
 assert.ok(ask('足を高く隠密ごっこ',reloaded).error)
 reloaded.add('隠密 ごっこ！','crouch')
 assert.equal(ask('隠密ごっこ',reloaded).intent.motion,'crouch')
 assert.equal(reloaded.list().length,3)
 reloaded.remove(reloaded.list().at(-1))
 reloaded.remove(reloaded.list().at(-1))
 assert.ok(ask('隠密ごっこ',createLessons(storage)).error)
 assert.throws(()=>model.add('屈伸しないで','bounce'))
 assert.throws(()=>model.add('a'.repeat(81),'standing'))
 assert.throws(()=>model.add('unknown','constructor'))
 const blocked=createLessons(null)
 assert.throws(()=>blocked.add('隠密ごっこ','walk'))
 assert.equal(blocked.list().length,0)
})

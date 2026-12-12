import test from 'node:test'
import assert from 'node:assert/strict'
import {createBurst} from '../demo/burst.mjs'
import {parseMotion,makeMotion} from '../src/authoring/motion-intent.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readFileSync} from 'node:fs'

test('single or spaced taps stay neutral, a burst extends without restarting and fades back',()=>{
 const b=createBurst()
 for(const t of [0,1,2]){
  b.tap(t)
  assert.equal(b.at(t+.2).weight,0)
 }
 b.tap(2.2)
 assert.equal(b.at(2.4).weight,1)
 b.tap(2.5)
 assert.ok(Math.abs(b.at(2.6).time-.576)<1e-6)
 assert.equal(b.at(3.05).weight,1)
 assert.ok(Math.abs(b.at(3.32).weight-.5)<1e-6)
 assert.equal(b.at(3.41).weight,0)
 b.reset()
 assert.equal(b.at(4).weight,0)
})

test('Japanese count, pace and hand cues modify fresh copies only',()=>{
 assert.deepEqual(parseMotion('ゆっくり、３回屈伸。'),{pace:'slow',count:3,motion:'bounce'})
 assert.equal(makeMotion(parseMotion('ゆっくり三回屈伸')).idle.duration,2.25)
 assert.equal(makeMotion(parseMotion('速く2回しゃがむ')).idle.duration,.6)
 const original=makeMotion(parseMotion('しゃがむ'))
 const wide=makeMotion(parseMotion('腕を広げてしゃがむ'))
 for(const side of ['left','right']){
  const x=c=>Math.abs(c.keys.base.hands[side].position[0])
  assert.ok(x(wide)>x(original))
 }
 assert.deepEqual(makeMotion(parseMotion('しゃがむ')),original)
 assert.deepEqual(makeMotion(parseMotion('2回屈伸')),JSON.parse(readFileSync(new URL('../specs/crouch-bounce.v1.json',import.meta.url))))
})

test('reject unknown, contradictory or unsupported requests',()=>{
 for(const t of ['','歩いてジャンプ','屈伸しない','0回屈伸','9回屈伸','速くゆっくり屈伸','2回立ち待機','深くしゃがみ歩き','../屈伸']){
  assert.throws(()=>makeMotion(parseMotion(t)),t)
 }
 assert.throws(()=>makeMotion({motion:'bounce',count:1.5}))
 assert.throws(()=>makeMotion({motion:'bounce',path:'file'}))
})

test('two quick dips stay grounded and pass three scales',()=>{
 const clip=makeMotion(parseMotion('煽り屈伸'))
 const {out,failed}=reviewLoop(clip)
 assert.equal(failed,false)
 for(const body of Object.values(out.bodies)){
  assert.equal(body.score,'20/20')
  assert.ok(body.maxSlide<.001)
 }
 const bytes=bakeVrma(clip)
 assert.equal(new TextDecoder().decode(bytes.subarray(0,4)),'glTF')
 assert.equal(new DataView(bytes.buffer).getUint32(8,true),bytes.length)
})

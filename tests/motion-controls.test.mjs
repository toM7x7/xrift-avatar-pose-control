import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeMotion,parseMotion} from '../src/authoring/motion-intent.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'

const clip=text=>makeMotion(parseMotion(text))

test('breathing, step height and alternating dips use distinct layers',()=>{
 for(const name of ['立ち待機','しゃがみ待機']){
  assert.deepEqual(clip(name+'呼吸を小さく').idle.breath.depths,[.5,.375])
  assert.deepEqual(clip('呼吸を大きく'+name).idle.breath.depths,[1.5,1.125])
  assert.deepEqual(clip(name).idle.breath.depths,[1,.75])
 }
 const gait=clip('忍び足').idle.gait
 for(const [cue,lift] of [['足を低く',.045],['足を高く',.08]]){
  assert.deepEqual(clip(cue+'忍び足').idle.gait,{...gait,lift})
 }
 assert.deepEqual(clip('強弱をつけて３回屈伸').idle.breath.depths,[1,.65,1])
 assert.deepEqual(clip('均等に2回しゃがむ').idle.breath.depths,[1,1])
 assert.deepEqual(clip('屈伸').idle.breath.depths,[1,.89])
})

test('reject mismatches, ambiguous settings and decimal counts',()=>{
 for(const text of ['均等に1回屈伸','強弱をつけてしゃがむ','足を高く立ち待機','屈伸呼吸を大きく',
  '足を低く足を高く忍び足','０．５回屈伸','0,5回屈伸','速く.5回屈伸','0 。 5回屈伸']){
  assert.throws(()=>clip(text),text)
 }
 for(const invalid of [{motion:'standing',breath:'unknown'},{motion:'walk',lift:1},{motion:'bounce',rhythm:null}]){
  assert.throws(()=>makeMotion(invalid))
 }
})

test('motion-specific controls change the baked animation without changing its period',()=>{
 for(const [base,change] of [
  ['腕を広げて立ち待機','呼吸を大きく'],['しゃがみ待機','呼吸を小さく'],
  ['しゃがみ歩き','足を高く'],['速く3回屈伸','強弱をつけて']
 ]){
  const a=clip(base),b=clip(change+base)
  assert.equal(b.id,a.id)
  assert.equal(b.idle.duration,a.idle.duration)
  assert.notDeepEqual(bakeVrma(b),bakeVrma(a))
  const {out}=reviewLoop(b)
  for(const body of Object.values(out.bodies))assert.equal(body.score,'20/20',base)
 }
})

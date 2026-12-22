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
 const engine=clip('忍び足').idle.engine
 for(const [cue,clear] of [['足を低く',.01],['足を高く',.05]]){
  assert.deepEqual(clip(cue+'忍び足').idle.engine,{...engine,set:{...engine.set,clear}})
 }
 assert.ok(clip('腕を広げて忍び足').idle.engine.set.armOut>25)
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
  // The walk is read by the engine's nine rules; a larger body wearing the same file only earns a warning.
  if(b.idle.engine)assert.deepEqual(['small-0.75','standard'].map(k=>out.bodies[k].score),['9/9','9/9'],base)
  else for(const body of Object.values(out.bodies))assert.equal(body.score,'20/20',base)
 }
})

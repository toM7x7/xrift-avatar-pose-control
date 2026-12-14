import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {checked,loadGenerator} from '../service/sprong-runtime.mjs'
import {sourceStats,toTrack,traceBvh} from '../src/authoring/sprong-bvh.mjs'
import {canAnimate,cueFor,arrangeWithModel} from '../src/authoring/sprong.mjs'
import {followTrack,armTrack} from '../src/authoring/sprong-flow.mjs'
import {directAndReview} from '../src/authoring/critic.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'

test('motion generation selects non-contact scenes and respects handedness',()=>{
 assert.equal(canAnimate({motion:'wave'}),false)
 assert.equal(canAnimate({motion:'routine',plan:'dogeza-collapse-lie'}),false)
 assert.equal(canAnimate({motion:'routine',plan:'jump-dogeza'}),true)
 assert.match(cueFor({row:['wave'],hand:'left'}),/left hand/)
 assert.match(cueFor({row:['turn'],look:'left'}),/left shoulder/)
 assert.equal(cueFor({row:['release']}),undefined)
 assert.match(cueFor({row:['sway']}),/both arms/)
})

test('reject invalid runtime, malformed skeleton, non-finite samples and untrusted seeds',async()=>{
 await assert.rejects(()=>checked('runtime.wasm',new Uint8Array([1,2])),/配信/)
 assert.throws(()=>traceBvh('HIERARCHY'),/BVH/)
 assert.throws(()=>toTrack(Array.from({length:60},()=>({data:Array(11).fill(NaN)}))),/軌道/)
 assert.throws(()=>arrangeWithModel({},-1,()=>assert.fail()),/対象外/)
})

test('smooth torso and elbows while keeping the root and loop endpoints',()=>{
 const frames=Array.from({length:60},(_,i)=>({
  root:[i*5,i,0],data:[0,0,i*2,0,0,110,40,70,110,40,70]
 }))
 assert.equal(sourceStats(frames).driftCm,295)
 const step={flow:toTrack(frames),row:['sway'],power:1}
 const base={pelvis:{rot:[0,0,0],offset:[0,0,0]},torso:{rot:[0,0,0]},head:{rot:[0,0,0]}}
 for(const u of [0,1]){
  const f=structuredClone(base),s=followTrack(step,f,u,0)
  assert.deepEqual(f,base)
  assert.deepEqual(armTrack(s,step.row,true,1,16,8,23),[16,8,23])
 }
 const f=structuredClone(base),s=followTrack(step,f,.5,1)
 assert.deepEqual(f.pelvis.offset,base.pelvis.offset)
 assert.ok(f.torso.rot[2]>0&&f.torso.rot[2]<12)
 const arms=[1,-1].map(d=>armTrack(s,step.row,true,d,16,8,23)[0])
 assert.ok(arms.every(x=>x>40)&&arms[0]!==arms[1])
})

const root='service/public/sprong/'
test('installed checkpoint generates a new VRMA without changing the authored intent',
 {skip:!existsSync(root+'model.gguf')},async()=>{
 const generate=await loadGenerator(name=>readFileSync(root+name))
 const intent={motion:'routine',plan:'sway'}
 const base=directAndReview(intent)
 const before=bakeVrma(base.clip)
 const after=arrangeWithModel(base,1,generate)
 assert.deepEqual(after.intent,intent)
 assert.deepEqual(bakeVrma(base.clip),before)
 assert.equal(after.bodies.length,3)
 assert.deepEqual(after.issues,[])
 assert.equal(after.arrangement.scenes.length,1)
 assert.notDeepEqual(bakeVrma(after.clip),before)
})

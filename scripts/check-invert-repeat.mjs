import {AnimationMixer,Box3,LoopOnce} from 'three'
import {createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {flipProfile} from '../service/flip-fit.mjs'
import {localRig} from './local-rig.mjs'
import {bindVerified} from './rig-clip.mjs'
import assert from 'node:assert/strict'
const {vrm,unpack}=await localRig()
const height=new Box3().setFromObject(vrm.scene).max.y
const profile=flipProfile(vrm,height)
const mgr=vrm.springBoneManager
const root=vrm.scene
const joints=[...mgr?.joints??[]]
assert.ok(joints.length,'Choose a local VRM with simulated joints')
const make=(plan,opts={})=>({motion:'routine',plan,...opts})
const target=make('invert')
const bytes=bakeVrma(makeRoutine(target))
async function get(label){
 const {fit,restore}=await bindVerified(vrm,unpack,bytes,target,true,profile)
 const view=Buffer.from(fit.bytes)
 const n=20+view.readUInt32LE(12),g=JSON.parse(view.toString('utf8',20,n))
 const chan=g.animations[0].channels.find(v=>v.target.path==='translation')
 const a=g.accessors[g.animations[0].samplers[chan.sampler].output]
 const data=new Float32Array(view.buffer,view.byteOffset+n+8+(g.bufferViews[a.bufferView].byteOffset??0)+(a.byteOffset??0),a.count*3)
 restore()
 if(label==='base')return data
 let worst=0
 for(let i=0;i<data.length;i++)if(Math.abs(data[i]-base[i])>worst)worst=Math.abs(data[i]-base[i])
 assert.equal(worst,0,label)
}
const base=await get('base')
for(const opt of [make('wave'),make('bow'),make('invert',{role1:'float',spin1:'left2'}),make('gravity')]){
 const prev=bakeVrma(makeRoutine(opt))
 const anim=(await unpack(prev)).userData.vrmAnimations[0]
 const clip=createVRMAnimationClip(anim,vrm)
 const mixer=new AnimationMixer(root)
 const act=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 act.paused=true;act.clampWhenFinished=true
 for(let i=0;i<74;i++){
  act.time=i/74*clip.duration*.47
  mixer.update(0);vrm.update(1/60);root.updateMatrixWorld(true)
 }
 mixer.stopAllAction();mixer.uncacheRoot(root)
 await get(opt.plan+' after playback')
 vrm.springBoneManager?.reset()
 await get(opt.plan+' after reset')
}

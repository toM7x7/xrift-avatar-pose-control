import {test} from 'node:test'
import assert from 'node:assert/strict'
import {AnimationMixer,Group,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMHumanoid} from '@pixiv/three-vrm'
import {VRMAnimationLoaderPlugin,createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {robot} from '../service/robot.mjs'
import {fitBody} from '../service/planted-fit.mjs'
import {flipProfile,fitFlips} from '../service/flip-fit.mjs'

const loader=new GLTFLoader().register(p=>new VRMAnimationLoaderPlugin(p))
const playback=async(bytes,actor)=>{
 const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 return createVRMAnimationClip(gltf.userData.vrmAnimations[0],actor)
}
// Generic proportions. Do not require an avatar file or encode its mesh.
function smallBody(metaVersion){
 const f=createDetailedPoseFixture(),scene=new Group(),human={}
 for(const [id,node] of Object.entries(f.bones)){
  node.position.multiplyScalar(/hip|Leg|Foot|Toes/.test(id)?.17:.67)
  if(id.endsWith('Tip'))continue
  const key=id.replace('ThumbProximal','ThumbMetacarpal').replace('ThumbIntermediate','ThumbProximal')
  human[key]={node}
 }
 scene.add(f.bones.hips)
 f.dispose()
 scene.rotation.y=metaVersion==='0'?Math.PI:0
 scene.updateMatrixWorld(true)
 const humanoid=new VRMHumanoid(human)
 scene.add(humanoid.normalizedHumanBonesRoot)
 scene.updateMatrixWorld(true)
 return {scene,humanoid,meta:{metaVersion}}
}
function lowestHead(actor,profile,clip){
 const mixer=new AnimationMixer(actor.scene)
 const action=mixer.clipAction(clip).play()
 action.paused=true
 let y=Infinity
 for(let i=0;i<clip.duration*120;i++){
  action.time=i/120
  mixer.update(0)
  const top=profile.head.localToWorld(profile.center.clone())
  y=Math.min(y,top.y-profile.cap*.73)
 }
 mixer.stopAllAction()
 mixer.uncacheRoot(actor.scene)
 return y
}
for(const version of ['0','1'])test('local flip clearance round trip with VRM '+version+' axes',async()=>{
 const actor=smallBody(version)
 const profile=flipProfile(actor,.93)
 const intent={motion:'routine',plan:'wave-flip-clap-flip-bow',flip2:'front',flip4:'back',size4:'soft'}
 const bytes=Buffer.from(bakeVrma(makeRoutine(intent)))
 const snapshot=Buffer.from(bytes)
 const clip=await playback(bytes,actor)
 const originals=clip.tracks.map(t=>t.values.slice())
 const height=lowestHead(actor,profile,clip)
 assert.ok(height<0)
 const fit=fitFlips(actor,profile,clip,intent,bytes)
 assert.ok(fit)
 assert.equal(fit.ranges.length,2)
 fit.apply(true)
 assert.ok(lowestHead(actor,profile,clip)>.015)
 const output=await playback(fit.bytes,actor)
 for(const [i,t] of clip.tracks.entries()){
  assert.deepEqual(output.tracks[i].values,t.values)
  assert.deepEqual(output.tracks[i].times,t.times)
  if(!t.name.endsWith('.position'))assert.deepEqual(t.values,originals[i])
  else{
   for(let j=0;j<t.times.length;j++){
    const sample=v=>new Vector3().fromArray(v,j*3)
    if(!fit.ranges.some(({from,to})=>j>from&&j<to))assert.deepEqual(sample(t.values),sample(originals[i]))
    if(j)assert.ok(sample(t.values).distanceTo(new Vector3().fromArray(t.values,(j-1)*3))<.21)
   }
  }
 }
 fit.apply(false)
 for(const [i,t] of clip.tracks.entries())assert.deepEqual(t.values,originals[i])
 assert.deepEqual(bytes,snapshot)
})

test('no personal fit is added to human proportions, grounded gestures or spins',async()=>{
 assert.equal(flipProfile(robot(),1.77),undefined)
 const actor=smallBody('0')
 const intent={motion:'routine',plan:'airspin',turns1:'2'}
 const bytes=bakeVrma(makeRoutine(intent))
 const clip=await playback(bytes,actor)
 assert.equal(fitFlips(actor,flipProfile(actor,.93),clip,intent,bytes),undefined)
})

for(const version of ['0','1'])test('VRM '+version+' axes preserve both the wall and the planted feet on reimport',async()=>{
 const actor=smallBody(version)
 const intent={motion:'routine',plan:'wave-wall-dodge-flip-clap',beats2:'3',size2:'strong',look3:'left'}
 const {idle}=makeRoutine(intent)
 const bytes=Buffer.from(bakeVrma(makeRoutine(intent)))
 const before=Buffer.from(bytes)
 const clip=await playback(bytes,actor)
 const original=clip.tracks.map(t=>t.values.slice())
 const profile=flipProfile(actor,.93)
 const fit=fitBody(actor,profile,clip,intent,bytes)
 assert.ok(fit?.parts?.has('wall'))
 assert.ok(fit.parts.has('flip'))
 fit.apply(true)
 const out=await playback(fit.bytes,actor)
 for(const [i,t] of clip.tracks.entries()){
  assert.ok(t.values.every((v,j)=>v===out.tracks[i].values[j]))
  for(let k=0;k<t.times.length;k++){
   if(t.times[k]>idle.routine[1].start&&t.times[k]<idle.routine[4].start)continue
   const size=t.getValueSize()
   assert.deepEqual(t.values.slice(k*size,(k+1)*size),original[i].slice(k*size,(k+1)*size))
  }
 }
 const mixer=new AnimationMixer(actor.scene)
 const action=mixer.clipAction(out).play()
 action.paused=true
 const start=idle.routine[1].start
 const at=t=>{
  action.time=start+t
  mixer.update(0)
  return ['leftHand','rightHand'].map(n=>actor.humanoid.getNormalizedBoneNode(n).getWorldPosition(new Vector3()))
 }
 const first=at(.967)
 for(let k=60;k<198;k++){
  const points=at(k/60)
  points.forEach((p,j)=>assert.ok(p.distanceTo(first[j])<.0002))
 }
 mixer.stopAllAction()
 mixer.uncacheRoot(actor.scene)
 fit.apply(false)
 clip.tracks.forEach((t,i)=>assert.deepEqual(t.values,original[i]))
 assert.deepEqual(bytes,before)
 assert.equal(fitBody(actor,profile,clip,intent,bytes.subarray(0,24)),undefined)
})

// A low bow after a flight has no single-action depth picker. Fitting
// the back/neck and hands must not introduce a second take-off.
for(const metaVersion of ['0','1'])test('a large head clears a composite bow in VRM '+metaVersion,async()=>{
 const actor=smallBody(metaVersion)
 const profile=flipProfile(actor,.93)
 const intent={motion:'routine',plan:'glide-dogeza',spin1:'left1'}
 const routine=makeRoutine(intent)
 const bytes=Buffer.from(bakeVrma(routine)),saved=Buffer.from(bytes)
 const clip=await playback(bytes,actor)
 const original=clip.tracks.map(t=>t.values.slice())
 const begin=routine.idle.routine[1].start
 function low(animation){
  const mixer=new AnimationMixer(actor.scene)
  const action=mixer.clipAction(animation).play()
  action.paused=true
  let y=Infinity
  for(let i=Math.ceil(120*begin);i<120*animation.duration;i++){
   action.time=i/120
   mixer.update(0)
   y=Math.min(y,profile.head.localToWorld(profile.center.clone()).y-.55*profile.cap)
  }
  mixer.stopAllAction()
  mixer.uncacheRoot(actor.scene)
  return y
 }
 assert.ok(low(clip)<0)
 const fit=fitBody(actor,profile,clip,intent,bytes)
 assert.ok(fit?.parts?.has('kneel'))
 fit.apply(true)
 const baked=await playback(fit.bytes,actor)
 assert.ok(low(baked)>.003)
 for(const [i,t] of clip.tracks.entries()){
  assert.deepEqual(baked.tracks[i].times,t.times)
  assert.ok(baked.tracks[i].values.every((x,k)=>x===t.values[k]))
  const width=t.getValueSize()
  const keep=t.name.endsWith('.position')||/Leg|Foot|Hips|hips/.test(t.name)
  for(let j=0;j<t.times.length;j++){
   if(keep&&t.times[j]>=begin||width===4&&t.times[j]<=begin)
    for(let n=j*width;n<(j+1)*width;n++)assert.equal(t.values[n],original[i][n],t.name)
  }
 }
 fit.apply(false)
 for(const [i,t] of clip.tracks.entries())assert.deepEqual(t.values,original[i])
 assert.deepEqual(bytes,saved)
})


for(const version of ['0','1'])test('VRM '+version+' roll clearance is local, reversible and survives a dodge',async()=>{
 const actor=smallBody(version)
 const profile=flipProfile(actor,.93)
 const intent={motion:'routine',plan:'glide-dodge-glide-wall-glide',size1:'soft',spin1:'right1',
  look2:'left',spin3:'left1',hand3:'left',size3:'soft'}
 const bytes=Buffer.from(bakeVrma(makeRoutine(intent)))
 const saved=Buffer.from(bytes)
 const clip=await playback(bytes,actor)
 const originals=clip.tracks.map(t=>t.values.slice())
 assert.ok(lowestHead(actor,profile,clip)<0)
 const fit=fitBody(actor,profile,clip,intent,bytes)
 assert.ok(fit?.parts.has('glide'))
 assert.ok(fit.parts.has('wall'))
 const output=await playback(fit.bytes,actor)
 assert.ok(lowestHead(actor,profile,output)>.005)
 assert.deepEqual(bytes,saved)
 const plain=makeRoutine(intent).idle.routine[4].start
 for(const on of [true,false,true,false]){
  fit.apply(on)
  for(const [i,t]of clip.tracks.entries()){
   const expected=on?output.tracks[i].values:originals[i]
   assert.ok(t.values.every((v,k)=>v===expected[k]))
   const cut=t.times.findIndex(time=>time>=plain)
   if(cut>=0)assert.ok(t.values.every((v,k)=>k<cut*t.getValueSize()||v===originals[i][k]))
  }
 }
})

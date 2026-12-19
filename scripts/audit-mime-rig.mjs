// Local-only playback of a baked clip. No bundled VRM, no network.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {AnimationMixer,Vector3,LoopOnce} from 'three'
import {createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {fitBody} from '../service/planted-fit.mjs'
import {localRig} from './local-rig.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {verifyPhotos} from './air-photos.mjs'
import {mimeTakes,mimeShot} from './mime-gallery.mjs'

const tag=process.argv[2]
assert.match(tag??'',/^[0-9a-z_-]+$/i)
const {vrm,unpack}=await localRig()
const names=['leftFoot','rightFoot','leftHand','rightHand','head','hips','leftMiddleProximal','rightMiddleProximal','leftUpperArm','rightUpperArm','leftLowerArm','rightLowerArm']
const bones=names.map(n=>vrm.humanoid.getRawBoneNode(n))
const normal=names.map(n=>vrm.humanoid.getNormalizedBoneNode(n))
const at=b=>b?.getWorldPosition(new Vector3())
const mm=d=>+(d*1000).toFixed(3)
const max=(list,f)=>Math.max(...list.map(f))
const min=(list,f)=>Math.min(...list.map(f))
const dir='artifacts/air/mime-model-quick/'
const data=[]
const capture=process.argv.find(s=>s.startsWith('--photos='))?.slice(9)
assert.ok(!capture||/^[0-9a-z_-]+$/i.test(capture))
const path='artifacts/director-photos/'+capture+'/'
const shots=capture?JSON.parse(read(path+'manifest.json')):null
const all=process.argv.includes('--all')
const fitOn=process.argv.includes('--fit')
assert.ok(!(all&&capture))
const takes=all?JSON.parse(read('artifacts/air/mime-model/audit.json')).map(r=>r.intent):mimeTakes
assert.equal(takes.length,all?90:12)
if(capture)assert.equal(shots.length,takes.length)
let images=0,delta=0
for(const [i,intent] of takes.entries()){
 const bytes=all?bakeVrma(makeRoutine(intent)):read(dir+String(i+1).padStart(2,'0')+'.vrma')
 const animation=(await unpack(bytes)).userData.vrmAnimations[0]
 const clip=createVRMAnimationClip(animation,vrm)
 const saved=Uint8Array.from(bytes)
 const original=clip.tracks.map(t=>t.values.slice())
 const fit=fitOn&&fitBody(vrm,null,clip,intent,bytes)
 if(fit){
  fit.apply(true)
  const verify=createVRMAnimationClip((await unpack(fit.bytes)).userData.vrmAnimations[0],vrm)
  assert.equal(verify.tracks.length,clip.tracks.length)
  for(const [j,t] of verify.tracks.entries()){
   const expected=clip.tracks[j]
   assert.equal(t.name,expected.name)
   assert.deepEqual(t.times,expected.times)
   assert.equal(t.values.length,expected.values.length)
   // +0 and -0 represent the same rotation. No tolerance for nonzero differences.
   assert.ok(t.values.every((v,k)=>v===expected.values[k]),t.name)
  }
  assert.ok(Buffer.from(bytes).equals(saved))
 }
 if(capture){
  const audit=verifyPhotos(path,i,shots[i],mimeShot(intent),fit?.bytes??bytes)
  images+=audit.images
  delta=Math.max(delta,audit.maxDelta)
 }
 let step=0
 for(const t of clip.tracks){
  if(!t.name.endsWith('.quaternion'))continue
  for(let j=4;j<t.values.length;j+=4){
   const a=t.values
   const cross=a[j]*a[j-4]+a[j+1]*a[j-3]+a[j+2]*a[j-2]+a[j+3]*a[j-1]
   step=Math.max(step,Math.acos(Math.min(1,cross))*360/Math.PI)
  }
 }
 assert.ok(step<=1400/60+.001)
 const mixer=new AnimationMixer(vrm.scene)
 const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.clampWhenFinished=true
 action.paused=true
 const frames=[]
 for(let k=0;k<=Math.round(clip.duration*60);k++){
  const t=k/60
  action.time=Math.min(clip.duration,t);mixer.update(0)
  vrm.update(0)
  vrm.scene.updateMatrixWorld(true)
  const p=bones.map(at)
  const norm=normal.map(at)
  const palm=[2,3].map(j=>p[j+4]?p[j].clone().lerp(p[j+4],.68):p[j])
  frames.push({p,norm,palm,u:t/clip.duration})
 }
 const range=(set,get)=>mm(max(set,f=>get(f).distanceTo(get(set[0]))))
 const feet=max([0,1],i=>range(frames,f=>f.p[i]))
 const rawError=max([0,1,2,3],i=>mm(max(frames,f=>f.p[i].distanceTo(f.norm[i]))))
 const low=mm(min(frames,f=>f.p[4].y))
 const row={intent,feet,low,rawError,step,fit:fit?[...fit.parts]:[]}
 if(intent.plan==='wall'){
  const sec=2.32+.72*Number(intent.beats1??2)
  const lock=frames.filter(f=>f.u*sec>=.91&&f.u*sec<=sec-1.125)
  row.wrist=max([2,3],i=>range(lock,f=>f.p[i]))
  row.palm=max([0,1],i=>range(lock,f=>f.palm[i]))
  row.press=range(lock,f=>f.p[4])
  const span=(j,f)=>f.norm[j+6].distanceTo(f.norm[j+8])+f.norm[j+8].distanceTo(f.norm[j])
  row.spare=[2,3].map(j=>mm(min(lock,f=>span(j,f)-f.norm[j+6].distanceTo(lock[0].norm[j]))))
 }
 row.seam=max([0,1,2,3,4,5],i=>mm(frames[0].p[i].distanceTo(frames.at(-1).p[i])))
 assert.ok(row.seam<.01&&rawError<.01)
 if(fitOn&&row.fit.includes('feet'))assert.ok(feet<.5)
 if(fitOn&&row.fit.includes('wall'))assert.ok(row.palm<.5)
 data.push(row)
 mixer.stopAllAction();mixer.uncacheRoot(vrm.scene)
 if(fit){fit.apply(false);clip.tracks.forEach((t,j)=>assert.deepEqual(t.values,original[j]))}
}
write('artifacts/air/rig-'+tag+'.json',JSON.stringify(data,null,2)+'\n')
const wall=data.filter(r=>r.intent.plan==='wall')
console.log(tag,{takes:data.length,images,delta,feet:max(data,r=>r.feet),seam:max(data,r=>r.seam),
 step:max(data,r=>r.step),wrist:max(wall,r=>r.wrist),palm:max(wall,r=>r.palm),
 planted:data.filter(r=>r.fit.includes('feet')).length,locked:wall.filter(r=>r.fit.includes('wall')).length})

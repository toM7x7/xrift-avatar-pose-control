// Check a local permitted avatar, never uploading its skin or joints.
// The head radius is a proxy based on rest height, not mesh clearance.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {AnimationMixer,Vector3,Box3,LoopOnce} from 'three'
import {flipProfile} from '../service/flip-fit.mjs'
import {bindVerified} from './rig-clip.mjs'
import {localRig} from './local-rig.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {temple} from '../service/temple-fit.mjs'
import {verifyPhotos} from './air-photos.mjs'
import {bumpGrid} from './bump-cases.mjs'
import {bumpTakes,bumpShot} from './bump-gallery.mjs'
import {contactTakes,contactShot} from './contact-gallery.mjs'

const tag=process.argv[2]
assert.match(tag??'',/^[0-9a-z_-]+$/i)
const {vrm,unpack}=await localRig()
const height=new Box3().setFromObject(vrm.scene).max.y
const profile=flipProfile(vrm,height)
const bone=name=>vrm.humanoid.getNormalizedBoneNode(name)
const at=b=>b.getWorldPosition(new Vector3())
const cap=height-at(bone('head')).y
const center=bone('head').worldToLocal(at(bone('head')).add(new Vector3(0,.37*cap,0)))
const data=[]
const capture=process.argv.find(s=>s.startsWith('--photos='))?.slice(9)
assert.ok(!capture||/^[0-9a-z_-]+$/i.test(capture))
const path='artifacts/director-photos/'+capture+'/'
const manifest=capture?JSON.parse(read(path+'manifest.json')):null
const grid=process.argv.includes('--grid')
const contact=process.argv.includes('--contact')
const fitOn=process.argv.includes('--fit')
assert.ok(!(grid&&(capture||contact)))
const takes=grid?bumpGrid():contact?contactTakes.map(r=>r.intent):bumpTakes
if(capture)assert.equal(manifest.length,takes.length)
let images=0,delta=0
for(const [i,intent] of takes.entries()){
 const routine=contact?perform(intent).clip:makeRoutine(intent)
 const bytes=bakeVrma(routine)
 const {clip,fit,step,restore}=await bindVerified(vrm,unpack,bytes,intent,fitOn,profile)
 if(capture){
  const shot=contact?contactShot(contactTakes[i]):bumpShot(intent)
  const audit=verifyPhotos(path,i,manifest[i],shot,fit?.bytes??bytes)
  images+=audit.images
  delta=Math.max(delta,audit.maxDelta)
 }
 const incident=routine.idle.routine.map(temple).find(Boolean)
 const active=!!fit?.parts?.has('temple')
 if(!incident){
  assert.ok(!active)
  assert.equal(intent.impact1,'avoid')
  restore()
  continue
 }
 const {side,start,length,weight}=incident
 const head=bone('head'),hand=bone(side+'Hand')
 const mixer=new AnimationMixer(vrm.scene)
 const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.clampWhenFinished=true
 action.paused=true
 const values=[]
 let startPos,seam
 const end=Math.round(clip.duration*60)
 for(let k=0;k<=end;k++){
  const t=k/60
  if(k&&k!==end&&(t<=start||t>=start+length||weight(t)<.001))continue
  action.time=Math.min(clip.duration,t);mixer.update(0)
  vrm.update(0)
  vrm.scene.updateMatrixWorld(true)
  const p=at(hand)
  if(!k){startPos=p;continue}
  if(k===end){seam=p.distanceTo(startPos);continue}
  const raw=at(vrm.humanoid.getRawBoneNode(side+'Hand'))
  assert.ok(raw.distanceTo(p)<.0001)
  const here=head.localToWorld(center.clone())
  const point=head.worldToLocal(p.clone()).divideScalar(cap)
  values.push({gap:p.distanceTo(here)/cap,w:weight(t),y:point.y,side:Math.abs(point.x)})
 }
 const held=values.filter(r=>r.w>.95)
 const min=arr=>Math.min(...arr)
 const avg=arr=>arr.reduce((a,b)=>a+b,0)/arr.length
 assert.ok(seam<.00001&&held.length>1)
 const metrics={active,step,seam,min:min(values.map(r=>r.gap)),held:min(held.map(r=>r.gap)),
  y:avg(held.map(r=>r.y)),x:avg(held.map(r=>r.side))}
 if(active){
  assert.ok(metrics.min>.55&&metrics.held>.59,'wrist too close to head centre')
  assert.ok(metrics.x>.50&&metrics.x<.72&&metrics.y>0,'wrist outside temple band')
 }
 if(fitOn&&profile&&process.argv.includes('--expect-fit'))assert.ok(active,'missing adjustment '+i)
 data.push({i:i+1,intent,...metrics})
 mixer.stopAllAction();mixer.uncacheRoot(vrm.scene)
 restore()
}
write('artifacts/air/temple-'+tag+'.json',JSON.stringify(data,null,2)+'\n')
const stats=Object.fromEntries(['step','seam','min','held','x','y'].map(k=>{
 const vals=data.map(r=>r[k])
 return [k,[Math.min(...vals),Math.max(...vals)].map(n=>+n.toFixed(4))]
}))
console.log({tag,takes:takes.length,incidents:data.length,images,delta,adjusted:data.filter(r=>r.active).length,...stats})
if(fitOn&&profile)console.log('skipped',data.filter(r=>!r.active).map(r=>r.i).slice(0,15))

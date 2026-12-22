// Other people's avatars: parts bound in different spaces, arms bound lowered, unusual proportions, feet the skin of
// which ends well below the joints. The authored charge has to stand on the floor and keep the elbows down on all of them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Group,Vector3} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig,applyAuthoredPose,sampleAction,sampleKey} from '../src/index.mjs'

const clip=JSON.parse(readFileSync(new URL('../specs/charge-wave.v1.json',import.meta.url),'utf8'))
function stage(options={},pick=null){
 const scene=new Scene(),f=createDetailedPoseFixture(options),root=new Group();root.add(f.mesh);scene.add(root);f.idle(0);scene.updateMatrixWorld(true)
 const found=inspectHumanoidRigs(scene)[0]
 if(pick){const part=pick(f);found.mesh=part;found.skeleton=part.skeleton}
 const rig=prepareRig(found)
 return {f,scene,rig,info:authoringRig(rig)}
}
const head=f=>f.mesh.children.find(o=>o.isSkinnedMesh)
const close=(a,b,what,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${what}: ${a} vs ${b}`)

test('parts bound in different spaces: the body is measured the same whichever part the rig was found on',()=>{
 for(const shape of [null,'mascot']){
  const ref=stage({shape}),odd=stage({shape,ownBind:[.05,-.4,.1]},head)
  for(const [key,r] of Object.entries(ref.info.radii)){
   assert.equal(odd.info.radii[key].source,r.source,key)
   for(const k of ['lateral','front','back'])close(odd.info.radii[key][k],r[k],key+' '+k)
  }
  for(const key of ['hipHeight','ankleHeight'])close(odd.info[key],ref.info[key],key,.004)
  assert.equal(!!odd.info.trunk,!!ref.info.trunk)
 }
})

test('feet stay on the floor when the item gives the floor height, on every build',()=>{
 for(const options of [{},{shape:'mascot'},{shape:'chibi'},{shape:'short-legs'},{shape:'broad'},{shape:'mascot',ownBind:[.05,-.4,.1]}]){
  const {f,rig,info}=stage(options,options.ownBind?head:null)
  for(const key of ['charge','thrust']){
   f.idle(0);f.mesh.updateWorldMatrix(true,true)
   const r=applyAuthoredPose(rig,sampleKey(clip,info,key),{heading:0,origin:new Vector3(0,0,0),groundY:0})
   const ankle=f.bones.leftFoot.getWorldPosition(new Vector3()).y
   close(ankle,info.ankleHeight,`${JSON.stringify(options)} ${key} front ankle`,.004)
   for(const s of ['left','right'])assert.ok(r.legs[s].footReachErrorMm<1,`${JSON.stringify(options)} ${key} ${s} foot`)
  }
 }
})

test('a deep belly on short legs keeps some room above the floor; ordinary bodies crouch as authored',()=>{
 const m=stage({shape:'mascot'}),o=stage({})
 assert.ok(m.info.trunk,'mascot trunk measured');assert.equal(o.info.trunk,null)
 m.f.idle(0);m.f.mesh.updateWorldMatrix(true,true)
 applyAuthoredPose(m.rig,sampleKey(clip,m.info,'charge'),{heading:0,origin:new Vector3(),groundY:0})
 const T=m.info.trunk,hips=m.f.bones.hips.getWorldPosition(new Vector3()).y
 assert.ok(hips-T.depth>=T.clearance*.55-.001,`room ${hips-T.depth} of ${T.clearance}`)
})

test('release: both elbows stay below the line from shoulder to wrist on every build with ordinary arms',()=>{
 for(const shape of [null,'long-arms','short-arms','long-legs','short-legs','broad','slender']){
  const {f,rig,info}=stage({shape})
  for(const key of ['thrust','follow']){
   f.idle(0);f.mesh.updateWorldMatrix(true,true)
   applyAuthoredPose(rig,sampleKey(clip,info,key),{heading:0})
   for(const s of ['left','right']){
    const p=n=>f.bones[s+n].getWorldPosition(new Vector3()),mid=(p('UpperArm').y+p('Hand').y)/2
    assert.ok(p('LowerArm').y<mid+.005,`${shape} ${key} ${s} elbow ${((p('LowerArm').y-mid)*1000).toFixed(0)} mm above`)
   }
  }
 }
})

test('beam: the body keeps working against it, and lets go into the follow-through without a jump',()=>{
 const {info}=stage(),beamFor=1.6,thrust=clip.action.release[0].duration,at=t=>sampleAction(clip,info,{heldFor:3,releasedFor:t,charge:1,beamFor})
 const lean=[];for(let t=.4;t<1.1;t+=.05)lean.push(at(thrust+t).torso.rot[1])
 assert.ok(Math.max(...lean)-Math.min(...lean)>2,'the torso moves while the beam lasts')
 for(const joint of [thrust,thrust+beamFor]){
  const a=at(joint-1e-4),b=at(joint+1e-4)
  for(const k of ['offset','rot'])a.pelvis[k].forEach((v,i)=>close(v,b.pelvis[k][i],`pelvis ${k} at ${joint}`,.05))
  a.torso.rot.forEach((v,i)=>close(v,b.torso.rot[i],`torso at ${joint}`,.1))
  for(const s of ['left','right'])a.hands[s].position.forEach((v,i)=>close(v,b.hands[s].position[i],`hand at ${joint}`,.002))
 }
})

test('key.compact changes only bodies with a torso longer than the legs',()=>{
 const plain=structuredClone(clip);for(const k of Object.values(plain.keys))delete k.compact
 const o=stage({}),m=stage({shape:'mascot'})
 assert.deepEqual(sampleKey(clip,o.info,'thrust').pelvis,sampleKey(plain,o.info,'thrust').pelvis)
 assert.ok(sampleKey(clip,m.info,'thrust').pelvis.rot[1]>sampleKey(plain,m.info,'thrust').pelvis.rot[1]+5)
})

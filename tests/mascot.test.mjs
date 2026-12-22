// Round, short mascot bodies (hips about 0.2 m up, a deep belly, short arms): the avatar is found, the authored
// hands come out of the belly, and ordinary bodies are not moved by any of it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Group,Vector3} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig,captureBones,restoreBones} from '../src/vendor/render-pose.mjs'
import {selectActorRig} from '../src/adapters/xrift.mjs'
import {authoringRig,applyAuthoredPose,sampleKey} from '../src/index.mjs'

const clip=JSON.parse(readFileSync(new URL('../specs/charge-wave.v1.json',import.meta.url),'utf8'))
function stage(options,{dip=0}={}){
 const scene=new Scene(),f=createDetailedPoseFixture(options),root=new Group();root.add(f.mesh);scene.add(root);f.idle(0)
 root.position.y=-dip;scene.updateMatrixWorld(true)
 return {scene,f}
}
const keyed=(options,key,extra={})=>{
 const {scene}=stage(options),rig=prepareRig(inspectHumanoidRigs(scene)[0]),info=authoringRig(rig)
 return applyAuthoredPose(rig,sampleKey(clip,info,key),{heading:0,...extra})
}

test('mascot: found at the feet even when the host idle dips the hips below 15 cm',()=>{
 const {scene,f}=stage({shape:'mascot'},{dip:.07})
 const hips=f.bones.hips.getWorldPosition(new Vector3()).y
 assert.ok(hips<.15,'hips '+hips)
 const sel=selectActorRig({scene,userId:'me',isLocal:true,feet:new Vector3(0,0,0)})
 assert.equal(sel.status,'ready')
})

test('mascot: charge hands sit on the belly, not inside it',()=>{
 for(const key of ['gather','charge']){
  const r=keyed({shape:'mascot'},key)
  assert.ok(r.skinPushMm>50,key+' pushed '+r.skinPushMm)
  for(const s of ['left','right']){const palm=r.handClearance[s].palm.mm;assert.ok(palm>-10,`${key} ${s} palm ${palm} mm`)} // within the 10 mm left alone (SKIN_DEEP_M)
 }
})

test('mascot: the stance stays outside the wide hips',()=>{
 const r=keyed({shape:'mascot'},'charge')
 for(const s of ['left','right'])assert.ok(Math.abs(r.legs[s].ankleLateralLeanDeg)<22,s+' lean '+r.legs[s].ankleLateralLeanDeg)
})

test('ordinary body: no key is pushed and the pose is bit-identical with or without the push',()=>{
 for(const key of Object.keys(clip.keys)){
  const {scene}=stage({}),rig=prepareRig(inspectHumanoidRigs(scene)[0]),info=authoringRig(rig),snap=captureBones(rig.skeleton),frame=sampleKey(clip,info,key)
  const a=applyAuthoredPose(rig,frame,{heading:0});const qa=rig.skeleton.bones.map(b=>b.quaternion.toArray().join())
  restoreBones(snap);rig.skeleton.bones.forEach(b=>b.updateMatrixWorld(true))
  applyAuthoredPose(rig,frame,{heading:0,skinPush:false});const qb=rig.skeleton.bones.map(b=>b.quaternion.toArray().join())
  assert.equal(a.skinPushMm,0,key)
  assert.deepEqual(qa,qb,key)
 }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {idleLoopErrors,sampleIdle} from '../src/authoring/idle.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {makeComposedPose} from '../src/authoring/composed-pose.mjs'

test('composition varies both hip axes independently and maintains exact tempo at odd BPM',()=>{
 const scene=new Scene(),fixture=createDetailedPoseFixture()
 scene.add(fixture.mesh)
 scene.updateMatrixWorld(true)
 try{
  const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0]))
  for(const bpm of [75,88,103,113,127,149,150]){
   for(const [sway,dip] of [[0,0],[0,81],[68,0],[29,53],[100,100]]){
    const clip=makeComposedPose({sway,dip,bpm})
    const {duration,fps}=clip.idle
    assert.deepEqual(idleLoopErrors(clip),[])
    assert.ok(Math.abs(duration*bpm-240)<1e-9)
    assert.ok(Math.abs(Math.round(duration*fps)-duration*fps)<1e-9)
    const start=sampleIdle(clip,info,0)
    assert.deepEqual(sampleIdle(clip,info,duration),start)
    const first=sampleIdle(clip,info,30/bpm)
    const second=sampleIdle(clip,info,90/bpm)
    assert.ok(Math.abs(first.pelvis.offset[0]-second.pelvis.offset[0]-.0028*sway)<1e-9)
    assert.ok(Math.abs(start.pelvis.offset[1]-first.pelvis.offset[1]-.00242*dip)<1e-9)
    if(!sway&&!dip)assert.notEqual(start.torso.rot[1],sampleIdle(clip,info,duration/2).torso.rot[1])
   }
  }
 }finally{fixture.dispose()}
})

test('arm poses compose independently and gaze is separate from body rotation',()=>{
 const settings={sway:85,dip:90,leftArm:'up',rightArm:'front',turn:-1}
 const {keys}=makeComposedPose(settings)
 for(const k of ['left','right','pulse','base']){
  const pose=keys[k]
  assert.ok(pose.hands.left.position[1]>.3)
  assert.ok(pose.hands.right.position[2]>.4)
  assert.ok(pose.head.rot[0]<0)
 }
 const changed=makeComposedPose({...settings,rightArm:'down',turn:1}).keys.left
 assert.deepEqual(changed.hands.left,keys.left.hands.left)
 assert.ok(changed.hands.right.position[1]<-.4)
 assert.ok(changed.head.rot[0]>0)
 for(const bad of [{sway:101},{dip:-1},{leftArm:'side'},{rightArm:'other'},{bpm:83.5},{turn:2}]){
  assert.throws(()=>makeComposedPose(bad))
 }
})

test('simultaneous maximum strokes stay in balance with asymmetric arms and both arms lowered',()=>{
 for(const [leftArm,rightArm] of [['up','front'],['down','down']]){
  const clip=makeComposedPose({sway:100,dip:100,bpm:150,turn:1,leftArm,rightArm})
  const {out,failed}=reviewLoop(clip)
  assert.equal(failed,false)
  for(const body of Object.values(out.bodies)){
   assert.equal(body.score,'20/20')
   assert.ok(body.verdicts.find(v=>v.metric==='comMarginMm').value>20)
   assert.ok(body.maxSlide<.01)
  }
 }
})

test('the automatic hand stays within the wrist limit at intermediate amplitudes',()=>{
 // The outward finger angle used to exceed 30 degrees here while both
 // the resting and maximum-stroke cases passed.
 const clip=makeComposedPose({sway:30,dip:30,bpm:120,turn:1})
 const {out}=reviewLoop(clip)
 for(const body of Object.values(out.bodies)){
  const wrist=body.verdicts.find(v=>v.metric==='wristDeviationDeg')
  assert.equal(wrist.status,'pass')
  assert.ok(wrist.value<29)
 }
})

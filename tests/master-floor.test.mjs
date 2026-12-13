import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig,captureBones,restoreBones} from '../src/vendor/render-pose.mjs'
import {applyAuthoredPose} from '../src/authoring/solve.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {makeFloor} from '../src/authoring/master-floor.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'

test('A61 and A63 plant both hands, differ at the glance and return to a kneel',()=>{
 const scene=new Scene(),fixture=createDetailedPoseFixture()
 try{
  scene.add(fixture.mesh)
  scene.updateMatrixWorld(true)
  const rig=prepareRig(inspectHumanoidRigs(scene)[0]),info=authoringRig(rig)
  const neutral=captureBones(rig.skeleton)
  for(const id of ['A61','A63']){
   const clip=makeFloor(id),frame=u=>sampleIdle(clip,info,u*clip.idle.duration)
   assert.deepEqual(frame(0),frame(1))
   assert.equal(frame(.38).head.rot[1],112.5)
   assert.equal(frame(.62).head.rot[1],112.5)
   assert.equal(frame(.51).head.rot[1],id==='A63'?11:112.5)
   const state={}
   let first
   for(let tick=175;tick<=300;tick++){
    restoreBones(neutral)
    fixture.idle(0)
    scene.updateMatrixWorld(true)
    applyAuthoredPose(rig,frame(tick/480),{headMode:'body',state})
    const wrists=['left','right'].map(s=>rig.bones[s+'Hand'].getWorldPosition(new Vector3()))
    first??=wrists
    for(const [i,p] of wrists.entries())assert.ok(p.distanceTo(first[i])*1000<.01,id+":"+tick+" "+p.distanceTo(first[i])*1000)
   }
  }
 }finally{fixture.dispose()}
})

test('floor teachers keep all hard contact checks and expose the deep flexion warning',()=>{
 for(const id of ['A61','A63']){
  const {out,failed}=reviewLoop(makeFloor(id))
  assert.equal(failed,false)
  for(const body of Object.values(out.bodies)){
   const {floor,maxSpeed,maxSlide,verdicts}=body
   assert.ok(maxSlide<.01&&floor.kneeDriftMm<.01)
   assert.ok(floor.fingerGapMm<.2&&floor.palmGapMm<10)
   assert.ok(floor.headClearanceMm>30&&floor.floorPenetrationMm<2)
   assert.ok(maxSpeed.value<130)
   assert.equal(verdicts.find(v=>v.metric==='kneeFlexDeg').status,'warn')
   assert.ok(verdicts.find(v=>v.metric==='comMarginMm').value>16)
  }
 }
})

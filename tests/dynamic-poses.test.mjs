import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {idleLoopErrors,sampleIdle} from '../src/authoring/idle.mjs'
import {makeDynamicPose} from '../src/authoring/dynamic-poses.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'

const motions=['dance','vertical','lateral']

test('all 54 groove settings retain a four-beat loop and independent tempo, energy and arm controls',()=>{
 const scene=new Scene(),fixture=createDetailedPoseFixture()
 scene.add(fixture.mesh)
 scene.updateMatrixWorld(true)
 try{
  const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0]))
  for(const motion of motions){
   let prevBeat=Infinity
   for(const pace of ['slow',undefined,'fast']){
    let previousTravel=0
    for(const intensity of ['soft',undefined,'strong']){
     const clip=makeDynamicPose({motion,pace,intensity})
     const wide=makeDynamicPose({motion,pace,intensity,arms:'open'})
     const beat=clip.idle.breath.period
     assert.ok(beat<prevBeat)
     assert.equal(clip.idle.duration,4*beat)
     assert.deepEqual(wide.idle,clip.idle)
     for(const c of [clip,wide]){
      assert.deepEqual(idleLoopErrors(c),[])
      assert.deepEqual(sampleIdle(c,info,0),sampleIdle(c,info,c.idle.duration))
     }
     const start=sampleIdle(clip,info,0)
     const left=sampleIdle(clip,info,beat*.5)
     const right=sampleIdle(clip,info,beat*1.5)
     const open=sampleIdle(wide,info,beat*.5)
     const span=f=>f.hands.left.position[0]-f.hands.right.position[0]
     assert.ok(span(open)>span(left)+.16)
     assert.deepEqual(open.pelvis,left.pelvis)
     assert.deepEqual(left.feet,right.feet)
     const travel=left.pelvis.offset[0]-right.pelvis.offset[0]
     const depth=start.pelvis.offset[1]-left.pelvis.offset[1]
     const amplitude=motion==='vertical'?depth:travel
     assert.ok(amplitude>previousTravel)
     previousTravel=amplitude
     if(motion==='dance'){
      assert.ok(travel>.10&&depth>.05)
      assert.ok(left.hands.left.position[1]>left.hands.right.position[1]+.2)
      assert.ok(right.hands.right.position[1]>right.hands.left.position[1]+.2)
      assert.ok(left.torso.rot[0]*left.pelvis.rot[0]<0)
     }else if(motion==='vertical'){
      assert.ok(depth>travel*5)
     }else{
      assert.ok(travel>depth*5)
     }
     if(intensity==='strong')prevBeat=beat
    }
   }
  }
 }finally{fixture.dispose()}
})

test('fast intense grooves keep both feet planted and arms in range across three body scales',()=>{
 for(const motion of motions){
  const clip=makeDynamicPose({motion,pace:'fast',intensity:'strong',arms:'open'})
  const {out,failed}=reviewLoop(clip)
  assert.equal(failed,false,motion)
  for(const body of Object.values(out.bodies)){
   assert.equal(body.score,'20/20',motion)
   assert.ok(body.maxSlide<.01)
   assert.ok(body.maxSpeed.value<650)
  }
 }
})

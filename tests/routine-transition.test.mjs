import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {makeRoutine,connectScenes} from '../src/authoring/routine.mjs'

function sample(t){
 const scene=new Scene(),fixture=createDetailedPoseFixture()
 t.after(()=>fixture.dispose())
 scene.add(fixture.mesh)
 scene.updateMatrixWorld(true)
 const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0]))
 return (clip,time)=>sampleIdle(clip,info,time)
}
const wrist=(frame,s='right')=>new Vector3(...frame.hands[s].position)

test('opt in without changing the scene timing, peaks or outer seam',t=>{
 const at=sample(t)
 const basic=makeRoutine({motion:'routine',plan:'wave-shock-scratch.turn',rate1:'slow',rate2:'fast'})
 const clip=structuredClone(basic)
 const steps=clip.idle.routine
 assert.equal(connectScenes(steps),2)
 assert.equal(connectScenes(steps),2)
 assert.equal(basic.idle.routine[1].transitionIn,undefined)
 for(const {start,length} of steps){
  for(const u of [.32,.5,.68]){
   const time=start+u*length
   assert.deepEqual(at(clip,time),at(basic,time))
  }
 }
 for(const time of [0,.02,clip.idle.duration-.02,clip.idle.duration]){
  assert.deepEqual(at(clip,time),at(basic,time))
 }
 const rest=wrist(at(clip,0))
 for(const {start} of steps.slice(1)){
  assert.ok(wrist(at(basic,start)).distanceTo(rest)<1e-8)
  assert.ok(wrist(at(clip,start)).distanceTo(rest)>.1)
 }
})

test('floor, jump, prop and rhythmic leg beats keep their own contact schedules',()=>{
 assert.equal(connectScenes(),0)
 for(const id of ['jump','stomp','wild','dogeza','lie','collapse','approach','release','dance','dip']){
  const steps=makeRoutine({motion:'routine',plan:'wave-'+id+'-bow'}).idle.routine
  const pristine=structuredClone(steps)
  assert.equal(connectScenes(steps),0)
  assert.deepEqual(steps,pristine)
 }
 const steps=makeRoutine({motion:'routine',plan:'wave-shock-jump'}).idle.routine
 assert.equal(connectScenes(steps),1)
 assert.equal(steps[1].transitionIn,true)
 assert.equal(steps[2].transitionIn,undefined)
})

test('interpolate the arm pose without crossing the hands or popping at the cut',t=>{
 const at=sample(t)
 for(const [from,to] of [['right','right'],['left','right'],['both','left']]){
  const clip=makeRoutine({motion:'routine',plan:'wave-scratch.turn',rate1:'fast',size1:'strong',hand1:from,hand2:to})
  connectScenes(clip.idle.routine)
  const start=clip.idle.routine[1].start
  let last
  for(let i=-42;i<=60;i++){
   const frame=at(clip,start+i/60)
   assert.ok(wrist(frame,'left').distanceTo(wrist(frame))>.18)
   if(last)for(const side of ['left','right']){
    assert.ok(wrist(last,side).distanceTo(wrist(frame,side))<.06)
   }
   last=frame
  }
 }
})

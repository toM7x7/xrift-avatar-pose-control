import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {captureBones,inspectHumanoidRigs,prepareRig,restoreBones} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {applyAuthoredPose} from '../src/authoring/solve.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'

test('fast collapse follows the knees without snapping either forearm',t=>{
 const f=createDetailedPoseFixture(),scene=new Scene(),root=new Group()
 t.after(()=>f.dispose())
 root.scale.setScalar(.75)
 root.add(f.mesh)
 scene.add(root)
 f.idle(0)
 scene.updateMatrixWorld(true)
 const rig=prepareRig(inspectHumanoidRigs(scene)[0]),info=authoringRig(rig),state={}
 const arms=rig.skeleton.bones.filter(b=>/^(left|right)LowerArm$/.test(b.name))
 assert.equal(arms.length,2)
 const clip=makeRoutine({motion:'routine',plan:'collapse',size1:'strong',rate1:'fast'})
 const fps=240,deg=180/Math.PI
 let prev,maxLift=0,maxSpeed=0,maxAccel=0
 // Sample through the whole descent, including the heel transfer and slump.
 for(let i=0;i<=Math.ceil(clip.idle.duration*.34*fps);i++){
  f.idle(0)
  rig.mesh.updateWorldMatrix(true,true)
  const snapshot=captureBones(rig.skeleton)
  const frame=sampleIdle(clip,info,i/fps)
  const pose=applyAuthoredPose(rig,frame,{headMode:'body',state})
  maxLift=Math.max(maxLift,-pose.pelvisAutoDropMm/.75)
  prev=arms.map((bone,j)=>{
   const q=bone.quaternion.clone(),last=prev?.[j]
   if(!last)return {q}
   const delta=q.clone().multiply(last.q.clone().invert())
   maxSpeed=Math.max(maxSpeed,q.angleTo(last.q)*fps*deg)
   if(last.delta)maxAccel=Math.max(maxAccel,delta.angleTo(last.delta)*fps*fps*deg)
   return {q,delta}
  })
  restoreBones(snapshot)
  rig.skeleton.update()
 }
 assert.ok(maxLift<1,'pelvis lift '+maxLift+' mm')
 assert.ok(maxSpeed>0&&maxSpeed<450,'forearm speed '+maxSpeed+' deg/s')
 assert.ok(maxAccel<20000,'forearm acceleration '+maxAccel+' deg/s²')
})

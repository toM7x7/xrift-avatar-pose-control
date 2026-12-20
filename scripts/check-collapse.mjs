import assert from 'node:assert/strict'
import {Group,Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {captureBones,inspectHumanoidRigs,prepareRig,restoreBones} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {applyAuthoredPose} from '../src/authoring/solve.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'

// At the arm's fully extended limit a millimetre of wrist error can
// demand a large change of elbow angle. Check at 4x the baked frame rate.
function check(intent,scale){
 const f=createDetailedPoseFixture(),scene=new Scene(),root=new Group()

 root.scale.setScalar(scale)
 root.add(f.mesh)
 scene.add(root)
 f.idle(0)
 scene.updateMatrixWorld(true)
 const rig=prepareRig(inspectHumanoidRigs(scene)[0]),info=authoringRig(rig),state={}
 const arms=rig.skeleton.bones.filter(b=>/^(left|right)LowerArm$/.test(b.name))
 assert.equal(arms.length,2)
 const clip=makeRoutine(intent)
 const fps=240,deg=180/Math.PI
 let prev,minElbow=Infinity,maxLift=0,maxSpeed=0,maxAccel=0
 // Include the recovery.
 for(let i=0;i<=Math.ceil(clip.idle.duration*fps);i++){
  f.idle(0)
  rig.mesh.updateWorldMatrix(true,true)
  const snapshot=captureBones(rig.skeleton)
  const frame=sampleIdle(clip,info,i/fps)
  const pose=applyAuthoredPose(rig,frame,{headMode:'body',state})
  minElbow=Math.min(minElbow,pose.arms.left.elbowFlexDeg,pose.arms.right.elbowFlexDeg)
  maxLift=Math.max(maxLift,-pose.pelvisAutoDropMm/scale)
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
 f.dispose()
 assert.ok(minElbow>=4,'elbow nearly straight '+minElbow)
 assert.ok(maxLift<1,'pelvis lift '+maxLift+' mm')
 assert.ok(maxSpeed>0&&maxSpeed<450,'forearm speed '+maxSpeed+' deg/s')
 assert.ok(maxAccel<20000,'forearm acceleration '+maxAccel+' deg/s²')
 return {minElbow,maxAccel,maxSpeed,maxLift}
}
const all=[]
for(const size1 of [null,'soft','strong'])for(const rate1 of [null,'fast','slow']){
 const intent={motion:'routine',plan:'collapse',...size1&&{size1},...rate1&&{rate1}}
 for(const scale of [.75,1,1.25])all.push(check(intent,scale))
}
console.log({samples:all.length,...Object.fromEntries(Object.keys(all[0]).map(k=>[k,
 (k==='minElbow'?Math.min:Math.max)(...all.map(v=>v[k]))]))})

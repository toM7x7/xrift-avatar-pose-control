import {Scene,Group} from 'three'
import {createDetailedPoseFixture} from '../vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../vendor/render-pose.mjs'
import {authoringRig} from './rig.mjs'
import {applyAuthoredPose} from './solve.mjs'
import {evaluateTimeline} from './quality.mjs'
import {sampleIdle,idleLoopErrors} from './idle.mjs'
import {gaitParams} from './gait.mjs'
import {sceneContact} from './scene-contact.mjs'
import {floorMoves} from './body-scenes.mjs'
import {dogezaContact} from './dogeza-contact.mjs'
import {reviewEngineClip} from './engine-clip.mjs'

export function reviewLoop(clip,log=null,observeStandard=null){
 const errors=idleLoopErrors(clip)
 if(errors.length)throw new Error(errors.join('\n'))
 if(clip.idle.engine)return reviewEngineClip(clip,log)
 const out={clip:{id:clip.id,version:clip.version},bodies:{}}
 let failed=false
 for(const [label,scale] of [['small-0.75',.75],['standard',1],['tall-1.3',1.3]]){
  const scene=new Scene(),f=createDetailedPoseFixture(),root=new Group();root.scale.setScalar(scale);root.add(f.mesh);scene.add(root);f.idle(0);scene.updateMatrixWorld(true)
  const rig=prepareRig(inspectHumanoidRigs(scene)[0]),info=authoringRig(rig),state={}
  // Move the host in +Z. Frame positions are in body metres, so scale the reference speed too.
  const speed=clip.idle.gait?gaitParams(clip).speed*scale:0
  const contact=clip.idle.dogeza?dogezaContact(rig):clip.idle.routine?.some(s=>s.strings||s.gravity||s.invert||s.air||s.hero||floorMoves.includes(s.row[0]))?sceneContact(rig,scale):null
  const solve=t=>{
   const frame=sampleIdle(clip,info,t)
   const result=applyAuthoredPose(rig,frame,{headMode:'body',state,...(speed?{origin:[0,0,speed*t]}:{})})
   if(scale===1&&observeStandard)observeStandard(t,rig,result,frame)
   contact?.measure(frame,result,t)
   return {frame,result}
  }
  const e=evaluateTimeline(rig,clip,{fps:60,total:clip.idle.duration,hostPose:()=>f.idle(0),solve})
  const floor=contact?.report(e)
  const bad=e.verdicts.filter(v=>v.status!=='pass'&&v.status!=='n/a')
  if(bad.some(v=>v.status==='fail'))failed=true
  out.bodies[label]={hostSpeedMps:speed,score:e.score,frames:e.frames.length,verdicts:e.verdicts,maxSpeed:e.maxSpeed,maxSlide:e.maxSlide}
  if(floor)out.bodies[label].floor=floor
  log?.(label.padEnd(11),'score',e.score, ...(speed?['host',speed,'m/s']:[]),'frames',e.frames.length,`max joint speed ${e.maxSpeed.value.toFixed(1)}°/s (${e.maxSpeed.bone})`,`foot slide ${e.maxSlide.toFixed(2)} mm`,bad.map(v=>`${v.status}:${v.metric}=${v.value?.toFixed(1)}`).join(' '))
  f.dispose()
 }
 return {out,failed}
}

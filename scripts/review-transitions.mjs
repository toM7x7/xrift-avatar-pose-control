// node scripts/review-transitions.mjs [plan ...]
// Compare the same authored routine, rig and timeline at 60 Hz, with
// transitions disabled and enabled. No language interpretation or assets.
import {Vector3} from 'three'
import {makeRoutine,connectScenes} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'

const defaults=['wave-scratch.turn','sad-cheer','proud-scratch.turn','shock-nod','cheer.proud-turn-wave.proud.sway']
const plans=process.argv.length>2?process.argv.slice(2):defaults
const profiles=[['normal'],['fast strong','fast','strong'],['slow soft','slow','soft']]
const profilesFor=plan=>profiles.map(([name,rate,size])=>{
 const intent={motion:'routine',plan}
 if(rate)plan.split('-').forEach((_,i)=>{
  intent['rate'+(i+1)]=rate
  intent['size'+(i+1)]=size
 })
 return {name,intent}
})

function measure(clip,cuts){
 const joints=new Map()
 let nearest=Infinity,neutralFrames=0,maxStep=0,maxWrist=0,minChest=Infinity
 const hands=['leftHand','rightHand']
 const point=new Vector3(),other=new Vector3(),chest=new Vector3()
 const atCut=cuts.map(()=>0)
 // Standard fixture only. Positions refer to bone origins, not mesh surfaces.
 const {out}=reviewLoop(clip,null,(t,rig)=>{
  const b=rig.bones
  const left=b.leftHand.getWorldPosition(point),right=b.rightHand.getWorldPosition(other)
  const center=b.chest.getWorldPosition(chest)
  nearest=Math.min(nearest,left.distanceTo(right))
  minChest=Math.min(minChest,left.distanceTo(center),right.distanceTo(center))
  const cut=cuts.findIndex(s=>Math.abs(s-t)<=.2+1e-8)
  let excursion=0
  for(const name of [...hands,'leftUpperArm','rightUpperArm','leftLowerArm','rightLowerArm','head','chest','hips']){
   const q=b[name].quaternion
   if(!joints.has(name))joints.set(name,{rest:q.clone(),last:q.clone(),v:0})
   const state=joints.get(name)
   const speed=q.angleTo(state.last)*60*180/Math.PI
   if(cut>=0){
    maxStep=Math.max(maxStep,Math.abs(speed-state.v))
    excursion=Math.max(excursion,q.angleTo(state.rest)*180/Math.PI)
    if(hands.includes(name))maxWrist=Math.max(maxWrist,speed)
   }
   state.v=speed
   state.last.copy(q)
  }
  if(cut>=0){
   if(excursion<3)neutralFrames++
   if(Math.abs(cuts[cut]-t)<1/120)atCut[cut]=excursion
  }
 })
 const bodies=Object.values(out.bodies)
 return {
  frames:bodies.reduce((n,b)=>n+b.frames,0),cuts:cuts.length,
  neutralFrames,cutExcursionDeg:Math.min(...atCut),cutSpeedStepDegPerS:maxStep,
  cutWristSpeedDegPerS:maxWrist,minWristsMm:nearest*1000,minWristChestMm:minChest*1000,
  peakDegPerS:Math.max(...bodies.map(b=>b.maxSpeed.value)),
  slideMm:Math.max(...bodies.map(b=>b.maxSlide)),
  reachErrorMm:Math.max(...bodies.map(b=>b.verdicts.find(v=>v.metric==='handReachErrorMm').value)),
  problems:bodies.flatMap(b=>b.verdicts.filter(v=>v.status==='fail'||v.status==='warn'))
 }
}

const result=[]
for(const plan of plans)for(const {name,intent} of profilesFor(plan)){
 const basic=makeRoutine(intent),connected=structuredClone(basic)
 if(!connectScenes(connected.idle.routine))throw Error('No standing transition for '+plan)
 const cuts=connected.idle.routine.filter(s=>s.transitionIn).map(s=>s.start)
 const before=measure(basic,cuts),after=measure(connected,cuts)
 result.push({plan,profile:name,before,after})
 if(after.problems.length)process.exitCode=1
}
console.log(JSON.stringify(result,null,2))

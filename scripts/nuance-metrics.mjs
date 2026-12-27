// Measure through real VRMA decoding (not just the target poses). The
// stock avatar and optional local avatars have different limb lengths.
// Compare each point to its own rest height, never to a hard-coded sole.
import {AnimationMixer,LoopOnce,Quaternion,Vector3} from 'three'
import {createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {jogFoot} from '../src/authoring/encounter.mjs'
import {transfer} from '../src/authoring/nuance.mjs'

const sides=['left','right']
const points=['hips','head','chest',...sides.flatMap(s=>['Hand','Foot','Toes','UpperLeg','LowerLeg','UpperArm','LowerArm'].map(k=>s+k))]
const degrees=180/Math.PI
const asMm=x=>Math.round(x*10000)/10
const raw=(v,k)=>v.humanoid.getRawBoneNode(k)
export function probeNuance(actor,animation,step,hz=60,{trace=false}={}){
 const clip=createVRMAnimationClip(animation,actor)
 const n=step.nuance??step.encounter
 const jogging=n.id==='jog'
 const nodes=points.map(k=>[k,raw(actor,k)]).filter(p=>p[1])
 const mixer=new AnimationMixer(actor.scene)
 const action=mixer.clipAction(clip)
 action.setLoop(LoopOnce,1)
 action.play()
 action.clampWhenFinished=true
 const frames=[],leading=n.d>0?'left':'right',support=n.d>0?'right':'left'
 let previous,rest,headRest,torsoRest,peakTurn=0,seam=0
 let low=Infinity,contactDrift=0,contactHeight=0,handGap=Infinity,headGap=Infinity
 let firstLift=0,secondLift=0,stanceDrift=0,span=0,arc=0,shoulder=0
 const phases={}
 const pos=(b)=>b.getWorldPosition(new Vector3())
 try{
  const count=Math.round(hz*step.length)
  for(let i=0;i<=count;i++){
   const t=i/hz
   action.paused=false
   mixer.setTime(Math.min(clip.duration,t+step.start))
   actor.update(0)
   const p=Object.fromEntries(nodes.map(([k,b])=>[k,pos(b)]))
   const q=Object.fromEntries(nodes.map(([k,b])=>[k,b.quaternion.clone().normalize()]))
   if(!i)rest={p,q}
   const {lift,heel,place,load}=transfer(n,t)
   const rising=lift>.00005
   let clearance=Infinity
   for(const side of sides)for(const joint of ['Foot','Toes']){
    const k=side+joint
    if(!p[k])continue
    const dy=p[k].y-rest.p[k].y
    low=Math.min(low,dy)
    if(side===leading)clearance=Math.min(clearance,dy)
    const foot=jogging?jogFoot(n,t,side==='left'?1:-1):null
    if(foot&&foot.lift>.00005){
     if(joint==='Toes'){
      if(side===leading)firstLift=Math.max(firstLift,dy)
      else secondLift=Math.max(secondLift,dy)
     }
     continue
    }
    if(foot?foot.heel>1e-5&&joint==='Foot':side===leading&&(rising||heel>1e-5&&joint==='Foot'))continue
    const plant=foot?Math.abs(foot.pos[0])>.116?'rest':'lane':side===support||place<.5?'rest':'far'
    const center=(phases[k+plant]??=p[k])
    const drift=Math.hypot(p[k].x-center.x,p[k].z-center.z)
    if(side===support)stanceDrift=Math.max(stanceDrift,drift)
    contactDrift=Math.max(contactDrift,drift)
    contactHeight=Math.max(contactHeight,Math.abs(dy))
   }
   if(n.stride&&rising){
    if(t<n.back)firstLift=Math.max(firstLift,clearance)
    else secondLift=Math.max(secondLift,clearance)
   }
   if(i===count){
    for(const [k] of nodes)seam=Math.max(seam,rest.q[k].angleTo(q[k])*degrees)
   }
   handGap=Math.min(handGap,p.leftHand.distanceTo(p.rightHand))
   headGap=Math.min(headGap,...sides.map(s=>p.head.distanceTo(p[s+'Hand'])))
   span=Math.max(span,p[leading+'Foot'].distanceTo(rest.p[leading+'Foot']))
   arc=Math.max(arc,p.head.distanceTo(rest.p.head))
   for(const s of sides)shoulder=Math.max(shoulder,p[s+'Hand'].distanceTo(rest.p[s+'Hand']))
   let speed=0,joint
   if(previous){
    for(const [k] of nodes){
     const v=q[k].angleTo(previous.q[k])*degrees*hz
     if(v>speed){speed=v;joint=k}
    }
    peakTurn=Math.max(peakTurn,speed)
   }
   // Relative to bind orientation: VRM 0.x raw bones may face -Z.
   const h=raw(actor,'head').getWorldQuaternion(new Quaternion())
   const c=raw(actor,'chest').getWorldQuaternion(new Quaternion())
   if(!i){headRest=h.clone().invert();torsoRest=c.clone().invert()}
   const head=new Vector3(0,0,1).applyQuaternion(h.multiply(headRest))
   const torso=new Vector3(0,0,1).applyQuaternion(c.multiply(torsoRest))
   const out={t,load,lift,p,q,speed,joint,head,torso}
   frames.push(out)
   previous=out
  }
 }finally{mixer.stopAllAction();mixer.uncacheRoot(actor.scene)}
 const nearest=t=>frames[Math.round(t*hz)]
 const pitch=f=>Math.round(-Math.asin(f.y)*degrees)
 const peak=nearest(n.peak??step.peak*step.length)
 const result={
  hz,frames:frames.length,footLow:asMm(low),bothHands:asMm(handGap),handHead:asMm(headGap),
  contactDrift:asMm(contactDrift),contactHeight:asMm(contactHeight),stanceDrift:asMm(stanceDrift),
  lifts:[asMm(firstLift),asMm(secondLift)],footSpan:asMm(span),headTravel:asMm(arc),wristTravel:asMm(shoulder),
  headPitch:pitch(peak.head),torsoPitch:pitch(peak.torso),speed:Math.round(peakTurn),seamDeg:+seam.toFixed(5),
  fastest:frames.find(f=>f.speed===peakTurn)?.joint
 }
 if(n.id==='highfive'){
  const wrist=peak.p[leading+'Hand']
  result.heightFromHead=asMm(wrist.y-peak.p.head.y)
  result.hitReach=asMm(Math.hypot(wrist.x-peak.p.head.x,wrist.z-peak.p.head.z))
  result.holdDrift=asMm(Math.max(...frames.filter(f=>f.t>=n.hit&&f.t<=n.leave).map(f=>f.p[leading+'Hand'].distanceTo(wrist))))
 }
 if(jogging){
  // Fore/aft separation in the avatar's facing direction. VRM 0.x
  // and 1.0 have opposite forward axes. Positive values mean the
  // arm opposite the raised leg is forward.
  const left=frames[0].p.leftFoot.clone().sub(frames[0].p.rightFoot).setY(0).normalize()
  const forward=left.clone().set(-left.z,0,left.x)
  result.swings=Array.from({length:n.count},(_,i)=>{
   const frame=nearest(n.start+n.period*i+n.span*.5)
   const d=n.d*(-1)**i
   const leading=d===1?'right':'left',trailing=d===1?'left':'right'
   const z=k=>frame.p[k].clone().sub(frame.p.hips).dot(forward)
   return {span:asMm(z(leading+'Hand')-z(trailing+'Hand')),elbow:asMm(z(trailing+'LowerArm'))}
  })
  const inAir=f=>sides.every(side=>{
   const h=k=>f.p[k]?f.p[k].y-rest.p[k].y:Infinity
   return Math.min(h(side+'Foot'),h(side+'Toes'))>.001
  })
  result.flights=frames.filter((f,i)=>i&&inAir(f)&&!inAir(frames[i-1])).length
 }
 if(trace)result.samples=frames
 return result
}

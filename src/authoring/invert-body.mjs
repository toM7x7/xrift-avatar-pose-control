import {Vector3,Quaternion} from 'three'
import {frameYZ,eulerYXZ,restPoint,DEG,clamp} from './math.mjs'
const space=[['left',1],['right',-1]]
import {ease} from './invert-clock.mjs'
const lerp=(a,b,f)=>a+(b-a)*f
const cfg={flex:11.2,wide:.274,bias:5.12,elbow:-.226,fan:97.5,ground:.0238,z:.315,clavicle:16}
// Reconstruct the shoulder socket from the same distributed spine pitch
// and collar elevation as the solver. Then move the hips, not the palms.
function bonePoints(info,side,d,P,T,lift){
 const hip=restPoint(info.rig,info.rig.bones.hips)
 const local=b=>restPoint(info.rig,b).sub(hip).applyQuaternion(info.basisInv)
 const limb=info.limbs[side],end=limb.clavicleRest?.local??limb.shoulderLocal
 let prior=new Vector3(),p=new Vector3(),q=P
 for(const [i,b] of info.torso.entries()){
  const here=local(b)
  p.add(here.clone().sub(prior).applyQuaternion(q))
  prior=here
  q=P.clone().slerp(T,(i+1)/info.torso.length)
 }
 p.add(end.clone().sub(prior).applyQuaternion(T))
 const offset=limb.shoulderLocal.clone().sub(end).applyQuaternion(eulerYXZ(0,0,d*lift)).applyQuaternion(T)
 return p.add(offset).multiplyScalar(.95/info.hipHeight)
}
export function supportPose(base,info,s,q,action,lead){
 const h=structuredClone(base)
 const [pelvis,pitch,heelUp,thigh,knee,gaze,depth,reachWeight]=q
 const reach=s>=.43?1:clamp(reachWeight,0,1)
 const plant=ease((s-.175)/.255),air=ease((s-.62)/.065)
 const T=eulerYXZ(0,pitch),P=eulerYXZ(0,pelvis)
 h.pelvis.rot=[0,pelvis,0]
 h.torso.rot=[0,pitch,0]
 h.head.rot=[0,pitch+gaze+action[7]*3.2,0]
 const scale=.95/info.hipHeight
 const ready=info.limbs.left
 const dx=cfg.wide*(ready.upperLength+ready.foreLength)*scale/.53,dz=depth+.07+action[6]
 const dy=Math.sqrt(Math.max(0,scale**2*(ready.upperLength**2+ready.foreLength**2+2*ready.upperLength*ready.foreLength*Math.cos(DEG*cfg.flex))-dx*dx-dz*dz))
 const anchor=bonePoints(info,'left',1,P,T,cfg.clavicle*reach)
 const groundHip=[0,dy+cfg.ground-anchor.y-.95,cfg.z-dz-anchor.z]
 const upper=groundHip.map((v,i)=>lerp(base.pelvis.offset[i],v,plant))
 h.pelvis.offset=upper
 h.elbows={weight:lerp(base.elbows?.weight??.6,cfg.bias,reach),raise:lerp(base.elbows?.raise??.25,1,reach)}
 h.invert={free:air>0}
 for(const [side,d] of space){
  const left=bonePoints(info,side,d,P,T,cfg.clavicle*reach)
  const initial=bonePoints(info,side,d,eulerYXZ(),eulerYXZ(),0)
  h.clavicles[side]=[0,cfg.clavicle*reach]
  const start=new Vector3(...base.hands[side].position).sub(new Vector3(...base.pelvis.offset)).sub(initial)
  start.y-=.95
  const goal=new Vector3(d*dx,-dy,dz)
  const path=start.lerp(goal,reach)
  const lift=Math.sin(Math.PI*reach)
  path.x+=d*lift*.081
  path.y+=.084*lift
  path.z+=.133*lift
  path.add(left).add(new Vector3(...upper))
  path.y+=.95
  const fan=(cfg.fan-31*lift)*DEG
  const flat=frameYZ(new Vector3(d*Math.sin(fan),0,Math.cos(fan)),new Vector3(0,-1,0))
  const q0=new Quaternion(...base.hands[side].q)
  h.hands[side]={point:'wrist',position:path.toArray(),q:q0.slerp(flat,reach**1.66).toArray()}
  h.elbows[side]=new Vector3(...(base.elbows?.[side]??[d*.45,-.85,-.25])).lerp(new Vector3(d,.4,cfg.elbow+lift*.144),reach).toArray()
  for(const [name,finger] of Object.entries(h.fingers[side])){
   finger.curl=lerp(finger.curl??0,name==='thumb'?-34:14,reach)
   finger.spread=lerp(finger.spread??0,6,reach)
  }
  h.feet[side].heel=s>.48&&s<.77?clamp(heelUp,0,46):0
  h.feet[side].pivot=0
  if(air){
   const j=d===lead?0:3
   const heel=16+15*ease((s-.62)/.144)-.17*action[j+1]
   h.feet[side]={...h.feet[side],lift:Math.sin(air*Math.PI)*.016,toeOut:base.feet[side].toeOut*(1-air),opening:action[j+2],
    swing:[air,(thigh+action[j])*DEG,(knee+action[j+1])*DEG,heel]}
  }
 }
 return h
}

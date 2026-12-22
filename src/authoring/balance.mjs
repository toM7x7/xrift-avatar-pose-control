// Save a near fall without a second take-off. Keep the final planted
// portion of an incoming jump underneath the corrective movement.
import {Quaternion} from 'three'
import {arm} from './item-motion.mjs'
import {touchdown} from './body-scenes.mjs'
import {balanceTarget} from './balance-teacher.mjs'
import {balanceAt} from './balance-poses.mjs'

export const balanceRoles=[[null,'踏みとどまる'],['wheel','腕を回す'],['brake','急制動']]
const lengthOf={catch:1.83,wheel:2.44,brake:1.93}
export function balanceTitle(r,j){
 const left=r['look'+j]==='left',role=r['role'+j],size=r['size'+j],rate=r['rate'+j]
 return (left?'左':'右')+'に'+(size==='strong'?'大きく':size==='soft'?'少し':'')+'傾き、'+
  (rate==='fast'?'素早く':rate==='slow'?'ゆっくり':'')+(role==='brake'?'腰を落として急制動':role==='wheel'?'腕を回して持ち直す':'踏みとどまる')
}
export function balanceTiming(r,j,start){
 const role=r['role'+j]??'catch',rate=r['rate'+j],size=r['size'+j]??'normal'
 const length=Math.round(lengthOf[role]*(rate==='slow'?1.25:rate==='fast'?.84:1)*60)/60
 const teacher=typeof __AIR_TEACHERS__!=='undefined'&&__AIR_TEACHERS__
 return {row:['balance'],start,length,role,peak:role==='wheel'?.214:.252,
  balance:{key:role+'-'+size,side:r['look'+j]==='left'?1:-1,...(teacher&&{teacher:true})}}
}

// Use the final touchdown, never an earlier rebound. Leave the separate
// impact, applause and seated transfers in charge of their own contacts.
export function connectBalance(steps){
 let t=0
 for(const [i,step] of steps.entries()){
  step.start=t
  const next=steps[i+1]
  if(next?.balance&&!step.pulse&&!step.strides&&!step.bump&&!step.air?.impact&&!step.applause&&!step.afterJump){
   const flight=step.gravity
   const end=flight?flight.take+flight.duration:step.air?.segments.at(-1).end??(step.row.join('.')==='jump'?touchdown(step):null)
   if(end!=null){
    // A handstand lands with both arms open. Finish the 15-frame
    // compression, then let the save take over before the legs rise.
    const cut=flight?Math.round((end+.30)*60)/60:Math.ceil((end+.054)*60)/60
    // The star jump normally has its own bias to the left. Let the
    // chosen direction control the entire save instead of adding both.
    if(step.air)step.air.balance=true
    // Cutting the recovery short must not squeeze the whole of it into the frames that are left.
    if(step.strings)step.strings={...step.strings,full:step.length}
    const original={...step,adjusted:true}
    next.balance.arrival={original,cut}
    if(flight)step.gravity={...flight,save:next.length}
    else if(!step.air)step.jumpLength=step.length
    step.peak*=step.length/cut
    step.length=cut
   }
  }
  t+=step.length
 }
 return t
}
const plus=(vs,q,i,d)=>vs.map((v,j)=>v+q[i+j]*(j===1?1:d))
// Open the arms from where the hands really were.
function letGo(frame,side,held,amount){
 const hand=frame.hands[side],mix=(a,b)=>a&&b?a.map((v,i)=>v+(b[i]-v)*amount):b??a
 hand.position=mix(held.position,hand.position)
 hand.q=new Quaternion().fromArray(held.q).slerp(new Quaternion().fromArray(hand.q),amount).toArray()
 if(held.reachArc)hand.reachArc=held.reachArc*(1-amount)
 frame.clavicles[side]=mix(held.clavicle,frame.clavicles[side])
 frame.elbows[side]=mix(held.elbow,frame.elbows[side])
 if(frame.armPlan?.[side])frame.armPlan[side].blend*=1-amount
}
export function sampleBalance(step,base,w,info,u,sample){
 const {key,side,teacher,arrival}=step.balance
 const q=typeof __MOTION_NOTE_ONLY__==='undefined'&&teacher?balanceTarget(key,u):balanceAt(key,u)
 const controls={}
 let frame
 if(arrival){
  const {original,cut}=arrival
  frame=sample(original,base,w,info,Math.min(1,(cut+u*step.length)/original.length),controls)
  if(step.role==='brake'){
   // Keep lower-body compression at contact. As the arms extend, let
   // the brace take over the pitch so the sleeve clears the face.
   const p=frame.pelvis.offset
   // The trailing hand shifts mass back. Ease out the incoming squat
   // during the brace rather than stacking two full compressions.
   p[1]+=(-.042-p[1])*q[22]*.46
   p[2]+=(-.022-p[2])*q[22]*.59
   frame.torso.rot[1]*=1-q[22]
   frame.head.rot[1]*=1-q[22]
  }
 }else{
  frame=structuredClone(base)
  frame.pelvis={offset:[0,-.042,-.022],rot:[0,0,0]}
  frame.torso.rot=[0,0,0]
  frame.head.rot=[0,0,0]
 }
 frame.pelvis.offset=frame.pelvis.offset.map((v,i)=>v+q[i]*(i===0?side:1))
 frame.pelvis.rot=plus(frame.pelvis.rot,q,3,side)
 frame.torso.rot=plus(frame.torso.rot,q,6,side)
 frame.head.rot=plus(frame.head.rot,q,9,side)
 const rest=[16,8,23,0]
 for(const [s,d] of [['left',1],['right',-1]]){
  const k=d===side?12:17
  const prior=controls[s]??rest
  const hand=rest.map((a,j)=>a+q[k+j]+(prior[j]-a)*(1-q[22]))
  // Around a ball or on a string the hands were placed directly, not through the shoulder angles.
  const held=arrival&&(!controls[s]||arrival.original.air?.court)&&structuredClone({...frame.hands[s],clavicle:frame.clavicles[s],elbow:frame.elbows[s]})
  arm(frame,info,s,d,...hand,1.5,0,0,q[k+4])
  if(held)letGo(frame,s,held,q[22])
  for(const finger of ['index','middle','ring','little']){
   const f=frame.fingers[s][finger]
   f.curl*=1-.91*q[23]
   f.spread+=4*q[23]
  }
 }
 return {...frame,weight:1,phase:'idle',layers:w}
}

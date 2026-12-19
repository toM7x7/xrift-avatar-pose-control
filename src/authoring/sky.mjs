import {Vector3,Quaternion} from 'three'
import {handFrame} from './hand.mjs'
import {skyBase} from './sky-basis.mjs'
import {skyAt} from './sky-poses.mjs'
import {skyTeacher} from './sky-teacher.mjs'

const clamp=x=>Math.min(1,Math.max(0,x))
export function skyPose(step,u){
 const id=step.row[0],{air}=step
 const spin=id==='spinkick'
 const name=spin?id:id+air.claps
 const teacher=typeof __MOTION_NOTE_ONLY__==='undefined'&&step.teacher
 const delta=teacher?skyTeacher(name,u):skyAt(name,u)
 const q=skyBase(id).map((x,i)=>x+delta[i])
 const d=air.side
 const trunk=[d*q[0],q[1],d*q[2]],head=[d*q[3],q[4],d*q[5]]
 if(spin){
  trunk[0]=air.direction*q[0]
  head[0]=air.direction*q[3]
 }
 const high=air.meet==='above'
 const lift=clamp(q[24]),contact=clamp(q[25]),ring=clamp(q[26])
 if(!spin){
  if(!high)head[1]+=13*lift
  else trunk[1]-=2*lift
 }
 return s=>{
  const off=d===s?6:15
  return {trunk,head,hand:q.slice(off,off+4),foot:q.slice(off+4,off+9),
   clap:!spin&&lift>1e-7?{lift,contact,ring,high,beats:air.claps,float:id==='floatbeat'}:null}
 }
}

// World placement happens after both arms have solved the same clap.
// Author the contact in the shared non-rotating body frame so that
// pelvis yaw cannot move the target out of one of the two hands.
export function clapInAir(frame,info,side,d,{lift,contact,ring,high,beats,float}){
 const hand=frame.hands[side],scale=.95/info.hipHeight
 const open=1-contact
 const curl=high?.15*(1-ring):.075
 const finger=new Vector3(-d*(high?.19:.14)*open,high?1:.77+.07*d,high?.19:.61-.062*d)
 const normal=new Vector3(-d,curl,(high?.19:-.32)*open-curl)
 const q=handFrame(finger,normal)
 const amplitude=float?1:beats===1?.92:beats===2?.58:.45
 const spread=(high?.414:.295)*amplitude*open
 const at=new Vector3(d*(.0282+spread),high?1.852-.036*open:1.317+.014*d,high?.242-.103*open*amplitude:.404+.012*d-.105*open*amplitude)
 at.sub(info.hands[side].points.palmCenter.clone().multiplyScalar(scale).applyQuaternion(q))
 hand.position=new Vector3().fromArray(hand.position).lerp(at,lift).toArray()
 hand.q=new Quaternion().fromArray(hand.q).slerp(q,lift).toArray()
 frame.clavicles[side]=[lift*(high?22:34),frame.clavicles[side][1]*(1-lift)+(high?23:2)*lift]
 const fingers=frame.fingers[side]
 fingers.thumb.curl+=(-10-fingers.thumb.curl)*lift
 for(const k of ['index','middle','ring','little']){
  fingers[k].curl+=(2-fingers[k].curl)*lift
  fingers[k].spread+=(2-fingers[k].spread)*lift
 }
 // Keep a window between the sleeves without losing palm contact.
 if(high){
  frame.elbows[side][0]+=d*1.6*lift
  frame.elbows.weight=.6+(2.9-.6)*lift
 }
 frame.hands.pair=lift>.01
}

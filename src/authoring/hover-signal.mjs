// Independent upper-body layer for levitation. The hand and the raised
// knee are different controls. Fit these residuals without baking in
// turn count, hover height or takeoff/landing timing.
import {Quaternion,Vector3} from 'three'
import {handFrame} from './hand.mjs'
import {poseAt} from './air-poses.mjs'
export const signals={right:'右手を振る',left:'左手を振る',both:'両手を振る',pulse:'両手で放つ',flail:'慌てる'}
const smooth=(u,a,b)=>{
 const t=Math.max(0,Math.min(1,(u-a)/(b-a)))
 return t**3*(10+t*(6*t-15))
}
const pulse=(u,a,b,c,d)=>smooth(u,a,b)-smooth(u,c,d)
const pi=Math.PI
const clamp=t=>Math.max(0,Math.min(1,t))
// 3 chest + 3 head angles and two arms of 9 channels. The last
// three controls on each arm govern elbow axis, wrist extension and finger spread.
export function signalTeacher(key,u){
 const intensity=pulse(u,.02,.24,.74,.98)
 const press=pulse(u,.32,.505,.572,.754)
 const recoil=pulse(u,.5,.65,.7,.935)
 // Delay the elbows behind the shoulders so the recovery is uneven.
 const panic=pulse(u,.11,.255,.58,.815)*Math.cos((u-.26)*7.6*pi+.65*Math.sin((u-.26)*2*pi))
 const lag=pulse(u,.11,.255,.58,.815)*Math.sin((u-.26)*7.6*pi)
 const side=key==='left'?1:-1
 const direction=key==='both'?0:side
 const wave=d=>Math.cos((u-.249-(key==='both'?d*.015:0))*7.6*pi)
 let body
 if(key==='pulse')body=[0,13*press-21*recoil,-3*press,0,-10*press+11*recoil,0]
 else if(key==='flail')body=[-9*panic,(12*lag-8)*intensity,27*panic,18*lag,-10*intensity,-18*panic]
 else body=[-direction*2.5,0,3*direction+1.6*wave(side),direction*12,4-2*wave(side),-direction*7].map(v=>v*intensity)
 const arm=d=>{
  const w=intensity
  const pose=(a,b,c,r,inward,up,open,spread)=>[a*w,b*w,c*w,r*w,w,(inward-1.5)*w,up*w,100*open*w,spread*w]
  if(key==='pulse')return pose(27+71*press+2*recoil,61+12*press-17*recoil,82-45*press+6*recoil,-17+11*press,.87,0,press,11)
  if(key==='flail')return pose(91-58*d*panic,15+11*d*panic+10*lag,61-14*d*lag-6*d*panic,-18-12*d*lag,1,.3,0,14)
  if(d!==side&&key!=='both')return pose(47,12,34,-9,1.5,0,0,0)
  const v=wave(d)
  return pose(83-3*v,8,66+23*v,-20,1,1,.5-.5*v,11)
 }
 return [...body,...arm(1),...arm(-1)]
}
export function signalAt(key,u,teacher){
 return typeof __MOTION_NOTE_ONLY__==='undefined'&&teacher?signalTeacher(key,u):poseAt('hover-'+key,u)
}
export function presentArm(hand,stroke,offset){
 const [a,b,c,r,blend,i,up,open,spread]=stroke.slice(offset,offset+9)
 const w=clamp(blend)
 return {angles:[a,b,c,r].map((v,k)=>v+hand[k]*(1-w)).concat([1.5+i,0,clamp(up)]),w,spread,open:clamp(open/100)}
}
export function shapeHands(frame,side,d,key,{w,spread,open}){
 const hand=frame.hands[side]
 if(key==='pulse'){
  // Face the viewer on release but keep the wrist below its limit.
  const q=handFrame(new Vector3(.02*d,1,.59),new Vector3(0,-.59,1))
  hand.q=new Quaternion().fromArray(hand.q).slerp(q,open).toArray()
 }else if(key===side||key==='both'){
  const q=handFrame(new Vector3(d*(.99*open-.09),1,.13),new Vector3(.14*d,0,1))
  hand.q=new Quaternion().fromArray(hand.q).slerp(q,.77*w).toArray()
 }
 for(const digit of ['index','middle','ring','little']){
  frame.fingers[side][digit].curl*=1-.7*w
  frame.fingers[side][digit].spread+=spread
 }
 frame.fingers[side].thumb.curl*=1-w
}

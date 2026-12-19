// Independent upper-body layer for levitation. The hand and the raised
// knee are different controls. Fit these residuals without baking in
// turn count, hover height or takeoff/landing timing.
import {Quaternion,Vector3} from 'three'
import {handFrame} from './hand.mjs'
import {poseAt} from './air-poses.mjs'
export const signals={right:'右手を振る',left:'左手を振る',both:'両手を振る',pulse:'両手で放つ',flail:'慌てる',
 shieldLeft:'左手で防御',shieldRight:'右手で防御',flap:'羽ばたく'}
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
 if(key==='flap')return flapPose(u)
 if(key==='shieldLeft'||key==='shieldRight')return guardPose(u,key==='shieldLeft'?1:-1)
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
// The leading palm is high and the other one protects the ribs. As
// the imagined contact arrives the elbows give way, hold, then extend
// again. This offset is tied to phase, independent of knee and spin.
function guardPose(u,lead){
 const w=pulse(u,.018,.235,.755,.982)
 const set=smooth(u,.145,.347)
 const give=pulse(u,.407,.541,.573,.713)
 const again=pulse(u,.605,.725,.754,.919)
 const support=pulse(u,.235,.376,.727,.916)
 const trunk=[lead*(-2.5*set+3*give),6*set-13*give-2.5*again,lead*(-3*set+6*give)]
 const head=[lead*(4*give-3*set),-4*set+14*give,lead*(-3*set+5*give)]
 const hand=d=>{
  const high=d===lead
  const brace=high?set:smooth(u,.174,.381)
  const impact=high?give:pulse(u,.424,.565,.591,.726)
  const [angle,plane,flex,roll,inward,up]=high?
   [68+20*brace-9*impact,13+4*brace+6*impact,91-26*brace+25*impact+6*again,-14,.57,.72+.18*impact]:
   [27+12*brace-10*impact,43+9*brace-26*impact,102-26*brace+30*impact+5*again,-17,.46,.58+.07*impact]
  const open=(high?82:80)*(.25+.75*brace)
  const spread=9+4*support
  return [angle,plane,flex,roll,1,inward-1.5,up,open,spread]
 }
 return [...trunk,...head,...hand(1),...hand(-1)].map(x=>x*w)
}
// Two broad downstrokes, with the elbows arriving slightly ahead of
// the wrists. Fold on the recovery and spread fully on each push.
function flapPose(u){
 const w=pulse(u,.013,.169,.831,.987)
 const phase=2*pi*(u-.296)/.345
 const beat=Math.cos(phase),lag=Math.sin(phase)
 const fold=(1-lag)*.5
 const body=[1.7*lag,22-20*beat+5*lag,2*beat,-2*lag,9-9*beat+4*lag,0]
 const arm=d=>{
  const lift=Math.cos(phase-.032*d)
  return [83+41*lift-9*lag+12*fold**3,-20-24*lift+6*lag+10*fold**3,31+25*fold+23*fold**3,-11+6*lag,1,-.7,-.69+1.35*lag+.85*lift-.78*fold**3,43+22*lag-15*lift,11+4*lag]
 }
 return [...body,...arm(1),...arm(-1)].map(x=>x*w)
}
export function signalAt(key,u,teacher){
 return typeof __MOTION_NOTE_ONLY__==='undefined'&&teacher?signalTeacher(key,u):poseAt('hover-'+key,u)
}
export function presentArm(hand,stroke,offset,key){
 const [a,b,c,r,blend,i,up,open,spread]=stroke.slice(offset,offset+9)
 const w=clamp(blend)
 return {angles:[a,b,c,r].map((v,k)=>v+hand[k]*(1-w)).concat([1.5+i,0,key==='flap'?up:clamp(up)]),w,spread,open:clamp(open/100)}
}
export function shapeHands(frame,side,d,key,{w,spread,open}){
 const hand=frame.hands[side]
 if(key==='flap'){
  const q=handFrame(new Vector3(d,.04,.14),new Vector3(d*.04,-1,.02))
  hand.q=new Quaternion().fromArray(hand.q).slerp(q,open).toArray()
 }else if(key==='shieldLeft'||key==='shieldRight'){
  const q=handFrame(new Vector3(d*.1,1,.18),new Vector3(d*.017,-.18,1))
  hand.q=new Quaternion().fromArray(hand.q).slerp(q,open).toArray()
 }else if(key==='pulse'){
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

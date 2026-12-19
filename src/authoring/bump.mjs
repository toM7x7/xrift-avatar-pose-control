import {bumpTeacher} from './bump-teacher.mjs'
import {bumpAt} from './bump-poses.mjs'

export const overheadMoves=['boost','levitate','airspin']
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))

// World height is separate from the pose. On the second impulse the
// head meets the obstacle with upward velocity, followed by a short drop.
// Preserve the vertical speed at the ends used by the ground solver.
export function impactArc(id,u,seg){
 const {rise:h}=seg
 const hit=(seg.hit-seg.start)/seg.duration
 if(id==='levitate'){
  // With the legs folding, a low hover can put the head higher
  // *before* contact. Add a final, short ascent in body metres and
  // arrest it at the obstacle, independent of the hover duration.
  const pop=seg.duck?0:.063
  if(u<hit){
   const t=u/hit
   const climb=smooth(t/.42)
   const coast=smooth((t-.28)/.13)*(1-smooth((t-.66)/.16))
   return h*(.79*climb+.04*coast*Math.cos(4*Math.PI*t)+.21*clamp((t-.8)/.2)**2)+pop*clamp(1+(u-hit)*seg.duration/.176)**2
  }
  const t=(u-hit)/(1-hit)
  return h*(1-.26*smooth(t/.28)-.74*smooth((t-.13)/.87))+pop*(1-smooth(t/.348))
 }
 if(id==='boost'&&u>.425&&!seg.duck){
  if(u<hit){
   const t=(u-.425)/(hit-.425)
   return h*(.26+.74*(.74*smooth(t)+.26*t*t))
  }
  const t=(u-hit)/(1-hit)
  return h*(1-.13*smooth(t/.32)-.87*t**(2*(1-hit)/(.305*.87)))
 }
}

// Make the gesture before the tap play for its whole original duration.
// A spinning jump retains its ballistic time and rotation parameters.
export function bumpTiming(seg,id,scale,gestureDuration,impact){
 if(impact==='avoid')seg.duck=true
 seg.hit=id==='levitate'?Math.round(60*(seg.end-.605*scale))/60:
  seg.start+seg.duration*(id==='boost'?(seg.duck?.695:.636):.5)
 seg.prepare=id==='boost'?seg.start+.406*seg.duration:
  id==='airspin'?seg.start+.066*seg.duration:seg.hit-.3*scale
 if(seg.duck)seg.prepare=Math.max(seg.start,seg.hit-.34*scale)
 if(gestureDuration)seg.gestureDuration=gestureDuration
}
export function jumpBump({row,length,beats,power,teacher},impact){
 const scale=length/(.8+1.18*beats)
 const hit=length-.99*scale
 const duration=Math.sqrt(8*.19*power/9.81)
 const segment={hit,prepare:hit-.32*scale,start:hit-duration/2,end:hit+duration/2,duration}
 return {length,row,teacher,air:{impact,segments:[segment]}}
}
export function bumpPhase(step,time){
 const {air,length}=step
 if(!air.impact)return
 const [{prepare,hit,end:landing}]=air.segments
 // A short jump can touch down before the hand reaches the hair.
 // The recoil follows the contact clock. Feet still follow the leap.
 const end=Math.max(landing,hit+.337)
 if(time<=prepare||time>=length)return
 if(time<hit)return .28*(time-prepare)/(hit-prepare)
 if(time<end)return .28+.32*(time-hit)/(end-hit)
 return .60+.40*(time-end)/(length-end)
}
export function impactLayer(step,time){
 const u=bumpPhase(step,time)
 if(!u)return
 const [id]=step.row
 const key=step.air.impact==='avoid'?'duck-'+id:id
 const sample=t=>typeof __MOTION_NOTE_ONLY__==='undefined'&&step.teacher?bumpTeacher(key,t):bumpAt(key,t)
 const v=sample(u)
 // The linked scenes retain individual amplitude controls. Neither
 // changes the time of contact, leg trajectories or arm handedness.
 if(step.style){
  const recoil=v[22]*step.style.recoil
  const bow=smooth((u-.52)/.15)*(1-smooth((u-.74)/.2))*step.style.depth
  v[2]+=4*recoil+7*bow
  v[5]+=6*recoil+6*bow
  v[20]+=3*recoil
 }
 const sign=step.air.impact==='left'?1:-1
 const trunkWeight=clamp(v[0]),w=clamp(v[7])
 const body=(angles,i)=>[sign*v[i],v[i+1],sign*v[i+2]].map((x,j)=>x+(1-trunkWeight)*angles[j])
 const air=step.air.segments[0]
 const inside=time<air.end
 const legTime=.28+.32*(time-air.hit)/(air.end-air.hit)
 const leg=inside&&time>air.hit&&air.end-air.hit<.337&&id!=='jump'?sample(legTime):v
 return (a,d)=>{
  const lead=d===sign
  const j=lead?8:14
  const hand=[...a.hand,1.5,0,0].slice(0,7).map(x=>x*(1-w))
  for(const [k,index] of [0,1,2,3,4,6].entries())hand[index]+=v[j+k]
  const foot=a.foot?.slice()
  if(inside&&foot){
   const k=d===step.air.side
   foot[2]+=Math.max(0,leg[23])+(k?leg[25]:0)
   foot[1]+=leg[24]
  }
  const gesture=a.gesture?{...a.gesture,w:a.gesture.w*(1-w),open:a.gesture.open*(1-w),spread:a.gesture.spread*(1-w)}:null
  return {...a,trunk:body(a.trunk,1),head:body(a.head,4),foot,hand,gesture,
   impact:{w,shrug:v[20],spread:v[21],open:clamp(v[22])}}
 }
}
export function releaseGrip(frame,side,gesture){
 const {w,spread,open}=gesture
 for(const key of ['index','middle','ring','little']){
  frame.fingers[side][key].curl*=1-.84*w-.16*open
  frame.fingers[side][key].spread+=spread
 }
 frame.fingers[side].thumb.curl*=1-.95*w
}

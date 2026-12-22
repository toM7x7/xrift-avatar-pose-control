// An aerial event owns all four limbs. The performer changes shape in a
// non-rotating frame. The solver then places the whole body on its flight path.
import {courtPose,guideBall} from './court.mjs'
import {impactArc,bumpTiming,impactLayer,releaseGrip} from './bump.mjs'
import {isJet,jetDuration,jetPeak,jetPose} from './jet.mjs'
import {onStage,isHover,isSkyBeat,skyStart,clapMarks} from './sky-basis.mjs'
import {skyPose,clapInAir} from './sky.mjs'
import {arm} from './item-motion.mjs'
import {poseAt} from './air-poses.mjs'
import {presentArm,signalAt,shapeHands} from './hover-signal.mjs'

export const aerialNames={
 skybeat:'ジャンプ拍手',floatbeat:'浮遊拍手',spinkick:'空中回し蹴り',
 tuck:'抱え込みジャンプ',airspin:'空中スピン',flip:'宙返り',levitate:'浮遊',
 glide:'水平飛行',airdash:'空中ダッシュ',airswim:'無重力の平泳ぎ',boost:'二段ジャンプ',star:'大の字ジャンプ',rebound:'弾んで跳ねる',airkick:'空中キック'
}
export const aerialMoves=Object.keys(aerialNames)
const clamp=u=>Math.max(0,Math.min(1,u))
function ease(x){const u=clamp(x);return u*u*(3-2*u)}
const ramp=(u,a,b)=>ease((u-a)/(b-a))
const windowAt=(u,a,b,c,d)=>ramp(u,a,b)-ramp(u,c,d)
const mix=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u)
const clock=t=>Math.round(t*60)/60
const gravity=9.81
const select=(key,triple)=>triple[key==='soft'?0:key==='strong'?2:1]
const height={
 skybeat:[.36,.48,.64],floatbeat:[.25,.39,.56],spinkick:[.62,.76,.92],
 tuck:[.22,.33,.45],airspin:[.28,.39,.51],double:[.59,.69,.81],flip:[.43,.54,.67],
 levitate:[.16,.32,.51],glide:[.37,.58,.84],airdash:[.335,.48,.67],airswim:[.35,.51,.68],boost:[.48,.69,.91],star:[.21,.32,.45],rebound:[.17,.27,.38],airkick:[.54,.66,.8]
}
// The photo marker follows the visible gesture. Preserve the physical
// apex on each segment, even when the hands peak at a different time.
const signalPhase={right:.248,left:.248,both:.248,pulse:.526,flail:.37,shieldLeft:.38,shieldRight:.38,flap:.295}
export function aerialTiming(id,{size,rate,beats,turns,flip,landing,hand,look,hold,spin,signal,recoil,impact,meet}){
 if(!aerialMoves.includes(id))return
 const scale=rate==='slow'?1.23:rate==='fast'?.88:1
 const claps=isSkyBeat(id)?Number(beats??1):0
 const float=isHover(id),double=id==='airspin'&&turns==='2'
 const power=select(size,[.76,1,1.13])
 const h=select(size,height[double?'double':id])+(id==='skybeat'?.155*(claps-1):0)
 const strokes=id==='airswim'?Number(beats??1):1
 const count=id==='rebound'?Number(beats??3):1
 const segments=[]
 let t=clock((float?.64:id==='star'?.54:.68)*scale)
 for(let i=0;i<count;i++){
  const speed=power*(.77**i),apex=h*(.52**i)
  const ballistic=['skybeat','spinkick','tuck','airspin','flip','airkick'].includes(id)
  const baseDuration=clock(ballistic?Math.sqrt(8*apex/gravity):isJet(id)?jetDuration(id,strokes,recoil)*scale:
    id==='floatbeat'?(2.38+.26*claps)*scale:float?(hold==='long'?4.4:hold==='short'?1.8:2.9)*scale:
    (id==='boost'?1.23:id==='star'?.91:.585*.84**i)*Math.sqrt(power)*scale)
  const duration=float&&impact&&signal?clock(baseDuration+.97*scale):baseDuration
  const rise=ballistic?gravity*duration*duration/8:apex
  const peak=t+duration*(isJet(id)?jetPeak(id,strokes,recoil):id==='boost'?.695:id==='star'?.4375:.5)
  const next=clock(t+duration)
  segments.push({start:t,end:next,duration,rise,peak,speed})
  if(impact)bumpTiming(segments.at(-1),id,scale,float&&signal?baseDuration:undefined,impact)
  t=clock(next+.335*scale)
 }
 const length=clock(segments.at(-1).end+(landing==='soft'?.97:.76)*scale)
 const first=segments[0]
 const moment=claps?first.start+first.duration*clapMarks(id,claps)[0]:id==='spinkick'?first.start+first.duration*.625:impact?first.hit:float&&signal?first.start+first.duration*signalPhase[signal]:first.peak
 return {length,peak:moment/length,air:{segments,scale,landing,...(claps?{claps,meet:meet??(float?'chest':'above')}:{}),...(isJet(id)?{strokes,recoil}:{}),...(impact?{impact}:{}),
  direction:(float?spin?.startsWith('left'):look==='left')?1:-1,
  ...(float&&signal?{signal}:{}),...((float||id==='glide')&&spin?{spin}:{}),turns:float&&spin?Number(spin.at(-1)):Number(turns??1),flip:flip==='back'?-1:1,side:hand==='left'?1:-1}}
}

// Accelerate while gathering in the limbs. For two turns keep a longer
// interval at angular speed, and finish braking before contact.
function orbit(u,r){
 const a=1/(1-r)
 if(u<r)return a*u*u/(2*r)
 if(u>1-r)return 1-a*(1-u)**2/(2*r)
 return (u-r/2)*a
}
// The centre of mass approaches launch / contact velocity before toe-off.
// Let the knee finish extending just after the boot leaves the floor.
function velocity(id,seg,enter){
 const k=seg.rise/seg.duration
 if(isHover(id)||isJet(id))return 0
 if(id==='star')return 2*k/(enter?.36:.346)
 if(id==='boost')return 2*k*(enter?.53/.255:1/.305)
 return 4*k
}
const extensionSpeed=(id,seg,enter)=>Math.min(2.36,velocity(id,seg,enter)/.835)
function path(id,u,seg){
 const enter=u<.5,t=seg.duration*Math.min(u,1-u)
 const dv=velocity(id,seg,enter)-extensionSpeed(id,seg,enter)*.835
 const rise=seg.hit?impactArc(id,u,seg):undefined
 return (rise??arc(id,u,seg))-dv*t*Math.max(0,1-t/.069)**2
}
function arc(id,u,seg){
 const {rise:h}=seg
 if(isHover(id)){
  const coast=windowAt(u,.25,.4,.60,.75)
  return h*(windowAt(u,0,.315,.685,1)+.065*coast*Math.cos((u-.5)*Math.PI*8))
 }
 if(id==='boost'){
  // Leave the floor once. A brief dip before the second impulse separates
  // the two apices even when the picture is viewed in silhouette.
  if(u<.255)return .53*h*(1-(1-u/.255)**2)
  if(u<.425)return h*(.53-.27*ramp(u,.255,.425))
  if(u<.695)return h*(.26+.74*ramp(u,.425,.695))
  return h*(1-((u-.695)/.305)**2)
 }
 if(id==='star')return h*(1-Math.max(0,1-u/.36,(u-.654)/.346)**2)
 return 4*h*u*(1-u)
}

const rest=[16,8,23,0]
function launch(id){
 if(onStage(id))return skyStart(id)
 if(isJet(id))return [52,38,34,0]
 if(id==='levitate')return [30,15,25,0]
 if(id==='airspin')return [66,12,28,0]
 if(id==='flip')return [95,59,34,0]
 return [58,45,34,0]
}
// Local shoulder angle, travel plane, elbow flexion and forearm roll.
// Lateral ankle distance, forward reach, clearance, foot yaw and heel.
function shape(id,d,u,seg,air,index){
 const s=seg.speed,k=windowAt(u,0,.45,.55,1)
 const fore=d===air.side
 let trunk=[0,0,0],head=[0,0,0],hand=launch(id),foot=[.15,0,0,12,4.3]
 const pose=(a,b,c,e,w=k)=>{
  trunk=mix(trunk,a,w); head=mix(head,b,w)
  hand=mix(hand,c,w); foot=mix(foot,e,w)
 }
 if(id==='airspin'){
  pose([0,2,0],[0,-3,0],[35,32,78,0],[.07,0,.048,4,22],windowAt(u,0,.335,.665,1))
 }else if(id==='tuck'||id==='flip'){
  const flip=id==='flip'
  pose([0,flip?48:46,0],[0,flip?52:40,0],[62,19,60,5],[.147,.24,.56+.024*(s-1),10,42])
 }else if(id==='levitate'){
  const w=windowAt(u,.025,.34,.66,.975)
  const roll=Math.sin(u*4*Math.PI)
  pose([4*air.side,5+4*roll,air.side*4],[6*air.side,-7+5*roll,0],
   [51+6*d*roll,14+d*5,22,-8],fore?[.177,.121,.175,11,26]:[.154,-.054,.033,11,16],w)
 }else if(id==='boost'){
  pose([0,19,0],[0,1,0],fore?[42,0,46,0]:[53,45,67,0],
   fore?[.154,.126,.207,12,22]:[.154,-.085,.139,12,28],windowAt(u,0,.2,.2,.414))
  pose([0,30,0],[0,9,0],[40,-5,57,0],[.17,.092,.264,12,25],windowAt(u,.2,.414,.414,.638))
  pose([air.side*8,-7,air.side*6],[air.side*8,-21,0],fore?[160,30,12,-26]:[55,10,72,14],
   fore?[.157,-.092,.051,9,21]:[.168,.138,.237,12,22],windowAt(u,.414,.638,.738,1))
 }else if(id==='airkick'){
  // The lifted thigh leads the extension. Draw the foot back under
  // the knee before extending both legs to take the landing.
  const fold=windowAt(u,0,.343,.744,1)
  const snap=windowAt(u,.31,.526,.55,.749)
  const w=windowAt(u,0,.195,.825,1)
  const open=windowAt(u,0,.467,.59,1)
  const pitch=fore?99*fold+14*snap:14*open
  const flex=fore?110*fold-93*snap:109*open
  const curl=fore?13*fold-6*snap:15*open
  pose([air.side*13,-17,air.side*4],[0,-1,0],fore?[101,-35,37,-14]:[121,10,23,10],foot,open)
  // In flight only, carry the angle targets instead of sole offsets.
  // Use radians for the two large angles, degrees for yaw and instep.
  foot=[w,pitch*Math.PI/180,flex*Math.PI/180,12+(fore?5:-20)*fold,curl]
 }else if(id==='star'){
  pose([0,-6,0],[0,-9,3],[136,9,14,5],[.507,.146,.185,39,10],windowAt(u,0,.34,.54,.758))
  pose([8,7,9],[0,8,17],[80+d*14,16,64,9],
   d<0?[.202,.13,.216,16,23]:[.185,-.102,.115,10,26],windowAt(u,.54,.758,.758,1))
 }else{
  const n=.76**index
  pose([0,(index%2?13:-6)*n,0],[0,-11*n,7*(index%2?1:-1)],
   index%2?[76,6,22,2]:[25,11,25,1],[.146,index%2?.07:-.19*n,.205*n,12,11+27*n])
 }
 return {trunk,head,hand,foot}
}

// Sample both sides before IK. These channels are compact enough to learn
// on CPU. Gravity, landing constraints and rotation stay with the solver.
export function referenceChannels(step,index,u){
 const [id]=step.row,{air}=step,seg=air.segments[index]
 const left=shape(id,1,u,seg,air,index),right=shape(id,-1,u,seg,air,index)
 return [...left.trunk,...left.head,...left.hand,...left.foot,...right.hand,...right.foot]
}

function localPose(step,index,u){
 const [id]=step.row,{air}=step
 const key=id+(id==='rebound'?index:air.side===1&&(id==='boost'||id==='levitate'||id==='airkick')?'Left':'')
 const segment=air.segments[index]
 const gu=segment.gestureDuration?clamp(u*segment.duration/segment.gestureDuration):u
 const teacher=typeof __MOTION_NOTE_ONLY__==='undefined'&&step.teacher&&!air.impact
 const q=teacher?referenceChannels(step,index,u):poseAt(key,gu)
 const legs=gu===u?q:poseAt(key,u)
 const layer=air.signal&&signalAt(air.signal,gu,teacher)
 const trunk=q.slice(0,3),head=q.slice(3,6)
 if(layer)for(let i=0;i<3;i++){trunk[i]+=layer[i];head[i]+=layer[i+3]}
 return d=>{
  const offset=d===1?6:15
  const foot=legs.slice(offset+4,offset+9)
  if(!step.teacher&&(id==='tuck'||id==='flip'))foot[2]+=.024*(air.segments[index].speed-1)*windowAt(u,0,.45,.55,1)
  const hand=q.slice(offset,offset+4)
  const gesture=layer&&presentArm(hand,layer,offset,air.signal)
  return {trunk,head,hand:gesture?.angles??hand,foot,gesture}
 }
}

// Contact intervals include the countermovement, push-off, impact absorption
// and recovery. A rebound compresses once between consecutive launches.
function ground(id,t,prev,next,air){
 const leading=!prev,between=!!prev&&!!next,land=!next
 const {landing,scale,direction}=air
 const seg=prev??next, s=seg.speed
 const near=leading?seg.start-t:t-seg.end
 const total=between?next.start-prev.end:leading?seg.start:clock((landing==='soft'?.97:.76)*scale)
 const push=between?total*.5:(isHover(id)?.29:.217)*scale*(land&&landing==='soft'?1.25:1)
 const q=between?Math.min(near,total-near):near
 const out=between?1:1-ramp(q,push,total)
 const x=clamp(q/push)
 const bend=out*ease(x)
 const float=isHover(id),spin=id==='airspin'||id==='spinkick'
 const extra=land&&landing==='soft'?.985:1
 const depth=(float?.062:between?.135:land?.189:.193)*s*extra
 const a=extensionSpeed(id,between&&near>=push?next:seg,leading||between&&near>=push)*push/depth
 const squat=out*(a>2?1-(1-x)**a:x*(a+x*(3-2*a+(a-2)*x)))
 const bow=(float?12:land?33:43)*s*bend
 const wind=spin&&leading?direction*bend:0
 const wobble=id==='star'&&land&&!air.balance?ramp(near,.05,.25)*(1-ramp(near,.25,total)):0
 const swing=spin?[74,8,52,0]:float?[31,21,28,-6]:id==='skybeat'&&leading?[46,-66,18,0]:leading?[34,-34,22,0]:
  id==='star'?[65,6,51,5]:[76,58,40,0]
 const swingWeight=1-ramp(q,0,push*(between?1:1.25))
 const pose=mix(mix(rest,swing,out),launch(id),swingWeight)
 return {
  pelvis:[wobble*.025,-.042+.013*out-depth*squat,-.022+.02*out-(float?.042:.094)*bend],
  hip:[0,.52*bow,0],trunk:[-25*wind,bow,-7*wobble],
  head:[-8*wind,.35*bow,12*wobble],hand:pose,foot:[.15,0,0,12,4.3*(1-ramp(q,0,push*.62))]
 }
}


// Retain the shock absorber through the first ground compression.
// Start the sitting reaction there, without returning to standing.
export function seatedLanding(step){
 if(!step.air||step.air.impact||step.strings||step.strides||step.pulse)return
 const {air,row:[id],length,peak}=step
 const last=air.segments.at(-1)
 const stretch=air.landing==='soft'?1.25:1
 const at=clock(last.end+(isHover(id)?.29:.217)*air.scale*stretch)
 const pose=ground(id,at,last,undefined,air)
 if(!air.court)return {at,peak:length*peak/at,pose}
 // After a shot the arms follow the ball, not the ordinary landing.
 const ball={air,length,at}
 return {at,peak:length*peak/at,pose:courtPose(ball,at,null,0,pose)(1),ball}
}

// Keep one resolved take-off frame per body and score. This works even
// when the first requested sample is halfway through a flip (random seek).
const takeoffs=new WeakMap()
const arrivals=new WeakMap()
export function sampleAerial(frame,info,step,time,controls){
 const {air,row:[id]}=step
 const {segments}=air
 // Rescaling time after adding another scene may shift the take-off
 // or touchdown key by a few ulps. Sample the same side of each seam.
 if(air.court||isJet(id)||onStage(id)){
  const {start,end}=segments[0]
  if(Math.abs(time-start)<1e-10)time=start
  if(Math.abs(time-end)<1e-10)time=end
 }
 const index=segments.findIndex(s=>time>=s.start&&time<=s.end)
 const seg=segments[index]
 const u=seg?clamp((time-seg.start)/seg.duration):0
 const next=segments.find(s=>s.start>time)
 const prev=segments.findLast(s=>s.end<time)
 let stretch=0
 if(seg&&u>1e-8&&u<1-1e-8){
  let cache=takeoffs.get(info)
  if(!cache)takeoffs.set(info,cache=new Map())
  const key=air.court?seg:id
  if(!cache.has(key))cache.set(key,sampleAerial(structuredClone(frame),info,step,seg.start))
  // A hovering turn accelerates as the body rises. Its duration is
  // controlled by the hang time, independent of the knee being lifted.
  const rotating=id==='airspin'||id==='spinkick'||(isHover(id)||air.court)&&air.spin
  // Finish the spin before releasing at a stationary target. At the
  // same fraction of the jump a slow full-flight turn would face away.
  const turnPhase=id==='dunk'?Math.min(1,u/.536):id==='comet'?Math.min(1,u/.609):id==='spinkick'?u+.07*Math.sin(u*Math.PI)**2:u
  const yaw=rotating?360*air.direction*air.turns*orbit(turnPhase,id==='dunk'?.18:air.turns===1?.31:.22):0
  const pitch=id==='flip'?360*air.flip*orbit(u,.33):0
  const tau=.032
  const dt=Math.min(tau,Math.min(u,1-u)*seg.duration)
  // Resolve exact midpoints identically even if reducing absolute time
  // modulo a longer loop introduced a sub-picosecond rounding error.
  stretch=extensionSpeed(id,seg,u<.5-1e-10)*dt*(1-dt/(2*tau))
  const flight={rise:path(id,u,seg),yaw,pitch,launch:cache.get(key)}
  // A raised arm shifts the centre of mass relative to the soles.
  // Measure both contact keys for each body. A shared take-off key
  // cannot describe an asymmetrical touchdown after a surprise.
  if(air.impact&&id==='levitate'){
   // A powered descent can actively line up the toe contacts, including
   // through the last frames of a hovering turn.
   flight.align=ramp(time,seg.end-.242*air.scale,seg.end-.088*air.scale)
  }else if(air.court||air.impact&&time>seg.hit){
   let keys=arrivals.get(info)
   if(!keys)arrivals.set(info,keys=new WeakMap())
   if(!keys.has(seg))keys.set(seg,sampleAerial(structuredClone(frame),info,step,seg.end))
   flight.arrival=keys.get(seg)
   flight.toward=air.court?ease(u):ramp(time,seg.hit,seg.end)
  }
  frame.flight=flight
 }
 const jet=seg&&isJet(id)?jetPose(step,u):null
 if(jet&&frame.flight)Object.assign(frame.flight,jet.path)
 const local=air.court?courtPose(step,time,seg,u,seg?null:ground(id,time,prev,next,air)):jet?jet.sample:seg?onStage(id)?skyPose(step,u):localPose(step,index,u):null
 const impact=air.impact&&impactLayer(step,time)
 for(const [side,d] of [['left',1],['right',-1]]){
  const original=local?local(d):ground(id,time,prev,next,air)
  const a=impact?impact(original,d):original
  frame.pelvis={offset:a.pelvis??[0,-.029+stretch,-.002],rot:a.hip??[0,(id==='flip'||id==='tuck'?.43:.22)*a.trunk[1],0]}
  frame.torso.rot=a.trunk
  frame.head.rot=a.head
  const [x,z,lift,toeOut,heel]=a.foot
  const point=seg&&!isHover(id)&&!jet?windowAt(Math.min(u,1-u)*seg.duration,0,.042,.052,.14):0
  frame.feet[side]={pos:[d*x,z],lift,toeOut,heel:heel+6*point,pivot:0}
  if(seg&&id==='glide'){
   frame.feet[side]={pos:[d*.15,0],lift:0,toeOut,heel:4.3,swing:[x,z*Math.PI,lift*Math.PI,heel]}
  }else if(seg&&(id==='airkick'||id==='spinkick')){
   frame.feet[side]={pos:[d*.15,0],lift:0,toeOut,heel:4.3+6*point,pivot:0,swing:[x,z,lift,heel]}
  }
  if(controls&&!seg)controls[side]=a.hand
  if(a.extra){
   const [inward,open,up,shrug,grip]=a.extra
   arm(frame,info,side,d,...a.hand,inward,open,up,shrug)
   const openPalm=Math.max(0,-grip)
   for(const key of ['index','middle','ring','little']){
    frame.fingers[side][key].curl*=1-.94*openPalm
    frame.fingers[side][key].spread+=4*openPalm
    frame.fingers[side][key].curl+=Math.max(0,grip)*146
   }
   frame.fingers[side].thumb.curl*=1-.8*openPalm
   frame.fingers[side].thumb.curl+=Math.max(0,grip)*56
  }else if(a.impact)arm(frame,info,side,d,...a.hand,a.impact.shrug)
  else arm(frame,info,side,d,...a.hand)
  if(a.marks)guideBall(frame,info,side,d,a.marks,a.feedback)
  if(a.clap)clapInAir(frame,info,side,d,a.clap)
  if(a.gesture)shapeHands(frame,side,d,air.signal,a.gesture)
  if(seg&&(id==='tuck'||id==='flip')){
   const grip=windowAt(u,0,.45,.55,1)
   for(const key of ['index','middle','ring','little'])frame.fingers[side][key].curl+=grip*40
  }
  if(id==='boost'||id==='airspin'||id==='airkick'){
   const grip=seg?windowAt(u,0,.25,.75,1):0
   for(const key of ['index','middle','ring','little'])frame.fingers[side][key].curl+=grip*(id==='boost'?194:id==='airkick'?187:50)
   frame.fingers[side].thumb.curl+=grip*(id==='boost'?84:id==='airkick'?78:20)
  }
  if(a.impact)releaseGrip(frame,side,a.impact)
 }
 return frame
}

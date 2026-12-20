import tracks from './body-wrists.json' with {type:'json'}
import {impactLayer,releaseGrip} from './bump.mjs'
import {arm} from './item-motion.mjs'
import {makeLearned,sampleLearned} from './learned-master.mjs'
import {lerpFrame} from './clip.mjs'

const sides=[['left',1],['right',-1]]
const bow=/* @__PURE__ */ makeLearned({motion:'A61'})
export const floorMoves=['collapse','lie','dogeza','plop']
export const activeMoves=['stomp','jump','wild']
const clamp=x=>Math.max(0,Math.min(1,x))
function smooth(x){
 const a=clamp(x)
 return a*a*a*(10-15*a+6*a*a)
}
export function motionTiming(row,rate,beats){
 const scale=rate==='slow'?1.22:rate==='fast'?.85:1
 if(row.some(x=>floorMoves.includes(x)))return {length:Math.round((row.includes('collapse')?5:7)*scale*60)/60,peak:.5}
 if(row.some(x=>activeMoves.includes(x))){
  const stride=row.includes('jump')?1.18:1.06
  const length=Math.round((.8+stride*beats)*scale*60)/60
  return {length,peak:(.4*scale+(length-.8*scale)/beats*(row.includes('jump')?.5:.25))/length}
 }
 return {}
}
export function floorPose(f,info,step,u){
 const id=step.row[0],p=step.power
 const entry=step.fromKnees?.62+.38*smooth(u/.34):u/(id==='collapse'?.33:.44)
 const exit=step.toKnees?.62+.38*smooth((1-u)/.34):(1-u)/.43
 const v=clamp(Math.min(entry,exit))
 f.floorProgress=v
 if(id==='lie'){
  const sit=.54*smooth(v/.41)+.46*smooth((v-.365)/.22),back=smooth((v-.52)/.48)
  const h=.848-(.848-.098)*sit+.028*smooth(back/.65)-.028*smooth((sit-.78)/.22),hip=-4*sit-84*back
  const a=hip*Math.PI/180
  f.pelvis={rot:[0,hip,0],offset:[0,h+.06*Math.cos(a)-.95,-.022-.33*sit-.13*sit*sit-.18*back+.06*Math.sin(a)]}
  f.torso.rot=[0,44*Math.sin(Math.PI*sit)-90.85*back,0]
  f.head.rot=[0,(8*sit-95*back)*(1-smooth((back-.82)/.16))+f.torso.rot[1]*smooth((back-.82)/.16),0]
  f.legs.maxKnee=124.8
  f.knees.out*=1-sit
  for(const [s,d] of sides){
   const step=clamp(sit*2-(d===1?0:1))
   const place=step*step*(3-2*step)
   f.feet[s].toeOut=12*(1-place)
   f.feet[s].pos[0]=d*(.15-.06*place)
   f.feet[s].lift=.05*Math.sin(Math.PI*step)
   const brace=smooth((sit-.6)/.4)*(1-smooth(back/.55))
   arm(f,info,s,d,16+sit*57+back*14*p-32*brace,8+sit*8-back*23-55*brace,23+sit*8-back*24-10*brace,0)
  }
  return f
 }
 const kneel=smooth(v/.62),lower=smooth((v-.62)/.38)
 // Kneeling is shared. Bowing to the ground and losing strength have
 // different spine angles. A slump keeps the seat over the shins.
 const bowing=id!=='collapse'
 const phase=.02+(bowing?(.34+.05*p)*lower:0)
 let target=sampleLearned(bow,info,bow.idle.duration*phase)
 // In a wide-sleeved rest, guide each forearm down the outside of
 // its knee, keeping the palms 68 mm farther apart per side at floor level.
 if(info.strideRest&&bowing){
  const reach=1-smooth((lower-0.12)/(0.7-0.12))
  target.elbows={left:[1,-.5,-.25],right:[-1,-.5,-.25],weight:4}
  for(const [side,d] of sides){
   const wrist=target.hands[side].position
   wrist[0]+=d*(0.068+(0.085-0.068)*reach)
   wrist[2]+=0.03*reach
  }
 }
 if(!bowing){
  const rest=structuredClone(target)
  target.torso.rot=[0,12+27*p,7*p]
  target.head.rot=[-12*p,18+39*p,7*p]
  for(const [s,d] of sides)arm(target,info,s,d,40+14*p,30,37,0)
  target=lerpFrame(rest,target,lower)
 }

 const result=lerpFrame(f,target,kneel)
 const travel=clamp(kneel*1.15)
 result.feet=lerpFrame(f,target,travel).feet
 // Feet move outside the knees. Do not lean all the way to either
 // ankle while transferring from one toe to the other.
 const x=v/.62
 const transfer=(a,b)=>smooth((x-a)/(b-a))
 const side=-.081*transfer(0,.265)+.151*transfer(.265,.59)-.07*transfer(.59,.88)
 const reach=.025*transfer(.36,.67)*(1-transfer(.67,.94))
 result.pelvis.offset[0]=side
 result.pelvis.offset[2]=f.pelvis.offset[2]+(target.pelvis.offset[2]-f.pelvis.offset[2])*kneel+reach
 // Follow the shoulders straight into the slump. Keep the shared kneeling
 // pose only on an edge connecting to another kneeling scene.
 const freeArms=id==='collapse'&&!(u<.5?step.fromKnees:step.toKnees)
 // A stumble breaks the posture before both knees are down.
 // Reach with the arm on the first landing side, then let it drop.
 // The other forearm catches up late. Keep the joined kneel unchanged.
 const give=freeArms?transfer(.06,.68)*(1-smooth((v-.48)/.43)):0
 const nod=freeArms?transfer(.19,.81)*(1-smooth((v-.57)/.38)):0
 if(freeArms){
  const deep=.6+.5*p
  result.torso.rot[0]+=10*give
  result.torso.rot[1]+=15*give*deep
  result.torso.rot[2]-=9*give
  result.head.rot[0]+=8*give-11*nod
  result.head.rot[1]+=22*nod*deep
  result.head.rot[2]-=12*nod
 }
 result.knees.out=f.knees.out*(1-kneel)-12.26*smooth((kneel-.71)/.27)
 for(const [s,d] of sides){
  const foot=result.feet[s]
  foot.pivot=0
  const step=d===1?clamp(travel*2):clamp(travel*2-1)
  foot.toeOut-=16*Math.sin(Math.PI*step)
  foot.heel=68.7*smooth(step/.82)+(d===-1?10*smooth((travel-.29)/.24)*(1-smooth((step-.1)/.4)):0)
  foot.lift+=.01*Math.sin(Math.PI*step)+.003*Math.sin(Math.PI*foot.heel/68.7)
  if(freeArms){
   const reach=d>0?give:nod*.56
   const swing=d>0?nod:give
   // A deep torso turn carries the supporting shoulder away from the
   // extended wrist. Leave room in the elbow before the heel transfer.
   const bend=15*Math.max(0,p-.8)*reach
   arm(result,info,s,d,16+24*kneel+14*lower*p+26*reach,
    8+22*kneel+35*reach-15*swing,23+14*kneel-12*reach+7*swing+bend,-18*reach,1.5-.35*reach)
  }else if(kneel<1){
   const dest=result.hands[s]
   arm(result,info,s,d,16+14*kneel+4.5*Math.sin(Math.PI*kneel)**2,8+45*kneel,23+26*kneel,0)
   const copy=structuredClone(result)
   copy.hands[s]=dest
   result.hands[s]=lerpFrame(result,copy,smooth((kneel-.78)/.22)).hands[s]
  }
 }
 result.floorProgress=v
 result.legs.maxKnee=124.9
 return result
}
function gaitClock({length,beats,row}){
 const margin=.4*length/(.8+beats*(row.includes('jump')?1.18:1.06))
 return {margin,stride:(length-2*margin)/beats}
}
const jumpFlight=p=>Math.sqrt(8*.19*p/9.81)
export function touchdown(step){
 const {margin,stride}=gaitClock(step)
 return step.length-margin-(stride-jumpFlight(step.power))/2
}
export function jumpLanding(step){
 if(step.row.join('.')!=='jump'||step.bump)return
 const {margin,stride}=gaitClock(step)
 // The last compression is halfway from foot contact to the end of
 // this stride. The remaining recovery belongs to the following fall.
 const at=Math.round(60*(step.length-margin-(stride-jumpFlight(step.power))/4))/60
 return {at,peak:step.peak*step.length/at}
}
export function accent(f,info,step,u,controls){
 const {row,beats,power:p,length}=step
 const {margin,stride}=gaitClock(step)
 const x=clamp((u*length-margin)/(stride*beats))*beats
 const phase=x-Math.floor(x),a=x*2*Math.PI
 const weight=smooth(Math.min(u,1-u)*length/margin)
 const explicit=row.some(k=>['wave','cheer','open','scratch','reach'].includes(k))
 if(row.includes('jump')){
  const flight=jumpFlight(p)
  const dt=(phase-.5)*stride
  const lift=Math.max(0,.19*p-4.905*dt*dt)
  const near=Math.max(0,Math.abs(dt)-flight/2)/(stride/2-flight/2)
  const landing=step.landing?.endsWith('End')?(x>=beats-1?step.landing.slice(0,-3):null):step.landing
  const load=Math.sin(Math.PI*near)**2*(landing==='soft'&&dt>0?1.33:1)
  f.pelvis.offset[1]+=lift-.105*p*load
  f.torso.rot[1]+=11*p*load
  if(landing==='stumble'&&dt>0){
   const wobble=load
   f.pelvis.offset[0]+=.036*wobble
   f.torso.rot[2]-=9*wobble
   f.torso.rot[1]+=7*wobble
   f.head.rot[2]+=6*wobble
  }
  const hit=step.bump&&impactLayer(step.bump,u*length)
  const trunk=f.torso.rot,head=f.head.rot
  for(const [s,d] of sides){
   f.feet[s].lift=lift
   if(explicit)continue
   const swing=16+(!step.swing||step.swing==='both'||step.swing===s?58+84*p:0)*Math.sin(Math.PI*phase)**4
   if(controls)controls[s]=[swing,8,23,0]
   else if(!hit)arm(f,info,s,d,swing,8,23,0)
   else{
    const a=hit({trunk,head,hand:[swing,8,23,0]},d)
    f.torso.rot=a.trunk
    f.head.rot=a.head
    arm(f,info,s,d,...a.hand,a.impact.shrug)
    releaseGrip(f,s,a.impact)
   }
  }
 }else{
  const stomp=row.includes('stomp'),swing=Math.sin(a)
  f.pelvis.offset[0]+=weight*(stomp?.082:.114)*p*swing
  f.pelvis.offset[1]-=weight*p*(stomp?.064:.105)*Math.cos(a)**2
  f.torso.rot[0]+=weight*p*(stomp?10:19)*swing
  f.torso.rot[2]-=weight*p*(stomp?8:12)*swing
  for(const [s,d] of sides){
   f.feet[s].lift=(stomp?.165:.122)*p*Math.max(0,-d*swing)**2
   if(!explicit)arm(f,info,s,d,16+weight*p*(stomp?25-17*d*swing:83+54*d*swing),8+weight*(stomp?26:19),23+weight*p*(stomp?72+19*d*swing:42-19*d*swing),0)
  }
 }
}
// The fitted channels are wrist offsets in the reference body coordinate
// system. Keep IK, orientations, weight transfer and foot contacts authored.
export function fittedWrists(frame,step,u){
 const id=step.row[0]
 const track=tracks[id]
 if(!track||step.teacher||step.row.length!==1||step.fromKnees||step.toKnees||
    step.power!==.8||step.beats!==2||step.adjusted)return frame
 const c=track.coeff,n=c.length,x=clamp(u)*n,i=Math.floor(x),v=x-i
 const w=[(1-v)**3,4-6*v*v+3*v**3,1+3*v+3*v*v-3*v**3,v**3]
 const mix=smooth(Math.min(u,1-u)/.045)
 for(const [side,start] of [['left',0],['right',3]]){
  const pos=frame.hands[side].position
  for(let j=0;j<3;j++){
   const offset=w.reduce((acc,a,k)=>acc+a*c[(i+k+n-1)%n][start+j],0)/6e6
   pos[j]+=mix*(frame.pelvis.offset[j]+offset-pos[j])
  }
 }
 return frame
}

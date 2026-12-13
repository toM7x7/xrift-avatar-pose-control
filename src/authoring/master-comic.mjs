// Single takes with a locked support frame. Angular channels are degrees in
// world-facing body space; the head can lead the torso without additive yaw.
import {arm,makeExercise} from './item-motion.mjs'
import {resolveKey} from './clip.mjs'

const roles={
 R51:['フリーズ',2.2],
 R52:['二度見',1.6],
 A41:['右手の反乱',8],
 A51:['知らない人だった',7]
}
export function makeComic(id){
 if(!Object.hasOwn(roles,id))throw Error('Unknown comic take '+id)
 const [title,duration]=roles[id],clip=makeExercise({motion:'stretch'})
 delete clip.idle.exercise
 Object.assign(clip.idle,{masterComic:id,duration})
 return {...clip,id,title}
}
const smooth=x=>x<=0?0:x>=1?1:x*x*x*(10+x*(-15+6*x))
const rest=[16,8,23,0,0]
const mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u)
const wave=x=>[75+13*x,37,109+8*x,24,1]
const fling=x=>[72+13*x,28,105+6*x,24,1]
const brush=x=>[102+6*x,25-10*x,132-11*x,-56,1]

export function sampleComic(clip,info,t){
 const {duration,masterComic:id}=clip.idle
 const time=((t%duration)+duration)%duration,u=time/duration
 const ramp=(a,b)=>smooth((u-a)/(b-a))
 const hold=(a,b,c,d)=>ramp(a,b)-ramp(c,d)
 let right=rest,left=rest,shift=0,dip=0,turn=0,pitch=0,look=0,nod=0,tilt=0
 if(id==='R52'){
  // Look, dismiss, then check again. The shoulders miss the first glance.
  const first=hold(.01,.17,.19,.36),second=hold(.38,.57,.72,.96)
  const follow=hold(.44,.64,.75,1)
  turn=-27*follow
  look=-33*first-68*second
  shift=-.036*follow
  nod=4*first-8*second
  pitch=-5*follow
  tilt=-9*second
  dip=.05*follow
  left=mix(rest,[30,15,44,0,0],follow)
  right=mix(rest,[20,12,33,0,0],follow)
 }else if(id==='R51'){
  // Freeze *every* channel, including the fingers, on two distinct poses.
  const h=hold(0,.27,.73,1),change=ramp(.48,.6)
  right=mix(rest,wave(-.85+1.85*change),h)
  turn=h*(-7+6*change)
  tilt=h*(-7+14*change)
  shift=h*(-.033+.056*change)
  dip=h*(.021+.018*change)
 }else if(id==='A51'){
  // A quite confident greeting. The stranded hand becomes a hair pat.
  const greeting=hold(.01,.15,.77,.98),hide=hold(.42,.57,.71,.94)
  const swing=Math.sin(4*Math.PI*(u-.13)/.245)*hold(.10,.16,.32,.385)
  right=mix(mix(rest,wave(swing),greeting),brush(ramp(.56,.705)),hide)
  look=-18*hold(.01,.12,.35,.44)+21*hide
  nod=13*hide
  tilt=10*hide
  shift=-.046*greeting+.088*hide
  turn=look*.48
  pitch=8*hide
  dip=.033*hide
 }else if(id==='A41'){
  const seize=hold(.32,.44,.49,.60)
  const burst=(a,b)=>Math.sin(6*Math.PI*(u-a)/(b-a))*hold(a,a+.035,b-.035,b)
  const r=hold(.01,.12,.33,.49),l=hold(.48,.61,.86,.995)
  const push=ramp(.435,.49)
  right=mix(mix(rest,fling(burst(.1,.34)),r),[65-11*push,66,69,0,.1],seize)
  left=mix(mix(rest,fling(burst(.59,.84)),l),[66-11*push,93,67,32,.1],seize)
  look=-46*hold(.08,.19,.32,.45)+45*hold(.60,.70,.85,.98)
  nod=33*seize
  tilt=look*.23
  shift=.04*(r-l)
  turn=look*.14
  dip=.064*seize
  pitch=12*seize
 }else throw Error('Unknown comic take '+id)
 const frame=resolveKey(clip.keys.base,info)
 frame.pelvis={offset:[shift,-.042-dip,-.022-dip*.43],rot:[turn*.28,pitch*.24,0]}
 frame.torso.rot=[turn,pitch,0]
 frame.head.rot=[look,nod,tilt]
 for(const [side,d,[angle,plane,flex,roll,up]] of [['left',1,left],['right',-1,right]]){
  arm(frame,info,side,d,angle,plane,flex,roll,1.5,0,up)
 }
 return {...frame,weight:1,phase:'idle',layers:{time,breath:0,sway:.5}}
}

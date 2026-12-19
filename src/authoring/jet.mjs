import {jetBasis} from './jet-basis.mjs'
import {jetTeacher} from './jet-teacher.mjs'
import {jetAt} from './jet-poses.mjs'

export const jetMoves=['airdash','glide','airswim']
export const isJet=id=>jetMoves.includes(id)
const release=recoil=>recoil==='shrug'?1.58:1.25
const swimTime=(n,recoil)=>.51+n*1.44+release(recoil)
export const jetDuration=(id,n,recoil)=>id==='airdash'?1.64:id==='glide'?3.21:swimTime(n,recoil)
export const jetPeak=(id,n,recoil)=>id==='airdash'?.382:id==='glide'?.49:(.51+1.44*.452)/swimTime(n,recoil)
const clamp=u=>Math.max(0,Math.min(1,u))
const ramp=(u,a,b)=>{
 const x=clamp((u-a)/(b-a))
 return x*x*x*(10+x*(-15+6*x))
}
export function jetPhase(id,{strokes,recoil},u){
 // Wait for toe clearance. Complete the body rotation before landing.
 if(id==='glide')return ['glide',clamp((u-.047)/.907)]
 if(id==='airdash')return ['dash',clamp((u-.055)/.905)]
 const time=u*swimTime(strokes,recoil)-.51
 if(time<0)return ['in',clamp(1+time/.51)]
 if(time<1.44*strokes)return ['stroke',(time/1.44)%1]
 return [recoil==='shrug'?'shrug':'drift',clamp((time-1.44*strokes)/release(recoil))]
}
export function jetPath(id,u,air,p){
 const dash=id==='airdash'
 const d=dash?air.direction:1
 const h=air.segments[0].rise
 if(id==='glide'){
  const roll=air.spin?(air.spin==='left1'?-360:360)*ramp(u,.32,.646):0
  const rise=h*(ramp(u,0,.266)-ramp(u,.764,1))
  return {rise,roll,yaw:0,pitch:p[7],bank:air.side*p[8]}
 }
 const drift=dash? .565*(ramp(u,.065,.619)-ramp(u,.605,.985))-.05*(ramp(u,.065,.165)-ramp(u,.165,.269)):0
 const rise=dash?(ramp(u,0,.397)-ramp(u,.585,1)):
   (ramp(u,0,.28)-ramp(u,.76,1))*(1-.083*Math.sin(2*Math.PI*u*(air.strokes+1))**2)
 return {side:d*drift*air.segments[0].speed,rise:h*rise,yaw:d*p[6],pitch:p[7],bank:d*p[8]}
}
export function jetPose(step,u){
 const id=step.row[0],{air}=step
 const [key,t]=jetPhase(id,air,u)
 const base=jetBasis(key,t)
 let p=base
 if(key!=='in'){
  const delta=typeof __MOTION_NOTE_ONLY__==='undefined'&&step.teacher?jetTeacher(key,t):jetAt(key,t)
  p=base.map((x,i)=>x+delta[i])
 }
 const d=id==='glide'?air.side:id==='airdash'?air.direction:1
 const trunk=[d*p[0],p[1],d*p[2]],head=[d*p[3],p[4],d*p[5]]
 const sample=dir=>{
  const offset=d===dir?9:23
  const limb=p.slice(offset,offset+14)
  return {trunk,head,hand:limb.slice(0,4),foot:limb.slice(4,9),extra:limb.slice(9)}
 }
 return {sample,path:jetPath(id,u,air,p)}
}

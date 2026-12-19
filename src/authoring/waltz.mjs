// Two bars in the dancer's own coordinates. One avatar leads on the
// left foot. A partner facing them starts on the right, moving backward.
// The extra gathering steps let the phrase enter and leave the common
// neutral stance without dragging either foot along the floor.
import {Quaternion,Vector3} from 'three'
import {waltzAt} from './waltz-poses.mjs'
import {waltzTeacher} from './waltz-teacher.mjs'
import {handFrame} from './hand.mjs'
import {arm} from './item-motion.mjs'

const clamp=x=>Math.max(0,Math.min(1,x))
const ramp=(x,a,b)=>{
 const t=clamp((x-a)/(b-a))
 return t*t*t*(10+t*(-15+6*t))
}
const mix=(x,y,a)=>x+(y-x)*a
const side=d=>d===1?'left':'right'
export const waltzChoices=[[null,'リズムダンス'],['lead','ワルツ・前進から'],['follow','ワルツ・後退から']]
export const waltzMode=role=>role==='lead'||role==='follow'
export function waltzTiming(r,j,start){
 const role=r['role'+j]
 const d=role==='follow'?-1:1
 const beats=Number(r['beats'+j]??1)
 const frames=r['rate'+j]==='fast'?32:r['rate'+j]==='slow'?48:40
 const size=r['size'+j]
 const power=size==='strong'?1:size==='soft'?.55:.78
 const distance=.145+.169*power,travel=.104+.143*power
 const step=frames/60,length=(6*beats+5)*step
 const x=.15,w=.176
 const points=[[x-w,0],[x,distance],[x-w-travel,distance],[x-travel,distance],[x-w-travel,0],[x,0],[x-w,0]]
 // Each entry marks a change of weight, not a linear interpolation
 // of the two soles. Only the arriving shoe moves between entries.
 const land=[[-d,x*-1,0],[d,x,0],[-d,...points[0]]]
 for(let i=0;i<beats;i++)for(let k=1;k<=6;k++)land.push([k%2?d:-d,...points[k]])
 land.push([-d,-x,0])
 const track=land.map(([foot,X,Z])=>({foot,x:d*X,z:d*Z}))
 return {row:['dance'],start,length,beats,role,power,peak:(2.5+2.67)*step/length,
  waltz:{d,step,distance,travel,track,...(typeof __AIR_TEACHERS__!=='undefined'&&__AIR_TEACHERS__&&{teacher:true})}}
}
function feetAt(b,track){
 const feet={}
 const i=Math.min(track.length-1,Math.max(2,Math.floor(b)+3))
 const cur=track[i],last=i===track.length-1
 const f=last?track[i-1]:track[i-2]
 const support=last?track[i-2]:track[i-1]
 const t=b-(i-3)
 const u=ramp(t,.135,.865)
 const swing=Math.sin(Math.PI*ramp(t,.008,.992))
 const step=i===2||last
 feet[side(support.foot)]={pos:[support.x,support.z],lift:0}
 feet[side(cur.foot)]={pos:[mix(f.x,cur.x,u),mix(f.z,cur.z,u)],lift:(step?.038:.053)*swing}
 return feet
}
// A cubic spline through the supporting shoes continues moving during
// the weight change. Blend from and back to the centre between bars.
function bodyAt(b,track){
 const point=i=>{
  if(i<=-2||i>=track.length-1)return {x:0,z:0}
  if(i===-1)return {x:track[1].x,z:0}
  if(i>=track.length-3)return track.at(-3)
  return track[i+2]
 }
 const f=b-.43,k=Math.floor(f),t=f-k
 const p=[-1,0,1,2].map(n=>point(k+n))
 const weight=[(1-t)**3,4-6*t*t+3*t**3,1+3*t+3*t*t-3*t**3,t**3]
 const read=a=>p.reduce((v,x,i)=>v+weight[i]*x[a]/6,0)
 return [read('x'),read('z')]
}

export function sampleWaltz(f,info,stage,elapsed){
 const {power,beats,waltz:{d,step,track}}=stage
 const n=beats*6,b=elapsed/step-2.5
 const shift=ramp(b,-2.5,-.7)*(1-ramp(b,n+.9,n+2.5))
 const profile=typeof __MOTION_NOTE_ONLY__==='undefined'&&stage.waltz.teacher?waltzTeacher:waltzAt
 const pose=profile('box'+beats,clamp(elapsed/stage.length))
 const [ready,dance,rise,high,low]=pose.slice(0,5).map(clamp)
 const [x,z]=bodyAt(b,track)
 const feet=feetAt(b,track)
 for(const s of ['left','right']){
  Object.assign(f.feet[s],feet[s],{toeOut:12,pivot:0,heel:rise*(5+power*2.6)+feet[s].lift*146})
 }
 f.pelvis={offset:[x*shift,-.042+pose[5]+power*(.029*rise-.027*dance),z*shift-.022+pose[6]],
  rot:[d*pose[7],1.6*ready,d*pose[8]]}
 f.torso.rot=[d*pose[9],pose[10],d*pose[11]]
 f.head.rot=[d*pose[12],pose[13],d*pose[14]]
 for(const dir of [1,-1]){
  const s=side(dir),raised=d===dir
  const u=raised?high:low
  const arc=raised?[66+rise,33,87,31,1.25,0,.85]:[69+3*rise,33,88,-21,1.92,7,.23]
  const rest=[16,8,23,0,1.5,0,0]
  arm(f,info,s,dir,...arc.map((v,i)=>mix(rest[i],v,u)))
  const hand=f.hands[s]
  const settle=ramp(u,.1,.89),arcLift=Math.sin(Math.PI*settle)
  if(raised){
   // Both dancers follow the same point in the space between them.
   // Body sway can change shoulder height without separating the palms.
   const weight=ramp(u,.19,.97)
   hand.position[0]=mix(hand.position[0],x+d*(.41+pose[15]),weight)
   hand.position[1]=mix(hand.position[1],1.364+pose[16],weight)
   hand.position[2]=mix(hand.position[2],z+.326+pose[17],weight)
    -.171*arcLift**2-.012*Math.sin(Math.PI*u)
   const palm=handFrame(new Vector3(d*.08,1,.122),new Vector3(0,-.122,1))
   hand.q=new Quaternion(...hand.q).slerp(palm,weight).toArray()
  }else{
   hand.position[0]=mix(hand.position[0],x-d*(0.36+pose[18]),settle)
   hand.position[1]=mix(hand.position[1],1.235+pose[19]-0.036*d,settle)
   hand.position[2]=mix(hand.position[2],z+0.221,settle)-0.09*arcLift**2
   const frame=handFrame(new Vector3(d*0.4,0.1,0.9),new Vector3(d*0.08,-1,0.3))
   hand.q=new Quaternion(...hand.q).slerp(frame,settle*0.68).toArray()
  }
 }
 return f
}

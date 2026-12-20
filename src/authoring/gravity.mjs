// Lift the palms, right the whole body in flight, then bend both knees.
import {gravityAt} from './gravity-poses.mjs'
import {gravityTarget} from './gravity-teacher.mjs'
import {Quaternion,Vector3} from 'three'
import {arm} from './item-motion.mjs'
import {invertTiming,sampleInvert} from './invert.mjs'
import {ease} from './invert-clock.mjs'
import {DEG} from './math.mjs'
const sides=[['left',1],['right',-1]]
const mix=(a,b,u)=>a+(b-a)*u
const pulse=(x,a,b,c,d)=>ease((x-a)/(b-a))-ease((x-c)/(d-c))
const acts=[[null,'空を蹴ってもがく'],['sail','片脚を伸ばして舞う'],['freeze','驚いて固まる']]
export function gravityFields(field,speed,spin){
 return [field('role','手を離したあと',acts),field('size','浮く高さ',[['soft','低く'],[null,'標準'],['strong','高く']]),
  field('spin','ひねり',spin),field('rate','演技の速さ',speed)]
}
export function gravityTitle(r,j){
 const rate=r['rate'+j]==='slow'?'ゆっくり':r['rate'+j]==='fast'?'素早く':''
 const height=r['size'+j]==='strong'?'高く':r['size'+j]==='soft'?'低く':''
 const spin=r['spin'+j]
 const roll=spin?(spin.startsWith('left')?'左':'右')+'に'+spin.at(-1)+'回ひねって':''
 const act=acts.find(([k])=>k===(r['role'+j]??null))[1]
 return rate+'逆立ちから'+height+'浮く。'+act+'。'+roll+'両足で着地'
}
export function gravityTiming(r,j,start){
 const press=invertTiming({role1:'straddle',rate1:r['rate'+j]},1,0)
 const rate=r['rate'+j],spin=r['spin'+j]
 const role=r['role'+j]??'flail',high=r['size'+j]==='soft'?.26:r['size'+j]==='strong'?.94:.59
 const turns=spin?(spin.startsWith('left')?1:-1)*Number(spin.at(-1)):0
 const take=press.invert.up+press.invert.stay*.5
 const duration=((rate==='slow'?198:rate==='fast'?133:159)+13*Math.abs(turns))/60
 const length=take+duration+1.05
 return {row:['gravity'],start,length,peak:(take+.38*duration)/length,gravity:{press,take,duration,role,high,turns}}
}
function recovery(h,info,t,controls){
 const v=Math.max(0,Math.min(1,t/.25))
 const impact=pulse(t,0,.25,.30,.86)+v*(1-v)**3*.62
 const open=1-ease((t-.26)/.79)
 h.pelvis={offset:[0,-.042-.22*impact,-.022-.076*impact],rot:[0,6*impact,0]}
 h.torso.rot=[0,22*impact,0]
 h.head.rot=[0,18*impact,0]
 for(const [side,d] of sides){
  const angles=[16+55*open+12*impact,8+2*open+13*impact,23-4*open+9*impact,0]
  if(controls)controls[side]=angles
  else arm(h,info,side,d,...angles)
 }
 return h
}
// Fingers open downwards. Lift the centre before opening the hands,
// and preserve a downward velocity until sole contact.
function altitude(u,high){
 const r=Math.min(1,(1-u)/.38)
 return .232*ease(u/.151)+(high-.232)*ease((u-.01)/.34)-high*(.54*ease(1-r)+.46*(1-r)**2)
}
// The same rehearsal can be baked against several body proportions.
const launches=new WeakMap()
export function sampleGravity(base,info,step,t,controls){
 const {take,duration,role,press,turns,high}=step.gravity
 const start=()=>sampleInvert(structuredClone(base),info,press,take)
 if(t<=take+1e-12)return sampleInvert(base,info,press,Math.min(t,take))
 if(t>=take+duration-1e-12)return recovery(base,info,Math.max(0,t-take-duration),controls)
 const u=(t-take)/duration
 if(!launches.has(step))launches.set(step,new WeakMap())
 const cache=launches.get(step)
 if(!cache.has(info))cache.set(info,{launch:start(),arrival:recovery(structuredClone(base),info,0)})
 const {launch,arrival}=cache.get(info)
 const h=structuredClone(launch)
 const spin=ease((u-.38)/.55),fade=ease((u-.025)/.29)
 const a=typeof __MOTION_NOTE_ONLY__==='undefined'&&press.invert.teacher?gravityTarget(role,u):gravityAt(role,u)
 const [spread,swim,head,sideShift]=a
 const P=mix(182,0,spin),T=mix(168,0,spin),H=mix(launch.head.rot[1],0,spin)
 h.pelvis={offset:arrival.pelvis.offset.slice(),rot:[0,P,0]}
 h.torso.rot=[0,T,0]
 h.head.rot=[head,H,0]
 const sep=ease((u-.035)/.30)
 const air=1-ease((u-.76)/.22)
 h.invert={free:true,flying:true}
 h.elbows={weight:mix(launch.elbows.weight,base.elbows.weight,fade),raise:mix(launch.elbows.raise,base.elbows.raise,fade)}
 for(const [side,d] of sides){
  const j=d===-1?4:9
  const pitch=mix(-179,18,spin)+a[j]
  const bend=mix(5,36,spin)+a[j+1]
  const instep=mix(31,-18,ease((u-.64)/.24))+a[j+3]
  const opening=mix(launch.feet[side].opening,0,sep)+a[j+2]
  h.feet[side]={...base.feet[side],pivot:0,opening,toeOut:base.feet[side].toeOut*(1-air),swing:[air,pitch*DEG,bend*DEG,instep]}
  const target=launch.hands[side]
  const angle=71+76*(1-sep)+a[j+4]
  arm(h,info,side,d,angle,10-swim*4,19-8*(1-fade)+9*swim,0)
  const relative=new Vector3(...target.position).sub(new Vector3(...launch.pelvis.offset)).add(new Vector3(...h.pelvis.offset))
  h.hands[side].position=relative.lerp(new Vector3(...h.hands[side].position),fade).toArray()
  h.hands[side].q=new Quaternion(...target.q).slerp(new Quaternion(...h.hands[side].q),ease((u-.008)/.21))
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(0,0,1),spread*d*DEG)).toArray()
  h.elbows[side]=new Vector3(...launch.elbows[side]).lerp(new Vector3(...base.elbows[side]),fade).toArray()
  h.clavicles[side]=h.clavicles[side].map((v,i)=>mix(launch.clavicles[side][i],v,fade))
  for(const [key,o] of Object.entries(h.fingers[side])){
   const rest=base.fingers[side][key]
   o.curl=mix(o.curl??0,rest.curl??0,fade*(1-.95*swim))
   o.spread=mix(o.spread??0,rest.spread??0,fade)+swim*7
  }
 }
 h.flight={side:sideShift,launch,arrival,toward:ease((u-.06)/.88),yaw:turns*360*ease((u-.187)/.649),pitch:0,rise:altitude(u,high)}
 return h
}

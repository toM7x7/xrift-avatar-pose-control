// Experimental scores requiring explicit foot contact schedules. Distances are
// in reference body metres. The heading follows the feet around a toe pivot.
import {makeExercise,arm} from './item-motion.mjs'
import {resolveKey} from './clip.mjs'

const scores={
 A72:['シャッフルダンス',6,[.11,.24,.37,.62]],
 A73:['コサックダンス',6,[.03,.13,.27,.38]],
 A77:['バレエターン',7,[.22,.365,.46,.78]],
 A81:['ランウェイ',9,[.12,.33,.5,.855]],
 A82:['背中で語る',6,[.17,.37,.55,.77]],
 A83:['靴が主役',6,[.16,.29,.66,.79]],
 A96:['エビ反応',5,[.17,.31,.425,.62]],
 R74:['流し目ターン',2.8,[.21,.36,.54,.79]]
}
export const spinPhases=Object.fromEntries(Object.entries(scores).map(([id,[,,phases]])=>[id,phases]))
export function makeSpin(id){
 if(!Object.hasOwn(scores,id))throw Error('Unknown spin '+id)
 const [title,duration]=scores[id],clip=makeExercise({motion:'stretch'})
 delete clip.idle.exercise
 return {...clip,id,title,idle:{...clip.idle,duration,masterSpin:id}}
}

const {sin,cos,PI}=Math
const rad=PI/180
function ease(v){
 const x=Math.min(1,Math.max(0,v))
 return x*x*x*(10+x*(-15+6*x))
}
const ramp=(u,a,b)=>ease((u-a)/(b-a))
const hold=(u,a,b,c,d)=>ramp(u,a,b)-ramp(u,c,d)
// X and Z in left, forward coordinates.
function turn(x,z,yaw){
 const c=cos(yaw*rad),s=sin(yaw*rad)
 return [c*x+s*z,c*z-s*x]
}
function step(u,start,end,distance){
 const q=ramp(u,start,end)
 return {z:q*distance,h:.064*sin(PI*q)}
}

// Half turn, pirouette and runway share an anchor at the left toe joint.
// A full revolution uses a continuous world yaw. The free leg leaves the floor
// before rotation and touches down after the turn.
function spin(id,u,info,body,foot,arms){
 const runway=id==='A81',ballet=id==='A77',back=id==='A82',full=runway||ballet
 const yaw=runway?360*(ramp(u,.34,.475)+ramp(u,.525,.66))/2:
  ballet?360*ramp(u,.27,.65):180*hold(u,.14,.36,.64,.86)
 const pose=runway?hold(u,.295,.331,.669,.705):
  ballet?hold(u,.01,.16,.89,.99):hold(u,0,.075,.925,1)
 const lift=runway?hold(u,.315,.34,.66,.685):
  ballet?hold(u,.11,.25,.82,.94):hold(u,.045,.14,.86,.955)
 const leg=ballet?hold(u,.13,.25,.59,.75):0
 const arch=ballet?hold(u,.64,.77,.81,.945):0
 const look=full?0:hold(u,.36,.47,.56,.64)
 const front=runway?Math.min(u,1-u):0
 const first=step(front,.01,.11,.22),second=step(front,.11,.225,.43),close=step(front,.225,.296,.21)
 const dz=first.z+close.z
 const walkShift=runway?.099*(-hold(front,0,.035,.09,.135)+hold(front,.09,.135,.20,.25)-hold(front,.20,.25,.288,.322)):0
 const pelvisZ=(first.z+second.z+close.z)*.5+3.15*walkShift*(dz-second.z)
 const toe=info.legs.left.toeLocal.clone().multiplyScalar(.95/info.hipHeight)
 const tx=.099+toe.x,tz=toe.z
 const pivot=(x,z)=>{
  const [px,pz]=turn(x-tx,z-tz,yaw)
  return [tx+px,tz+pz]
 }
 const [lx,lz]=pivot(.099,0),[rx,rz]=pivot(-.099+.071*leg,.1*leg-.25*arch)
 foot('left',lx,dz+lz,first.h+close.h,yaw,pose*16)
 foot('right',rx,second.z+rz,second.h+.072*lift+.21*leg+.16*arch,yaw-14*leg,21*leg+43*arch)
 const [x,z]=pivot(.113*pose+walkShift,-.026+.134*pose+.019*arch)
 const lead=full?0:-31*look
 body(x,-.047+.025*pose,z+pelvisZ,yaw,lead,4+15*arch,0,yaw+lead-57*look,1+5*arch,7*look)
 if(ballet){
  const flourish=hold(u,.03,.15,.22,.34)+hold(u,.59,.73,.85,.98)
  arms(d=>[17+23*lift+49*flourish,11+43*leg,34+27*leg,0])
 }else if(runway){
  const hand=hold(u,.24,.31,.73,.8)
  arms(d=>[18+(d<0?18:3)*hand,6+d*100*walkShift,25+(d<0?55:8)*hand,0])
 }else{
  const spread=back?hold(u,.14,.36,.66,.87):0
  arms(d=>[18+67*spread+(!back&&d<0?17*pose:0),12,26+(!back&&d<0?52*pose:0),0])
 }
}

function running(id,u,body,foot,arms){
 const b=u*4,phase=b%1,d=Math.floor(b)%2===0?-1:1
 const q=ramp(phase,.15,.85),kick=sin(PI*q),shift=d*(2*q-1)
 const squat=id==='A73'
 for(const [s,sign] of [['left',1],['right',-1]]){
  const free=sign===d
  if(squat){
   const out=free?kick:0
   foot(s,.154*sign,.405*out,.109*out,10*sign,0)
  }else{
   // A running man: the support shoe deliberately glides backwards.
   foot(s,.105*sign,(free?1:-1)*.127*(2*q-1),free?.164*kick:0,sign*4,free?19*kick:0)
  }
 }
 if(squat){
  const lean=-d*hold(phase,0,.22,.78,1)
  body(.164*lean,-.222-.019*kick,-.101,0,6*lean,22,-4*lean,0,2,0)
  arms(()=>[34,58,89,-10])
 }else{
  body(-.108*d*hold(phase,0,.26,.74,1),-.092+.037*kick,-.032-.087*kick*shift*d,5*shift,-11*shift,7,2*shift,0,2,0)
  arms(sign=>[33+17*sign*shift,39+28*sign*shift,57+14*sign*shift,-4])
 }
}

function shoes(u,body,foot,arms){
 const side=u<.5?-1:1,v=(2*u)%1
 const show=hold(v,.14,.38,.62,.86),sway=hold(v,0,.16,.84,1)
 const angle=hold(v,.42,.58,.64,.73)
 for(const [s,d] of [['left',1],['right',-1]]){
  const active=d===side
  foot(s,d*(.106+(active?.118*show:0)),active?.239*show:0,active?.064*show:0,d*(7+(active?38*angle:0)),active?17*angle:0)
 }
 body(-side*.124*sway,-.056-.046*show,-.022,0,14*side*show,12*show,3*side*show,25*side*show,31*show,0)
 arms(d=>[17+show*(d===side?25:31),10+show*(d===side?13:58),25+20*show,-30*show])
}

// Two takeoffs with ballistic flight followed by two walking steps back
// to the seam. No leg is translated backward while touching the floor.
function recoil(u,body,foot,arms){
 const t=u*5
 let backward=0,air=0,dip=0
 for(const start of [.71,1.97]){
  const flight=.32,f=Math.max(0,Math.min(1,(t-start)/flight))
  air+=.5*9.81*flight*flight*f*(1-f)
  backward+=.154*f
  dip+=.121*hold(t,start-.53,start-.25,start-.22,start)+.105*hold(t,start+flight,start+flight+.19,start+flight+.2,start+flight+.45)
 }
 const l=step(t,3.24,3.77,.16),r=step(t,3.78,4.35,.308),end=step(t,4.36,4.9,.148)
 const side=-hold(t,3,3.3,3.62,3.89)+hold(t,3.62,3.89,4.24,4.48)-hold(t,4.24,4.48,4.72,5)
 foot('left',.109,-backward+l.z+end.z,air+l.h+end.h,7,0)
 foot('right',-.109,-backward+r.z,air+r.h,-7,0)
 const fold=hold(u,.04,.13,.59,.71)
 body(.11*side,-.057+air-dip,-.014-backward+(l.z+r.z+end.z)*.5+.30*side*(l.z+end.z-r.z),0,0,90*dip-45*air,0,0,-10*fold,0)
 arms(()=>[18+26*fold,11+34*fold,23+70*fold,6])
}

export function sampleSpin(clip,info,t){
 const {duration,masterSpin:id}=clip.idle,time=((t%duration)+duration)%duration,u=time/duration
 const f=resolveKey(clip.keys.base,info)
 function body(x,y,z,yaw,turnBy,pitch,roll,look,nod,tilt){
  f.pelvis={offset:[x,y,z],rot:[yaw,pitch*.29,0]}
  f.torso.rot=[yaw+turnBy,pitch,roll]
  f.head.rot=[look,nod,tilt]
 }
 function foot(s,x,z,lift,yaw,heel){
  f.feet[s]={pos:[x,z],lift,toeOut:s==='left'?yaw:-yaw,heel,pivot:0}
 }
 function arms(fn){
  for(const [s,d] of [['left',1],['right',-1]]){
   const [x,y,z]=f.elbows[s]
   const [px,pz]=turn(x,z,f.torso.rot[0])
   f.elbows[s]=[px,y,pz]
   arm(f,info,s,d,...fn(d))
  }
 }
 if(id==='A72'||id==='A73')running(id,u,body,foot,arms)
 else if(id==='A83')shoes(u,body,foot,arms)
 else if(id==='A96')recoil(u,body,foot,arms)
 else spin(id,u,info,body,foot,arms)
 return {...f,weight:1,phase:'idle',layers:{time,breath:0,sway:.5}}
}

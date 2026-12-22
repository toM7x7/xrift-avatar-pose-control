import {followLanding,releaseBall} from './seated-landing.mjs'
import {Quaternion,Vector3} from 'three'
import {handFrame} from './hand.mjs'
import {arm} from './item-motion.mjs'
import {characterAt} from './character-poses.mjs'
import {actingTeacher} from './character-teacher.mjs'


export const characterNames={
 plop:'尻もちをつく',knock:'ノックして耳を澄ます',comfort:'手を差し伸べて励ます',
 refuse:'首を横に振る',worry:'両手で頭を抱える'
}
export const characterMoves=Object.keys(characterNames)
export const hasCharacter=plan=>!!plan?.split('-').some(x=>characterMoves.includes(x))
export function characterTiming(id,rate,n){
 if(!characterMoves.includes(id))return
 const seconds={plop:5,knock:2.4+.44*n,comfort:4.4,refuse:1.62+.56*n,worry:3.75}[id]
 const peak={plop:.361,knock:.98/seconds,comfort:.466,refuse:.72/seconds,worry:.529}[id]
 const scale=rate==='fast'?.85:rate==='slow'?1.22:1
 return {length:Math.round(seconds*scale*60)/60,peak}
}
const clamp=x=>Math.max(0,Math.min(1,x))
function mix(frame,s,position,rotation,mix){
 const hand=frame.hands[s]
 hand.position=new Vector3().fromArray(hand.position).lerp(position,mix).toArray()
 hand.q=new Quaternion().fromArray(hand.q).slerp(rotation,mix).toArray()
}
function seatArm(frame,info,v,s,d,lead){
 const [sit,brace,beg]=v.slice(28,31).map(clamp)
 const up=lead?beg:0
 const lift=clamp((up-.12)/.88)
 const away=brace*(1-clamp(up/.59))
 const [p,q,r,roll,inward,rise,open,spread]=v.slice(lead?12:20)
 arm(frame,info,s,d,16+p+36*lift+15*4*up*(1-up),8+q+101*lift,23+r+55*lift,roll-43*lift,1.5+inward-2.30*lift,0,rise+.064*lift)
 const a=109*Math.PI/180
 const tuck=handFrame(new Vector3(d*Math.sin(a),-.025,Math.cos(a)),new Vector3(0,-1,0))
 const at=new Vector3(d*.271,.0265+.796*(1-sit)+(.184+.18*(1-away)*brace)*away*(1-away),-.803+.484*(1-sit))
 mix(frame,s,at,tuck,away)
 const palm=frame.hands[s]
 const present=(f,n,w)=>{palm.q=new Quaternion(...palm.q).slerp(handFrame(f,n),w).toArray()}
 if(open>0)present(new Vector3(d*.12,1,.1),new Vector3(0,0,1),open)
 if(up>.6)present(new Vector3(.62*d,.12,.77),new Vector3(0,1,0),.47*(up-.6)/.4)
 for(const f of Object.values(frame.fingers[s]))f.curl*=1-brace
 frame.fingers[s].thumb.curl-=27*away
 for(const k of ['index','middle','ring','little'])frame.fingers[s][k].spread+=spread+4*up
 frame.elbows[s]=[d*(.45+.15*brace+.48*up),-.7+.7*brace-.35*up,-.52-.48*brace]
}
function standing(frame,info,step,sign,v){
 const id=step.row[0],factor=step.power/.8
 const weight=.5+.5*factor
 if(id==='refuse'){
  frame.head.rot[0]*=factor
  frame.torso.rot[0]*=factor
 }else if(id==='comfort'||id==='worry'){
  frame.pelvis.offset[1]=-.042+v[1]*factor
  frame.pelvis.offset[2]=-.022+v[2]*weight
  frame.torso.rot[1]*=weight
  frame.head.rot[1]*=weight
 }
 for(const [s,d] of [['left',1],['right',-1]]){
  const lead=d===sign
  const [a,b,f,r,i,rise,open,spread]=v.slice(lead?12:20)
  const wind=id==='knock'&&lead?v[28]:0
  const draw=wind*(1-v[29])*(factor-1)
  arm(frame,info,s,d,16+a-31*draw,8+b,23+f+23*draw,r,1.5+i,0,rise)
  if(id==='knock'&&lead){
   const cupped=handFrame(new Vector3(-d*.41,1,.059),new Vector3(-d*.65,.02,1))
   frame.elbows[s][0]+=d*.53*v[30]
   mix(frame,s,new Vector3(.219*d,1.341,.042),cupped,clamp(v[30]))
  }
  const target=frame.hands[s]
  if(id==='worry'){
   const rest=handFrame(new Vector3(-d*.27,1,-.30),new Vector3(-d,-.29,-.31))
   frame.elbows[s][0]+=d*.94*v[28]
   target.atHead={offset:[d*.178,.065,.068],orientation:rest.toArray(),mix:v[28]}
  }
  if(open>0){
   const face=id==='refuse'?handFrame(new Vector3(d*.08,1,.17),new Vector3(0,-.17,1)):
    handFrame(new Vector3(d*.086,.224,1),new Vector3(-d*.08,1,-.224))
   target.q=new Quaternion(...target.q).slerp(face,open).toArray()
  }
  frame.fingers[s].thumb.curl+=43*wind
  for(const key of ['index','middle','ring','little']){
   const shape=frame.fingers[s][key]
   shape.curl=shape.curl*(1-open)+174*wind
   shape.spread=shape.spread*(1-wind)+spread
  }
 }
 return frame
}
export function sampleCharacter(frame,info,step,t){
 const id=step.row[0]
 if(step.arrival)t=(step.arrival.skip+t*step.length)/step.arrival.length
 const v=typeof __MOTION_NOTE_ONLY__==='undefined'&&step.teacher?
  actingTeacher(id,step.beats,t):characterAt(id+step.beats,t)
 const sign=(id==='refuse'?step.look:step.hand)==='left'?1:-1
 if(step.arrival)followLanding(v,t,step.arrival,sign)
 frame.pelvis.offset=[sign*v[0],-.042+v[1],-.022+v[2]]
 const rot=i=>[v[i]*sign,v[i+1],v[i+2]*sign]
 frame.pelvis.rot=rot(3)
 frame.torso.rot=rot(6)
 frame.head.rot=rot(9)
 if(id!=='plop')return standing(frame,info,step,sign,v)
 // Quantized contact plateaus still need the same static support test.
 const sit=clamp(v[28])
 frame.legs.seated=clamp((sit-.22)/.48)
 frame.legs.maxKnee=124.8
 frame.knees.out*=1-sit
 frame.floorProgress=sit>.9995?1:sit
 for(const [s,d] of [['left',1],['right',-1]]){
  const fl=clamp(v[d===sign?31:32])
  frame.feet[s].lift=(.094+.103*step.power)*fl
  frame.feet[s].toeLift=31*fl
  seatArm(frame,info,v,s,d,d===sign)
  if(step.arrival)releaseBall(frame,info,t,step.arrival,s,d)
 }
 return frame
}

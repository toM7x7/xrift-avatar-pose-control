import {Quaternion,Vector3} from 'three'
import {arm} from './item-motion.mjs'
import {handFrame} from './hand.mjs'
import {mimeTeacher} from './mime-teacher.mjs'
import {mimeAt} from './mime-poses.mjs'

export const mimeNames={brace:'両手で防ぐ',dodge:'身をかがめてかわす',wall:'見えない壁を押す',flutter:'地上で羽ばたく'}
export const mimeMoves=Object.keys(mimeNames)
export const hasMime=plan=>!!plan?.split('-').some(id=>mimeMoves.includes(id))
export function mimeTiming(id,rate,n){
 if(!mimeMoves.includes(id))return
 const seconds={brace:2.64,dodge:2.35,wall:2.32+.72*n,flutter:2.37+.88*n}[id]
 const peak={brace:.407,dodge:.391,wall:1.34/seconds,flutter:.608/seconds}[id]
 return {length:Math.round(seconds*(rate==='fast'?.8:rate==='slow'?1.28:1)*60)/60,peak}
}

function wallTarget(hand,info,s,d,mix){
 // World-space palm centres on one fixed plane. Keep an offset in
 // height so that the contact reads in profile, too.
 const scale=.95/info.hipHeight
 const q=handFrame(new Vector3(d*.05,1,.091),new Vector3(0,-.091,1))
 const at=new Vector3(d*.231,1.366+d*.064,.444)
 at.sub(info.hands[s].points.palmCenter.clone().multiplyScalar(scale).applyQuaternion(q))
 hand.position=new Vector3().fromArray(hand.position).lerp(at,mix).toArray()
 hand.q=new Quaternion().fromArray(hand.q).slerp(q,mix).toArray()
}

function shape(frame,info,id,s,d,spread,open,lock){
 const hand=frame.hands[s]
 if(open>0){
  const q=id==='flutter'?handFrame(new Vector3(d,-.97,.10),new Vector3(-d,-1,-.1)):
   handFrame(new Vector3(d*.09,1,.202),new Vector3(0,-.202,1))
  hand.q=new Quaternion().fromArray(hand.q).slerp(q,open).toArray()
 }
 if(id==='wall')wallTarget(hand,info,s,d,lock)
 for(const key of ['index','middle','ring','little']){
  frame.fingers[s][key].curl*=1-Math.max(lock,open)
  frame.fingers[s][key].spread+=spread
 }
 frame.fingers[s].thumb.curl*=1-Math.max(lock,open)
}

export function sampleMime(frame,info,step,t){
 const {row:[id],beats:n,power}=step
 const v=typeof __MOTION_NOTE_ONLY__==='undefined'&&step.teacher?mimeTeacher(id,n,t):mimeAt(id+n,t)
 const lead=id==='brace'?step.hand:step.look
 const sign=lead==='left'?1:-1
 const factor=power/.8,weight=.66+.34*factor
 const [x,y,z]=v
 frame.pelvis.offset=[x*sign*factor/1000,-.042+y*factor/1000,-.022+z*factor/1000]
 const rot=k=>[v[k]*sign*weight,v[k+1]*factor,v[k+2]*sign*weight]
 frame.pelvis.rot=rot(3)
 frame.torso.rot=rot(6)
 frame.head.rot=rot(9)
 for(const [s,d] of [['left',1],['right',-1]]){
  const k=d===sign?12:20
  const [a,b,f,r,i,up,open,spread]=v.slice(k,k+8)
  arm(frame,info,s,d,16+a*weight,8+b,23+f*weight,r,1.5+i,0,up)
  if(id==='dodge'&&d===sign){
   // Let the forearm pass above the eyebrows even in the deeper crouch.
   const guard=a/116
   frame.hands[s].position[0]+=.074*d*guard
   frame.hands[s].position[1]+=.121*guard
   frame.hands[s].position[2]-=.029*guard
   // Raise the elbow as well, so the shoulder need not twist to lift the wrist.
   frame.elbows[s]=[d*(.45+.67*guard),-.7+1.46*guard,-.52-.95*guard]
   frame.elbows.weight=.6+4.1*guard
   frame.elbows.raise=.25+.51*guard
   const q=handFrame(new Vector3(-d*.5,1,.22),new Vector3(0,-.6,.8))
   frame.hands[s].q=new Quaternion().fromArray(frame.hands[s].q).slerp(q,.27*guard).toArray()
  }
  shape(frame,info,id,s,d,spread,open,v[28])
 }
 return frame
}

// Silent reactions. Keep the planted support, but let the eyes,
// shoulders, hands and knees peak at different times.
import {Quaternion,Vector3} from 'three'
import {handFrame} from './hand.mjs'
import {arm} from './item-motion.mjs'
export const reactionNames={stagger:'左右によろける',bonk:'頭に手をやってかがむ',curtain:'深く一礼する',clap:'拍手する'}
export const reactionMoves=Object.keys(reactionNames)
export function reactionTiming(row,rate,beats=2){
 const [id]=row
 if(!reactionMoves.includes(id))return
 const length={stagger:2.4,bonk:2.5,curtain:2.7,clap:clapDuration(beats)}[id]
 return {length:Math.round(length*(rate==='fast'?.8:rate==='slow'?1.28:1)*60)/60,
  peak:id==='clap'?1.05/length:id==='stagger'?.285:id==='bonk'?.55:.5}
}
function ease(t){
 const x=Math.max(0,Math.min(1,t))
 return x*x*x*(10+x*(-15+6*x))
}
const windowAt=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
const sides=[['left',1],['right',-1]]

// Time the palms independently of the nod and knee bounce. Bigger claps
// start further apart, but the contact point must stay the same size.
const clapDuration=beats=>2.1+.52*(beats-1)
function clap(frame,info,step,u){
 const {beats,power:p}=step
 const tips=step.meet==='tips'
 const total=clapDuration(beats),t=u*total
 const rise=windowAt(t,0,.735,total-.735,total)
 const beat=(t-1.05)/.52
 const phase=beat-Math.min(beats-1,Math.max(0,Math.round(beat)))
 const close=1-ease((Math.abs(phase)-.04)/.455)
 const press=1-ease(Math.abs(phase-.06)/.5)
 const follow=windowAt(t,.35,1.11,total-.99,total-.2)
 const lean=rise*(2.4+4*press)*p
 const sway=.015*rise*Math.cos(beat*Math.PI)
 const bend=p*rise*(.007+.014*press)
 frame.pelvis={offset:[sway,-.042-bend,-.022-.013*rise],rot:[0,.33*lean,0]}
 frame.torso.rot=[0,lean,-38*sway]
 frame.head.rot=[0,-7*rise+10*follow+3*press*rise,46*sway]
 const scaling=.95/info.hipHeight
 for(const [s,d] of sides){
  arm(frame,info,s,d,16+34*rise,8+56*rise,23+59*rise,0)
  // Come forward through the clavicle. Narrow shoulders then need less
  // compensation when the baked upper-arm rotation is retargeted.
  frame.clavicles[s]=[33*rise,0]
  const hand=frame.hands[s]
  const spread=(1-close)*(.07+.2*p)
  // On bulky sleeves bring the fingertips together, leaving the
  // wrists apart. The two palms otherwise meet close to parallel.
  const tilt=tips?.06:.075
  const finger=new Vector3(-d*(.38*(1-close)+(tips?.56:0)),.77+(tips?.04:.07)*d,.67-(tips?.06:.09)*d)
  const normal=new Vector3(-d,tilt,-.32*(1-close)-tilt)
  const q=handFrame(finger,normal)
  const at=new Vector3(1.5*sway+d*((tips?.082:.0282)+spread),1.23+.03*p-bend+.014*d,.363+.03*p+.012*d-.055*(1-close))
  // Convert the palm target into a wrist before blending to the
  // rest pose. Both wrists are allowed to retreat together on short rigs.
  at.sub(info.hands[s].points.palmCenter.clone().multiplyScalar(scaling).applyQuaternion(q))
  hand.position=new Vector3().fromArray(hand.position).lerp(at,rise).toArray()
  hand.q=new Quaternion().fromArray(hand.q).slerp(q,rise).toArray()
  const thumb=frame.fingers[s].thumb
  thumb.curl+=((tips?-12:-14)-thumb.curl)*rise
  thumb.spread*=1-rise
  for(const key of ['index','middle','ring','little']){
   const spec=frame.fingers[s][key]
   spec.curl+=(2-spec.curl)*rise
   spec.spread+=(2-spec.spread)*rise
  }
 }
 frame.hands.pair=rise>.01
 return frame
}

export function sampleReaction(frame,info,step,t){
 const {row:[id],hand,power,look}=step
 const p=power
 if(id==='clap')return clap(frame,info,step,t)
 if(id==='stagger'){
  const direction=look==='left'?1:-1
  // Lower the hips as the head goes off axis. The second recovery
  // overshoots in the opposite direction before damping out.
  const drift=u=>direction*p*(ease(u/.285)-1.92*ease((u-.285)/.31)+1.12*ease((u-.595)/.23)-.2*ease((u-.825)/.175))
  const w=windowAt(t,0,.25,.64,1)
  const a=drift(t),b=drift(t-.038*w),h=drift(t+.025*w)
  frame.pelvis={offset:[.079*a,-.042-.093*p*w,-.022-.023*p*w],rot:[-5*a,3*p*w,-5*a]}
  frame.torso.rot=[10*b,8*p*w-9*b,-21*b]
  frame.head.rot=[14*h,5*p*w-12*h,-29*h]
  for(const [side,d] of sides){
   arm(frame,info,side,d,16+(38+29*p)*w-13*d*b,8+8*w+13*d*a,23+20*w+5*d*a,8*d*b)
  }
 }else if(id==='bonk'){
  const side=hand==='left'?1:-1
  const reach=windowAt(t,0,.355,.675,1)
  const curl=windowAt(t,.095,.43,.605,.965)
  const brace=windowAt(t,.015,.35,.54,.94)
  const rub=reach*Math.sin(8*Math.PI*(t-.425))
  const a=p*curl
  frame.pelvis={offset:[.039*side*a,-.042-.108*a,-.022-.065*a],rot:[3*a*side,13*a,1.5*a*side]}
  frame.torso.rot=[-6*a*side,32*a,6*a*side]
  frame.head.rot=[-9*a*side,41*a+2*rub,8*a*side]
  for(const [s,d] of sides){
   if(side===d)arm(frame,info,s,d,16+104*reach+2.1*rub,8+9*reach,23+98*reach+3*rub,-18*reach,1.5,0,reach)
   else arm(frame,info,s,d,16+28*brace,8+24*brace,23+11*brace,4*a)
  }
 }else{
  const w=windowAt(t,0,.38,.61,1)
  const nod=windowAt(t,0,.33,.55,.96)
  const bend=w*p
  frame.pelvis={offset:[0,-.042-.012*bend,-.022-.105*bend],rot:[0,36*bend,0]}
  frame.torso.rot=[0,58*bend,0]
  frame.head.rot=[0,62*p*nod,0]
  for(const [s,d] of sides)arm(frame,info,s,d,16+16*bend,8+40*w,23+8*bend,0)
 }
 return frame
}

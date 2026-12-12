// In-place walk cycles for a host that moves the avatar itself (the clip's feet slide back at the
// walking speed while planted, then step forward on an arc). One authored base key carries the
// posture; idle.gait drives, per loop time, the feet (stance / swing), the pelvis (bob, side shift,
// yaw), the torso counter-turn and a small arm swing. The loop closes: t = duration equals t = 0.
import {clamp,finite} from './math.mjs'
import {mergeKey} from './merge-key.mjs'
import {resolveKey} from './clip.mjs'

const TAU=Math.PI*2
const ss=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}

/** Gait parameters with defaults (speed m/s on the reference 1.65 m figure, distances in body metres, angles in degrees). */
export function gaitParams(clip){
 const g=clip.idle?.gait??{}
 return {speed:finite(g.speed,2),stance:clamp(finite(g.stance,.6),.5,.8),lift:finite(g.lift,.06),toeOff:finite(g.toeOff,45),
  bob:finite(g.bob,.01),sway:finite(g.sway,.012),pelvisYaw:finite(g.pelvisYaw,4),torsoYaw:finite(g.torsoYaw,-2.5),armSwing:finite(g.armSwing,.04)}
}

/** One foot at cycle phase u (0..1, 0 = front foot touches down): z offset, lift (m) and heel lift (deg). */
export function footAt(u,p,D){
 u=((u%1)+1)%1
 const a=p.speed*p.stance*D/2   // half the distance the planted foot travels back while the body passes over it
 // The heel rises over the second half of the stance (the foot rolls onto its ball) and comes down early in the swing.
 if(u<p.stance){const s=u/p.stance;return {z:a*(1-2*s),lift:0,heel:p.toeOff*ss((s-.45)/.55),phase:'stance'}}
 const s=(u-p.stance)/(1-p.stance)
 return {z:-a+2*a*ss(s),lift:p.lift*Math.sin(Math.PI*s),heel:p.toeOff*(1-ss(s/.6)),phase:'swing'}
}

/** Solver frame of a gait loop at time t (seconds). */
export function sampleGait(clip,info,t){
 const I=clip.idle,D=finite(I.duration,1),time=((t%D)+D)%D,u=time/D,p=gaitParams(clip)
 const base=clip.keys[I.base],feet={left:footAt(u,p,D),right:footAt(u+.5,p,D)}
 const c=Math.cos(TAU*u)  // +1 when the left foot lands in front (t = 0), -1 half a cycle later
 const off=base.pelvis?.offset??[0,0,0],rot=base.pelvis?.rot??[0,0,0],trot=base.torso?.rot??[0,0,0]
 const over={
  feet:Object.fromEntries(['left','right'].map(s=>{const f=base.feet?.[s]??{},pos=f.pos??[s==='left'?.11:-.11,0];return [s,{pos:[pos[0],pos[1]+feet[s].z],heel:feet[s].heel,pivot:0}]})),
  pelvis:{offset:[off[0]+p.sway*Math.cos(TAU*(u-p.stance/2)),off[1]-p.bob*(.5+.5*Math.cos(2*TAU*u)),off[2]],rot:[rot[0]+p.pelvisYaw*c,rot[1],rot[2]]},
  torso:{rot:[trot[0]+p.torsoYaw*c,trot[1],trot[2]]},
 }
 // Arms swing against the legs: the left hand goes back while the left foot is in front.
 const hands={}
 for(const [s,sgn] of [['left',-1],['right',1]]){const h=base.hands?.[s];if(h?.position)hands[s]={position:[h.position[0],h.position[1],h.position[2]+sgn*p.armSwing*c]}}
 if(Object.keys(hands).length)over.hands=hands
 const frame=resolveKey(mergeKey(base,over),info)
 for(const s of ['left','right'])frame.feet[s].lift=feet[s].lift
 return {...frame,weight:1,phase:'idle',layers:{time,gait:u,left:feet.left.phase,right:feet.right.phase}}
}

/** Loop checks for a gait block. */
export function gaitLoopErrors(clip){
 const I=clip.idle,errors=[]
 if(!I?.base||!Object.hasOwn(clip.keys??{},I.base))errors.push(`missing key ${I?.base}`)
 if(!(Number.isFinite(I?.duration)&&I.duration>0))errors.push('idle.duration must be > 0')
 if(I?.fps!==undefined&&(!Number.isFinite(I.fps)||I.fps<=0))errors.push('idle.fps must be > 0')
 if(I?.sway||I?.breath)errors.push('gait cannot be combined with idle.sway or idle.breath')
 const g=I?.gait,known=gaitParams(clip)
 if(!g||typeof g!=='object'||Array.isArray(g))errors.push('idle.gait must be an object')
 else for(const [key,v] of Object.entries(g)){
  if(!Object.hasOwn(known,key)||!Number.isFinite(v))errors.push('invalid gait.'+key)
  else if(key==='stance'&&(v<.5||v>.8))errors.push('gait.stance must be in [0.5, 0.8]')
  else if(key==='toeOff'&&(v<0||v>70))errors.push('gait.toeOff must be in [0, 70]')
  else if((key==='speed'||key==='lift')&&v<0)errors.push('gait.'+key+' must be nonnegative')
 }
 const fps=finite(I?.fps,30),n=finite(I?.duration,0)*fps
 if(!Number.isSafeInteger(Math.round(n))||n<1||Math.abs(n-Math.round(n))>1e-6)errors.push(`gait duration ${I?.duration} is not a whole number of frames at ${fps} fps`)
 return errors
}

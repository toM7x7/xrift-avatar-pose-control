// Idle loops: one base key plus periodic layers (breathing, a slow weight shift),
// sampled at any time on a closed loop, so the frame at t=duration equals the frame
// at t=0 and the clip repeats without a seam. Partial keys (inhale, weight shift)
// are merged over the base key before they are resolved, so they only name what moves.
import {Quaternion} from 'three'
import {clamp,finite} from './math.mjs'
import {lerpFrame,resolveKey} from './clip.mjs'
import {sampleGait,gaitLoopErrors} from './gait.mjs'
import {engineClipErrors} from './engine-clip.mjs'
import {mergeKey} from './merge-key.mjs'
import {dogezaWeight,sampleDogeza} from './dogeza.mjs'
import {applyTrajectory,predictTrajectory} from './trajectory.mjs'
import {sampleExercise} from './item-motion.mjs'
import {sampleRoutine} from './routine.mjs'
import {sampleComic} from './master-comic.mjs'
import {sampleDance} from './master-dance.mjs'
import {sampleFloor} from './master-floor.mjs'
import {sampleGreeting} from './master-greeting.mjs'
import {sampleLearned} from './learned-master.mjs'
import {sampleGround} from './master-ground.mjs'
import {sampleSpin} from './master-spin.mjs'
import {sampleBalance} from './master-balance.mjs'
import {sampleGesture} from './master-gesture.mjs'
export {mergeKey}

const TAU=Math.PI*2
const isPlain=v=>v&&typeof v==='object'&&!Array.isArray(v)

/** Smooth breath: 0 (exhaled) → 1 (inhaled) over inhaleShare of the cycle, back to 0 over the rest. C1 at every joint. */
export function breathCurve(u,inhaleShare=.42){
 u=((u%1)+1)%1
 const s=clamp(inhaleShare,.1,.9)
 const ss=x=>x*x*(3-2*x)
 return u<s?ss(u/s):1-ss((u-s)/(1-s))
}

/** Layer weights at loop time t (seconds). Every period must divide the loop duration. */
export function idleWeights(clip,t){
 const I=clip.idle,D=finite(I.duration,8),time=((t%D)+D)%D
 if(I.dogeza)return {time,breath:dogezaWeight(time/D),sway:.5}
 let breath=0
 if(I.breath){
  const p=finite(I.breath.period,4),depths=I.breath.depths?.length?I.breath.depths:[1]
  const cycle=Math.floor(time/p)%depths.length
  breath=breathCurve(time/p,I.breath.inhaleShare)*finite(depths[cycle],1)
 }
 let sway=.5
 if(I.sway){const p=finite(I.sway.period,D);sway=.5+.5*finite(I.sway.amount,1)*Math.sin(TAU*time/p+finite(I.sway.phase,0)*TAU)}
 return {time,breath,sway}
}

/** Check that every layer closes on the loop (periods divide the duration, breath depths fit). */
export function idleLoopErrors(clip){
 if(clip.idle?.dogeza&&(clip.idle.gait||clip.idle.sway||!clip.idle.breath?.key))return ['dogeza needs a bow key, without gait or sway']
 if(clip.idle?.engine!==undefined)return engineClipErrors(clip)  // planned by the body engine, not from keys
 if(clip.idle?.gait!==undefined)return gaitLoopErrors(clip)  // a walk cycle (see gait.mjs)
 const I=clip.idle,D=finite(I?.duration,0),errors=[]
 if(!(D>0))errors.push('idle.duration must be > 0')
 if(I?.fps!==undefined&&(!Number.isFinite(I.fps)||I.fps<=0))errors.push('idle.fps must be > 0')
 if(!I?.base)errors.push('idle.base is required')
 const divides=(p,name)=>{const n=D/p;if(!(p>0)||Math.abs(n-Math.round(n))>1e-9)errors.push(`${name} period ${p} does not divide the loop ${D}`);return Math.round(n)}
 if(I?.breath){const n=divides(finite(I.breath.period,4),'breath'),m=I.breath.depths?.length??1;if(n%m)errors.push(`breath depths (${m}) do not fit the ${n} breaths of the loop`)}
 if(I?.sway)divides(finite(I.sway.period,D),'sway')
 for(const name of [I?.base,I?.breath?.key,I?.sway?.from,I?.sway?.to].filter(Boolean))if(!Object.hasOwn(clip.keys??{},name))errors.push(`missing key ${name}`)
 return errors
}

const cache=new WeakMap()
/** Resolved keys for an idle clip (partial keys merged over the base first). */
export function idleKeys(clip,info){
 let byInfo=cache.get(clip);if(!byInfo){byInfo=new WeakMap();cache.set(clip,byInfo)}
 let k=byInfo.get(info)
 if(!k){
  const I=clip.idle,baseKey=clip.keys[I.base],full=name=>name===I.base?baseKey:mergeKey(baseKey,clip.keys[name])
  k={base:resolveKey(baseKey,info)}
  if(I.breath)k.inhale=resolveKey(full(I.breath.key),info)
  if(I.sway){k.from=resolveKey(full(I.sway.from),info);k.to=resolveKey(full(I.sway.to),info)}
  byInfo.set(info,k)
 }
 return k
}

// target + (b - a) * w on every number of the tree (strings and flags stay as in target).
function addDelta(target,a,b,w){
 if(typeof target==='number'&&typeof a==='number'&&typeof b==='number')return target+(b-a)*w
 if(Array.isArray(target)&&Array.isArray(a)&&Array.isArray(b))return target.map((v,i)=>typeof v==='number'&&typeof a[i]==='number'&&typeof b[i]==='number'?v+(b[i]-a[i])*w:v)
 if(isPlain(target)&&isPlain(a)&&isPlain(b)){const o={...target};for(const k of Object.keys(target))if(k in a&&k in b)o[k]=addDelta(target[k],a[k],b[k],w);return o}
 return target
}

/** Solver frame of the idle at loop time t (seconds). */
export function sampleIdle(clip,info,t){
 if(clip.idle.learned)return sampleLearned(clip,info,t)
 // Production Motion Note includes learned tracks, never the trial choreographies.
 if(typeof __MOTION_NOTE_ONLY__==='undefined'){
  if(clip.idle.masterGround)return sampleGround(clip,info,t)
  if(clip.idle.masterSpin)return sampleSpin(clip,info,t)
  if(clip.idle.masterBalance)return sampleBalance(clip,info,t)
  if(clip.idle.masterGesture)return sampleGesture(clip,info,t)
  if(clip.idle.masterGreeting)return sampleGreeting(clip,info,t)
  if(clip.idle.masterComic)return sampleComic(clip,info,t)
  if(clip.idle.masterDance)return sampleDance(clip,info,t)
  if(clip.idle.masterFloor)return sampleFloor(clip,info,t)
 }
 if(clip.idle.engine)throw new Error('an engine clip has no pose keys: use planEngineClip')
 if(clip.idle.gait)return sampleGait(clip,info,t)
 const k=idleKeys(clip,info),w=idleWeights(clip,t)
 if(clip.idle.routine)return sampleRoutine(clip.idle.routine,k.base,w,info)
 if(clip.idle.exercise)return sampleExercise(clip,k.base,w,info)
 if(clip.idle.dogeza)return sampleDogeza(k,w,clip.idle.duration,lerpFrame)
 const trajectory=clip.idle.trajectory
 const channels=trajectory&&predictTrajectory(trajectory,w.time/clip.idle.duration)
 if(channels){
  // The network changes timing between extrema. The multiplier vanishes at
  // both ends, preserving the requested travel, the beat and planted feet.
  w.sway+=2*clamp(channels[11],-.48,.48)*w.sway*(1-w.sway)
  w.breath+=clamp(channels[12],-.8,.8)*w.breath*(1-w.breath)
 }
 let frame=k.from&&k.to?lerpFrame(k.from,k.to,w.sway):structuredClone(k.base)
 if(k.inhale&&w.breath){
  frame=addDelta(frame,k.base,k.inhale,w.breath)
  for(const s of ['left','right'])if(frame.hands?.[s]?.q){const q=new Quaternion().fromArray(frame.hands[s].q).normalize();frame.hands[s].q=q.toArray()}
 }
 if(channels)frame=applyTrajectory(clip,frame,info,channels)
 return {...frame,weight:1,phase:'idle',layers:w}
}

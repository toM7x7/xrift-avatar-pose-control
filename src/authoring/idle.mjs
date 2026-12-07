// Idle loops: one base key plus periodic layers (breathing, a slow weight shift),
// sampled at any time on a closed loop, so the frame at t=duration equals the frame
// at t=0 and the clip repeats without a seam. Partial keys (inhale, weight shift)
// are merged over the base key before they are resolved, so they only name what moves.
import {Quaternion} from 'three'
import {clamp,finite} from './math.mjs'
import {lerpFrame,resolveKey} from './clip.mjs'

const TAU=Math.PI*2
const isPlain=v=>v&&typeof v==='object'&&!Array.isArray(v)

/** Deep merge of authored keys: objects merge, arrays and numbers replace. */
export function mergeKey(base,over){
 if(!isPlain(base))return structuredClone(over)
 if(!isPlain(over))return over===undefined?structuredClone(base):structuredClone(over)
 const out={}
 for(const k of new Set([...Object.keys(base),...Object.keys(over)]))out[k]=k in over?(isPlain(base[k])&&isPlain(over[k])?mergeKey(base[k],over[k]):structuredClone(over[k])):structuredClone(base[k])
 return out
}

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
 const I=clip.idle,D=finite(I?.duration,0),errors=[]
 if(!(D>0))errors.push('idle.duration must be > 0')
 const divides=(p,name)=>{const n=D/p;if(!(p>0)||Math.abs(n-Math.round(n))>1e-9)errors.push(`${name} period ${p} does not divide the loop ${D}`);return Math.round(n)}
 if(I?.breath){const n=divides(finite(I.breath.period,4),'breath'),m=I.breath.depths?.length??1;if(n%m)errors.push(`breath depths (${m}) do not fit the ${n} breaths of the loop`)}
 if(I?.sway)divides(finite(I.sway.period,D),'sway')
 for(const name of [I?.base,I?.breath?.key,I?.sway?.from,I?.sway?.to].filter(Boolean))if(!clip.keys[name])errors.push(`missing key ${name}`)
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
 const k=idleKeys(clip,info),w=idleWeights(clip,t)
 let frame=k.from&&k.to?lerpFrame(k.from,k.to,w.sway):structuredClone(k.base)
 if(k.inhale&&w.breath){
  frame=addDelta(frame,k.base,k.inhale,w.breath)
  for(const s of ['left','right'])if(frame.hands?.[s]?.q){const q=new Quaternion().fromArray(frame.hands[s].q).normalize();frame.hands[s].q=q.toArray()}
 }
 return {...frame,weight:1,phase:'idle',layers:w}
}

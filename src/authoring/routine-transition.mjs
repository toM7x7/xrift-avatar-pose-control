import {arm} from './item-motion.mjs'

// Standing gestures with stationary feet. Unlisted actions retain their
// authored contact, beat, release and landing schedules.
const standing=new Set(['wave','cheer','open','reach','scratch','nod','tilt','turn','proud','sad','shock','sway','bow'])
const eligible=step=>!step.play&&step.row.every(k=>standing.has(k))

// Opt in on a compiled routine, never on an unvalidated intent or URL.
// No overlap across the loop seam. Start, peak and end times stay fixed.
export function connectScenes(steps){
 if(!steps)return 0
 let count=0
 for(let i=1;i<steps.length;i++){
  const a=steps[i-1],b=steps[i]
  if(eligible(a)&&eligible(b)){
   b.transitionIn=true
   count++
  }
 }
 return count
}

const span=.31
const ease=x=>x*x*x*(10+x*(-15+6*x))
// Ease local playback to a hold at 23% from either edge. Integrating
// 1-smootherstep keeps velocity and acceleration continuous at both ends.
function inside(x){
 const t=Math.min(1,x/.16)
 return span-.16*(t-t**4*(2.5-3*t+t*t))
}
const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f)

export function transitionFrame(steps,base,w,info,sample){
 for(let i=1;i<steps.length;i++){
  const b=steps[i]
  if(!b.transitionIn)continue
  const a=steps[i-1]
  const dt=w.time-b.start
  const left=span*a.length,right=span*b.length
  if(dt<=-left||dt>=right)continue
  const x=(dt+left)/(left+right)
  const from={},to={}
  const f=sample(a,base,w,info,1-inside((dt+left)/a.length),from)
  const g=sample(b,base,w,info,inside((right-dt)/b.length),to)
  // Gaze leads the trunk. Arms trail it, without retiming either extreme.
  const lead=.24*x*(1-x)
  f.head.rot=mix(f.head.rot,g.head.rot,ease(x+lead))
  f.torso.rot=mix(f.torso.rot,g.torso.rot,ease(x))
  f.pelvis.rot=mix(f.pelvis.rot,g.pelvis.rot,ease(x))
  f.pelvis.offset=mix(f.pelvis.offset,g.pelvis.offset,ease(x))
  // Interpolate shoulder and elbow controls before wrist IK, so the
  // hands travel around the chest rather than cutting through it.
  for(const [side,d] of [['left',1],['right',-1]]){
   const t=ease(x-lead)
   arm(f,info,side,d,...mix(from[side],to[side],t))
   // The new temple brush has a distinct grip. Keeping the outgoing
   // fingers for the whole blend snaps them shut on the next frame.
   for(const [name,finger] of Object.entries(f.fingers[side])){
    const other=g.fingers[side][name]
    for(const channel of ['curl','spread'])
     finger[channel]+=t*(other[channel]-finger[channel])
   }
  }
  return {...f,weight:1,phase:'idle',layers:w}
 }
}

// A taut arm loses its support. Start the fall on the landing frame.
// Keep the knee track's actual feet and heel roll, and let the last
// shoulder movement overlap that descent. No support transfer in air.
import {lerpFrame} from './clip.mjs'

function fade(x){
 const t=Math.max(0,Math.min(1,x))
 return t*t*t*(10+t*(-15+6*t))
}
export function stringFall(steps,i,base,w,info,sample){
 const j=steps[i].strings?i:i-1
 const a=steps[j],b=steps[j+1]
 if(!a?.strings||!b||b.row[0]!=='collapse'||(!a.air&&a.row[0]!=='limp'))return
 const t=w.time-a.start-a.strings.end
 if(t<=1e-8||w.time>=b.start+.33*b.length)return
 const fall=sample(b,base,w,info,Math.min(.33,t/b.length))
 const span=.123*b.length
 if(t>=span)return fall
 // Keep the squash through the low point of the landing. Its actual
 // time depends on the speed before the drop, not the fall's speed.
 const fraction={drifter:.328,limp:.24,puppet:.28,tangle:.28,beamup:.345}
 const brace=(a.length-a.strings.end)*fraction[a.row[0]]
 // Bring the last pull to rest over several frames. A hard stop at
 // the low point transfers the wrist velocity to a single sample.
 const half=Math.min(.74*brace,.42*span)
 const delay=brace-half
 const x=Math.max(0,Math.min(1,(t-delay)/(2*half)))
 const progress=x*(1-x**3*(2.5-3*x+x*x))
 const u=a.strings.end+Math.min(t,delay)+2*half*progress
 const prior=sample(a,base,w,info,u/a.length)
 const k=fade(t/span)
 prior.feet=fall.feet
 const next=lerpFrame(prior,fall,k)
 for(const key of ['head','torso','hands','elbows','clavicles','fingers'])fall[key]=next[key]
 // A convex blend would re-lift the waist when a quick landing meets
 // a slow collapse. Use a smooth lower envelope as the knees take over.
 const held=prior.pelvis.offset[1],drop=fall.pelvis.offset[1]
 const width=.052*fade(t/.15)
 const overlap=width?Math.max(0,1-Math.abs(drop-held)/width):0
 fall.pelvis.offset=next.pelvis.offset
 fall.pelvis.offset[1]=Math.min(held,drop)-width*overlap*overlap/4
 fall.pelvis.rot=next.pelvis.rot
 if(prior.armPlan){
  fall.armPlan=prior.armPlan
  for(const side of ['left','right']){
   const plan=fall.armPlan[side]
   if(plan)plan.blend*=1-k
   fall.hands[side].reachArc=(1-k)*(prior.hands[side].reachArc??0)
  }
 }
 return fall
}

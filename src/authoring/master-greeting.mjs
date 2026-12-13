import {arm,makeExercise} from './item-motion.mjs'
import {resolveKey} from './clip.mjs'
const cues={R01:['やっほー',1.95],R06:['またね',2.9],R11:['うん',.9],R12:['わかる',1.75]}
export function makeGreeting(id){
 if(!Object.hasOwn(cues,id))throw Error('Unknown greeting')
 const clip=makeExercise({motion:'stretch'})
 delete clip.idle.exercise
 const [title,duration]=cues[id]
 return {...clip,id,title,idle:{...clip.idle,duration,masterGreeting:id}}
}
function ease(x){
 const t=Math.min(1,Math.max(0,x))
 return t*t*t*(10+t*(-15+6*t))
}
export function sampleGreeting(clip,info,t){
 const {duration,masterGreeting:id}=clip.idle
 const time=((t%duration)+duration)%duration,u=time/duration
 const f=resolveKey(clip.keys.base,info)
 const pulse=(a,b,c,d)=>ease((u-a)/(b-a))-ease((u-c)/(d-c))
 const twice=id==='R12',far=id==='R01'
 const lean=twice?pulse(0,.32,.72,1):0
 const nod=twice?12*pulse(.06,.22,.24,.425)+23*pulse(.44,.64,.67,.98):id==='R11'?14*pulse(.04,.34,.38,.98):0
 const raised=far?pulse(.01,.26,.74,.99):id==='R06'?pulse(.01,.2,.54,.76)+.81*pulse(.67,.79,.83,1):0
 const last=id==='R06'?pulse(.65,.76,.88,1):0
 f.pelvis={offset:[-.034*raised,-.043-.018*lean,-.022],rot:[0,2*lean,0]}
 f.torso.rot=[-8*raised,9*lean,-4*raised]
 f.head.rot=[0,nod+3*lean,9*last]
 for(const [s,d] of [['left',1],['right',-1]]){
  const a=d===1?0:raised
  const wave=far?Math.sin(8*Math.PI*(u-.25)):Math.sin(10*Math.PI*(u-.17))
  arm(f,info,s,d,16+a*((far?85:61)+(far?14:10)*wave),8+a*(far?14:21),23+a*(far?49:79),a*21,1.5,0,a)
 }
 return {...f,weight:1,phase:'idle',layers:{time,breath:0,sway:.5}}
}

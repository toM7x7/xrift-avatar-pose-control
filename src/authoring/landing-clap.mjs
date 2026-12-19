// The feet follow the original ballistic arc. Start gathering the hands
// just before its apex and let the first clap land on bent knees.
import {lerpFrame} from './clip.mjs'
import {touchdown} from './body-scenes.mjs'

const frame=t=>Math.round(t*60)/60
const ease=x=>{const t=Math.min(1,Math.max(0,x));return t*t*t*(10+t*(-15+6*t))}

export function connectApplause(steps,intent){
 let time=0
 for(const [i,step] of steps.entries()){
  if(intent['sync'+(i+2)]==='touch'){
   const next=steps[i+1]
   const end=frame(touchdown(step))
   // Offset the stroke by the approach width. Even in slow motion
   // the palms must remain apart until both feet have come down.
   const lead=frame(next.peak*next.length)
   const skip=lead-(lead>1.15?6:5)/60
   step.jumpLength=step.length
   step.peak*=step.length/end
   step.applause=true
   step.adjusted=true
   step.length=end
   next.afterJump={length:next.length,skip}
   next.peak=(next.peak*next.length-skip)/(next.length-skip)
   next.length-=skip
  }
  step.start=time
  time+=step.length
 }
 return time
}

export function sampleApplause(a,b,base,w,info,sample){
 const dt=w.time-b.start,{length,skip}=b.afterJump
 const arms=ease((dt+.69)/.41)
 if(arms===0)return sample(a,base,w,info,(w.time-a.start)/a.length)
 const clapping=sample(b,base,w,info,(dt+skip)/length)
 // Continue through compression and transfer to the standing rhythm.
 const legs=ease((dt-.12)/.38)
 if(legs===1)return clapping
 const jump=sample(a,base,w,info,(w.time-a.start)/a.length)
 const body=legs?lerpFrame(jump,clapping,legs):jump
 const dy=body.pelvis.offset[1]-clapping.pelvis.offset[1]
 const dz=body.pelvis.offset[2]-clapping.pelvis.offset[2]
 for(const side of ['left','right']){
  const pos=clapping.hands[side].position
  pos[1]+=dy
  pos[2]+=dz
 }
 const upper=arms===1?clapping:lerpFrame(jump,clapping,arms)
 for(const key of ['hands','clavicles','fingers','elbows'])body[key]=upper[key]
 return body
}

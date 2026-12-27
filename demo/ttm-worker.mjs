import {pulseFocus} from '../src/authoring/pulse-mark.mjs'
import {learnedPeak} from '../src/authoring/dynamic-intent.mjs'
import {parseMotion} from '../src/authoring/motion-intent.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {perform} from '../src/authoring/perform.mjs'

self.onmessage=async ({data})=>{
 try{
  const interactive=data?.type==='perform'
  const input=interactive||data?.type==='review'?data.intent:data
  const progress=(value,label)=>{if(interactive)self.postMessage({type:'progress',value,label})}
  const result=perform(typeof input==='string'?parseMotion(input):input,
   {brief:data?.brief,seed:interactive?data.seed:0,progress})
  const {intent,clip,failed,bodies,issues,critic,arrangement}=result
  if(failed)throw new Error('品質検査で要修正　'+issues.join('、'))
  progress(89,'関節の動きをVRMAに書き出しています')
  const bytes=bakeVrma(clip)
  const {duration:seconds,sway,breath,gait,engine}=clip.idle
  const scenes=clip.idle.routine?.map(step=>{
   if(step.nuance)return step.start+step.nuance.peak
   if(step.pulse)return pulseFocus(step)
   const {start,length,row,beats,peak:marker}=step
   return start+length*(marker??(row.includes('shock')?.32:beats===2&&(row.includes('dip')||row.includes('dance'))?.25:.5))
  })
  const peak=clip.idle.learned?seconds*learnedPeak[intent.motion]:scenes?scenes[0]:clip.idle.exercise?seconds*clip.idle.exercise.peak:
   gait||engine?seconds*.375:intent.motion==='wave'?sway.period/4:breath.period*breath.inhaleShare
  self.postMessage({intent,critic,arrangement,bytes,id:clip.id,seconds,peak,scenes,starts:clip.idle.routine?.map(s=>s.start),scores:bodies.map(b=>b.score),issues},[bytes.buffer])
 }catch(e){self.postMessage({error:e.message})}
}

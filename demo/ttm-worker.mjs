import {learnedPeak} from '../src/authoring/dynamic-intent.mjs'
import {parseMotion,makeMotion} from '../src/authoring/motion-intent.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'

self.onmessage=({data})=>{
 try{
  const intent=data?.motion==='routine'?data:parseMotion(data)
  const clip=makeMotion(intent)
  const {out,failed}=reviewLoop(clip)
  const bodies=Object.values(out.bodies)
  const issues=[...new Set(bodies.flatMap(b=>b.verdicts.filter(v=>['fail','warn'].includes(v.status)).map(v=>v.metric)))]
  if(failed)throw new Error('品質検査で要修正　'+issues.join('、'))
  const bytes=bakeVrma(clip)
  const {duration:seconds,sway,breath,gait}=clip.idle
  const first=clip.idle.routine?.[0]
  const peak=clip.idle.learned?seconds*learnedPeak[intent.motion]:first?first.length*(first.beats===2&&first.row.includes('dip')?.25:.5):clip.idle.exercise?seconds*clip.idle.exercise.peak:
   gait?seconds*.375:intent.motion==='wave'?sway.period/4:breath.period*breath.inhaleShare
  self.postMessage({intent,bytes,id:clip.id,seconds,peak,scores:bodies.map(b=>b.score),issues},[bytes.buffer])
 }catch(e){self.postMessage({error:e.message})}
}

import {learnedPeak} from '../src/authoring/dynamic-intent.mjs'
import {parseMotion} from '../src/authoring/motion-intent.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {directAndReview} from '../src/authoring/critic.mjs'

import {browserGenerator} from '../service/sprong-runtime.mjs'
import {arrangeWithModel} from '../src/authoring/sprong.mjs'

self.onmessage=async ({data})=>{
 try{
  const model=data?.type==='sprong'
  const input=model||data?.type==='review'?data.intent:data
  let result=directAndReview(
   typeof input==='string'?parseMotion(input):input,data?.type==='review'?data.brief:null)
  if(model)result=arrangeWithModel(result,data.seed,await browserGenerator())
  const {intent,clip,failed,bodies,issues,critic,arrangement}=result
  if(failed)throw new Error('品質検査で要修正　'+issues.join('、'))
  const bytes=bakeVrma(clip)
  const {duration:seconds,sway,breath,gait}=clip.idle
  const scenes=clip.idle.routine?.map(({start,length,row,beats,peak:marker})=>
   start+length*(marker??(row.includes('shock')?.32:beats===2&&(row.includes('dip')||row.includes('dance'))?.25:.5)))
  const peak=clip.idle.learned?seconds*learnedPeak[intent.motion]:scenes?scenes[0]:clip.idle.exercise?seconds*clip.idle.exercise.peak:
   gait?seconds*.375:intent.motion==='wave'?sway.period/4:breath.period*breath.inhaleShare
  self.postMessage({intent,critic,arrangement,bytes,id:clip.id,seconds,peak,scenes,scores:bodies.map(b=>b.score),issues},[bytes.buffer])
 }catch(e){self.postMessage({error:e.message})}
}

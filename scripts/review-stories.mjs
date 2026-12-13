import {probes,fresh,novel,grade} from './audit-stories.mjs'
import {readRequest} from '../service/request.mjs'
import {validateRoutine,routineFields} from '../src/authoring/routine.mjs'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
const seen=new Set()
let speed=0,slide=0,frames=0,count=0,fails=0,min=20
for(const [s,a,b] of [...probes,...fresh,...novel]){
 const intent=readRequest(s).intent
 if(!grade(intent,a,b)||seen.has(JSON.stringify(intent))||!intent.plan)continue
 seen.add(JSON.stringify(intent))
 validateRoutine(intent)
 for(const edge of [null,0,-1]){
 const r={...intent}
 if(edge!==null)for(const f of routineFields(r))r[f.key]=f.options.at(edge).value
 const {out,failed}=reviewLoop(makeMotion(r))
 for(const e of Object.values(out.bodies)){
  min=Math.min(min,parseFloat(e.score));speed=Math.max(speed,e.maxSpeed.value)
  slide=Math.max(slide,e.maxSlide);frames+=e.frames;count++
 }
 if(failed){console.log('fail',s,edge);fails++}
 }
 console.log(intent.plan,count)
}
console.log({speed,slide,min,frames,count,fails})
if(fails||!count||!Number.isFinite(min))process.exitCode=1

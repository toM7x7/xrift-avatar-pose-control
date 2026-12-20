import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from './aerial-metrics.mjs'
import {invertTakes,inversion} from './invert-gallery.mjs'
import {glides} from './jet-metrics.mjs'
import {invertMeasures,checkInvert} from './invert-metrics.mjs'

import {flightTakes,allFlights} from './invert-flight.mjs'
const hybrid=process.argv.includes('--hybrid')
const teacher=process.argv.includes('--teacher')
if(teacher)globalThis.__AIR_TEACHERS__=true
const quick=process.argv.includes('--quick')
const part=process.argv.find(v=>v.startsWith('--part='))?.slice(7)??'1/1'
const [index,count]=part.split('/').map(Number)
assert.ok(Number.isInteger(count)&&Number.isInteger(index)&&count>=1&&count<=32&&index>=1&&index<=count&&(!quick||count===1))
const root='artifacts/air/invert-'+(hybrid?'flight-':'')+(teacher?'teacher':'model')+(quick?'-quick':'')
mkdirSync(root,{recursive:true})
const data=[],cases=hybrid?(quick?flightTakes:allFlights()):quick?invertTakes:[]
// Every single-scene control combination, without aliases for a default.
if(!quick&&!hybrid){
 const hold=[null,'short','long'],sizes=[null,'soft','strong']
 for(const rate of [null,'slow','fast']){
  for(const h of hold)cases.push(inversion(null,null,rate,h))
  for(const size of sizes){
   for(const h of hold){
    cases.push(inversion('straddle',size,rate,h))
    for(const dir of [null,'left'])cases.push(inversion('split',size,rate,h,null,dir))
    for(const spin of [null,'left1','left2','right1','right2'])cases.push(inversion('float',size,rate,h,null,null,spin))
   }
   for(const dir of [null,'left'])for(const n of [1,2,3])cases.push(inversion('pedal',size,rate,null,n,dir))
  }
 }
}
for(const [j,intent] of cases.entries()){
 if(j%count!==index-1)continue
 const clip=makeRoutine(intent)
 const {out:{bodies}}=reviewLoop(clip)
 const checks=Object.values(bodies)
 const issues=checks.flatMap(b=>b.verdicts.filter(v=>['warn','fail'].includes(v.status)))
 const bytes=bakeVrma(clip)
 const digest=createHash('sha256').update(bytes).digest('hex')
 const motion=await readAir(bytes,{gestures:true,balance:true,music:true,glides:glides(clip.idle.routine)})
 let m
 try{
  const step=clip.idle.routine.at(-1)
  m=invertMeasures(motion.frames,step)
  checkInvert(step,m)
  assert.ok(motion.traits.seam<1e-6&&motion.traits.maxStep<24,'loop or angular jump')
 }catch(e){issues.push(e.message)}
 const row={intent,issues,digest,m,frames:motion.frames.length,duration:clip.idle.duration,
  speed:Math.max(...checks.map(b=>b.maxSpeed.value)),slide:Math.max(...checks.map(b=>b.maxSlide)),
  wrist:Math.max(...checks.flatMap(b=>b.verdicts.filter(v=>v.metric==='wristDeviationDeg').map(v=>v.value)))}
 data.push(row)
 if(issues.length)console.log('REVIEW',JSON.stringify(intent),JSON.stringify(issues[0]))
 if(quick&&!issues.length)writeFileSync(root+'/'+String(data.length).padStart(2,'0')+'.vrma',bytes)
}
const failed=data.filter(r=>r.issues.length).length
writeFileSync(root+'/audit'+(count>1?'-'+index+'-of-'+count:'')+'.json',JSON.stringify(data,null,2)+'\n')
const unique=new Set(data.map(r=>r.digest)).size
console.log(JSON.stringify({count:data.length,failed,unique,frames:data.reduce((n,r)=>n+r.frames,0),
 speed:Math.max(...data.map(r=>r.speed)),slide:Math.max(...data.map(r=>r.slide)),
 wrist:Math.max(...data.map(r=>r.wrist))}))
assert.equal(failed,0)
assert.equal(data.length,unique)
assert.equal(cases.length,hybrid?(quick?12:1215):quick?30:279)

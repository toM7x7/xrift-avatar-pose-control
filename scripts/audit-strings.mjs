import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir,checkAir} from './aerial-metrics.mjs'
import {take,stringTakes} from './strings-gallery.mjs'
import {stringMeasures,checkStrings} from './strings-metrics.mjs'

const teacher=process.argv.includes('--teacher')
if(teacher)globalThis.__AIR_TEACHERS__=true
const quick=process.argv.includes('--quick')
const part=process.argv.find(v=>v.startsWith('--part='))?.slice(7)??'1/1'
const [index,count]=part.split('/').map(Number)
assert.ok(Number.isInteger(count)&&Number.isInteger(index)&&count>=1&&count<=32&&index>=1&&index<=count&&(!quick||count===1))
const root='artifacts/air/strings-'+(teacher?'teacher':'model')+(quick?'-quick':'')
mkdirSync(root,{recursive:true})
const data=[],cases=quick?stringTakes:[]
if(!quick){
 for(const hand1 of [null,'left'])for(const rate1 of [null,'slow','fast']){
  const opts={...hand1&&{hand1},...rate1&&{rate1}}
  for(const beats1 of [null,'2','3']){
   const n={...opts,...beats1&&{beats1}}
   for(const look1 of [null,'up','low'])cases.push(take('shutter',{...n,...look1&&{look1}}))
   for(const plan of ['limp','puller'])cases.push(take(plan,n))
  }
  for(const spin1 of [null,'left1','right1'])for(const size1 of [null,'strong','soft']){
   for(const hold1 of [null,'long','short'])for(const plan of ['puppet','tangle','drifter','beamup']){
    cases.push(take(plan,{...opts,...spin1&&{spin1},...hold1&&{hold1},...size1&&{size1}}))
   }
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
 const motion=await readAir(bytes,{gestures:true,balance:true,music:true})
 let m
 try{
  const step=clip.idle.routine[0]
  if(step.air)checkAir(motion,intent)
  m=stringMeasures(motion.frames,step)
  checkStrings(motion,step,m)
 }catch(e){issues.push(e.message)}
 const row={intent,issues,digest,m,floor:motion.traits.minFeet,frames:motion.frames.length,duration:clip.idle.duration,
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
assert.equal(cases.length,quick?62:738)

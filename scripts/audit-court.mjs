import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir,checkAir} from './aerial-metrics.mjs'
import {comebackMeasures,checkComeback} from './comeback-metrics.mjs'
import {reactions,comebackTakes,arrivals} from './comeback-gallery.mjs'
import {courtTakes,action} from './court-gallery.mjs'
import {glides} from './jet-metrics.mjs'
import {courtMeasures,checkCourt} from './court-metrics.mjs'

const teacher=process.argv.includes('--teacher')
if(teacher)globalThis.__AIR_TEACHERS__=true
const quick=process.argv.includes('--quick')
const part=process.argv.find(v=>v.startsWith('--part='))?.slice(7)??'1/1'
const [index,count]=part.split('/').map(Number)
assert.ok(Number.isInteger(count)&&Number.isInteger(index)&&count>=1&&count<=32&&index>=1&&index<=count&&(!quick||count===1))
const rebound=process.argv.includes('--comeback')
const opposite=process.argv.includes('--opposite')
assert.ok(!opposite||rebound&&!quick&&!teacher)
const root='artifacts/air/'+(opposite?'opposite-':'')+(rebound?'comeback-':'court-')+(teacher?'teacher':'model')+(quick?'-quick':'')
mkdirSync(root,{recursive:true})
const data=[],cases=quick?(rebound?comebackTakes:courtTakes):[]
// Every single-scene control combination, without aliases for a default.
if(!quick){
 const sizes=[null,'soft','strong'],turns=[null,'right1','left1']
 for(const rate of [null,'slow','fast'])for(const size of sizes)for(const land of [null,'soft']){
  for(const hand of [null,'left']){
   cases.push(action('shot',hand,size,rate,land),action('spike',hand,size,rate,land))
  }
  for(const spin of turns){
   for(const hand of [null,'left','both'])cases.push(action('dunk',hand,size,rate,land,spin))
   for(const hold of [null,'short','long'])cases.push(action('comet',null,size,rate,land,spin,hold))
  }
 }
 if(opposite)cases.splice(0,cases.length,...cases.flatMap(start=>['face','evade'].map(recoil1=>({...start,recoil1,look1:start.hand1==='left'?'right':'left'}))))
 else if(rebound)cases.splice(0,cases.length,...cases.flatMap(start=>reactions.map(recoil1=>({...start,recoil1}))),...arrivals)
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
 let m,reply
 try{
  const step=clip.idle.routine.at(-1)
  if(!step.incoming){
   m=courtMeasures(motion.frames,step)
   checkAir(motion,intent)
   checkCourt(step,m)
  }
  if(rebound){
   reply=comebackMeasures(motion.frames,step)
   checkComeback(step,reply)
  }
  assert.ok(motion.traits.seam<1e-6&&motion.traits.maxStep<24,'loop or angular jump')
 }catch(e){issues.push(e.message)}
 const row={intent,issues,digest,m,reply,frames:motion.frames.length,duration:clip.idle.duration,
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
assert.equal(cases.length,opposite?792:rebound?(quick?39:1203):quick?30:396)

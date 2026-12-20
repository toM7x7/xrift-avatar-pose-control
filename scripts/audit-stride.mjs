import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from './aerial-metrics.mjs'
import {strideTakes} from './stride-gallery.mjs'
import {strideMeasures,checkStride} from './stride-metrics.mjs'

const teacher=process.argv.includes('--teacher')
if(teacher)globalThis.__AIR_TEACHERS__=true
const quick=process.argv.includes('--quick')
const part=process.argv.find(v=>v.startsWith('--part='))?.slice(7)??'1/1'
const [index,count]=part.split('/').map(Number)
assert.ok(Number.isInteger(count)&&Number.isInteger(index)&&count>=1&&count<=32&&index>=1&&index<=count&&(!quick||count===1))
const root='artifacts/air/stride-'+(teacher?'teacher':'model')+(quick?'-quick':'')
mkdirSync(root,{recursive:true})
const data=[],cases=quick?strideTakes:[]
if(!quick){
 for(const rate1 of [null,'slow','fast'])for(const size1 of [null,'soft','strong']){
  const r={motion:'routine',...rate1&&{rate1},...size1&&{size1}}
  for(const hand1 of [null,'left'])for(let n=1;n<=8;n++){
   const u={...r,beats1:String(n),...hand1&&{hand1}}
   for(const role1 of [null,'double','step','cross'])for(const snag of [false,true]){
    if(hand1&&!snag&&(role1===null||role1==='double'))continue
    const intent={...u,plan:'skip',...role1&&{role1},...snag&&{landing1:'snag'}}
    cases.push(intent)
    if(snag&&['step','cross'].includes(role1))cases.push({...intent,foot1:hand1?'right':'left'})
   }
   if(n<2)continue
   for(const moon of [false,true])for(const panic of [false,true])for(const spin1 of [null,'left1','right1']){
    cases.push({...u,plan:'skyrun',...moon&&{role1:'moon'},...panic&&{landing1:'panic'},...spin1&&{spin1}})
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
  m=strideMeasures(motion.frames,step)
  checkStride(motion,step,m)
 }catch(e){issues.push(e.message)}
 const row={intent,issues,digest,m,floor:motion.traits.minFeet,frames:motion.frames.length,duration:clip.idle.duration,
  ankle:Math.max(...checks.flatMap(b=>b.verdicts.filter(v=>v.metric==='ankleDorsiflexionDeg').map(v=>v.value))),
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
 speed:Math.max(...data.map(r=>r.speed)),slide:Math.max(...data.map(r=>r.slide)),ankle:Math.max(...data.map(r=>r.ankle)),
 wrist:Math.max(...data.map(r=>r.wrist))}))
assert.equal(failed,0)
assert.equal(data.length,unique)
assert.equal(cases.length,quick?64:2808)

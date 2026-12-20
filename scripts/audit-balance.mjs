import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from './aerial-metrics.mjs'
import {balanceTakes,balanceCase} from './balance-gallery.mjs'
import {glides} from './jet-metrics.mjs'
import {aerialMoves} from '../src/authoring/aerial.mjs'
import {balanceMeasures,checkBalance} from './balance-metrics.mjs'

const teacher=process.argv.includes('--teacher')
if(teacher)globalThis.__AIR_TEACHERS__=true
const quick=process.argv.includes('--quick')
const part=process.argv.find(v=>v.startsWith('--part='))?.slice(7)??'1/1'
const [index,count]=part.split('/').map(Number)
assert.ok(Number.isInteger(count)&&Number.isInteger(index)&&count>=1&&count<=32&&index>=1&&index<=count&&(!quick||count===1))
const root='artifacts/air/balance-'+(teacher?'teacher':'model')+(quick?'-quick':'')
mkdirSync(root,{recursive:true})
const data=[],cases=quick?balanceTakes:[]
// Standalone controls, then every launch family including the final
// touchdown in repeated jumps. Also test the matched human photo takes.
if(!quick){
 const roles=['catch','wheel','brake']
 const sizes=['soft',null,'strong']
 const rates=['slow',null,'fast']
 for(const role of roles)for(const look of ['left','right']){
  for(const size of sizes)for(const rate of rates)cases.push(balanceCase(role,size,look,rate))
 }
 for(const [i,plan] of ['jump',...aerialMoves].entries())for(const [j,role] of roles.entries()){
  for(const [k,size] of sizes.entries()){
   const look=(i+j+k)%2?'left':'right'
   const before={plan,...size&&{size1:size},...rates[(k+j)%3]&&{rate1:rates[(k+j)%3]},
    ...plan==='jump'&&{beats1:String(k+1)},...plan==='airspin'&&{turns1:'2'},
    ...plan==='flip'&&j!==0&&{flip1:'back'},...plan==='glide'&&{spin1:'left1'}}
   cases.push(balanceCase(role,size,look,rates[k],before))
  }
 }
 for(const r of balanceTakes)if(r.plan!=='balance')cases.push(r)
}
for(const [j,intent] of cases.entries()){
 if(j%count!==index-1)continue
 const clip=makeRoutine(intent)
 const {out:{bodies}}=reviewLoop(clip)
 const checks=Object.values(bodies)
 const issues=checks.flatMap(b=>b.verdicts.filter(v=>['warn','fail'].includes(v.status)))
 const bytes=bakeVrma(clip)
 const digest=createHash('sha256').update(bytes).digest('hex')
 const motion=await readAir(bytes,{gestures:true,balance:true,glides:glides(clip.idle.routine)})
 let m
 try{
  const step=clip.idle.routine.at(-1)
  m=balanceMeasures(motion.frames,step)
  checkBalance(step,m)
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
assert.equal(cases.length,quick?27:72+9*(aerialMoves.length+1))

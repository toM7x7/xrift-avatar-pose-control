// Cover every setting of partner gesture, in-place running and warp.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {encounterMoves,jogFoot} from '../src/authoring/encounter.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {encounterTakes} from './encounter-gallery.mjs'
const [tag='meet',part='1/1']=process.argv.slice(2)
const [shard,n]=part.split('/').map(Number)
assert(/^[\w-]+$/.test(tag)&&tag&&Number.isInteger(shard)&&Number.isInteger(n)&&shard>=1&&shard<=n&&n<=32)
const folder='artifacts/nuance/'+tag
mkdirSync(folder,{recursive:true})
const rows=[],all=[]
if(process.argv.includes('--quick'))all.push(...encounterTakes)
else for(const plan of encounterMoves)for(const hand1 of ['left','right'])for(const rate1 of [null,'fast','slow'])for(const size1 of [null,'strong','soft']){
 for(const extra of plan==='jog'?['2','4','6','8']:[null,'short','long'])
 all.push({motion:'routine',plan,hand1,...size1&&{size1},...rate1&&{rate1},...extra&&{[plan==='jog'?'beats1':'hold1']:extra}})
}
if(!process.argv.includes('--quick'))for(const plan of ['jog-highfive','jog-warp','warp-highfive','highfive-warp','warp-jog','highfive-jog','nuance-jog-highfive','highfive-nuance','warp-nuance','jog-nuance','jog-jog','jog-dogeza','jump-highfive','highfive-jump','warp-jump','nuance-warp']){
 all.push({motion:'routine',plan})
}
for(const [i,intent] of all.entries()){
 if(i%n!==shard-1)continue
 const clip=makeRoutine(intent)
 const samples=[]
 const e=clip.idle.routine[0].encounter
 const report=reviewLoop(clip,null,(t,rig,result,frame)=>{
  if(e?.id!=='jog'||intent.plan!=='jog')return
  samples.push({t,y:result.pelvisHeightM,k:result.bodyUnit,com:result.com.slice(),legs:result.legs,
   lifts:[1,-1].map(s=>jogFoot(e,t,s).lift)})
 })
 const bodies=Object.values(report.out.bodies)
 const issues=bodies.flatMap(b=>b.verdicts.filter(v=>v.status==='fail'||v.status==='warn'))
 const speed=Math.max(...bodies.map(b=>b.maxSpeed.value))
 const row={intent,speed,issues,score:Math.min(...bodies.map(b=>b.score)),
  bytes:bakeVrma(clip).length,slide:Math.max(...bodies.map(b=>b.maxSlide))}
 if(samples.length){
  const j=clip.idle.routine[0].encounter
  const segments=(list,test)=>list.filter((v,i)=>test(v)&&(!i||!test(list[i-1]))).length
  const count=segments(samples,f=>f.lifts[0]>.002)+segments(samples,f=>f.lifts[1]>.002)
  const air=segments(samples,f=>Math.min(...f.lifts)>.0005)
  const leg=s=>s===1?'left':'right'
  const knees=samples.flatMap(f=>Object.values(f.legs).map(x=>x.kneeFlexDeg))
  const nearest=t=>samples.reduce((p,f)=>Math.abs(t-f.t)<Math.abs(t-p.t)?f:p)
  const land=Array.from({length:j.count},(_,i)=>{
   const t=j.start+i*j.period+j.span
   const a=nearest(t),b=nearest(t+.1),side=leg(j.d*(-1)**i)
   return [a.legs[side].kneeFlexDeg,b.legs[side].kneeFlexDeg,(b.y-a.y)*1000]
  })
  row.run={count,air,maxKnee:Math.max(...knees),land}
  if(count!==j.count||air!==j.count-1)issues.push({metric:'flight',count,air})
 }
 rows.push(row)
}
writeFileSync(folder+'/meet-'+shard+'-'+n+'.json',JSON.stringify(rows,null,2)+'\n')
const failed=rows.filter(r=>r.issues.length)
console.log(tag,shard,rows.length,'issues',failed.length,'speed',Math.round(Math.max(...rows.map(r=>r.speed))))
for(const r of failed.slice(0,3))console.log(r.intent.plan,r.intent.rate1,r.intent.size1,r.issues[0].metric,Math.round(r.issues[0].value))
if(failed.length)process.exitCode=1

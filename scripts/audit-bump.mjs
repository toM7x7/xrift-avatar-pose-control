import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {writeFileSync,mkdirSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {readAir} from './aerial-metrics.mjs'
import {checkBump,bumpMeasures} from './bump-metrics.mjs'
import {bumpCases,bumpGrid} from './bump-cases.mjs'
const teacher=process.argv.includes('--teacher')
if(teacher)globalThis.__AIR_TEACHERS__=true
const args=process.argv.slice(2)
const duck=args.includes('--duck')
const all=args.includes('--all'),grid=args.includes('--grid'),quick=!all&&!grid
const [part,total]=(args.find(s=>s.startsWith('--part='))?.slice(7)??'1/1').split('/').map(Number)
assert.ok([part,total].every(Number.isInteger)&&part>=1&&part<=total&&(!quick||total===1))
const tag=args.find(s=>s.startsWith('--tag='))?.slice(6)
if(tag)assert.match(tag,/^[0-9a-z-]+$/i)
const dest='artifacts/air/'+(duck?'duck-':'bump-')+(teacher?'teacher':'model')+(grid?'-grid':all?'-all':'')+(tag?'-'+tag:'')
mkdirSync(dest,{recursive:true})
const data=[]
const jobs=[...(grid?bumpGrid(duck):bumpCases(all,duck)).entries()].filter(([i])=>i%total===part-1)
for(const [i,intent] of jobs){
 const clip=makeRoutine(intent)
 const {out:{bodies}}=reviewLoop(clip)
 const reviews=Object.values(bodies)
 const issues=reviews.flatMap(b=>b.verdicts.filter(v=>v.status==='warn'||v.status==='fail'))
 const speed=Math.max(...reviews.map(b=>b.maxSpeed.value)),slide=Math.max(...reviews.map(b=>b.maxSlide))
 const wrist=Math.max(...reviews.flatMap(b=>b.verdicts.filter(v=>v.metric==='wristDeviationDeg').map(v=>v.value)))
 const bytes=bakeVrma(clip)
 const payload=await readAir(bytes)
 const {frames}=payload
 let m
 try{
  m=bumpMeasures(intent,clip,payload)
  checkBump(m)
 }catch(e){issues.push(e.message)}
 const digest=createHash('sha256').update(bytes).digest('hex')
 data.push({intent,issues,speed,wrist,slide,m,frames:frames.length,digest})
 if(issues.length)console.log('REVIEW',i+1,intent,issues[0],m)
 if(quick&&!issues.length)writeFileSync(dest+'/'+String(i+1).padStart(2,'0')+'.vrma',bytes)
 if(!quick&&(data.length%20===0||data.length===jobs.length))console.log(part,data.length,jobs.length)
}
writeFileSync(dest+'/'+(total===1?'audit':'part-'+part)+'.json',JSON.stringify(data,null,2)+'\n')
const failed=data.filter(r=>r.issues.length)
console.log(JSON.stringify({count:data.length,bad:failed.length,unique:new Set(data.map(r=>r.digest)).size,frames:data.reduce((n,r)=>n+r.frames,0),
 speed:Math.max(...data.map(r=>r.speed)),slide:Math.max(...data.map(r=>r.slide)),wrist:Math.max(...data.map(r=>r.wrist))}))
assert.equal(failed.length,0)

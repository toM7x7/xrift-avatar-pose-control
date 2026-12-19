import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine,routineFields} from '../src/authoring/routine.mjs'
import {characterMoves} from '../src/authoring/character-actions.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from './aerial-metrics.mjs'
import {characterTakes} from './character-gallery.mjs'
import {characterMeasures,checkCharacter} from './character-metrics.mjs'

const teacher=process.argv.includes('--teacher')
if(teacher)globalThis.__AIR_TEACHERS__=true
const quick=process.argv.includes('--quick')
const root='artifacts/air/character-'+(teacher?'teacher':'model')+(quick?'-quick':'')
mkdirSync(root,{recursive:true})
function* options(intent,fields=routineFields(intent)){
 if(!fields.length){yield intent;return}
 const [{key,options:list,defaultValue},...rest]=fields
 for(const {value} of list){
  const next=value===defaultValue?intent:{...intent,[key]:value}
  yield* options(next,rest)
 }
}
const data=[],cases=quick?characterTakes:characterMoves.flatMap(plan=>[...options({motion:'routine',plan})])
for(const intent of cases){
 const clip=makeRoutine(intent)
 const {out:{bodies}}=reviewLoop(clip)
 const checks=Object.values(bodies)
 const issues=checks.flatMap(b=>b.verdicts.filter(v=>['warn','fail'].includes(v.status)))
 const bytes=bakeVrma(clip)
 const digest=createHash('sha256').update(bytes).digest('hex')
 const motion=await readAir(bytes,{gestures:true})
 let m
 try{
  const step=clip.idle.routine[0]
  m=characterMeasures(motion.frames,step)
  checkCharacter(step,m)
 }catch(e){issues.push(e.message)}
 const row={intent,issues,digest,m,frames:motion.frames.length,duration:clip.idle.duration,
  speed:Math.max(...checks.map(b=>b.maxSpeed.value)),slide:Math.max(...checks.map(b=>b.maxSlide)),
  wrist:Math.max(...checks.flatMap(b=>b.verdicts.filter(v=>v.metric==='wristDeviationDeg').map(v=>v.value)))}
 data.push(row)
 if(issues.length)console.log('REVIEW',JSON.stringify(intent),JSON.stringify(issues[0]))
 if(quick&&!issues.length)writeFileSync(root+'/'+String(data.length).padStart(2,'0')+'.vrma',bytes)
}
const failed=data.filter(r=>r.issues.length).length
writeFileSync(root+'/audit.json',JSON.stringify(data,null,2)+'\n')
const unique=new Set(data.map(r=>r.digest)).size
console.log(JSON.stringify({count:data.length,failed,unique,frames:data.reduce((n,r)=>n+r.frames,0),
 speed:Math.max(...data.map(r=>r.speed)),slide:Math.max(...data.map(r=>r.slide)),
 wrist:Math.max(...data.map(r=>r.wrist))}))
assert.equal(failed,0)
assert.equal(data.length,unique)
assert.equal(data.length,quick?15:153)

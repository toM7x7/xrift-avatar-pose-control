import {directAndReview} from '../src/authoring/critic.mjs'
import {criticBrief} from '../service/critic-brief.mjs'
import {routineFields} from '../src/authoring/routine.mjs'
import {writeFileSync} from 'node:fs'
import {development,trial,roundThree,holdout} from './audit-director.mjs'
import {grade} from './audit-stories.mjs'
import {readRequest} from '../service/request.mjs'

let frames=0,bodyChecks=0,maxSpeed=0,maxSlide=0,minScore=Infinity
const photos=new Map()
function measure(result){
 if(result.failed||result.issues.length)throw Error(JSON.stringify([result.intent,result.issues]))
 for(const b of result.bodies){
  frames+=b.frames
  bodyChecks++
  maxSpeed=Math.max(maxSpeed,b.maxSpeed.value)
  maxSlide=Math.max(maxSlide,b.maxSlide)
  minScore=Math.min(minScore,parseFloat(b.score))
 }
}
for(const set of [development,trial,roundThree,holdout]){
 let before=0,after=0,changes=0,worse=0
 for(const [text,a,b] of set){
  const {intent,roles}=readRequest(text)
  const initial=grade(intent,a,b)
  before+=+initial
  if(!roles||!intent.plan){
   after+=+initial
   console.log('skip',text,intent?.motion)
   continue
  }
  const result=directAndReview(intent,criticBrief(text,intent))
  measure(result)
  const ok=grade(result.intent,a,b)
  after+=+ok
  if(result.critic?.changed)changes++
  if(initial&&!ok)worse++
  console.log(ok?'ok':'--',text,intent.plan,result.critic?.changed?'-> '+result.intent.plan:'')
  if(!ok)continue
  const key=JSON.stringify(result.intent,Object.keys(result.intent).sort())
  if(photos.has(key))continue
  photos.set(key,result.intent)
  for(const edge of [0,-1]){
   const r={...result.intent}
   for(const f of routineFields(r))r[f.key]=f.options.at(edge).value
   measure(directAndReview(r))
  }
 }
 console.log({total:set.length,before,after,changes,worse})
 if(worse)process.exitCode=1
}
console.log({bodyChecks,frames,minScore,maxSpeed,maxSlide,distinct:photos.size})
if(!bodyChecks||!Number.isFinite(minScore))process.exitCode=1
writeFileSync('artifacts/director-photos.json',JSON.stringify([...photos.values()]))

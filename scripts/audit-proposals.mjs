// Review after tuning. Keep this separate from the sealed first-choice
// measurement. Each distinct new routine gets baked once across all prompts.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readRequest} from '../service/request.mjs'
import {otherReadings} from '../service/other-readings.mjs'
import {foldText} from '../service/nuance-features.mjs'
import {says} from './nuance-labels.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {canAnimate} from '../src/authoring/sprong.mjs'
import {decodeDraft,encodeDraft,describe} from '../service/draft.mjs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMAnimationLoaderPlugin,createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {robot} from '../service/robot.mjs'

const [out,...files]=process.argv.slice(2)
assert(out&&files.length,'Provide an output JSON file and one or more fresh judge-nuance reports')
const seen=new Set(),targets=new Map(),totals={first:0,top3:0,any:0,auto:0,choice:0,none:0}
for(const file of files){
 const {rows}=JSON.parse(readFileSync(file,'utf8'))
 for(const r of rows){
  const id=foldText(r.prompt)
  if(r.overlap||seen.has(id))continue
  seen.add(id)
  const p=readRequest(r.prompt)
  assert.deepEqual(p.intent??null,r.now.plan,'stale judge report: '+file)
  const others=p.readings??otherReadings(r.prompt,p)
  const options=[p,...p.takes??[],...others,...p.choices??[]]
  totals.first+=Number(r.now.first)
  totals.top3+=Number(r.now.any)
  totals.any+=Number(options.some(x=>says(x.intent,r.key)))
  if(p.intent)totals.auto++
  else if(p.choices?.length)totals.choice++
  else totals.none++
  for(const {intent} of options){
   if(!intent?.plan?.split('-').some(v=>['nuance','jog','highfive','warp'].includes(v)))continue
   targets.set(JSON.stringify(intent),intent)
  }
 }
}
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const loader=new GLTFLoader().register(p=>new VRMAnimationLoaderPlugin(p))
const actor=robot(),checked=[]
for(const intent of targets.values()){
 try{
  assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
  const result=perform(intent,{seed:canAnimate(intent)?-1:0})
  const bytes=bakeVrma(result.clip)
  const parsed=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  const clip=createVRMAnimationClip(parsed.userData.vrmAnimations[0],actor)
  assert(clip.validate()&&clip.tracks.length&&clip.duration>0)
  assert(Math.abs(result.clip.idle.duration-clip.duration)<.02)
  assert(clip.tracks.every(t=>t.times.every(Number.isFinite)&&t.values.every(Number.isFinite)))
  const issues=result.bodies.flatMap(b=>b.verdicts.filter(v=>['warn','fail'].includes(v.status)).map(v=>v.metric))
  checked.push({intent,sha256:digest(bytes),issues:[...new Set([...issues,...result.issues])]})
 }catch(e){checked.push({intent,issues:[e.message.slice(0,120)]})}
}
writeFileSync(out,JSON.stringify({n:seen.size,totals,checked},null,2)+'\n')
const failed=checked.filter(d=>d.issues.length)
console.log('review',seen.size,JSON.stringify(totals),'distinct',checked.length,'flagged',failed.length)
for(const issue of failed.slice(0,3))console.log(issue.intent,issue.issues[0])
if(failed.length)process.exitCode=1

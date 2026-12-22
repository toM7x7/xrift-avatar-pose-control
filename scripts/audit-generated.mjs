import {auditCache,auditVersion} from './audit-cache.mjs'
import {pulseMoves} from '../src/authoring/pulse.mjs'
const pulse=r=>r?.plan?.split('-').some(id=>pulseMoves.includes(id))
import {pulseMeasures,checkPulse} from './pulse-metrics.mjs'
import {strideMoves} from '../src/authoring/stride.mjs'
const stride=r=>r?.plan?.split('-').some(id=>strideMoves.includes(id))
import {strideMeasures,checkStride} from './stride-metrics.mjs'
import {stringMoves} from '../src/authoring/strings.mjs'
const strings=r=>r?.plan?.split('-').some(id=>stringMoves.includes(id))
import {stringMeasures,checkStrings,stringSlice} from './strings-metrics.mjs'
import {courtMoves} from '../src/authoring/court.mjs'
const game=r=>r?.plan?.split('-').some(id=>courtMoves.includes(id))
import {courtMeasures,checkCourt} from './court-metrics.mjs'
import {comebackMeasures,checkComeback} from './comeback-metrics.mjs'
import {gravityMeasures,checkGravity} from './gravity-metrics.mjs'
import {invertMeasures,checkInvert} from './invert-metrics.mjs'
import {balanceMeasures,checkBalance,checkAkimbo} from './balance-metrics.mjs'
import {musicMeasures,checkMusic} from './music-metrics.mjs'
import {checkLandingClap} from './landing-metrics.mjs'
// Rehearse first choices and alternative plans. Deduplicate recipes (not
// prompts) and save numeric outcomes only. Independent runs may use --part=1/3.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {contactScene,checkBump} from './bump-metrics.mjs'
import {characterMoves,hasCharacter} from '../src/authoring/character-actions.mjs'
import {checkCharacter,characterMeasures} from './character-metrics.mjs'
import {onStage} from '../src/authoring/sky-basis.mjs'
import {waltzMeasures,checkWaltz} from './waltz-metrics.mjs'
import {heroMeasures,checkHero} from './hero-metrics.mjs'
import {checkSky,skyMeasures} from './sky-metrics.mjs'
import {isJet} from '../src/authoring/jet.mjs'
import {checkJet,jetMeasures,glides} from './jet-metrics.mjs'
import {readAir,checkSignal} from './aerial-metrics.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'

const args=process.argv.slice(2)
const [part,total]=(args.find(a=>a.startsWith('--part='))?.slice(7)??'1/1').split('/').map(Number)
assert.ok(Number.isInteger(part)&&Number.isInteger(total)&&part>=1&&part<=total)
const dst=args.find(a=>a.startsWith('--out='))?.slice(6)??'generated'
assert.match(dst,/^[a-z0-9-]+$/i)
const out='artifacts/air/'+dst
mkdirSync(out,{recursive:true})
const queue=new Map()
const code=entry=>JSON.stringify(Object.entries(entry).sort(([a],[b])=>a.localeCompare(b,'en')))
const sets=args.filter(a=>!a.startsWith('--'))
const gallery=args.find(a=>a.startsWith('--gallery='))?.slice(10)
const galleries=['pulse','pulse-links','stride','stride-links','strings','invert','court']
// --intents=file.json audits a plain list of movements, for combinations no gallery contains yet.
const list=args.find(a=>a.startsWith('--intents='))?.slice(10)
assert.ok(sets.length||list||galleries.includes(gallery))
let prompts=0,alternatives=0,distinct=0
if(gallery){
 assert.ok(galleries.includes(gallery))
 const scenes=gallery==='pulse-links'?(await import('./pulse-scenes.mjs')).pulseLinks():
  gallery==='pulse'?(await import('./pulse-scenes.mjs')).pulseScenes:
  gallery==='stride-links'?(await import('./stride-scenes.mjs')).strideLinks():
  gallery==='stride'?(await import('./stride-scenes.mjs')).strideScenes:
  gallery==='strings'?(await import('./strings-scenes.mjs')).stringScenes:gallery==='court'?(await import('./court-scenes.mjs')).gameScenes:(await import('./invert-scenes.mjs')).invertScenes
 for(const [i,intent] of scenes.entries()){
  queue.set(code(intent),{intent,uses:[['gallery-'+gallery,i,0]]})
  prompts++
 }
}
if(list)for(const [i,intent] of JSON.parse(read(list,'utf8')).entries()){
 queue.set(code(intent),{intent,uses:[['list',i,0]]})
 prompts++
}
for(const name of sets){
 assert.match(name,/^air-[a-z0-9-]+$/)
 const rows=JSON.parse(read('scripts/'+name+'.json','utf8'))
 for(const [i,[group,text,want]] of rows.entries()){
  if(want.startsWith('!'))continue
  const {intent,takes=[]}=readRequest(text)
  if(!intent||intent.motion!=='routine')throw Error('no routine '+name+' '+i)
  prompts++
  const seen=new Set(),plans=new Set()
  for(const [j,row] of [intent,...takes.map(r=>r.intent)].entries()){
   const key=code(row)
   if(seen.has(key))continue
   plans.add(row.plan)
   seen.add(key)
   if(j)alternatives++
   if(!queue.has(key))queue.set(key,{intent:row,uses:[]})
   queue.get(key).uses.push([name,i,j])
  }
  if(plans.size>=3)distinct++
 }
}
const entries=[...queue.values()]
let primary=entries.filter(r=>r.uses.some(u=>!u[2])).length
console.log({prompts,alternatives,distinct,primary,recipes:entries.length,part,total})
const partition=entries.filter((_,i)=>i%total===part-1)
const limit=Number(args.find(a=>a.startsWith('--limit='))?.slice(8)??Number.MAX_SAFE_INTEGER)
assert.ok(Number.isSafeInteger(limit)&&limit>0)
const jobs=partition.slice(0,limit)
const cache=args.includes('--reuse')?auditCache('artifacts/audit-cache',auditVersion()):null
const stem=out+'/'+part+(limit<partition.length?'-sample':'')
const start=performance.now()
let reused=0
const quiet=args.includes('--brief')
let complete=0
async function inspect({intent,uses}){
 const issues=[]
 const result={intent,uses,issues}
 try{
  assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
  const {clip,bodies,arrangement,failed,intent:applied}=perform(intent)
  assert.ok(!failed)
  assert.deepEqual(applied,intent)
  for(const b of bodies)for(const v of b.verdicts)if(['fail','warn'].includes(v.status))issues.push(v)
  const bytes=bakeVrma(clip)
  const digest=createHash('sha256').update(bytes).digest('hex')
  const upside=intent.plan.split('-').some(id=>id==='gravity'||id==='invert')
  const balance=upside||game(intent)||strings(intent)||stride(intent)||pulse(intent)||intent.plan.split('-').includes('balance')
  const music=upside||game(intent)||strings(intent)||stride(intent)||pulse(intent)||intent.plan.split('-').some(id=>id==='violin'||id==='conduct')
  const {frames,traits}=await readAir(bytes,{balance,music,gestures:balance||music||hasCharacter(intent.plan)||intent.plan.split('-').some(id=>id==='hero'||id==='kneel'||isJet(id)||onStage(id)),glides:glides(clip.idle.routine)})
  const {maxStep,seam,minHead,minHands,yaw,pitch,roll}=traits
  const slide=Math.max(...bodies.map(b=>b.maxSlide))
  const speed=Math.max(...bodies.map(b=>b.maxSpeed.value))
  const floor=Math.max(...bodies.map(b=>b.floor?.sceneFloorPenetrationMm??0))
  let turns=0,rolls=0,barrels=0
  const jumps=[]
  for(const [idx,step] of clip.idle.routine.entries()){
   if(step.afterJump){
    const check=checkLandingClap({frames,traits},clip.idle.routine[idx-1],step)
    ;(result.touch??=[]).push({scene:idx+1,...check})
   }
   if(step.air?.impact||step.bump){
    const contact=contactScene(frames,clip.idle.routine,idx)
    checkBump(contact)
    ;(result.contacts??=[]).push({scene:idx+1,...contact})
   }
   if(characterMoves.includes(step.row[0])){
    const measured=characterMeasures(frames,step)
    checkCharacter(step,measured)
    ;(result.characters??=[]).push({scene:idx+1,...measured})
   }
   if(step.role==='akimbo'){
    ;(result.waist??=[]).push({scene:idx+1,...checkAkimbo(frames,step)})
   }
   if(step.invert){
    const m=invertMeasures(frames,step)
    checkInvert(step,m)
    ;(result.invert??=[]).push({scene:idx+1,...m})
    turns+=step.invert.turns
   }
   if(step.gravity){
    const m=gravityMeasures(frames,step)
    checkGravity(step,m)
    ;(result.gravity??=[]).push({scene:idx+1,...m})
    turns+=step.gravity.turns
   }
   if(step.balance){
    const m=balanceMeasures(frames,step)
    checkBalance(step,m)
    ;(result.balance??=[]).push({scene:idx+1,...m})
   }
   if(step.music){
    const m=musicMeasures(frames,step)
    checkMusic(step,m)
    ;(result.music??=[]).push({scene:idx+1,...m})
   }
   if(step.waltz){
    const m=waltzMeasures(frames,step)
    checkWaltz(step,m)
    ;(result.waltz??=[]).push({scene:idx+1,...m})
   }
   if(step.hero){
    const m=heroMeasures(frames,step)
    checkHero(step,m)
    ;(result.hero??=[]).push({scene:idx+1,...m})
    turns+=step.hero.spin
    if(m.flights)jumps.push([m.peak])
   }
   if(step.pulse){
    const m=pulseMeasures(frames,step)
    checkPulse({traits},step,m)
    ;(result.pulses??=[]).push({scene:idx+1,...m})
   }
   if(step.strides){
    const m=strideMeasures(frames,step)
    checkStride({traits},step,m)
    ;(result.strides??=[]).push({scene:idx+1,...m})
   }
   if(step.strings){
    const m=stringMeasures(frames,step)
    const window=stringSlice(frames,traits,step,clip.idle.routine[idx+1])
    checkStrings(window,step,m)
    ;(result.strings??=[]).push({scene:idx+1,...m})
   }
   if(step.air?.court){
    const m=courtMeasures(frames,step)
    checkCourt(step,m)
    ;(result.court??=[]).push({scene:idx+1,...m})
   }
   if(step.incoming||step.air?.court&&step.air.recoil){
    const m=comebackMeasures(frames,step)
    checkComeback(step,m)
    ;(result.responses??=[]).push({scene:idx+1,...m})
   }
   if(!step.air)continue
   const {air,start,row}=step
   if(onStage(row[0])){
    const m=skyMeasures(frames,step)
    checkSky(step,m)
    ;(result.sky??=[]).push({scene:idx+1,...m})
   }
   if(isJet(row[0])){
    const m=jetMeasures(frames,step)
    checkJet(step,m)
    ;(result.flights??=[]).push({scene:idx+1,...m})
   }
   if(row[0]==='glide'){
    if(air.spin)barrels+=air.spin==='left1'?-1:1
   }else if(row[0]==='airspin'||row[0]==='spinkick'||air.spin)turns+=air.turns*air.direction
   if(row[0]==='flip')rolls+=air.flip
   const key=intent['signal'+(idx+1)]
   if(key){
    assert.equal(row[0],'levitate')
    const [seg]=air.segments
    const reach=checkSignal(frames,key,{...seg,start:start+seg.start})
    ;(result.gestures??=[]).push({scene:idx+1,key,...reach})
   }
   const peaks=[]
   for(const {start:a,end:b} of air.segments){
    const lo=Math.round(60*(start+a)),hi=Math.round(60*(start+b))
    const peak=Math.max(...frames.slice(lo,hi+1).map(f=>f.clearance))
    if(!(peak>.06))issues.push({scene:idx+1,height:peak})
    // A rebound loses height. A fresh push into the next skip
    // must instead reach the same height, verified by checkStride.
    if(!step.strides&&!step.pulse&&peaks.length&&peak>=peaks.at(-1)-.015)issues.push({scene:idx+1,damping:peak})
    peaks.push(peak)
   }
   jumps.push(peaks)
  }
  if(Math.abs(roll-360*barrels)>.1)issues.push({roll,barrels})
  if(Math.abs(yaw-360*turns)>.1||Math.abs(pitch-360*rolls)>.1)issues.push({turns,rolls,yaw,pitch})
  if(seam>1e-6||maxStep>1400/60+.001||minHead<.08||minHands<.08)issues.push({seam,maxStep,minHead,minHands})
  Object.assign(result,{digest,frames:frames.length,seconds:clip.idle.duration,seed:arrangement?.seed,slide,speed,floor,seam,maxStep,minHead,minHands,yaw,pitch,roll,jumps})
 }catch(e){issues.push(e.message.slice(0,240))}
 return result
}
const rows=[]
for(const job of jobs){
 const hit=cache?.get(job)
 if(hit){
  assert.equal(decodeDraft(encodeDraft(job.intent)),describe(job.intent))
  reused++
 }
 const row=hit??await inspect(job)
 if(!hit)cache?.put(row)
 rows.push(row)
 if(!quiet&&row.issues.length)console.log('REVIEW',JSON.stringify(row.intent),JSON.stringify(row.issues[0]).slice(0,250))
 if(++complete%10===0||complete===jobs.length){
  write(stem+'.json',JSON.stringify(rows)+'\n')
  if(!quiet)console.log(part,complete,jobs.length)
 }
}
const failures=rows.filter(r=>r.issues.length)
const summary={part,total,available:partition.length,checked:rows.length,reused,
 fresh:rows.length-reused,flagged:failures.length,partial:rows.length<partition.length,
 seconds:+((performance.now()-start)/1000).toFixed(2)}
write(stem+'-summary.json',JSON.stringify({...summary,examples:failures.slice(0,6).map(r=>[r.intent,r.issues[0]])})+'\n')
console.log(summary)
if(failures.length)process.exitCode=1

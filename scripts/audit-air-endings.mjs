// Full offline candidate selection followed by VRMA playback on a fourth rig.
import {mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {endingTakes,endShots} from './ending-gallery.mjs'
import {readAir,checkAir} from './aerial-metrics.mjs'

const out='artifacts/air/endings'
mkdirSync(out,{recursive:true})
const data=[]
for(const [i,{key,intent,start,index}] of endingTakes.entries()){
 const {clip,bodies,arrangement,failed,intent:applied}=perform(intent)
 assert.deepEqual(applied,intent)
 assert.ok(!failed)
 const issues=bodies.flatMap(b=>b.verdicts.filter(v=>['fail','warn'].includes(v.status)))
 const bytes=bakeVrma(clip)
 const digest=createHash('sha256').update(bytes).digest('hex')
 const {traits,frames}=await readAir(bytes)
 const ref=await readAir(bakeVrma(makeRoutine(start)))
 checkAir(ref,start)
 const {seam,maxStep,minHands,minHead}=traits
 const through=ref.traits.intervals.at(-1)[1]+4
 let offset=0
 for(let n=0;n<=through;n++)for(const [j,p] of ref.frames[n].xyz.entries())
  offset=Math.max(offset,p.distanceTo(frames[n].xyz[j]))
 if(offset>.001)issues.push('changed aerial '+offset)
 if(seam>1e-6||maxStep>1400/60+.001||minHands<.08||minHead<.08)issues.push({seam,maxStep,minHands,minHead})
 const file=String(i+1).padStart(2,'0')+'-'+intent.plan+'.vrma'
 const row={key,index,intent,file,digest,seed:arrangement?.seed,issues,
  from:clip.idle.routine[1].start,offset,duration:clip.idle.duration,
  slide:Math.max(...bodies.map(b=>b.maxSlide)),speed:Math.max(...bodies.map(b=>b.maxSpeed.value)),
  floor:Math.max(...bodies.map(b=>b.floor.sceneFloorPenetrationMm)),...traits}
 data.push(row)
 if(issues.length)console.error(i+1,intent.plan,issues[0])
 else writeFileSync(out+'/'+file,bytes)
}
writeFileSync(out+'/metrics.json',JSON.stringify(data,null,2)+'\n')
writeFileSync(out+'.json',JSON.stringify(data.map(e=>endShots(e.intent)),null,2)+'\n')
const failed=data.filter(r=>r.issues.length).length
console.log({cases:data.length,failed,...Object.fromEntries(['offset','slide','speed','floor','seam','maxStep'].map(k=>[k,Math.max(...data.map(d=>d[k]))]))})
if(failed)process.exitCode=1

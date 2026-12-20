// Construct movement training data only from takes with matching
// measurements, photos and approval digests.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {comebackTarget} from '../src/authoring/comeback-teacher.mjs'
import {glides} from './jet-metrics.mjs'
import {readAir,checkAir} from './aerial-metrics.mjs'
import {courtMeasures,checkCourt} from './court-metrics.mjs'
import {comebackMeasures,checkComeback} from './comeback-metrics.mjs'
import {comebackTakes} from './comeback-gallery.mjs'
import approved from './comeback-approved.json' with {type:'json'}

const hash=data=>createHash('sha256').update(data).digest('hex')

export async function approvedComeback(){
 const samples=[]
 globalThis.__AIR_TEACHERS__=true
 assert.equal(approved.length,comebackTakes.length)
 for(const [i,intent] of comebackTakes.entries()){
  const clip=makeRoutine(intent)
  const {out,failed}=reviewLoop(clip)
  assert.ok(!failed&&!Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')))
  const bytes=bakeVrma(clip),digest=hash(bytes)
  assert.deepEqual({intent,digest},approved[i],'Needs a new visual audit of take '+(i+1))
  const motion=await readAir(bytes,{gestures:true,balance:true,music:true,glides:glides(clip.idle.routine)})
  const {frames}=motion
  const step=clip.idle.routine.at(-1)
  if(step.air){
   checkAir(motion,intent)
   checkCourt(step,courtMeasures(frames,step))
  }
  assert.ok(motion.traits.seam<1e-6&&motion.traits.maxStep<24)
  checkComeback(step,comebackMeasures(frames,step))
  samples.push({intent,frames,step,key:(step.incoming??step.air).recoil})
 }
 return samples
}
export async function exportComeback(){
 const poses={}
 const keys=new Set()
 for(const {key} of await approvedComeback())keys.add(key)
 for(const key of keys){
  // Preserve the quick change of direction around the impact.
  const n=960
  poses[key]=Array.from({length:n+1},(_,j)=>comebackTarget(key,j/n).map(x=>+x.toFixed(6)))
  assert.ok(poses[key].every(row=>row.length===26&&row.every(Number.isFinite)))
  assert.ok([0,n].every(j=>poses[key][j].every(v=>v===0)))
 }
 assert.equal(Object.keys(poses).length,3)
 const packet=JSON.stringify({kind:'comeback',poses,source:hash(JSON.stringify(approved))})
 mkdirSync('artifacts/air',{recursive:true})
 writeFileSync('artifacts/air/comeback-input.json',packet)
 console.log(hash(packet),packet.length)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await exportComeback()

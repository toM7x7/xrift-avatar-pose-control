// Construct movement training data only from takes with matching
// measurements, photos and approval digests.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {courtTarget} from '../src/authoring/court-teacher.mjs'
import {glides} from './jet-metrics.mjs'
import {readAir,checkAir} from './aerial-metrics.mjs'
import {courtMeasures,checkCourt} from './court-metrics.mjs'
import {courtTakes} from './court-gallery.mjs'
import approved from './court-approved.json' with {type:'json'}

const hash=data=>createHash('sha256').update(data).digest('hex')

export async function approvedCourt(){
 const samples=[]
 globalThis.__AIR_TEACHERS__=true
 assert.equal(approved.length,courtTakes.length)
 for(const [i,intent] of courtTakes.entries()){
  const clip=makeRoutine(intent)
  const {out,failed}=reviewLoop(clip)
  assert.ok(!failed&&!Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')))
  const bytes=bakeVrma(clip),digest=hash(bytes)
  assert.deepEqual({intent,digest},approved[i],'Needs a new visual audit of take '+(i+1))
  const motion=await readAir(bytes,{gestures:true,balance:true,music:true,glides:glides(clip.idle.routine)})
  const {frames}=motion
  checkAir(motion,intent)
  const step=clip.idle.routine.at(-1)
  checkCourt(step,courtMeasures(frames,step))
  samples.push({intent,frames,step,key:step.air.court})
 }
 return samples
}
export async function exportCourt(){
 const poses={}
 const keys=new Set()
 for(const {key} of await approvedCourt())keys.add(key)
 for(const key of keys){
  // The short change from the overhead hold into the push fits inside
  // a few samples on the ordinary grid. Preserve the impulse in the wrist.
  const n=key==='comet'?960:480
  poses[key]=Array.from({length:n+1},(_,j)=>courtTarget(key,j/n).map(x=>+x.toFixed(6)))
  assert.ok(poses[key].every(row=>row.length===22&&row.every(Number.isFinite)))
  assert.ok([0,n].every(j=>poses[key][j].every(v=>v===0)))
 }
 assert.equal(Object.keys(poses).length,5)
 const packet=JSON.stringify({kind:'court',poses,source:hash(JSON.stringify(approved))})
 mkdirSync('artifacts/air',{recursive:true})
 writeFileSync('artifacts/air/court-input.json',packet)
 console.log(hash(packet),packet.length)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await exportCourt()

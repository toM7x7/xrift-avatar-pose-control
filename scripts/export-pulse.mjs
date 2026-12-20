// Construct movement training data only from takes with matching
// measurements, photos and approval digests.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {pulseTarget} from '../src/authoring/pulse-teacher.mjs'
import {readAir} from './aerial-metrics.mjs'
import {pulseMeasures,checkPulse} from './pulse-metrics.mjs'
import {pulseTakes} from './pulse-gallery.mjs'
import approved from './pulse-approved.json' with {type:'json'}

const hash=data=>createHash('sha256').update(data).digest('hex')

export async function approvedPulse(){
 const samples=[]
 globalThis.__AIR_TEACHERS__=true
 assert.equal(approved.length,pulseTakes.length)
 for(const [i,intent] of pulseTakes.entries()){
  const clip=makeRoutine(intent)
  const {out,failed}=reviewLoop(clip)
  assert.ok(!failed&&!Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')))
  const bytes=bakeVrma(clip),digest=hash(bytes)
  assert.deepEqual({intent,digest},approved[i],'Needs a new visual audit of take '+(i+1))
  const motion=await readAir(bytes,{gestures:true,balance:true,music:true})
  const {frames}=motion
  const step=clip.idle.routine.at(-1)
  checkPulse(motion,step,pulseMeasures(frames,step))
  samples.push({intent,frames,step,key:step.pulse.key})
 }
 return samples
}
export async function exportPulse(){
 const poses={}
 const keys=new Set()
 for(const {step} of await approvedPulse()){
  for(const {key} of step.pulse.pieces)if(key!=='frozen')keys.add(key)
 }
 for(const key of keys){
  // Hold out odd phases. Fast wrist changes require a fine clock.
  const n=960
  poses[key]=Array.from({length:n+1},(_,j)=>pulseTarget(key,j/n).map(x=>+x.toFixed(6)))
  assert.ok(poses[key].every(row=>row.length===42&&row.every(Number.isFinite)))
  assert.ok([0,n].every(j=>poses[key][j].every(v=>v===0)))
 }
 assert.equal(Object.keys(poses).length,12)
 const packet=JSON.stringify({kind:'pulse',poses,source:hash(JSON.stringify(approved))})
 mkdirSync('artifacts/air',{recursive:true})
 writeFileSync('artifacts/air/pulse-input.json',packet)
 console.log(hash(packet),packet.length)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await exportPulse()

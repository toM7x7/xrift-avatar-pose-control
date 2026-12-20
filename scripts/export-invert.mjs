// Construct movement training data only from takes with matching
// measurements, photos and approval digests.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {invertTarget} from '../src/authoring/invert-teacher.mjs'
import {glides} from './jet-metrics.mjs'
import {readAir} from './aerial-metrics.mjs'
import {invertMeasures,checkInvert} from './invert-metrics.mjs'
import {invertTakes} from './invert-gallery.mjs'
import approved from './invert-approved.json' with {type:'json'}

import {flightTakes} from './invert-flight.mjs'
import airborne from './invert-flight-approved.json' with {type:'json'}
const hash=data=>createHash('sha256').update(data).digest('hex')

// Primary poses train the spline model. Combined poses are measured
// from its output and contribute only to scene direction.
export const approvedInvert=()=>verified(invertTakes,approved,true)
export const approvedFlight=()=>verified(flightTakes,airborne,false)
async function verified(takes,record,teacher){
 const samples=[]
 globalThis.__AIR_TEACHERS__=teacher
 assert.equal(record.length,takes.length)
 for(const [i,intent] of takes.entries()){
  const clip=makeRoutine(intent)
  const {out,failed}=reviewLoop(clip)
  assert.ok(!failed&&!Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')))
  const bytes=bakeVrma(clip),digest=hash(bytes)
  assert.deepEqual({intent,digest},record[i],'Needs a new visual audit of take '+(i+1))
  const {frames}=await readAir(bytes,{gestures:true,balance:true,music:true,glides:glides(clip.idle.routine)})
  const step=clip.idle.routine.at(-1)
  checkInvert(step,invertMeasures(frames,step))
  samples.push({intent,frames,step,key:step.invert.key})
 }
 return samples
}
export async function exportInvert(){
 const poses={}
 const keys=new Set(['rise'])
 for(const {key} of await approvedInvert())keys.add(key)
 for(const key of keys){
  poses[key]=Array.from({length:481},(_,j)=>invertTarget(key,j/480).map(x=>+x.toFixed(6)))
  assert.ok(poses[key].every(row=>row.length===8&&row.every(Number.isFinite)))
  assert.ok([0,480].every(j=>poses[key][j].every(v=>v===0)))
 }
 assert.equal(Object.keys(poses).length,18)
 const packet=JSON.stringify({kind:'invert',poses,source:hash(JSON.stringify(approved))})
 mkdirSync('artifacts/air',{recursive:true})
 writeFileSync('artifacts/air/invert-input.json',packet)
 console.log(hash(packet),packet.length)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await exportInvert()

// Construct movement training data only from takes with matching
// measurements, photos and approval digests.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {stringTarget} from '../src/authoring/strings-teacher.mjs'
import {readAir,checkAir} from './aerial-metrics.mjs'
import {stringMeasures,checkStrings} from './strings-metrics.mjs'
import {stringTakes} from './strings-gallery.mjs'
import approved from './strings-approved.json' with {type:'json'}

const hash=data=>createHash('sha256').update(data).digest('hex')

export async function approvedStrings(){
 const samples=[]
 globalThis.__AIR_TEACHERS__=true
 assert.equal(approved.length,stringTakes.length)
 for(const [i,intent] of stringTakes.entries()){
  const clip=makeRoutine(intent)
  const {out,failed}=reviewLoop(clip)
  assert.ok(!failed&&!Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')))
  const bytes=bakeVrma(clip),digest=hash(bytes)
  assert.deepEqual({intent,digest},approved[i],'Needs a new visual audit of take '+(i+1))
  const motion=await readAir(bytes,{gestures:true,balance:true,music:true})
  const {frames}=motion
  const step=clip.idle.routine.at(-1)
  if(step.air)checkAir(motion,intent)
  checkStrings(motion,step,stringMeasures(frames,step))
  samples.push({intent,frames,step,key:step.strings.key})
 }
 return samples
}
export async function exportStrings(){
 const poses={}
 const keys=new Set()
 for(const {key} of await approvedStrings())keys.add(key)
 for(const key of keys){
  // Preserve the independent index press and the point where the thread catches.
  const n=960
  poses[key]=Array.from({length:n+1},(_,j)=>stringTarget(key,j/n).map(x=>+x.toFixed(6)))
  assert.ok(poses[key].every(row=>row.length===40&&row.every(Number.isFinite)))
  assert.ok([0,n].every(j=>poses[key][j].every(v=>v===0)))
 }
 assert.equal(Object.keys(poses).length,9)
 const packet=JSON.stringify({kind:'strings',poses,source:hash(JSON.stringify(approved))})
 mkdirSync('artifacts/air',{recursive:true})
 writeFileSync('artifacts/air/strings-input.json',packet)
 console.log(hash(packet),packet.length)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await exportStrings()

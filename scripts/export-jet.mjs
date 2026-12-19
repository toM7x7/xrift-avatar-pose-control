// Construct movement training data only from takes with matching
// measurements, photos and approval digests.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {jetTeacher} from '../src/authoring/jet-teacher.mjs'
import {readAir} from './aerial-metrics.mjs'
import {jetMeasures,checkJet,glides} from './jet-metrics.mjs'
import {jetTakes} from './jet-gallery.mjs'
import approved from './jet-approved.json' with {type:'json'}

const hash=data=>createHash('sha256').update(data).digest('hex')

export async function approvedFlights(){
 const samples=[]
 globalThis.__AIR_TEACHERS__=true
 assert.equal(approved.length,jetTakes.length)
 for(const [i,intent] of jetTakes.entries()){
  const clip=makeRoutine(intent)
  const {out,failed}=reviewLoop(clip)
  assert.ok(!failed&&!Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')))
  const bytes=bakeVrma(clip),digest=hash(bytes)
  assert.deepEqual({intent,digest},approved[i],'Needs a new visual audit of take '+(i+1))
  const {frames}=await readAir(bytes,{gestures:true,glides:glides(clip.idle.routine)})
  const [step]=clip.idle.routine
  checkJet(step,jetMeasures(frames,step))
  samples.push({intent,frames})
 }
 return samples
}
export async function exportFlight(){
 const poses={}
 for(const {intent} of await approvedFlights()){
  const keys=intent.plan==='airswim'?['stroke',intent.recoil1??'drift']:[intent.plan==='glide'?'glide':'dash']
  for(const k of keys){
   if(poses[k])continue
   poses[k]=Array.from({length:481},(_,j)=>jetTeacher(k,j/480).map(x=>+x.toFixed(6)))
   assert.equal(poses[k][0].length,37)
   assert.ok([0,480].every(j=>poses[k][j].every(v=>v===0)))
  }
 }
 assert.equal(Object.keys(poses).length,5)
 const packet=JSON.stringify({kind:'jet',poses,source:hash(JSON.stringify(approved))})
 mkdirSync('artifacts/air',{recursive:true})
 writeFileSync('artifacts/air/jet-input.json',packet)
 console.log(hash(packet),packet.length)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await exportFlight()

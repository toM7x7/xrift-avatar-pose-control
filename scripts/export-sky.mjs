// Construct movement training data only from takes with matching
// measurements, photos and approval digests.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {skyTeacher} from '../src/authoring/sky-teacher.mjs'
import {readAir} from './aerial-metrics.mjs'
import {skyMeasures,checkSky} from './sky-metrics.mjs'
import {skyTakes} from './sky-gallery.mjs'
import approved from './sky-approved.json' with {type:'json'}

const hash=data=>createHash('sha256').update(data).digest('hex')

export async function approvedSky(){
 const samples=[]
 globalThis.__AIR_TEACHERS__=true
 assert.equal(approved.length,skyTakes.length)
 for(const [i,intent] of skyTakes.entries()){
  const clip=makeRoutine(intent)
  const {out,failed}=reviewLoop(clip)
  assert.ok(!failed&&!Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')))
  const bytes=bakeVrma(clip),digest=hash(bytes)
  assert.deepEqual({intent,digest},approved[i],'Needs a new visual audit of take '+(i+1))
  const {frames}=await readAir(bytes,{gestures:true})
  const [step]=clip.idle.routine
  checkSky(step,skyMeasures(frames,step))
  samples.push({intent,frames})
 }
 return samples
}
export async function exportSky(){
 const poses={}
 for(const {intent} of await approvedSky()){
  const key=intent.plan==='spinkick'?intent.plan:intent.plan+(intent.beats1??'1')
  if(poses[key])continue
  poses[key]=Array.from({length:481},(_,j)=>skyTeacher(key,j/480).map(x=>+x.toFixed(6)))
  assert.equal(poses[key][0].length,27)
  assert.ok([0,480].every(j=>poses[key][j].every(v=>v===0)))
 }
 assert.equal(Object.keys(poses).length,7)
 const packet=JSON.stringify({kind:'sky',poses,source:hash(JSON.stringify(approved))})
 mkdirSync('artifacts/air',{recursive:true})
 writeFileSync('artifacts/air/sky-input.json',packet)
 console.log(hash(packet),packet.length)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await exportSky()

// Construct movement training data only from takes with matching
// measurements, photos and approval digests.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {musicTeacher} from '../src/authoring/music-teacher.mjs'
import {readAir} from './aerial-metrics.mjs'
import {musicMeasures,checkMusic} from './music-metrics.mjs'
import {musicTakes} from './music-gallery.mjs'
import approved from './music-approved.json' with {type:'json'}

const hash=data=>createHash('sha256').update(data).digest('hex')

export async function approvedMusic(){
 const samples=[]
 globalThis.__AIR_TEACHERS__=true
 assert.equal(approved.length,musicTakes.length)
 for(const [i,intent] of musicTakes.entries()){
  const clip=makeRoutine(intent)
  const {out,failed}=reviewLoop(clip)
  assert.ok(!failed&&!Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')))
  const bytes=bakeVrma(clip),digest=hash(bytes)
  assert.deepEqual({intent,digest},approved[i],'Needs a new visual audit of take '+(i+1))
  const {frames}=await readAir(bytes,{gestures:true,music:true})
  const [step]=clip.idle.routine
  checkMusic(step,musicMeasures(frames,step))
  samples.push({intent,frames,key:step.music.key})
 }
 return samples
}
export async function exportMusic(){
 const poses={}
 const keys=new Set()
 for(const {key} of await approvedMusic())keys.add(key)
 for(const key of keys){
  poses[key]=Array.from({length:481},(_,j)=>musicTeacher(key,j/480).map(x=>+x.toFixed(6)))
  assert.ok(poses[key].every(row=>row.length===28&&row.every(Number.isFinite)))
  assert.ok([0,480].every(j=>poses[key][j].every(v=>v===0)))
 }
 assert.equal(Object.keys(poses).length,30)
 const packet=JSON.stringify({kind:'music',poses,source:hash(JSON.stringify(approved))})
 mkdirSync('artifacts/air',{recursive:true})
 writeFileSync('artifacts/air/music-input.json',packet)
 console.log(hash(packet),packet.length)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await exportMusic()

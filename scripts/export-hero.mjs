// Construct movement training data only from takes with matching
// measurements, photos and approval digests.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {stance} from '../src/authoring/hero-basis.mjs'
import {heroTeacher} from '../src/authoring/hero-teacher.mjs'
import {readAir} from './aerial-metrics.mjs'
import {heroMeasures,checkHero} from './hero-metrics.mjs'
import {heroTakes} from './hero-gallery.mjs'
import approved from './hero-approved.json' with {type:'json'}

const hash=data=>createHash('sha256').update(data).digest('hex')

export async function approvedHero(){
 const samples=[]
 globalThis.__AIR_TEACHERS__=true
 assert.equal(approved.length,heroTakes.length)
 for(const [i,intent] of heroTakes.entries()){
  const clip=makeRoutine(intent)
  const {out,failed}=reviewLoop(clip)
  assert.ok(!failed&&!Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')))
  const bytes=bakeVrma(clip),digest=hash(bytes)
  assert.deepEqual({intent,digest},approved[i],'Needs a new visual audit of take '+(i+1))
  const {frames}=await readAir(bytes,{gestures:true})
  const [step]=clip.idle.routine
  checkHero(step,heroMeasures(frames,step))
  samples.push({intent,frames,key:stance(step.hero)})
 }
 return samples
}
export async function exportHero(){
 const poses={}
 const keys=new Set()
 for(const {intent,key} of await approvedHero()){
  keys.add(key)
  if(intent.plan==='hero')keys.add('vault')
 }
 for(const key of keys){
  poses[key]=Array.from({length:481},(_,j)=>heroTeacher(key,j/480).map(x=>+x.toFixed(6)))
  assert.ok(poses[key].every(row=>row.length===25&&row.every(Number.isFinite)))
  assert.ok([0,480].every(j=>poses[key][j].every(v=>v===0)))
 }
 assert.equal(Object.keys(poses).length,10)
 const packet=JSON.stringify({kind:'hero',poses,source:hash(JSON.stringify(approved))})
 mkdirSync('artifacts/air',{recursive:true})
 writeFileSync('artifacts/air/hero-input.json',packet)
 console.log(hash(packet),packet.length)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await exportHero()

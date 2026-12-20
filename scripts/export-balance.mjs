// Construct movement training data only from takes with matching
// measurements, photos and approval digests.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {balanceTarget} from '../src/authoring/balance-teacher.mjs'
import {glides} from './jet-metrics.mjs'
import {readAir} from './aerial-metrics.mjs'
import {balanceMeasures,checkBalance} from './balance-metrics.mjs'
import {balanceTakes} from './balance-gallery.mjs'
import approved from './balance-approved.json' with {type:'json'}

const hash=data=>createHash('sha256').update(data).digest('hex')

export async function approvedBalance(){
 const samples=[]
 globalThis.__AIR_TEACHERS__=true
 assert.equal(approved.length,balanceTakes.length)
 for(const [i,intent] of balanceTakes.entries()){
  const clip=makeRoutine(intent)
  const {out,failed}=reviewLoop(clip)
  assert.ok(!failed&&!Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')))
  const bytes=bakeVrma(clip),digest=hash(bytes)
  assert.deepEqual({intent,digest},approved[i],'Needs a new visual audit of take '+(i+1))
  const {frames}=await readAir(bytes,{gestures:true,balance:true,glides:glides(clip.idle.routine)})
  const step=clip.idle.routine.at(-1)
  checkBalance(step,balanceMeasures(frames,step))
  samples.push({intent,frames,step,key:step.balance.key})
 }
 return samples
}
export async function exportBalance(){
 const poses={}
 const keys=new Set()
 for(const {key} of await approvedBalance())keys.add(key)
 for(const key of keys){
  poses[key]=Array.from({length:481},(_,j)=>balanceTarget(key,j/480).map(x=>+x.toFixed(6)))
  assert.ok(poses[key].every(row=>row.length===24&&row.every(Number.isFinite)))
  assert.ok([0,480].every(j=>poses[key][j].every(v=>v===0)))
 }
 assert.equal(Object.keys(poses).length,9)
 const packet=JSON.stringify({kind:'balance',poses,source:hash(JSON.stringify(approved))})
 mkdirSync('artifacts/air',{recursive:true})
 writeFileSync('artifacts/air/balance-input.json',packet)
 console.log(hash(packet),packet.length)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await exportBalance()

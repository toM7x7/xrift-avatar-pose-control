// Verify the exact local teachers before sending any numeric samples.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {actingTeacher} from '../src/authoring/character-teacher.mjs'
import {characterMeasures,checkCharacter} from './character-metrics.mjs'
import {characterTakes} from './character-gallery.mjs'
import {readAir} from './aerial-metrics.mjs'
import approved from './character-approved.json' with {type:'json'}

const hash=data=>createHash('sha256').update(data).digest('hex')
const poses={}
globalThis.__AIR_TEACHERS__=true
assert.equal(approved.length,characterTakes.length)
for(const [i,intent] of characterTakes.entries()){
 const clip=makeRoutine(intent)
 const {out,failed}=reviewLoop(clip)
 assert.ok(!failed&&!Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')))
 const bytes=bakeVrma(clip)
 const digest=hash(bytes)
 assert.deepEqual({intent,digest},approved[i],'Needs a new visual audit of take '+(i+1))
 const {frames}=await readAir(bytes,{gestures:true})
 const [step]=clip.idle.routine
 checkCharacter(step,characterMeasures(frames,step))
 // Mirror, size and rate are controls. Do not learn them as separate motions.
 const n=Number(intent.beats1??2)
 const k=intent.plan+n
 if(poses[k])continue
 poses[k]=Array.from({length:481},(_,j)=>actingTeacher(intent.plan,n,j/480).map(x=>+x.toFixed(6)))
 assert.equal(poses[k][0].length,36)
 assert.ok([0,480].every(j=>poses[k][j].every(v=>v===0)))
}
assert.equal(Object.keys(poses).length,9)
const packet=JSON.stringify({kind:'character',poses,source:hash(JSON.stringify(approved))})
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/character-input.json',packet)
console.log(hash(packet),packet.length)

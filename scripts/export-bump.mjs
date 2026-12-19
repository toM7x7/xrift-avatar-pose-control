// Verify the exact local teachers before sending any numeric samples.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {bumpTeacher} from '../src/authoring/bump-teacher.mjs'
import {bumpMeasures,checkBump} from './bump-metrics.mjs'
import {bumpTakes,duckTakes} from './bump-gallery.mjs'
import {readAir} from './aerial-metrics.mjs'
import approved from './bump-approved.json' with {type:'json'}
import dodges from './duck-approved.json' with {type:'json'}

const hash=data=>createHash('sha256').update(data).digest('hex')
const poses={}
globalThis.__AIR_TEACHERS__=true
const takes=[...bumpTakes,...duckTakes],audit=[...approved,...dodges]
assert.equal(audit.length,takes.length)
for(const [i,intent] of takes.entries()){
 const clip=makeRoutine(intent)
 const {out,failed}=reviewLoop(clip)
 assert.ok(!failed&&!Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')))
 const bytes=bakeVrma(clip)
 const digest=hash(bytes)
 assert.deepEqual({intent,digest},audit[i],'Needs a new visual audit of take '+(i+1))
 checkBump(bumpMeasures(intent,clip,await readAir(bytes)))
 // Mirror, size and rate are controls. Do not learn them as separate motions.
 const k=(intent.impact1==='avoid'?'duck-':'')+intent.plan
 if(poses[k])continue
 poses[k]=Array.from({length:481},(_,j)=>bumpTeacher(k,j/480).map(x=>+x.toFixed(6)))
 assert.equal(poses[k][0].length,26)
 assert.ok([0,480].every(j=>poses[k][j].every(v=>v===0)))
}
assert.equal(Object.keys(poses).length,8)
const packet=JSON.stringify({kind:'bump',poses,source:hash(JSON.stringify(audit))})
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/bump-input.json',packet)
console.log(hash(packet),packet.length)

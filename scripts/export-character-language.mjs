// Reopen the fifteen approved clips, including gaze direction and palms.
// Export sampled motion and authored captions only.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {characterMeasures,checkCharacter} from './character-metrics.mjs'
import {characterTakes} from './character-gallery.mjs'
import {readAir} from './aerial-metrics.mjs'
import approved from './character-approved.json' with {type:'json'}

import {characterFeatures} from '../service/character-features.mjs'
import families from './character-stories.json' with {type:'json'}
import motions from './air-stories.json' with {type:'json'}
import signals from './signal-stories.json' with {type:'json'}
import mime from './mime-stories.json' with {type:'json'}
import responses from './reaction-stories.json' with {type:'json'}
import endings from './ending-stories.json' with {type:'json'}
import contact from './contact-stories.json' with {type:'json'}

const hash=data=>createHash('sha256').update(data).digest('hex')
const trajectories={}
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
 const start=frames[0].xyz[0]
 const path=Array.from({length:33},(_,j)=>{
  const {xyz,elbows,face,palms}=frames[Math.round((frames.length-1)*j/32)]
  const positions=[...xyz.slice(0,6),...elbows].map(p=>p.clone().sub(start))
  const directions=[face,...palms].map(v=>v.clone().multiplyScalar(.24))
  return [...positions,...directions].flatMap(p=>p.toArray().map(v=>+v.toFixed(5)))
 })
 ;(trajectories[intent.plan]??=[]).push(path)
}
assert.equal(new Set(approved.map(r=>r.digest)).size,approved.length)
assert.ok(Object.values(trajectories).every(rows=>rows.length===3))
const norm=s=>s.normalize('NFKC').trim().toLowerCase()
const texts=families.flatMap(([key,...items])=>{
 assert.ok(key==='ground'||Object.hasOwn(trajectories,key))
 assert.equal(items.length,4)
 return items.map(norm)
})
const used=new Set(texts)
assert.equal(texts.length,used.size)
// Use a separate representative for each earlier type of scene. Some older
// datasets used an approximate action (e.g. a kneel for a seated fall).
// Never train the new detector to reject those descriptions.
const ambiguous=/尻[餅も]|しりもち|(?:おしり|尻)から|手を(?:差し|さし|貸)|ノック|励ま|なぐさめ|慰め|頭を(?:抱|かか)|首を横に[ふ振]|絶望|大後悔|手を差し出/
const anchors=[...motions,...signals,...mime,...responses,...contact,...endings]
 .filter(([k])=>k!=='ground').map(([, ...family])=>family.find(s=>!ambiguous.test(s))).filter(Boolean)
const negatives=[...new Set(anchors.map(norm))].filter(t=>!used.has(t))
const features=[...texts,...negatives].map(characterFeatures)
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/approved-character.json',JSON.stringify({task:'character',families,trajectories,negatives,features,definitions:{}}))
console.log({families:families.length,examples:texts.length,anchors:negatives.length,cues:features[0].length})

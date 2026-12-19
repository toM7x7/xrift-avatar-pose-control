// Reaction-only descriptors. Subtract the starting orientation so a preceding
// double spin cannot identify the class. Do not transmit pictures or avatars.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readAir,motionSamples} from './aerial-metrics.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {endings} from '../service/air-endings.mjs'
import {endingFeatures} from '../service/ending-features.mjs'
import {endingTakes} from './ending-gallery.mjs'
import vocabulary from './ending-definitions.json' with {type:'json'}
import families from './ending-stories.json' with {type:'json'}
import other from './air-stories.json' with {type:'json'}
import approved from './endings-approved.json' with {type:'json'}

const path='artifacts/air/endings/'
const metrics=JSON.parse(readFileSync(path+'metrics.json','utf8'))
const trajectories={}
assert.equal(approved.length,endingTakes.length)
assert.equal(metrics.length,endingTakes.length)
for(const [i,{intent,key,index}] of endingTakes.entries()){
 const entry=metrics[i]
 assert.deepEqual(entry.intent,intent)
 assert.deepEqual(entry.issues,[])
 assert.equal(entry.key,key)
 assert.equal(entry.index,index)
 const bytes=readFileSync(path+entry.file)
 const digest=createHash('sha256').update(bytes).digest('hex')
 assert.deepEqual({intent,digest},approved[i],'Recheck the photographs for '+entry.file)
 const {frames}=await readAir(bytes)
 const start=makeRoutine(intent).idle.routine[1].start
 const samples=motionSamples(frames.slice(Math.round(start*60)))
 // Keep all three choices as separate blocks in the similarity calculation.
 ;(trajectories[key]??=[]).push(samples)
}
for(const key of Object.keys(endings))assert.equal(trajectories[key].length,3)
const norm=s=>s.normalize('NFKC').toLowerCase().trim()
const texts=families.flatMap(row=>row.slice(1)).map(norm)
assert.equal(new Set(texts).size,texts.length)
const seen=new Set(texts)
// Reserve physical instructions and other commands as distractors.
const negatives=other.filter(row=>row[0]==='ground').flatMap(row=>row.slice(1)).map(norm).filter(s=>!seen.has(s))
// Class descriptions are supplementary training anchors, never CV probes.
const {ground,...definitions}=vocabulary
assert.deepEqual(new Set(Object.keys(definitions)),new Set(Object.keys(endings)))
negatives.push(...ground.map(norm))
const all=[...texts,...Object.values(definitions).flat().map(norm),...negatives]
assert.equal(new Set(all).size,all.length)
const features=all.map(endingFeatures)
const packet={task:'endings',families,definitions,features,negatives,trajectories}
writeFileSync('artifacts/air/approved-endings.json',JSON.stringify(packet))
console.log('Ending reactions',metrics.length,'captions',texts.length,'class descriptions',all.length-texts.length-negatives.length,'other commands',negatives.length)

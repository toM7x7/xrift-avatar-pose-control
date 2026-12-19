// Build a packet only from the fitted clips that were photographed and
// approved. Each technique contributes three equal-length amplitude bands.
// No evaluation file, participant text, VRM or image is read here.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {readAir,motionSamples} from './aerial-metrics.mjs'
import {reactionFeatures} from '../service/reaction-features.mjs'
import extra from './reaction-anchors.json' with {type:'json'}
import families from './reaction-stories.json' with {type:'json'}
import physical from './air-stories.json' with {type:'json'}
import approved from './reactions-approved.json' with {type:'json'}

const groups=new Map()
let index=0
for(const folder of ['reactions','clap']){
 const path='artifacts/air/'+folder+'/'
 const clips=JSON.parse(readFileSync(path+'metrics.json','utf8'))
 assert.equal(clips.length,folder==='reactions'?12:6)
 for(const {intent,issues,file} of clips){
  assert.deepEqual(issues,[])
  const bytes=readFileSync(path+file)
  const digest=createHash('sha256').update(bytes).digest('hex')
  assert.deepEqual({intent,digest},approved[index++],'Recheck '+file+' before teaching')
  const {frames}=await readAir(bytes)
  const key=intent.plan
  if(!groups.has(key))groups.set(key,{})
  const band=intent.size1??'normal'
  ;(groups.get(key)[band]??=[]).push(motionSamples(frames).flat())
 }
}
assert.equal(index,approved.length)
assert.equal(groups.size,4)
function mean(rows){
 assert.ok(rows?.length)
 return rows[0].map((_,k)=>+(rows.reduce((sum,row)=>sum+row[k],0)/rows.length).toFixed(6))
}
const trajectories=Object.fromEntries([...groups].map(([key,bands])=>[key,
 ['soft','normal','strong'].map(size=>mean(bands[size]))]))
const norm=s=>s.normalize('NFKC').toLowerCase().trim()
const texts=families.flatMap(row=>row.slice(1)).map(norm)
const seen=new Set(texts)
assert.equal(seen.size,texts.length)
// Guard against replacing a literal aerial instruction by its outcome.
const expanded=!process.argv.includes('--basic')&&!process.argv.includes('--no-cues')
const {ground:counterexamples,...definitions}=expanded?extra:{ground:[]}
const examples=Object.values(definitions).flat().map(norm)
for(const text of examples){assert.ok(!seen.has(text));seen.add(text)}
const negatives=[...new Set([...physical.filter(row=>row[0]!=='ground').map(row=>row[1]),...counterexamples].map(norm))].filter(s=>!seen.has(s))
const baseline=process.argv.includes('--no-cues')
const features=[...texts,...examples,...negatives].map(s=>baseline?[0]:reactionFeatures(s))
const packet={task:'reactions',families,definitions,features,negatives,trajectories}
const output='artifacts/air/approved-reactions'+(baseline?'-base':expanded?'':'-basic')+'.json'
writeFileSync(output,JSON.stringify(packet))
console.log(index,'clips',texts.length,'captions',negatives.length,'anchors',features[0].length,'features')

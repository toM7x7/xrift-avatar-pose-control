// No personal text or avatar data. Measure the standard takes after VRMA
// serialization, then couple Japanese scene families to the motion paths.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {readAir} from './aerial-metrics.mjs'
import {mimeMeasures,checkMime} from './mime-metrics.mjs'
import {mimeFeatures} from '../service/mime-features.mjs'
import {mimeTakes} from './mime-gallery.mjs'
import approved from './mime-approved.json' with {type:'json'}
import families from './mime-stories.json' with {type:'json'}
import signals from './signal-stories.json' with {type:'json'}
import contrasts from './mime-contrasts.json' with {type:'json'}
import reactions from './reaction-stories.json' with {type:'json'}
import physical from './air-stories.json' with {type:'json'}

const dir='artifacts/air/mime-teacher-quick/'
const data=JSON.parse(read(dir+'audit.json'))
assert.equal(data.length,mimeTakes.length)
assert.equal(approved.length,mimeTakes.length)
const trajectories={}
for(const [i,{intent,digest,issues}] of data.entries()){
 assert.deepEqual(issues,[])
 assert.deepEqual(intent,mimeTakes[i])
 assert.deepEqual({intent,digest},approved[i])
 const bytes=read(dir+String(i+1).padStart(2,'0')+'.vrma')
 assert.equal(createHash('sha256').update(bytes).digest('hex'),digest)
 const motion=await readAir(bytes)
 checkMime(intent,mimeMeasures(intent,motion))
 if(trajectories[intent.plan])continue
 const {frames}=motion
 const root=frames[0].xyz[0]
 trajectories[intent.plan]=Array.from({length:33},(_,j)=>{
  const {xyz,elbows}=frames[Math.round((frames.length-1)*j/32)]
  return [...xyz.slice(0,4),...elbows].flatMap(p=>p.clone().sub(root).toArray().map(v=>+v.toFixed(5)))
 })
}
const norm=t=>t.normalize('NFKC').trim().toLowerCase()
const texts=families.flatMap(([label,...rows])=>{
 assert.ok(Object.hasOwn(trajectories,label)||label==='ground')
 assert.equal(rows.length,4)
 return rows.map(norm)
})
const used=new Set(texts)
assert.equal(texts.length,used.size)
// Confusable *training* scenes with different support or timing.
// Do not mine evaluation requests, user text or the held-out study.
const context=[...physical,...signals.filter(r=>r[0]!=='ground'),...reactions.filter(r=>r[0]!=='ground')]
const negatives=[...new Set([...context.map(r=>norm(r[1])),...contrasts.flat().map(norm)])].filter(t=>!used.has(t))
const plain=process.argv.includes('--no-cues')
const features=[...texts,...negatives].map(t=>plain?[0]:mimeFeatures(t))
const packet={task:'mime',families,trajectories,negatives,features,definitions:{}}
write('artifacts/air/approved-mime'+(plain?'-plain':'')+'.json',JSON.stringify(packet))
console.log({families:families.length,examples:texts.length,anchors:negatives.length,cues:features[0].length})

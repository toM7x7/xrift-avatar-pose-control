// Match the same launches before and after a head tap with an avoided
// tap, a normal landing and a standing head pat. No prompt logs, avatars,
// browser captures or files from the evaluation set enter this packet.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {contactTakes} from './contact-gallery.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {readAir} from './aerial-metrics.mjs'
import {checkBump,contactScene} from './bump-metrics.mjs'
import {contactFeatures} from '../service/contact-features.mjs'
import families from './contact-stories.json' with {type:'json'}
import motions from './air-stories.json' with {type:'json'}
import signals from './signal-stories.json' with {type:'json'}
import mime from './mime-stories.json' with {type:'json'}
import responses from './reaction-stories.json' with {type:'json'}

const audit=[],trajectories={}
const dry=process.argv.includes('--audit')
for(const [i,{kind,intent}] of contactTakes.entries()){
 const {clip,bodies,failed}=perform(intent)
 assert.ok(!failed&&!bodies.some(b=>b.verdicts.some(v=>['warn','fail'].includes(v.status))))
 const bytes=bakeVrma(clip)
 const {frames,traits}=await readAir(bytes)
 assert.ok(traits.seam<1e-6&&traits.maxStep<1400/60+.001&&traits.minHands>.12)
 const steps=clip.idle.routine
 const at=t=>frames[Math.round(t*60)]
 const last=steps.at(-1)
 const side=(intent.hand3??intent.hand1)==='left'?2:3
 const hand=f=>f.xyz[side].distanceTo(f.xyz[1])
 const distance=Math.min(...frames.map(hand))
 assert.equal(traits.intervals.length,kind==='solo'?0:1)
 const evidence={frames:frames.length,slide:Math.max(...bodies.map(b=>b.maxSlide)),speed:Math.max(...bodies.map(b=>b.maxSpeed.value))}
 if(kind==='strike'||kind==='miss'){
  const m=contactScene(frames,steps,0)
  checkBump(m)
  Object.assign(evidence,m)
 }else{
  const reach=at(last.start+last.length*last.peak)
  Object.assign(evidence,{distance,reach:hand(reach),height:reach.clearance})
  if(!dry){
   assert.ok(distance>.165&&distance<.33&&hand(reach)<.344&&reach.clearance<.014)
   if(kind==='after')assert.ok(steps[1].start-steps[0].air.segments[0].end>=.53)
  }
 }
 const digest=createHash('sha256').update(bytes).digest('hex')
 audit.push({kind,intent,digest})
 if(dry)console.log(i+1,kind,JSON.stringify(evidence))
 const start=frames[0].xyz[0]
 const path=Array.from({length:33},(_,j)=>{
  const {xyz,elbows}=frames[Math.round((frames.length-1)*j/32)]
  return [...xyz.slice(0,4),...elbows].flatMap(p=>p.clone().sub(start).toArray().map(v=>+v.toFixed(5)))
 })
 ;(trajectories[kind]??=[]).push(path)
}
if(dry){
 write('artifacts/air/contact-audit.json',JSON.stringify(audit,null,2)+'\n')
 process.exit(0)
}
assert.deepEqual(audit,JSON.parse(read('scripts/contact-approved.json','utf8')))
assert.equal(new Set(audit.map(r=>r.digest)).size,audit.length)
assert.ok(Object.values(trajectories).every(rows=>rows.length===3))
const norm=s=>s.normalize('NFKC').trim().toLowerCase()
const texts=families.flatMap(([key,...items])=>{
 assert.ok(key==='ground'||Object.hasOwn(trajectories,key))
 assert.equal(items.length,4)
 return items.map(norm)
})
const used=new Set(texts)
assert.equal(texts.length,used.size)
const anchors=[...motions,...signals,...mime,...responses].filter(r=>!['bonk','ground'].includes(r[0]))
const negatives=[...new Set(anchors.map(([,s])=>norm(s)))].filter(t=>!used.has(t))
const features=[...texts,...negatives].map(contactFeatures)
write('artifacts/air/approved-contact.json',JSON.stringify({task:'contact',families,trajectories,negatives,features,definitions:{}}))
console.log({families:families.length,examples:texts.length,anchors:negatives.length,cues:features[0].length})

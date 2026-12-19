// Derive only normalized head and hand trajectories from approved motion.
// No image, avatar, hidden test, user prompt or output path is a training input.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {signalFeatures} from '../service/signal-features.mjs'
import {checkAir,checkSignal,readAir} from './aerial-metrics.mjs'
import {signalTakes} from './aerial-gallery.mjs'
import approved from './signals-approved.json' with {type:'json'}
import families from './signal-stories.json' with {type:'json'}
import physical from './air-stories.json' with {type:'json'}

const dir='artifacts/air/teacher-signal/'
const rows=JSON.parse(read(dir+'metrics.json'))
assert.equal(rows.length,signalTakes.length)
assert.equal(rows.length,approved.length)
const curves={}
for(const [i,{intent,file,issues}] of rows.entries()){
 assert.deepEqual(issues,[])
 assert.deepEqual(intent,signalTakes[i])
 const bytes=read(dir+file)
 const digest=createHash('sha256').update(bytes).digest('hex')
 assert.deepEqual({intent,digest},approved[i],'Check photography again before teaching '+file)
 const data=await readAir(bytes)
 const seg=makeRoutine(intent).idle.routine[0].air.segments[0]
 checkAir(data,intent)
 const key=intent.signal1
 checkSignal(data.frames,key,seg)
 // Canonicalize the greeting arm and the high side of the defense. The requested hand is controlled separately.
 const mirror=key==='left'||key==='shieldLeft'
 curves[key]=Array.from({length:33},(_,j)=>{
  const t=seg.start+seg.duration*j/32
  const {xyz}=data.frames[Math.round(60*t)]
  return (mirror?[1,3,2]:[1,2,3]).flatMap(k=>{
   const p=xyz[k].clone().sub(xyz[0])
   if(mirror)p.x*=-1
   return p.toArray().map(v=>+v.toFixed(5))
  })
 })
}
const {right,left,both,pulse,flail,shieldRight,shieldLeft,flap}=curves
const average=(a,b)=>a.map((row,i)=>row.map((v,j)=>+((v+b[i][j])/2).toFixed(6)))
const trajectories={wave:average(right,left),both,pulse,flail,shield:average(shieldRight,shieldLeft),flap}
const norm=s=>s.normalize('NFKC').toLowerCase().trim()
const texts=families.flatMap(([label,...variants])=>{
 assert.ok(Object.hasOwn(trajectories,label)||label==='ground')
 assert.equal(variants.length,4)
 return variants.map(norm)
})
const seen=new Set(texts)
assert.equal(seen.size,texts.length)
const negatives=[...new Set(physical.map(r=>norm(r[1])))].filter(t=>!seen.has(t))
const plain=process.argv.includes('--no-cues')
const features=[...texts,...negatives].map(s=>plain?[0]:signalFeatures(s))
const packet={task:'signals',families,trajectories,negatives,features,definitions:{}}
write('artifacts/air/approved-signals'+(plain?'-base':'')+'.json',JSON.stringify(packet))
console.log(rows.length,'takes',families.length,'families',texts.length,'texts',negatives.length,'counterexamples',features[0].length,'cues')

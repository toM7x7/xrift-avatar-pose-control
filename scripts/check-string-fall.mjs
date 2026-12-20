// Compare the exported motion, not only authoring keyframes. Keep the
// outgoing aerial and incoming knee speeds independent on purpose.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from './aerial-metrics.mjs'
import {take} from './strings-gallery.mjs'

const rates=[null,'slow','fast']
const runs=[]
for(const id of ['limp','tangle','beamup','puppet','drifter'])for(const rate1 of rates)for(const rate2 of rates){
 for(const hand1 of [null,'left'])for(const size2 of [null,'strong','soft']){
  const options=Object.fromEntries(Object.entries({rate1,rate2,hand1,size2}).filter(([,v])=>v))
  if(size2&&id==='limp')Object.assign(options,{beats1:size2==='strong'?'2':'3'})
  if(size2&&id!=='limp')Object.assign(options,{size1:size2,hold1:size2==='strong'?'long':'short',spin1:hand1?'right1':'left1'})
  runs.push(take(id+'-collapse',options))
 }
}
const part=process.argv.find(s=>s.startsWith('--part='))?.slice(7)??'1/1'
const [index,count]=part.split('/').map(Number)
assert.ok(index>0&&count>=index&&count<=32&&Number.isInteger(index)&&Number.isInteger(count))
const quick=process.argv.includes('--quick'),report=[]
for(const [j,intent] of runs.entries()){
 if(j%count!==index-1||quick&&(intent.hand1||intent.size2))continue
 const motion=makeRoutine(intent)
 const [a,b]=motion.idle.routine
 const {out}=reviewLoop(motion)
 const checks=Object.values(out.bodies)
 const issues=checks.flatMap(c=>c.verdicts.filter(v=>v.status==='fail'||v.status==='warn'))
 const {frames,traits}=await readAir(bakeVrma(motion),{balance:true,music:true,gestures:true})
 const start=a.start+a.strings.end
 const during=frames.slice(Math.round(start*60),Math.round(60*(b.start+.37*b.length))+1)
 const blend=during.slice(0,Math.round(60*.29*b.length))
 const hips=during.map(f=>f.xyz[0].y)
 const bump=1000*Math.max(...hips.map((p,i)=>p-Math.min(...hips.slice(0,i+1))))
 const drop=hips[0]-Math.min(...hips)
 const acceleration=key=>3600*Math.max(...blend.slice(2).map((f,i)=>f.xyz[key].clone()
  .add(blend[i].xyz[key]).addScaledVector(blend[i+1].xyz[key],-2).length()))
 const arm=Math.max(acceleration(2),acceleration(3))
 const torso=Math.max(acceleration(0),acceleration(1))
 const slide=Math.max(...checks.map(c=>c.maxSlide))
 const speed=Math.max(...checks.map(c=>c.maxSpeed.value))
 const down=hips.findIndex(h=>h<hips[0]-.13)/60
 const row={intent,bump,drop,down,arm,torso,slide,speed,frames:frames.length,issues,seam:traits.seam}
 // Internal regression limits for 60 Hz playback on this rig, in m/s².
 // Inspect the whole entrance, including transfer onto the second toe.
 if(arm>45||torso>35)issues.push('speed change during transfer')
 if(issues.length||bump>1||drop<.35||down<=0||down>.7)console.log('REVIEW',JSON.stringify(row).slice(0,430))
 report.push(row)
}
assert.ok(report.length)
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/fall-'+(quick?'quick-':'')+index+'-of-'+count+'.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({count:report.length,frames:report.reduce((s,r)=>s+r.frames,0),
 minDrop:Math.min(...report.map(r=>r.drop)),...Object.fromEntries(['bump','down','arm','torso','slide','speed'].map(k=>[k,Math.max(...report.map(r=>r[k]))]))}))
for(const r of report)assert.ok(!r.issues.length&&r.bump<=1&&r.drop>=.35&&r.down>0&&r.down<=.7,JSON.stringify(r.intent))

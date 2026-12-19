// Verify three full-body reactions. Clap timing and hand contact have their own audit.
// The photo grid covers all amplitudes, speeds and both sides.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {reactionMoves} from '../src/authoring/reactions.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from './aerial-metrics.mjs'

const out='artifacts/air'
mkdirSync(out+'/reactions',{recursive:true})
const photos=[],data=[],clips=[]
for(const plan of reactionMoves.filter(id=>id!=='clap'))for(const mirror of plan==='curtain'?[false]:[false,true])
 for(const size1 of ['strong',null,'soft'])for(const rate1 of [null,'fast','slow']){
 const intent={motion:'routine',plan,...(size1&&{size1}),...(rate1&&{rate1}),
  ...(mirror?{[plan==='bonk'?'hand1':'look1']:'left'}:{})}
 const clip=makeRoutine(intent)
 const {out:{bodies}}=reviewLoop(clip)
 const checks=Object.values(bodies).flatMap(b=>b.verdicts)
 const issues=checks.filter(v=>v.status==='fail'||v.status==='warn')
 const worst=(k,f=Math.max)=>f(...checks.filter(c=>c.metric===k).map(c=>c.value))
 const bytes=bakeVrma(clip)
 const {frames,traits}=await readAir(bytes)
 const {seam,maxStep}=traits
 assert.ok(seam<1e-6&&maxStep<=1400/60+.001)
 const at=u=>frames[Math.round((frames.length-1)*u)].xyz
 const [hip,h,l,r]=at(clip.idle.routine[0].peak)
 const angle=Math.atan2(Math.hypot(h.x-hip.x,h.z-hip.z),h.y-hip.y)*180/Math.PI
 const spread=l.distanceTo(r)
 const swing=at(.285)[1].x-at(.595)[1].x
 const hand=(mirror?l:r).distanceTo(h)
 if(plan==='stagger')assert.ok(spread>1&&swing*(mirror?1:-1)>.21)
 if(plan==='bonk')assert.ok(hand<.26&&hand>.15)
 if(plan==='curtain')assert.ok(angle>25&&angle<56)
 data.push({intent,issues,angle,spread,hand,swing,seam,maxStep,reach:worst('handReachErrorMm'),
  clearance:worst('skinClearanceMm',Math.min),speed:worst('jointSpeedDegPerS')})
 if(mirror||plan==='curtain'&&rate1==='slow'?rate1==='slow'&&size1==='strong':size1==='soft'?rate1==='fast':!rate1){
  const file=String(photos.length+1).padStart(2,'0')+'-'+plan+'.vrma'
  if(!issues.length)writeFileSync(out+'/reactions/'+file,bytes)
  clips.push({...data.at(-1),file,digest:createHash('sha256').update(bytes).digest('hex'),duration:clip.idle.duration})
  const times=plan==='stagger'?[.14,.285,.46,.595,.73]:[.24,.365,.5,.575,.715]
  photos.push({intent,title:routineText(intent),seconds:times.map(u=>+(clip.idle.duration*u).toFixed(4)),
   phases:['開始','上げ','中盤','山','戻り']})
 }
}
const bad=data.filter(x=>x.issues.length)
writeFileSync(out+'/reactions/metrics.json',JSON.stringify(clips,null,2)+'\n')
writeFileSync(out+'/reactions-qa.json',JSON.stringify(data,null,2)+'\n')
writeFileSync(out+'/reactions.json',JSON.stringify(photos,null,2)+'\n')
console.log({count:data.length,failed:bad.length,photos:photos.length,
 maxReach:Math.max(...data.map(r=>r.reach)),clearance:Math.min(...data.map(r=>r.clearance)),
 maxSpeed:Math.max(...data.map(r=>r.speed))})
if(bad.length){
 console.error(bad[0])
 process.exitCode=1
}

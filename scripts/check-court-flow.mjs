// Read the exported VRMA at 60 Hz. Between the last beat of the impact
// and the hips dropping 14 cm, the hands and torso should continue acting.
// A short crossing of the ready stance is allowed at high playback speed.
import assert from 'node:assert/strict'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {gameScenes} from './court-scenes.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from './aerial-metrics.mjs'
import {comebackMeasures,checkComeback} from './comeback-metrics.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
const report=[]
for(const n of [4,14,11])for(const adjust of [null,'fast','slow']){
 const intent={...gameScenes[n-1],...adjust&&{rate2:adjust,rate3:adjust,size2:adjust==='fast'?'strong':'soft'}}
 const spec=makeRoutine(intent)
 const {out,failed}=reviewLoop(spec)
 const issues=Object.values(out.bodies).flatMap(b=>b.verdicts.filter(v=>['warn','fail'].includes(v.status)))
 assert.ok(!failed&&!issues.length,JSON.stringify(issues[0]??'review failed'))
 const take=perform(intent)
 const [a,b,c]=take.clip.idle.routine
 const {frames,traits}=await readAir(bakeVrma(take.clip),{gestures:true,balance:true,music:true})
 checkComeback(a,comebackMeasures(frames,a))
 const k=Math.round(c.start*60)
 const first=frames[0].xyz
 const until=frames.findIndex((f,i)=>i>=k&&f.xyz[0].y<first[0].y-.14)
 const start=Math.round(((a.air??a.incoming).cue+.79*(a.length-(a.air??a.incoming).cue))*60)
 assert.ok(until>start&&b.start<c.start,'did the actor sink?')
 const waiting=frames.slice(start,until)
 const gaps=waiting.map(f=>Math.max(...f.xyz.slice(0,4).map((p,i)=>p.distanceTo(first[i]))))
 const speeds=waiting.map((f,h)=>Math.max(...f.xyz.slice(0,4).map((p,i)=>p.distanceTo(frames[start+h-1].xyz[i])*60)))
 const nearly=gaps.filter(d=>d<.097).length
 const worst=Math.max(...speeds)
 const seconds=(until-start)/60
 const minWrists=Math.min(...waiting.map(f=>f.xyz[2].distanceTo(f.xyz[3])))
 const row={plan:intent.plan,rate:adjust??'normal',seconds,nearly,worst,minWrists,step:traits.maxStep}
 report.push(row)
 assert.ok(seconds<=2.6&&nearly<=(adjust==='fast'?7:0),JSON.stringify(row))
 assert.ok(worst<4&&minWrists>.32&&traits.maxStep<28,JSON.stringify(row))
}
console.table(report)

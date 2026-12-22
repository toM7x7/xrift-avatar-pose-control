import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {idleLoopErrors} from '../src/authoring/idle.mjs'
import {planEngineClip,referenceBody,reviewEngineClip} from '../src/authoring/engine-clip.mjs'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {audit} from '../src/body/audit.mjs'
import {forward} from '../src/body/body.mjs'
import {DEG,v3} from '../src/body/math.mjs'
import {gaitReport} from '../src/body/measure.mjs'
import {readVrma} from '../src/body/vrma.mjs'

const spec=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)))
const walk=spec('specs/crouch-walk.v1.json'),old=spec('research/body-engine/data/crouch-walk-0.1.0.json'),idle=spec('specs/crouch-idle.v1.json')
const baked=(c,fps)=>readVrma(new Uint8Array(bakeVrma(c)),{fps})
const mean=(c,f)=>c.frames.reduce((s,x)=>s+f(forward(c.body,x)),0)/c.frames.length

test('the crouch walk stays as low as the crouch idle it leaves from',()=>{
 const a=baked(idle,10),b=baked(walk,60),lean=f=>{const u=v3(0,1,0).applyQuaternion(f.r.upperChest);return Math.atan2(u.z,u.y)/DEG}
 assert.ok(Math.abs(mean(a,f=>f.p.hips.y)-mean(b,f=>f.p.hips.y))<.015,'pelvis height')
 assert.ok(Math.abs(mean(a,f=>f.p.head.y)-mean(b,f=>f.p.head.y))<.015,'head height')
 assert.ok(Math.abs(mean(a,lean)-mean(b,lean))<4,'lean')
})
test('the written file keeps its feet on the floor at 2 m/s, and a wrong speed is caught',()=>{
 const c=baked(walk,240),good=audit(c,{speed:2,contract:{}}),bad=audit(c,{speed:1.5,contract:{}})
 assert.ok(good.pass,JSON.stringify(good.findings.filter(f=>f.state==='broken')))
 // 120 keys a second: at 60 the straight line between two keys makes a landing foot creep at 9 cm/s.
 assert.ok(good.metrics.slipMax<.01,String(good.metrics.slipMax));assert.ok(good.metrics.slipMm<12)
 assert.equal(bad.findings.find(f=>f.rule==='slip').state,'broken')
 // The version this one replaces, through the same reading.
 const before=audit(baked(old,240),{speed:2,contract:{}})
 assert.deepEqual(before.findings.filter(f=>f.state==='broken').map(f=>f.rule).sort(),['balance','slip','smooth'])
})
test('pelvis, arms and landing answer the legs; the replaced walk is the counterexample',()=>{
 const read=c=>gaitReport(c,audit(c,{speed:2,contract:{}}).contact),now=read(baked(walk,240)),was=read(baked(old,240))
 assert.deepEqual(now.notes,[])
 assert.equal(was.notes.length,3)
 assert.ok(now.trunkYawAtContact.hips<-3&&was.trunkYawAtContact.hips>3,'the hip of the leading leg goes forward')
 assert.ok(now.kneeBeforeHipMs>0,'the knee folds before the thigh arrives')
})
test('one file for every avatar never leans on the optional upperChest',()=>{
 for(const {q} of planEngineClip(walk).frames)assert.ok(2*Math.acos(Math.min(1,Math.abs(q.upperChest.w)))/DEG<1)
})
test('every control of the walk passes on the reference body; larger wearers only get a warning',()=>{
 for(const o of [{},{lift:'low'},{lift:'high'},{arms:'open'},{arms:'open',lift:'low'},{arms:'open',lift:'high'}]){
  const {out,failed}=reviewEngineClip(makeMotion({motion:'walk',...o})),{standard,...rest}=out.bodies
  assert.equal(failed,false,JSON.stringify(o));assert.equal(standard.score,'9/9',JSON.stringify(o))
  for(const b of Object.values(rest))for(const v of b.verdicts)assert.ok(v.status!=='warn'||/体格/.test(v.metric))
 }
})
test('an engine block is checked before anything is planned',()=>{
 const E=walk.idle.engine
 assert.deepEqual(idleLoopErrors(walk),[])
 for(const d of [{engine:null},{engine:{...E,move:'fly'}},{engine:{...E,move:'constructor'}},{engine:{...E,speed:0}},{engine:{...E,duty:.2}},{engine:{...E,set:{crouch:NaN}}},{engine:{...E,set:{typo:1}}},{engine:{...E,extra:1}},{gait:{}},{base:'base'},{duration:.656},{duration:0},{fps:0}])
  assert.ok(idleLoopErrors({...walk,idle:{...walk.idle,...d}}).length,JSON.stringify(d))
 assert.throws(()=>bakeVrma({...walk,idle:{...walk.idle,duration:.656}}))
 assert.ok(Math.abs(referenceBody(2).leg-2*referenceBody().leg)<1e-9)
})

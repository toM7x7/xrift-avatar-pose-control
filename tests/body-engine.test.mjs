// node --test tests/   — no avatar file needed: everything runs on the engine's own standard body.
import test from 'node:test'
import assert from 'node:assert/strict'
import {balanced,DEG,G,TAU} from '../src/body/math.mjs'
import {forward,standardBody} from '../src/body/body.mjs'
import {planGait} from '../src/body/gait.mjs'
import {planStand} from '../src/body/stand.mjs'
import {gaitSpec} from '../src/body/styles.mjs'
import {JUMPS,WAVES} from '../src/body/wave.mjs'
import {audit} from '../src/body/audit.mjs'
import {readVrma,writeVrma} from '../src/body/vrma.mjs'
import {compare,legAngles} from '../src/body/measure.mjs'
import {readFileSync} from 'node:fs'
const body=standardBody(),plan=(o={})=>planGait(body,o),states=a=>Object.fromEntries(a.findings.map(f=>[f.rule,f.state]))
const copy=c=>({...c,frames:c.frames.map(f=>({...f,hips:f.hips.clone(),q:Object.fromEntries(Object.entries(f.q).map(([k,q])=>[k,q.clone()]))}))})


test('balanced() solves x″ = q (x − p) on a loop',()=>{const n=400,D=2,w=TAU/D,q=new Float64Array(n).fill(9),p=Float64Array.from({length:n},(_,i)=>Math.cos(TAU*i/n)),x=balanced(q,p,D/n),k=9/(9+w*w);x.forEach((v,i)=>assert.ok(Math.abs(v-k*p[i])<1e-3))})
test('the three gaits and all gestures pass the audit',()=>{
 for(const id of ['walk','crouchRun','sneak']){const a=audit(plan(gaitSpec(id)));assert.ok(a.pass,id+' '+JSON.stringify(states(a)))}
 for(const [id,s] of Object.entries({...WAVES,...JUMPS})){const a=audit(planStand(body,s));assert.ok(a.pass,id+' '+JSON.stringify(states(a)))}
})
test('no clip carries a promise it does not use',()=>{for(const [id,s] of Object.entries({...WAVES,...JUMPS}))for(const f of audit(planStand(body,s)).findings)assert.notEqual(f.state,'unused',id+' '+f.rule)})
test('a planted foot stays where it was put',()=>{const m=audit(plan({speed:1.25})).metrics;assert.ok(m.slipMm<3);assert.ok(m.sinkMm<3)})
test('walking lands heel first, the crouched run does not',()=>{assert.deepEqual(audit(plan({speed:1.25})).metrics.first,['かかと']);assert.ok(!audit(plan(gaitSpec('crouchRun'))).metrics.first.includes('かかと'))})
test('speeds the engine was not fitted to stay near the published curves',()=>{
 const load=f=>JSON.parse(readFileSync(new URL('../research/body-engine/data/'+f,import.meta.url))),ref=load('gait-reference.json').walk,cal=load('calibration.json')
 for(const v of [.59,1,1.41,1.8]){const c=compare(legAngles(planGait(body,{speed:v*Math.sqrt(body.leg/.84),bare:true})),ref.find(r=>r.speed===v),cal.zero);assert.ok(c.rmsSd<1.4,`${v} m/s: ${c.rmsSd}`)}
})
test('the same style on a body half the size keeps its feet and passes',()=>{const b=standardBody(.5),k=Math.sqrt(b.leg/.84);assert.ok(audit(planGait(b,{speed:1.25*k})).pass)})

test('a VRMA written and read back is the same motion',()=>{
 const p=plan({speed:1.25}),r=readVrma(writeVrma({body,frames:p.frames,duration:p.duration,name:'walk',fps:120}),{fps:120})
 assert.ok(Math.abs(r.duration-p.duration)<1/100);let worst=0,off=0
 r.frames.forEach((f,i)=>{const u=i/r.frames.length*p.frames.length,a=p.frames[Math.floor(u)%p.frames.length],b=p.frames[(Math.floor(u)+1)%p.frames.length],k=u-Math.floor(u);for(const n of ['hips','leftLowerLeg','rightUpperArm','head'])worst=Math.max(worst,f.q[n].angleTo(a.q[n].clone().slerp(b.q[n],k))/DEG);off=Math.max(off,f.hips.distanceTo(a.hips.clone().lerp(b.hips,k)))})
 assert.ok(worst<.4,'rotation '+worst);assert.ok(off<.0015,'hips '+off)
})
test('free fall in a jump is free fall',()=>{const p=planStand(body,JUMPS.jump),n=p.frames.length,dt=p.duration/n,y=p.frames.map(f=>f.com.y),i=Math.round(1.12/dt),k=6;assert.ok(Math.abs((y[i+k]-2*y[i]+y[i-k])/(k*dt)**2+G)<1.2)})

test('a waving hand trails its forearm instead of tilting against it',()=>{
 for(const id of ['plain','friend','proud']){const p=planStand(body,WAVES[id]),N=p.frames.length,arm=[],hand=[],up=[]
  for(const f of p.frames){const F=forward(body,f,true),tip=F.p.rightHand.clone().set(-.17,0,0).applyQuaternion(F.r.rightHand);arm.push(F.p.rightHand.x-F.p.rightLowerArm.x);hand.push(tip.x);up.push(F.p.rightHand.y)}
  const top=Math.max(...up),on=[...up.keys()].filter(i=>up[i]>top-.1),mid=on.slice(Math.floor(on.length*.3),Math.floor(on.length*.75)),mean=a=>mid.reduce((s,i)=>s+a[i],0)/mid.length
  const alike=k=>mid.reduce((s,i)=>s+(arm[(i-k+N)%N]-mean(arm))*(hand[i]-mean(hand)),0),quarter=Math.round(N*.2/p.duration);let best=0
  for(let k=-quarter;k<=quarter;k++)if(alike(k)>alike(best))best=k
  const late=best/N*p.duration*1000;assert.ok(alike(0)>0,id+' moves against the forearm');assert.ok(late>=0&&late<=150,`${id} trails by ${late.toFixed(0)} ms`)}
})

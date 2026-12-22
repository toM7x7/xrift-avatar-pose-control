// What the audit has to catch. node --test tests/*.test.mjs   — no avatar file needed: everything runs on the engine's own standard body.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DEG,rx,rz} from '../src/body/math.mjs'
import {forward,standardBody} from '../src/body/body.mjs'
import {planGait} from '../src/body/gait.mjs'
import {planStand} from '../src/body/stand.mjs'
import {JUMPS,WAVES} from '../src/body/wave.mjs'
import {audit} from '../src/body/audit.mjs'
const body=standardBody(),plan=(o={})=>planGait(body,o),states=a=>Object.fromEntries(a.findings.map(f=>[f.rule,f.state]))
const copy=c=>({...c,frames:c.frames.map(f=>({...f,hips:f.hips.clone(),q:Object.fromEntries(Object.entries(f.q).map(([k,q])=>[k,q.clone()]))}))})


// --- the audit must catch what it is there to catch ---------------------------------------------------------
test('without its contract the double jump is a mistake; with it, an intention',()=>{
 const s=JUMPS.double,named=audit(planStand(body,s)),bare=audit(planStand(body,{...s,contract:{}}))
 assert.equal(states(named).gravity,'declared');assert.ok(named.pass);assert.equal(states(bare).gravity,'broken');assert.ok(!bare.pass)
})
test('a contract covers only the rule it names',()=>{const c=copy(planStand(body,JUMPS.double));c.frames.forEach((f,i)=>{if(i>20&&i<60)f.hips.x+=.002*(i-20)});const s=states(audit(c));assert.equal(s.gravity,'declared');assert.equal(s.slip,'broken')})
test('no contract covers a body that is caught before its feet are down',()=>{for(const id of ['double','moon']){const p=planStand(body,JUMPS[id]);assert.equal(states(audit(p)).ground,'ok');const c=copy(p),n=c.frames.length,t=c.duration/n,at=Math.round(p.hop.hits[0]/t)
 for(let i=at-2;i<at+.1/t;i++)for(const s of ['left','right']){c.frames[i].q[s+'UpperLeg'].multiply(rx(-25*DEG));c.frames[i].q[s+'LowerLeg'].multiply(rx(40*DEG))}assert.equal(states(audit(c)).ground,'broken')}})
test('a hand pushed into the thigh is reported',()=>{const c=copy(planStand(body,WAVES.plain));c.frames.forEach(f=>{f.q.leftUpperArm.premultiply(rz(-24*DEG))});assert.equal(states(audit(c)).hands,'broken')})
test('seams and joint limits cannot be waived',()=>{
 const c=copy(plan({speed:1.25}));c.spec={contract:{seam:'x',limits:'x'}};c.frames.slice(0,3).forEach(f=>f.q.leftUpperArm.multiply(rx(25*DEG)));c.frames[40].q.leftLowerLeg.copy(rx(-30*DEG))
 const s=states(audit(c));assert.equal(s.limits,'broken');assert.equal(s.seam,'broken')})
test('sliding, sinking, floating and a one-frame twitch are each reported',()=>{
 let c=copy(plan({speed:1.25}));assert.equal(states(audit(c,{speed:1.0})).slip,'broken')
 c=copy(plan({speed:1.25}));c.frames.forEach(f=>f.hips.y-=.03);assert.equal(states(audit(c)).sink,'broken')
 c=copy(plan({speed:1.25}));c.frames.forEach(f=>f.hips.y+=.06);assert.equal(states(audit(c)).ground,'broken')
 c=copy(plan({speed:1.25}));for(let i=50;i<54;i++)c.frames[i].q.rightLowerArm.multiply(rx(20*DEG));assert.equal(states(audit(c)).smooth,'broken')})
test('mass that leaves the feet needs a hand that is not there',()=>{const c=copy(planStand(body,WAVES.plain));const lean=rx(15*DEG),back=rx(-15*DEG);c.frames.forEach(f=>{f.hips.applyQuaternion(lean);f.q.hips=lean.clone().multiply(f.q.hips);for(const k of ['leftFoot','rightFoot'])f.q[k].multiply(back)});const g=forward(body,c.frames[0]);assert.ok(g.com.z>.2);assert.equal(states(audit(c)).balance,'broken')})


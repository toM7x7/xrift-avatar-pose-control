import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeRoutine,validateRoutine,routineText} from '../src/authoring/routine.mjs'
import {referenceChannels,aerialTiming} from '../src/authoring/aerial.mjs'
import {poseAt} from '../src/authoring/air-poses.mjs'
import model from '../src/authoring/air-poses.json' with {type:'json'}
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir,checkAir} from '../scripts/aerial-metrics.mjs'
import {signals,signalTeacher} from '../src/authoring/hover-signal.mjs'
import signalRows from '../scripts/signals-approved.json' with {type:'json'}
import {referenceTakes,edgeTakes,hoverTakes,kickTakes,signalTakes} from '../scripts/aerial-gallery.mjs'
import kicks from '../scripts/kicks-approved.json' with {type:'json'}
import standard from '../scripts/air-approved.json' with {type:'json'}

test('every reviewed flight has a learned pose and hinge-safe settings',()=>{
 const approved=[...standard,...kicks]
 const seen=new Set()
 for(const [i,intent] of [...referenceTakes,...edgeTakes,...kickTakes].entries()){
  assert.deepEqual(intent,approved[i].intent)
  assert.match(approved[i].digest,/^[a-f0-9]{64}$/)
  const step=makeRoutine(intent).idle.routine[0]
  for(const [part,seg] of step.air.segments.entries()){
   assert.ok(seg.start>0&&seg.end<step.length&&seg.peak>seg.start&&seg.peak<seg.end)
   const key=intent.plan+(intent.hand1==='left'?'Left':'')+(intent.plan==='rebound'?part:'')
   if(seen.has(key))continue
   seen.add(key)
   const vec=u=>poseAt(key,u)
   assert.deepEqual(vec(0),vec(1))
   // Even phases were used during fitting. Check all odd phases here
   // after the portable quantized model is read back in JavaScript.
   let mm=0,deg=0
   for(let k=1;k<480;k+=2){
    const u=k/480,expected=referenceChannels(step,part,u),actual=vec(u)
    assert.equal(actual.length,24)
    for(let j=0;j<24;j++){
     const err=Math.abs(actual[j]-expected[j])
     if(key.startsWith('airkick')&&[10,19].includes(j))assert.ok(err<=.000301)
     else if(key.startsWith('airkick')&&[11,12,20,21].includes(j))deg=Math.max(deg,err*180/Math.PI)
     else if(j>=10&&j<13||j>=19&&j<22)mm=Math.max(mm,err*1000)
     else deg=Math.max(deg,err)
    }
   }
   assert.ok(deg<=.08001&&mm<=.3001,key+' error '+deg+' deg, '+mm+' mm')
  }
 }
 // The five optional upper-body tracks are separate residuals. Like
 // the full-body clips, validate their off-grid samples after unpacking.
 assert.deepEqual(signalTakes.map(r=>r.signal1),Object.keys(signals))
 assert.deepEqual(signalRows.map(row=>row.intent),signalTakes)
 for(const {digest,intent:{signal1}} of signalRows){
  assert.match(digest,/^[a-f0-9]{64}$/)
  const key='hover-'+signal1
  seen.add(key)
  assert.deepEqual(poseAt(key,0),poseAt(key,1))
  for(let k=1;k<480;k+=2){
   const u=k/480,expected=signalTeacher(signal1,u),actual=poseAt(key,u)
   assert.equal(actual.length,24)
   for(const [j,v] of expected.entries()){
    const control=[10,11,12,19,20,21].includes(j)
    assert.ok(Math.abs(actual[j]-v)<=(control ? .000301 : .08001),key+' phase '+k+' channel '+j)
   }
  }
 }
 assert.deepEqual([...seen].sort(),Object.keys(model.curves).sort())
})

test('human jumps keep ballistic time, while levitation and secondary impulses have their own clocks',()=>{
 for(const plan of ['airspin','tuck','flip','airkick']){
  const a=aerialTiming(plan,{rate:'fast'}),b=aerialTiming(plan,{rate:'slow'})
  assert.ok(a.length<b.length)
  assert.deepEqual(a.air.segments.map(s=>s.duration),b.air.segments.map(s=>s.duration))
  const [{duration,rise}]=a.air.segments
  assert.ok(Math.abs(duration**2*9.81/8-rise)<1e-8)
 }
 const flight=hold=>aerialTiming('levitate',{hold}).air.segments[0].duration
 assert.ok(flight('long')>flight()&&flight()>flight('short'))
 assert.notEqual(routineText({motion:'routine',plan:'levitate',hold1:'short'}),routineText({motion:'routine',plan:'levitate',hold1:'long'}))
 for(const o of [{plan:'airspin.wave'},{plan:'flip',turns1:'2'},{plan:'airspin',turns1:'3'},
  {plan:'airkick',hand1:'both'},{plan:'star',beats1:'2'},{plan:'boost',hand1:'both'},{plan:'levitate',landing1:'soft'},{plan:'rebound',beats1:'1'}]){
  assert.throws(()=>validateRoutine({motion:'routine',...o}))
 }
})

test('independent VRMA readback measures complete signed turns, landing count and rebound decay',async()=>{
 for(const intent of [...referenceTakes,...hoverTakes,...kickTakes]){
  const data=await readAir(bakeVrma(makeRoutine(intent)))
  checkAir(data,intent)
  assert.equal(data.samples.length,33)
  assert.ok(data.samples.every(row=>row.length===26&&row.every(Number.isFinite)))
  if(intent.spin1){
   const wrongSpin=intent.spin1.startsWith('left')?'right':'left'
   assert.throws(()=>checkAir(data,{...intent,spin1:wrongSpin+intent.spin1.at(-1)}))
  }
  if(intent.plan==='airspin')assert.throws(()=>checkAir(data,{...intent,look1:intent.look1==='left'?'right':'left'}))
  if(intent.plan==='airkick')assert.throws(()=>checkAir(data,{...intent,hand1:intent.hand1==='left'?'right':'left'}))
  if(intent.plan==='flip')assert.throws(()=>checkAir(data,{...intent,flip1:intent.flip1==='back'?'front':'back'}))
 }
})

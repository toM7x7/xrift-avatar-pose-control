// Judge the written VRMA, including the timing of the reaction relative
// to toe contact. A head pat after landing alone cannot pass this test.
import assert from 'node:assert/strict'
import {checkAir,checkSignal} from './aerial-metrics.mjs'

export function bumpMeasures(intent,clip,payload){
 const {frames}=payload
 const step=clip.idle.routine[0]
 const [seg]=(step.air??step.bump.air).segments
 checkAir(payload,intent)
 if(intent.signal1)checkSignal(frames,intent.signal1,seg)
 return contactScene(frames,clip.idle.routine,0)
}

// Measure an incident only in its own scene, preserving the following
// kneel, wave or additional jump when validating a longer routine.
export function contactScene(frames,steps,index){
 const step=steps[index],part=step.bump??step
 const motion=step.play?.original??step
 const air=part.air
 const [seg]=air.segments
 const time=step.start,at=t=>frames[Math.round((time+t)*60)]
 const {hit,end}=seg
 const which=air.impact==='left'?0:1
 if(air.impact==='avoid'){
  const local=frames.slice(Math.round(60*time),Math.round(60*(time+step.length))+1)
  return measureDuck(local,seg,step)
 }
 const before=at(hit-.075)
 const tap=at(hit),shrug=at(hit+.30*Math.max(.337,end-hit))
 const release=step.play?.length??motion.length
 const travel=at(hit+.913*Math.max(.337,end-hit))
 const palm=at(end+(step.play?.20:.24)*(release-end))
 const head=f=>f.xyz[1],h=f=>head(f).y
 const dist=(f,k=which)=>f.xyz[2+k].distanceTo(head(f))
 const depth=f=>h(f)-f.xyz[0].y
 const size=f=>Math.max(...f.elbows.map(p=>p.y-h(f)))
 const sample=steps.length===1?frames:frames.slice(Math.round(60*(time+seg.prepare)),Math.round(60*(time+release)))
 const top=frames.slice(Math.round(60*(time+seg.start)),Math.round(60*(time+end))).reduce((a,b)=>h(a)>h(b)?a:b)
 const dy=f=>f.xyz[2+which].y-h(f)
 return {dt:frames.indexOf(top)/60-time-hit,feet:tap.clearance,drop:h(tap)-h(shrug),bend:depth(tap)-depth(shrug),shrug:size(shrug)-size(before),
  separation:dist(tap),reach:dist(travel),rise:dy(travel)-dy(tap),after:dist(palm),dy:dy(palm),
  hits:Math.min(...sample.map(f=>dist(f))),other:Math.min(...sample.map(f=>dist(f,1-which)))}
}
export function checkBump(m){
 if('gap' in m)return checkDuck(m)
 assert.ok(Math.abs(m.dt)<.112,'head apex differs from impact')
 assert.ok(m.feet>.068,'missing airborne impact')
 assert.ok(m.drop>.028&&m.bend>.006&&m.shrug>.022,'missing recoil')
 assert.ok(m.separation>.395&&m.reach<.39&&m.rise>.19,'the raised hand must travel to the head')
 assert.ok(m.after<.347&&m.dy>.068,'the hand must remain over the head at touchdown')
 assert.ok(m.hits>.186&&m.other>.183,'a hand passed through the head')
}
// A short overhead lintel covers the instant of crossing (+/- 50 ms).
// Measure the highest head joint through that interval against an
// upright head on the same pelvis. A constant head-radius cancels out.
// This is a test on the reference skeleton, not a mesh collision test.
function measureDuck(frames,seg,step){
 const at=t=>frames[Math.round(t*60)]
 const {hit,end}=seg
 const before=at(seg.prepare),pass=at(hit),land=at(end+.22*(step.length-end))
 const wide=at(hit+.74*Math.max(.337,end-hit))
 const span=f=>f.xyz[2].distanceTo(f.xyz[3])
 const head=f=>f.xyz[1].y,depth=f=>head(f)-f.xyz[0].y
 const block=frames.slice(Math.round(hit*60)-3,Math.round(hit*60)+4)
 const beam=pass.xyz[0].y+depth(frames[0])-.025
 const arms=frames.slice(Math.round(seg.prepare*60),Math.round(step.length*60))
 return {gap:beam-Math.max(...block.map(head)),feet:pass.clearance,bend:depth(frames[0])-depth(pass),
  tuck:depth(before)-depth(pass),rise:depth(land)-depth(pass),open:span(wide),spread:span(pass),
  hits:Math.min(...arms.flatMap(f=>[2,3].map(i=>f.xyz[i].distanceTo(f.xyz[1]))))}
}
function checkDuck(m){
 assert.ok(m.gap>.015,'insufficient head clearance under lintel')
 assert.ok(m.feet>.068,'missing airborne dodge')
 assert.ok(m.bend>.084&&m.rise>.055,'no anticipation or recovery')
 assert.ok(m.open>.83&&m.spread>.64,'both hands should open for balance')
 assert.ok(m.hits>.3,'a hand reached for the head on a miss')
}

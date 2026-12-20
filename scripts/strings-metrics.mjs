// Observations on a decoded 60 Hz VRMA. Wrist travel is measured in the
// palm's own coordinate system so an arm dip cannot fake a shutter press.
import assert from 'node:assert/strict'
import {stringClock} from './strings-gallery.mjs'
const min=(list,fn)=>Math.min(...list.map(fn))
export function stringMeasures(frames,step){
 const {key,d,count}=step.strings
 const a=d===1?0:1,b=1-a
 const at=(u,n)=>frames[Math.round(60*stringClock(step,u,n))]
 const y=(f,j)=>f.xyz[j].y
 const gap=f=>y(f,2+a)-y(f,2+b)
 const knees=f=>y(f,4+b)-y(f,4+a)
 const tip=f=>f.band.index[a].clone().sub(f.xyz[2+a]).applyQuaternion(f.band.hands[a].clone().invert())
 const marks=Array.from({length:count},(_,i)=>i)
 const id=step.row[0]
 if(id==='shutter'){
  const clicks=marks.map(i=>{
   const pre=at(.469,i),press=at(.53,i),after=at(.616,i)
   return {
    click:Math.min(...[pre,after].map(f=>tip(f).distanceTo(tip(press)))),
    reset:tip(pre).distanceTo(tip(after)),
    bed:Math.max(...[pre,after].map(f=>f.xyz[2+b].distanceTo(press.xyz[2+b]))),
    sight:press.face.y,dip:y(at(0),0)-y(press,0),stagger:gap(press),
    depth:press.xyz[2+b].z-press.xyz[2+a].z
   }
  })
  return {key,clicks,review:at(.825).face.y}
 }
 if(id==='puller'||id==='limp'){
  const left=id==='limp'
  const first=marks.map(i=>at(left?.397:.401,i))
  const last=marks.map(i=>at(left?.612:.635,i))
  return {key,first:min(first,gap),last:min(last,f=>-gap(f)),
   opposite:min(first,knees),other:min(last,f=>-knees(f)),
   lowered:at(.19).face.y,eyes:min([...first,...last],f=>-f.face.y)}
 }
 if(id==='puppet'||id==='tangle'){
  const swap=id==='tangle'
  const high=at(swap?.609:.491),second=at(swap?.761:.683)
  const initial=at(swap?.435:.286)
  return {key,reach:y(high,2+a)-high.shoulders[a].y,hang:y(high,2+a)-high.band.index[a].y,
   downward:high.face.y,opposite:knees(high),switch:-knees(second),span:gap(high),
   lead:gap(initial),early:knees(initial),atRest:initial.clearance,
   ...swap&&{pull:gap(at(.282)),mistake:knees(at(.37)),look:at(.371).face.y}}
 }
 if(id==='drifter'){
  const peak=at(.524)
  return {key,lead:gap(at(.326)),knee:y(peak,4+a)-y(peak,0),other:y(peak,4+b)-y(peak,0),
   lean:peak.xyz[0].clone().sub(peak.xyz[1]).applyAxisAngle({x:0,y:1,z:0},-peak.yaw*Math.PI/180).z,
   split:-knees(at(.36)),return:knees(at(.69)),head:peak.face.y}
 }
 assert.equal(id,'beamup')
 return {key,look:at(.15).face.y,recoil:at(.441).face.y,pull:gap(at(.335)),catch:-gap(at(.559)),again:gap(at(.678)),
  pedal:Math.min(knees(at(.332)),-knees(at(.438)),knees(at(.558)),-knees(at(.658)))}
}

export function checkStrings({traits},step,m){
 const {key}=m
 const {seam,maxStep,minHands,minFeet,minHead,footPeaks}=traits
 assert.ok(seam<1e-6&&maxStep<1400/60+.001&&minHead>.52&&minFeet>-.003,'posture, loop or speed')
 assert.ok(minHands>.26,'wrists overlap')
 if(step.air)assert.ok(footPeaks.length===1&&footPeaks[0]>.45,'incomplete flight')
 else assert.equal(footPeaks.length,0,'unexpected flight')
 if(m.clicks){
  assert.equal(m.clicks.length,step.strings.count)
  for(const c of m.clicks){
   assert.ok(c.click>.025&&c.reset<.007,'index pressure or reset')
   assert.ok(c.bed<.013&&c.stagger>.1&&c.depth>.1,'lens hand moved or inverted')
   assert.ok(key==='up'?c.sight>.4:key==='low'?c.sight>.24&&c.dip>.185:Math.abs(c.sight)<.11,'camera angle')
  }
  assert.ok(m.review<-.29,'look down at the shot')
 }else if(key==='puller'||key==='limp'){
  assert.ok(m.first>.41&&m.last>.41&&m.eyes>.07,'alternating pulls or gaze')
  if(key==='limp')assert.ok(m.opposite>.18&&m.other>.18&&m.lowered<-.39,'opposite knee and limp head')
  else assert.ok(m.eyes>.33&&Math.max(Math.abs(m.opposite),Math.abs(m.other))<.045,'look down at the puppet, feet still')
 }else if(key==='puppet'||key==='tangle'){
  assert.ok(m.lead>.58&&Math.abs(m.early)<.06&&m.atRest<.009,'wrist leads before liftoff')
  assert.ok(m.reach>.29&&m.hang>.04&&m.span>.49&&m.downward<-.25,'suspended hand and neck')
  assert.ok(m.opposite>.31&&m.switch>.1,'legs did not trade places')
  if(key==='tangle')assert.ok(m.pull>.4&&m.mistake>.15&&m.look<-.4,'missed self-pull reveal')
 }else if(key==='drifter'){
  assert.ok(m.lead>.14&&m.knee>0&&m.other>-.2&&m.lean>.105&&m.head>.13,'loose arm and seated drift')
  assert.ok(m.split>.12&&m.return>.06,'trailing foot')
 }else{
  assert.ok(m.look>.45&&m.recoil<-.09&&m.pull>.49&&m.catch>.25&&m.again>.17,'look up before being snatched')
  assert.ok(m.pedal>.13,'alternating kicks')
 }
}

// Never count a neighbouring jump as a flight, or the palms of a
// subsequent bow as a failure to hold the lens. Keep whole-file seam
// and peak angular speed checks. Include both edges of this step.
export function stringSlice(frames,traits,step,next){
 const fall=next?.row[0]==='collapse'&&(step.air||step.row[0]==='limp')
 const begin=Math.round(step.start*60)
 const end=Math.round((step.start+(fall?step.strings.end:step.length))*60)
 const list=frames.slice(begin,end+1)
 const footPeaks=traits.intervals.flatMap(([a,b],i)=>a>end||b<begin?[]:[traits.footPeaks[i]])
 return {traits:{seam:traits.seam,maxStep:traits.maxStep,footPeaks,
  minHead:min(list,f=>f.xyz[1].y),minFeet:min(list,f=>f.clearance),
  minHands:min(list,f=>f.xyz[2].distanceTo(f.xyz[3]))}}
}

// Measure the saved VRMA, rebound to the same standard humanoid as the
// editor. No calls to the generating curves or their inverse kinematics.
import assert from 'node:assert/strict'
const rad=180/Math.PI
const peak=(rows,f)=>Math.max(...rows.map(f))
const least=(rows,f)=>Math.min(...rows.map(f))
const sides=[0,1]

export function invertMeasures(frames,step){
 const {up,stay,side}=step.invert
 const at=t=>frames[Math.round(60*(step.start+t))]
 const part=(a,b)=>frames.slice(Math.ceil((step.start+a)*60-1e-6),Math.floor((step.start+b)*60+1e-6)+1)
 const range=part(0,step.length)
 const support=[...part(.434*up,up),...part(up+stay,step.length-.434*up)]
 const apex=part(up,up+stay)
 const first=at(0),straight=apex[0],column=at(.818*up)
 const fingers=f=>f.band.index
 const lead=side===1?0:1
 const initial=f=>f.xyz[6+lead].y-f.xyz[7-lead].y
 const height=f=>(f.xyz[2].y+f.xyz[3].y)*.5
 // Resolve the span in the turning body's coordinates. In world
 // space a front split appears lateral at each quarter turn.
 const across=(f,i,k)=>f.xyz[6+i][k]-f.xyz[7-i][k]
 const yaw=f=>(f.yaw-straight.yaw)/rad
 const level=f=>Math.sin(yaw(f))*across(f,lead,'x')+Math.cos(yaw(f))*across(f,lead,'z')
 const spread=f=>Math.cos(yaw(f))*across(f,0,'x')-Math.sin(yaw(f))*across(f,0,'z')
 const delta=[]
 for(const f of apex){
  const d=initial(f)
  const sign=d<-.082?-1:d>.082?1:0
  if(sign&&delta.at(-1)!==sign)delta.push(sign)
 }
 const dist=sides.map(i=>straight.xyz[6+i].clone().sub(straight.thighs[i]))
 let toeSpeed=0,speedChange=0
 // Look at the rise, including the moment of toe-off. Deliberate turns
 // during flight and the shape of the held figure are tested separately.
 for(const i of [8,9]){
  const ascent=part(0,up)
  let previous
  for(let j=1;j<ascent.length;j++){
   const v=ascent[j].xyz[i].clone().sub(ascent[j-1].xyz[i]).multiplyScalar(60)
   if(previous)speedChange=Math.max(speedChange,v.distanceTo(previous))
   toeSpeed=Math.max(toeSpeed,v.length())
   previous=v
  }
 }
 const stat={
  seam:peak(first.xyz,(p,i)=>p.distanceTo(at(step.length).xyz[i])),
  head:least(range,f=>f.xyz[1].y),rise:least(apex,f=>f.xyz[0].y-f.xyz[1].y),
  extension:Math.min(...dist.map((p,i)=>p.y/(first.xyz[6+i].distanceTo(first.xyz[4+i])+first.xyz[4+i].distanceTo(first.thighs[i])))),vertical:Math.max(...dist.map(p=>Math.acos(p.y/p.length())*rad)),
  feetAhead:Math.min(...sides.map(i=>column.xyz[0].z-column.xyz[8+i].z)),
  pike:Math.max(...sides.map(i=>Math.abs(column.xyz[0].y-column.xyz[8+i].y))),
  approach:Math.min(...sides.map(i=>at(.58*up).xyz[6+i].y-first.xyz[6+i].y)),
  handMm:1000*peak(support,f=>Math.max(...sides.map(i=>f.xyz[2+i].distanceTo(support[0].xyz[2+i])))),
  toeMm:1000*peak(part(0,up*.62),f=>Math.max(...sides.map(i=>Math.hypot(...['x','z'].map(k=>f.xyz[8+i][k]-first.xyz[8+i][k]))))),
  fingerHeight:peak(support,f=>Math.max(...fingers(f).map(p=>p.y))),
  fingerFloor:least(support,f=>Math.min(...fingers(f).map(p=>p.y))),
  axisShift:peak(apex,f=>Math.hypot(...['x','z'].map(k=>.5*(f.xyz[2][k]+f.xyz[3][k]-straight.xyz[2][k]-straight.xyz[3][k])))),
  roll:apex.at(-1).yaw-straight.yaw,top:peak(apex,f=>height(f)-height(straight)),
  split:-least(apex,level),span:peak(apex,spread),knees:delta,alternation:peak(apex,initial)-least(apex,initial),
  wrists:peak(apex,f=>Math.max(...sides.map(i=>f.xyz[2+i].distanceTo(straight.xyz[2+i])))),
  toeSpeed,speedChange
 }
 return stat
}

export function checkInvert(step,m){
 const {role,size,beats,turns,signal}=step.invert
 const shape=signal??role
 const test=(ok,label)=>assert.ok(ok,label)
 test(m.seam<.00001,'inversion seam')
 test(m.head>.31&&m.rise>.51,'head and pelvis')
 test(m.extension>.99&&m.vertical<7,'legs point upward')
 test(m.feetAhead>.79&&m.pike<.19&&m.approach>.04,'toe roll and pike')
 test(m.handMm<.5&&m.toeMm<.5,'planted hands or toes slipped')
 test(m.fingerHeight<.021&&m.fingerFloor>.005,'index finger')
 test(m.toeSpeed<5.65&&m.speedChange<1,'foot launch')
 test(m.axisShift<.001,'inverted pivot drift')
 test(Math.abs(m.roll-360*turns)<.1,'turn count or direction')
 if(role==='float'){
  const goal=size==='strong'?.64:size==='soft'?.14:.36
  test(Math.abs(m.top-goal)<.001,'wrong clearance in flight')
 }else test(m.wrists<.0005,'lost inverted support')
 if(shape==='pedal')test(m.knees.length===beats*2&&m.knees[0]===-1&&m.alternation>.395,'pedal rhythm')
 if(shape==='split')test(m.split>.66&&m.span>.35,'split direction or occlusion')
 if(shape==='straddle')test(m.span>1.06,'lateral opening')
}

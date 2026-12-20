// Measure the reloaded VRMA at 60 Hz, including both the entry from
// the previous scene and the last landing. The clock labels a region;
// no test reads joint positions from the generator or a teacher curve.
import assert from 'node:assert/strict'
const lo=(a,f)=>Math.min(...a.map(f))
const hi=(a,f)=>Math.max(...a.map(f))
function separation(f){
 // Sample one moving forearm against the other's whole line. The
 // closest point can sit between samples, so subtract a half step.
 const [l,r]=f.elbows,a=f.xyz[2],b=f.xyz[3]
 const v=a.clone().sub(l),n=v.lengthSq()
 const steps=16
 const part=r.clone().sub(b).divideScalar(steps)
 let min=Infinity
 const p=b.clone(),q=l.clone(),s=p.clone()
 for(let i=0;i<=steps;i++){
  const t=Math.min(1,Math.max(0,s.copy(p).sub(l).dot(v)/n))
  min=Math.min(min,q.copy(l).addScaledVector(v,t).distanceTo(p))
  p.add(part)
 }
 return min-.5*part.length()
}
function circles(list,j){
 // A double under must have two complete wrist rotations, not two
 // dips produced by moving the torso up and down. Measure winding
 // around a centre in the pelvis frame, then count the low passes.
 const points=list.map(f=>({z:f.xyz[j].z-f.xyz[0].z,y:f.xyz[j].y-f.xyz[0].y,c:f.clearance}))
 const centre=k=>.5*(lo(points,p=>p[k])+hi(points,p=>p[k]))
 const z=centre('z'),y=centre('y')
 let winding=0,reverse=0,previous,passes=[]
 for(let i=0;i<points.length;i++){
  const p=points[i],a=Math.atan2(p.z-z,p.y-y)
  if(previous!=null){
   const d=Math.atan2(Math.sin(a-previous),Math.cos(a-previous))
   winding+=d
   if(d<0)reverse-=d
   const last=points[i-1]
   if(p.z<z&&last.z>=z&&p.y<y){
    const blend=(last.z-z)/(last.z-p.z)
    passes.push(last.c*(1-blend)+p.c*blend)
   }
  }
  previous=a
 }
 return {winding:winding/(2*Math.PI),reverse:reverse/(2*Math.PI),passes,
  width:hi(points,p=>p.z)-lo(points,p=>p.z),height:hi(points,p=>p.y)-lo(points,p=>p.y)}
}
// Translation of the body, elbows and distal index phalanges and rotation
// of each hand across both cuts. In a loop the last time equals 0.
function atRest(frames,index){
 const n=frames.length-1
 let mm=0,deg=0
 for(const i of [index-1,index]){
  const a=frames[(i+n)%n],b=frames[(i+n)%n+1]
  const points=f=>[...f.xyz,...f.elbows,...f.band.index]
  const p=points(b)
  mm=Math.max(mm,...points(a).map((v,j)=>v.distanceTo(p[j])*1000))
  deg=Math.max(deg,...a.band.hands.map((q,j)=>q.angleTo(b.band.hands[j])*180/Math.PI))
 }
 return {mm,deg}
}

export function strideMeasures(frames,step){
 const {strides:c}=step
 const {start,end,key,period,n}=c
 const index=t=>Math.round(60*(step.start+t))
 const at=t=>frames[index(t)]
 const range=(a,b)=>frames.slice(index(a),index(b)+1)
 const take=range(0,step.length)
 const a=c.d===1?0:1,b=1-a
 const wrist=lo(take,f=>f.xyz[2].distanceTo(f.xyz[3]))
 const arms=lo(take,separation)
 const head=lo(take,f=>Math.min(...[2,3].map(k=>f.xyz[k].distanceTo(f.xyz[1]))))
 const cuts=[atRest(frames,index(0)),atRest(frames,index(step.length))]
 const m={key,wrist,arms,head,cuts,
  floor:lo(take,f=>f.clearance),chin:lo(take,f=>f.xyz[1].y)}
 const jumps=[]
 let flying=false
 for(const f of take){
  if(f.airborne&&!flying)jumps.push(0)
  if(f.airborne)jumps[jumps.length-1]=Math.max(jumps.at(-1),f.clearance)
  flying=f.airborne
 }
 m.jumps=jumps
 if(step.row[0]==='skip'){
  m.beats=Array.from({length:n},(_,i)=>{
   const t=start+i*period
   const mid=at(t+period*.5)
   const first=at(t),last=at(t+period)
   const gain=mid.xyz[0].y-Math.max(first.xyz[0].y,last.xyz[0].y)
   const alternate=(mid.xyz[6+a].y-mid.xyz[6+b].y)*(i%2?-1:1)
   const off=mid.xyz[6].distanceTo(mid.xyz[7])
   const pad=Math.max(first.clearance,last.clearance)
   if(key==='cross')return {gain,pad,cross:Math.min(-mid.xyz[2].x,mid.xyz[3].x),
    lift:mid.xyz[2+a].y-mid.xyz[2+b].y,open:Math.min(first.xyz[2].x, -first.xyz[3].x,last.xyz[2].x,-last.xyz[3].x)}
   const group=range(t,t+period)
   return {gain,pad,off,alternate,circles:[circles(group,2),circles(group,3)]}
  })
  if(c.snag){
   const a=c.foot===1?0:1,b=1-a
   const atEnd=u=>at(end+u*(step.length-end))
   const f=atEnd(.31),g=atEnd(.64)
   m.snag={lift:f.xyz[6+a].y-f.xyz[6+b].y,kick:f.xyz[6+a].z-f.xyz[6+b].z,
    behind:f.xyz[0].z-Math.max(f.xyz[2].z,f.xyz[3].z),lean:f.xyz[1].z-f.xyz[0].z,
    recover:g.xyz[6+a].y-g.xyz[6+b].y,gaze:g.face.y}
  }
 }else{
  // Evaluate counter-swing in the runner's own coordinates, even
  // when a full turn hides the near leg from the front camera.
  // Independently count separated high knees through the run,
  // including approach and exit but not the later comic kicks.
  const d=f=>f.xyz[4+a].y-f.xyz[4+b].y
  const before=range(step.air.segments[0].start,start)
  const after=range(end,end+.78*period)
  m.unasked=hi(before.concat(after),f=>Math.abs(d(f)))
  m.leads=[]
  let active=0
  for(const f of range(0,end+.78*period)){
   const v=d(f)
   if(Math.abs(v)<.07)active=0
   if(Math.abs(v)>.15&&active!==Math.sign(v)){
    active=Math.sign(v)
    m.leads.push(active)
   }
  }
  m.strides=Array.from({length:n},(_,i)=>{
   const f=at(start+(i+.5)*period)
   const inv=f.band.hips.clone().invert()
   const x=i%2?b:a,y=1-x
   const v=(p,q)=>p.clone().sub(q).applyQuaternion(inv).z
   return {knee:f.xyz[4+x].y-f.xyz[4+y].y,front:v(f.xyz[4+x],f.xyz[4+y]),
    elbow:v(f.elbows[y],f.elbows[x]),wrist:v(f.xyz[2+y],f.xyz[2+x]),clearance:f.clearance}
  })
  const [u]=step.air.segments
  const reach=f=>[2,3].map(j=>f.xyz[j].clone().sub(f.xyz[0]).applyQuaternion(f.band.hips.clone().invert()).z)
  const catchAt=at(u.end-.214*c.speed)
  m.windup=-Math.max(...reach(at(u.start-.23*c.speed)))
  m.drive=Math.min(...reach(at(u.start+.116*c.speed)))
  m.ready={arms:catchAt.xyz[2].distanceTo(catchAt.xyz[3]),eyes:catchAt.face.y,air:catchAt.clearance}
  const turn=f=>f.yaw-take[0].yaw
  m.turn=turn(take.at(-1))
  m.planted=hi(take.filter(f=>!f.airborne),f=>Math.min(Math.abs(turn(f)),Math.abs(turn(f)-m.turn)))
  m.support=lo(range(u.start+.125*c.speed,u.end-.135*c.speed),f=>f.clearance)
  if(c.panic){
   const t=x=>end+x*(step.length-.39*c.speed-end)
   const caught=range(t(.216),t(.308))
   const kick=x=>{const f=at(t(x));return f.xyz[6].z-f.xyz[7].z}
   const first=at(t(.504))
   m.panic={stopped:hi(caught,f=>Math.abs(f.xyz[4].y-f.xyz[5].y)),
    down:hi(caught,f=>f.face.y),still:hi(caught,f=>f.xyz[0].y)-lo(caught,f=>f.xyz[0].y),
    air:lo(caught,f=>f.clearance),split:kick(.505)*Math.sign(kick(.656)),
    open:first.xyz[2].distanceTo(first.xyz[3]),back:first.xyz[0].z-first.xyz[1].z}
  }
 }
 return m
}

export function checkStride({traits},step,m){
 const c=step.strides,{key,n}=c
 assert.ok(m.cuts.every(cut=>cut.mm<=3&&cut.deg<=1),'jump at a change of scene')
 assert.ok(traits.seam<1e-6&&traits.maxStep<1400/60+.001,'loop seam or angle jump')
 assert.ok(m.floor>-.003&&m.chin>.52&&m.head>.32,'floor or face')
 assert.ok(m.wrist>.144&&m.arms>.101,'wrists or forearms crossed through each other')
 if(step.row[0]==='skip'){
  assert.equal(m.jumps.length,n,'jump count')
  for(const rise of m.jumps)assert.ok(Math.abs(rise-step.air.segments[0].rise)<.004,'inconsistent height')
  for(const beat of m.beats){
   assert.ok(beat.pad<.003&&beat.gain>.135,'missing squat or landing')
   if(key==='cross'){
    assert.ok(beat.open>.34&&beat.cross>.106&&beat.lift>.159,'not a complete staggered cross')
   }else{
    assert.ok(key==='step'?beat.alternate>.081:Math.abs(beat.alternate)<.003,'foot order')
    const times=key==='double'?2:1
    for(const v of beat.circles){
     assert.ok(Math.abs(v.winding-times)<.024&&v.reverse<.012,'incomplete wrist orbit')
     assert.equal(v.passes.length,times,'rope passes')
     assert.ok(v.passes.every(h=>h>.048),'rope met a planted foot')
     assert.ok(v.width>.091&&v.height>.091,'flat wrist path')
    }
   }
  }
  if(c.snag){
   const r=m.snag
   assert.ok(r.lift>.19&&r.kick>.27&&r.behind>.124&&r.lean>.217,'shoe did not catch')
   assert.ok(r.recover<.05&&r.gaze<-.66,'missed look at shoe')
  }
 }else{
  assert.ok(m.jumps.length===1&&m.support>.075,'interrupted flight')
  assert.ok(m.windup>.105&&m.drive>.19,'both hands must sweep back, then drive forward')
  assert.ok(m.ready.arms>.93&&m.ready.eyes<-.205&&m.ready.air>.102,'upright pause before support')
  assert.deepEqual(m.leads,Array.from({length:n},(_,i)=>i%2?-1:1),'extra or missing strides')
  assert.ok(m.unasked<.079,'raised a knee outside the requested steps')
  for(const s of m.strides){
   assert.ok(s.knee>.196&&s.front>.37&&s.clearance>.29,'leg did not drive forward in the air')
   assert.ok(s.elbow>.31&&s.wrist>.43,'missing opposite arm')
  }
  const turn=step.air.spin?step.air.direction*360:0
  assert.ok(Math.abs(m.turn-turn)<.1&&m.planted<4.1,'turn amount or rotation on the ground')
  if(c.panic){
   const v=m.panic
   assert.ok(v.stopped<.009&&v.down<-.77&&v.still<.006&&v.air>.21,'missed floating double take')
   assert.ok(v.split<-.95&&v.open>1&&v.back>.125,'no frantic kicks after pause')
  }
 }
}

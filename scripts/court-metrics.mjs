// Measure wrist, gaze and foot travel on the VRMA, not on its authoring
// marks. Remove the root turn before checking the local gesture. Metres.
import assert from 'node:assert/strict'
const peak=(rows,f)=>Math.max(...rows.map(f))
const least=(rows,f)=>Math.min(...rows.map(f))
const up={x:0,y:1,z:0}
export function courtMeasures(frames,step){
 const {air,start,length}=step,seg=air.segments[0]
 const side=air.side===1?0:1
 const clock=u=>start+(u<0?seg.start*(1+u):u<1?seg.start+seg.duration*u:seg.end+((air.recovery??length)-seg.end)*(u-1))
 const at=u=>frames[Math.round(60*clock(u))]
 const range=(a,b)=>frames.slice(Math.ceil(60*clock(a)-1e-6),1+Math.floor(60*clock(b)+1e-6))
 const entire=range(-1,2),flight=range(0,1),ground=range(1.04,1.45)
 const cut=length<(air.recovery??length)-1e-6&&1+(length-seg.end)/(air.recovery-seg.end)
 const hands=f=>f.xyz[2].distanceTo(f.xyz[3])
 const toBody=(f,p)=>p.clone().applyAxisAngle(up,-f.yaw*Math.PI/180)
 const fromHead=(f,p)=>toBody(f,p.clone().sub(f.xyz[1]))
 const grasp=range(-.42,-.19)
 const point=u=>{
  const f=at(u),p=f.xyz[2+side],other=f.xyz[3-side]
  const arm=p.clone().sub(f.elbows[side]),upper=f.elbows[side].clone().sub(f.shoulders[side])
  const index=f.band.index[side]
  return {p:fromHead(f,p),other:fromHead(f,other),elbow:fromHead(f,f.elbows[side]),
   tips:fromHead(f,index),palm:toBody(f,f.palms[side]),
   flex:arm.angleTo(upper)*180/Math.PI,aim:f.face.y,gap:hands(f)}
 }
 const role=air.court
 const release=role==='spike'?.56:role==='shot'?.43:role==='comet'?.73:.55
 const high=point(.43),hit=point(release),snap=point(.75),raise=point(.215)
 const feet=f=>f.xyz[6].y-f.xyz[7].y
 const knee=f=>f.xyz[4+side].y-f.xyz[5-side].y
 const m={
  turn:at(1).yaw-at(0).yaw,
  releaseTurn:at(release).yaw-at(0).yaw,approachTurn:at(release-.04).yaw-at(0).yaw,
  targetZ:at(release).palms[side].z,aimZ:at(release).face.z,
  minHands:least(entire,hands),apex:peak(flight,f=>f.clearance),contact:at(release).clearance,
  duration:flight.filter(f=>f.airborne).length/60,
  load:at(-1).xyz[0].y-least(grasp,f=>f.xyz[0].y),
  // A fall or a save that follows takes over before the knees straighten. Compare with standing before the jump.
  cushion:cut?at(-1).xyz[0].y-least(range(1.04,cut),f=>f.xyz[0].y):at(2).xyz[0].y-least(ground,f=>f.xyz[0].y),
  startGap:point(-.28).gap,topGap:high.gap,gap:hit.gap,
  hip:at(.5).xyz[0].y,
  raise:raise.p.y,elbow:raise.elbow.y,aim:raise.aim,
  tip:hit.tips.y,reach:hit.p.y,front:hit.p.z,
  guide:hit.other.y,guideUp:raise.other.y,flex:hit.flex,
  high:high.p.y,follow:snap.p.y,
  hitDown:-hit.palm.y,hitFront:hit.palm.z,snap:-snap.palm.y,
  lift:peak(flight,f=>Math.abs(feet(f))),knee:knee(at(.48)),
  backwards:point(-.32).p.z,forward:point(1.22).p.z,
  floor:least(entire,f=>f.clearance)
 }
 if(role==='comet'){
  const lift=range(-.33,.73)
  m.minSpan=least(lift,hands);m.maxSpan=peak(lift,hands)
  m.tilt=point(.425).aim;m.releaseGaze=point(.747).aim
  m.draw=point(-.26).palm.y
 }
 return m
}
export function checkCourt(step,m){
 const {court,spin,direction,segments}=step.air
 const test=(ok,reason)=>assert.ok(ok,reason)
 test(Object.values(m).every(Number.isFinite),'measurement')
 test(m.apex>.15&&m.contact>.1&&m.floor>-.003,'jump clearance')
 test(Math.abs(m.duration-segments[0].duration)<.085,'both feet airborne')
 test(m.load>.07&&m.cushion>.07,'knee flexion')
 test(m.minHands>.2,'intersecting hands')
 test(Math.abs(m.turn-(spin?direction*360:0))<.1,'turn')
 test(Math.abs(m.releaseTurn-m.turn)<1&&Math.abs(m.approachTurn-m.turn)<25,'turn not finished before release')
 test(m.targetZ>.55&&m.aimZ>.54,'facing away from target')
 if(court==='comet'){
  test(m.minSpan>.46&&m.maxSpan<.63&&m.maxSpan-m.minSpan<.09,'unstable sphere')
  test(m.draw>.2&&m.high>.32&&m.tilt>.4,'no upward scoop')
  test(m.hitFront>.55&&m.hitDown>.22&&m.front>.31&&m.releaseGaze<-.07,'pushing direction')
  test(m.forward<-.19&&m.knee<-.04,'recoil or tucked knee')
 }else{
  test(m.high>.29&&m.reach>.268&&m.tip>.32,'wrist below release')
  test(m.flex<51&&m.front>.07&&m.aim>.2,'aim and extension')
  test(m.hitFront>.55&&m.snap>.57,'wrist follow-through')
  if(court!=='spike')test(m.startGap>.245&&m.startGap<.365,'ball grasp')
  if(court==='shot'){
   test(m.raise>.15&&m.elbow<m.raise-.14&&m.guide<m.reach-.09,'guide follows the ball')
   test(m.hitDown<.1&&m.follow>.27,'shot arc')
  }else if(court==='spike'){
   test(m.backwards<-.22&&m.guideUp>m.raise+.05&&m.guide<0&&m.follow<.18,'backswing and guide arm')
  }else if(court==='dunk'){
   test(m.knee<-.05&&m.guide<-.08&&m.lift>.12,'single hand drive')
  }else{
   test(m.lift<.01&&m.gap>.26&&m.gap<.36&&Math.abs(m.guide-m.reach)<.015,'paired release')
  }
 }
}

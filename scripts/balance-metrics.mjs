// Read the baked animation. Do not import the pose generator here.
import assert from 'node:assert/strict'

// Two coarse lateral whole-body estimates. Published segment mass
// fractions incl. rounding, divided by their sum. Centre each long
// segment halfway between joints, so only a proxy for visual balance.
// https://center-of-mass.readthedocs.io/en/latest/kinematic_CenterOfMass_explanation.html
const mass=[[67,304,147,23,14,5,146,45,10],[67,333,142,24,17,6,123,48,12]]
const middle=(a,b)=>(a.x+b.x)/2
function centroid(f,m){
 const {xyz:x,thighs,elbows,shoulders}=f
 const neck={x:middle(...shoulders)}
 let sum=x[1].x*m[0]+middle(x[0],neck)*m[1]+x[0].x*m[2]
 for(const i of [0,1]){
  sum+=m[3]*middle(shoulders[i],elbows[i])+m[4]*middle(elbows[i],x[2+i])+m[5]*x[2+i].x
  sum+=m[6]*middle(thighs[i],x[4+i])+m[7]*middle(x[4+i],x[6+i])+m[8]*middle(x[6+i],x[8+i])
 }
 return sum/m.reduce((v,w,i)=>v+(i<3?w:2*w),0)
}
function circles(frames,j){
 let sum=0,last,min=Infinity
 for(const f of frames){
  const w=f.xyz[j+2],p=f.shoulders[j]
  const y=w.y-p.y,z=w.z-p.z
  min=Math.min(min,Math.hypot(y,z))
  const a=Math.atan2(z,y)
  if(last!=null)sum+=Math.atan2(Math.sin(a-last),Math.cos(a-last))
  last=a
 }
 return {turns:sum/(2*Math.PI),radius:min}
}
export function balanceMeasures(frames,step){
 const i=Math.round(step.start*60),n=Math.round(step.length*60),d=step.balance.side
 const s=frames.slice(i,i+n+1)
 assert.equal(s.length,n+1)
 const first=s[0],last=s.at(-1)
 const section=(a,b)=>s.slice(Math.round(a*n),Math.round(b*n)+1)
 const sign=(f,j)=>d*(f.xyz[j].x-last.xyz[j].x)
 const offset=(a,b,j)=>Math.max(...section(a,b).map(f=>sign(f,j)))
 const low=(a,b,j)=>Math.min(...section(a,b).map(f=>sign(f,j)))
 const highest=offset(0,1,1)
 const peak=s.findIndex(f=>sign(f,1)===highest)
 const foot=s.slice(8)
 const contacts=[6,7,8,9]
 const centers=s.flatMap(f=>mass.map(m=>centroid(f,m)))
 const centerLow=Math.min(...centers),centerHigh=Math.max(...centers)
 const L=last.xyz[6].x,R=last.xyz[7].x
 const margin=Math.min(Math.max(L,R)-centerHigh,centerLow-Math.min(L,R))
 const wheels=[0,1].map(j=>circles(section(.15,.73),j))
 const up=d===1?2:3
 // Projections in the front and profile views. The full 3D separation
 // alone misses an occluded wrist on the far side of a sleeve.
 const fall=section(.21,.34)
 const front=Math.min(...fall.map(f=>Math.abs(f.xyz[up].x-f.xyz[0].x)))
 const prop=section(.21,.448)
 const blockFront=Math.min(...prop.map(f=>d*(f.xyz[up].x-f.xyz[0].x)))
 const blockSide=Math.min(...prop.map(f=>{
  const other=5-up
  return f.xyz[1].y-Math.max(f.elbows[other-2].y,f.xyz[other].y)
 }))
 const blockDepth=Math.min(...prop.map(f=>f.xyz[up].z-f.xyz[5-up].z))
 const profile=Math.min(...fall.map(f=>{
  const h=f.xyz[1],w=f.xyz[5-up]
  return Math.hypot(w.y-h.y,w.z-h.z)
 }))
 return {hip:offset(.10,.351,0),head:offset(.10,.36,1),back:low(.38,.72,0),backHead:low(.38,.72,1),
  peak:peak/n,release:Math.max(...section(.93,1).map(f=>Math.abs(sign(f,1)))),
  motion:Math.max(...s.map(f=>last.xyz[0].y-f.xyz[0].y)),
  hold:Math.max(...section(.35,.415).map(f=>last.xyz[0].y-f.xyz[0].y)),
  sweep:Math.max(...s.map(f=>f.xyz[2].distanceTo(f.xyz[3]))),
  reach:Math.max(...section(.18,.47).map(f=>f.xyz[up].z-f.xyz[0].z)),
  gap:Math.min(...s.flatMap(f=>[2,3].map(j=>f.xyz[j].distanceTo(f.xyz[1])))),
  centerLow,centerHigh,margin,wheels,front,profile,blockFront,blockSide,blockDepth,
  restored:Math.max(...last.xyz.slice(0,8).map((p,j)=>p.distanceTo(frames[0].xyz[j]))),
  rise:Math.max(...s.map(f=>f.clearance)),start:first.clearance,
  slip:Math.max(...foot.flatMap(f=>contacts.map(j=>f.xyz[j].distanceTo(last.xyz[j]))))}
}
export function checkBalance(step,m){
 assert.ok(m.hip>.044&&m.head>.097&&m.hip<m.head,'missing lateral lean')
 assert.ok(m.back<-.009&&m.backHead<-.018,'no counter movement')
 assert.ok(m.release<.005&&m.restored<.003,'unsettled exit')
 assert.ok(m.slip<.0015&&m.rise<.003,'skate or second take-off')
 assert.ok(m.margin>0,'check lateral mass')
 assert.ok(m.gap>.145,'hand near head')
 if(step.role==='wheel')assert.ok(m.wheels.every(w=>Math.abs(w.turns)>1.15&&w.radius>.105),'circles')
 if(step.role==='brake'){
  assert.ok(m.hold>.090&&m.reach>.35,'block')
  assert.ok(m.blockFront>.37&&m.blockSide>.115&&m.blockDepth>.18,'obscured sleeve')
 }
 if(step.role==='catch'){
  assert.ok(m.sweep>1.04&&m.backHead<-.04,'brace')
  assert.ok(m.front>.34&&m.profile>.18,'blocked wrist')
 }
}

// A harmless wrist distance on its own can still leave both hands
// hidden inside the torso. Inspect the full hold, after bake and retarget.
export function checkAkimbo(frames,step){
 const hold=frames.slice(Math.ceil((step.start+step.length*.41)*60),Math.floor((step.start+step.length*.59)*60)+1)
 const wrists=hold.flatMap(f=>f.xyz.slice(2,4).map((hand,i)=>{
  const hip=f.xyz[0]
  const palm=hand.clone().sub(hip),elbow=f.elbows[i].clone().sub(hip)
  return [Math.abs(palm.x),palm.y,palm.z,Math.abs(elbow.x)-Math.abs(palm.x),elbow.y-palm.y]
 }))
 assert.ok(hold.length>=19)
 const min=key=>Math.min(...wrists.map(r=>r[key])),max=key=>Math.max(...wrists.map(r=>r[key]))
 const summary={side:min(0),height:min(1),high:max(1),front:min(2),spread:min(3),lift:min(4)}
 assert.ok(summary.side>.245&&summary.front>.049,'wrist hidden by the shirt')
 assert.ok(summary.spread>.033&&summary.lift>.056,'elbows must stay outside and above wrists')
 assert.ok(summary.height>.079&&summary.high<.242,'hands near waist')
 return summary
}

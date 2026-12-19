import assert from 'node:assert/strict'

// Read hips and wrists from the baked VRMA, independently of the authoring IK.
export function glides(routine){
 return routine.filter(s=>s.row[0]==='glide').map(s=>{
  const seg=s.air.segments[0]
  return [s.start+seg.start,s.start+seg.end]
 })
}
export function jetMeasures(frames,{row:[id],air,start}){
 const {start:from,duration}=air.segments[0]
 const cut=u=>Math.round((start+from+duration*u)*60)
 const at=u=>frames[cut(u)]
 const arc=frames.slice(cut(0),cut(1)+1)
 const up=f=>f.clearance
 const peak=Math.max(...arc.map(up))
 const phases=arc.filter((f,i)=>f.airborne&&!arc[i-1]?.airborne).length
 const floor=Math.min(...arc.map(up))
 const common={peak,phases,floor}
 const hip=f=>f.xyz[0]
 const gap=f=>f.xyz[2].distanceTo(f.xyz[3])
 if(id==='airdash'){
  const d=air.direction,h=d===1?2:3,other=5-h
  const x=(f,k)=>d*(f.xyz[k].x-hip(f).x)
  const offset=f=>d*(hip(f).x-hip(at(0)).x)
  const lead=at(.43),brake=at(.688)
  const max=arc.reduce((a,b)=>offset(a)>offset(b)?a:b)
  return {...common,travel:offset(max),stop:arc.indexOf(max)/(arc.length-1),
   wind:Math.min(...arc.map(offset)),reach:x(lead,h),trail:-x(lead,other),
   lift:lead.xyz[h+4].y-lead.xyz[other+4].y,lean:x(lead,1),look:lead.face.x*d,
   recoil:-x(brake,1),palms:Math.min(x(brake,h),x(brake,other)),gap:gap(brake),
   show:Math.min(...brake.palms.map(p=>d*p.x)),return:Math.abs(offset(at(1)))}
 }
 if(id==='glide'){
  const h=air.side===1?2:3
  const left=at(.327),end=at(.672)
  const flat=arc.slice(cut(.327)-cut(0),cut(.647)-cut(0)+1)
  const roll=f=>f.roll-left.roll
  const direction=air.spin==='left1'?-1:1
  const face=f=>f.face.z
  const leg=f=>Math.min(...[6,7].map(i=>f.xyz[i].distanceTo(hip(f))))
  return {...common,roll:roll(end),half:roll(at(.483)),
   reversal:Math.max(...flat.slice(1).map((f,i)=>direction*(roll(flat[i])-roll(f)))),
   flat:Math.max(...flat.map(f=>Math.abs(f.xyz[1].y-.5*(f.xyz[6].y+f.xyz[7].y)))),
   ahead:Math.min(...flat.map(f=>f.xyz[h].z-f.xyz[1].z)),
   side:Math.min(...flat.map(f=>f.xyz[h].z-f.xyz[5-h].z)),
   stride:Math.min(...flat.map(leg)),look:Math.min(...flat.map(face)),
   wings:gap(at(.75))}
 }
 assert.equal(id,'airswim')
 const n=air.strokes,shrug=air.recoil==='shrug'
 const time=.51+1.44*n+(shrug?1.58:1.25)
 const sample=t=>at((.51+1.44*t)/time)
 const laps=Array.from({length:n},(_,i)=>{
  const fold=sample(i),reach=sample(i+.234),fan=sample(i+.452),kick=sample(i+.815)
  const reachOf=f=>Math.min(...[2,3].map(k=>f.xyz[k].z-hip(f).z))
  const depth=f=>hip(f).y-Math.max(f.xyz[6].y,f.xyz[7].y)
  return {reach:reachOf(reach),fan:gap(fan),sweep:gap(fan)-gap(reach),stroke:reachOf(reach)-reachOf(kick),
   kick:depth(kick)-depth(fold),width:Math.abs(kick.xyz[7].x-kick.xyz[6].x),clearance:up(kick)}
 })
 const end=at((.51+1.44*n+(shrug?1.041:.56))/time)
 const water=arc.slice(cut(.51/time)-cut(0),cut((.51+1.44*n)/time)-cut(0)+1)
 const strokes=water.filter((f,i)=>gap(f)>1&&gap(water[i-1]??f)<=1).length
 return {...common,laps,strokes,shrug,endWidth:gap(end),palms:Math.min(...end.palms.map(v=>v.y)),
  tilt:Math.abs(end.xyz[1].x-hip(end).x)}
}

export function checkJet({row:[id],air},m){
 assert.equal(m.phases,1,'one departure and one touchdown')
 assert.ok(m.peak>.245&&m.floor>-.0015,'leave the ground')
 if(id==='airdash'){
  assert.ok(m.travel>.335&&m.wind<-.011&&m.stop>.446&&m.stop<.717,'anticipate and brake')
  assert.ok(m.reach>.59&&m.trail>.19&&m.lean>.18&&m.look>.45,'lead and trail in the requested direction')
  assert.ok(m.lift>.091&&m.recoil>.098&&m.palms>.11&&m.show>.64&&m.gap>.32&&m.return<.001,'bring both arms forward and recoil')
 }else if(id==='glide'){
  const target=air.spin?(air.spin==='left1'?-360:360):0
  assert.ok(Math.abs(m.roll-target)<.2&&Math.abs(m.half-target/2)<14&&m.reversal<.15,'roll once around the flight axis')
  assert.ok(m.flat<.31&&m.ahead>.31&&m.side>.74&&m.stride>.84&&m.look>.7&&m.wings>.98,'fly level with the named fist ahead')
 }else{
  assert.equal(m.strokes,air.strokes)
  for(const lap of m.laps){
   assert.ok(lap.reach>.6&&lap.fan>1&&lap.sweep>.54&&lap.stroke>.37,'spread, pull and recover')
   assert.ok(lap.kick>.18&&lap.width>.7&&lap.clearance>.165,'leg extension')
  }
  assert.ok(m.shrug?m.palms>.2&&m.tilt>.032:m.endWidth>.95&&m.tilt<.025,'distinguish shrug and descent')
 }
}

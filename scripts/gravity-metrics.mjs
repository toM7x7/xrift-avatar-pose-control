// World positions sampled from the saved VRMA. The benchmark uses no
// elbow, foot or pelvis target from the authoring solver.
import assert from 'node:assert/strict'

export function gravityMeasures(frames,step){
 const {take,duration,press}=step.gravity
 const {up}=press.invert,end=take+duration
 const at=t=>frames[Math.round((step.start+t)*60)]
 // A linked landing ends in the recovery. Require the same neutral
 // seam and sole contacts across the complete pair of scenes.
 const exit=step.length+(step.gravity.save??0)
 const first=at(0),last=at(exit)
 const part=(a,b)=>frames.slice(Math.ceil((step.start+a)*60-1e-6),Math.floor((step.start+b)*60+1e-6)+1)
 const contact=part(.435*up,take)
 const off=at(take),strike=at(end)
 const early=part(take+.25*duration,take+.535*duration)
 const crown=part(take+.04*duration,take+.91*duration)
 const ground=part(end,exit)
 const ids=[0,1]
 const peak=(rows,f)=>Math.max(...rows.map(f)),low=(rows,f)=>Math.min(...rows.map(f))
 const minSide=f=>low(ids,f),maxSide=f=>peak(ids,f)
 const rise=r=>r.xyz[0].y
 const line=(r,j)=>r.xyz[j].distanceTo(r.xyz[j+1])
 const heels=early.map(r=>r.xyz[6].y-r.xyz[7].y)
 let lastSign=0,changes=0
 for(const h of heels){
  const sign=Math.abs(h)<.13?0:Math.sign(h)
  if(sign&&sign!==lastSign){changes++;lastSign=sign}
 }
 const speed=f=>Math.abs(f.xyz[1].y-f.xyz[0].y)
 const mid=part(take+.56*duration,take+.735*duration)
 const braced=at(end+.25)
 return {
  seam:peak(first.xyz,(p,i)=>p.distanceTo(last.xyz[i])),
  handMm:1000*peak(contact,r=>maxSide(i=>r.xyz[2+i].distanceTo(off.xyz[2+i]))),
  palm:peak(contact,r=>maxSide(i=>r.band.index[i].y)),
  head:low(part(0,exit),r=>r.xyz[1].y),
  split:line(off,6),
  raised:low(crown,r=>Math.min(...r.band.index.map(x=>x.y),r.xyz[1].y,r.clearance)),
  height:peak(early,r=>r.xyz[1].y)-off.xyz[1].y,
  vertical:peak(early,r=>r.xyz[0].y-r.xyz[1].y),
  hands:peak(early,r=>line(r,2)),
  knees:changes,
  toeContrast:Math.max(...heels)-Math.min(...heels),
  style:peak(early,r=>Math.abs(r.xyz[2].y-r.xyz[3].y)),
  cross:low(crown,r=>line(r,6)),
  level:low(mid,speed),
  yaw:strike.yaw-off.yaw,pitch:strike.pitch-off.pitch,
  sole:1000*peak(ground,r=>maxSide(i=>r.xyz[8+i].distanceTo(first.xyz[8+i]))),
  before:at(end-1/60).clearance,
  compression:rise(strike)-rise(braced),brace:line(braced,2),
  contact:Math.max(...ids.map(i=>Math.abs(strike.xyz[8+i].y-first.xyz[8+i].y)))
 }
}

export function checkGravity(step,m){
 const {role,turns}=step.gravity
 const test=(ok,label)=>assert.ok(ok,label)
 test(m.seam<.00001&&m.handMm<.5&&m.palm<.021,'hand support or seam')
 test(m.split>1.15&&m.head>.31,'opening straddle')
 test(m.height>.2&&m.vertical>.5&&m.hands>1.15,'release')
 test(m.raised>.008&&m.cross>.15,'air clearance')
 test(m.level<.06&&Math.abs(m.pitch+182)<.2&&Math.abs(m.yaw-360*turns)<.2,'righting or turn count')
 test(m.before>.001&&m.contact<.0005&&m.sole<.5,'simultaneous touchdown')
 test(m.compression>.18&&m.brace>1.1,'crouch and brace')
 if(role==='flail')test(m.knees>=3&&m.toeContrast>.54,'alternating kick')
 if(role==='sail')test(m.style>.26,'asymmetric wings')
 if(role==='freeze')test(m.knees===0&&m.toeContrast<.03,'freeze')
}

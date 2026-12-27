// Kinematic proxies, not estimates of forces. Report both world-space
// support clearance (mm) and Hof's velocity-aware XCoM relative to the
// stance-foot axis. A negative dynamic value is not a diagnosis of a fall.
const dt=1/60,g=9.80665
const theta=12*Math.PI/180
export function observeStance(n){
 const samples=[]
 const record=(t,rig,r)=>{
  const side=n.d>0?'left':'right'
  samples.push({t,x:-n.d*r.com[0],y:r.com[1]-r.groundY,z:r.com[2],
   k:r.bodyUnit,leg:r.legs[side],pelvis:r.pelvisHeightM,margin:r.comMarginMm})
 }
 function finish(){
  if(!n.stride)return null
  let speed=0,sway=0,minimum=Infinity,dynamic=Infinity,accel=0,square=0,count=0
  for(let i=2;i<samples.length-2;i++){
   const f=samples[i]
   const v=k=>(samples[i+2][k]-samples[i-2][k])/(4*dt)
   speed=Math.max(speed,Math.abs(v('x')))
   const acc=(samples[i+2].x+samples[i-2].x-2*f.x)/(4*dt**2)
   accel=Math.max(accel,Math.abs(acc))
   if(f.leg.liftMm<=5)continue
   const tau=Math.sqrt(.95*f.k/g)
   const dist=(x,z)=>Math.cos(theta)*(x-.15*f.k)-Math.sin(theta)*z
   const off=dist(f.x,f.z)
   const projected=dist(f.x+tau*v('x'),f.z+tau*v('z'))
   dynamic=Math.min(dynamic,1000*(.045*f.k-Math.abs(projected)))
   minimum=Math.min(minimum,f.margin)
   sway=Math.max(sway,Math.abs(off)*1000)
   square+=off**2
   count++
  }
  if(!count)throw Error('no single stance')
  const at=time=>samples.reduce((p,f)=>Math.abs(time-p.t)<=Math.abs(time-f.t)?p:f)
  const lands=[n.land,n.home].map(t=>{
   const a=at(t),b=at(t+.1)
   return {kneeDeg:[a.leg.kneeFlexDeg,b.leg.kneeFlexDeg],riseMm:(b.pelvis-a.pelvis)*1000,heelDeg:a.leg.heelLiftDeg}
  })
  return JSON.parse(JSON.stringify({minimum,dynamic,sway,rms:1000*Math.sqrt(square/count),speed,accel,lands},(k,v)=>typeof v==='number'?+v.toFixed(3):v))
 }
 return {record,finish}
}

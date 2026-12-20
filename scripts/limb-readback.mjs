export function separation(f){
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
// Translation of the body, elbows and distal index phalanges and rotation
// of each hand across both cuts. In a loop the last time equals 0.
export function atRest(frames,index){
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

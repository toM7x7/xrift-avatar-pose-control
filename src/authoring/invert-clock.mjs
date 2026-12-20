// Monotone phase clock for a two-hand press. Keep hand and foot
// exchange at .43 and .62, and give the ankles time to leave the floor.
const path=[0,.16,.28,.354,.43,.48,.555,.62,.65,.675,.77,.90,1]
const lerp=(a,b,x)=>a+(b-a)*x
function trajectory(w){
 const n=path.length,a=path.map((p,k)=>k<n-1?w[k+1]-w[k]:0)
 const D=a.map((v,i)=>v?(path[i+1]-path[i])/v:0)
 const V=path.map((x,i)=>i===0?D[0]:i===n-1?D[n-2]:3*(a[i-1]+a[i])/((2*a[i]+a[i-1])/D[i-1]+(a[i]+2*a[i-1])/D[i]))
 return x=>{
  let j=0;while(j+2<n&&w[j+1]<x)j++
  let u=(x-w[j])/a[j]
  return lerp(path[j],path[j+1],u*u*(3-2*u))+a[j]*u*(1-u)*((1-u)*V[j]-u*V[j+1])
 }
}
export const pressPhase=trajectory([0,.136,.279,.366,.43,.465,.547,.62,.662,.712,.819,.909,1])
export const top=[182,168,0,-179,5,-24,-.1,1]
export const ease=t=>t<=0?0:t>=1?1:t*t*t*(10-15*t+6*t*t)

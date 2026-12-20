// Original poses, facing positive Z. Local inverse kinematics retains
// ownership of floor contact. The learned signal describes the gesture.
import {top,ease} from './invert-clock.mjs'
const lerp=(a,b,f)=>a+(b-a)*f
// Phase, pelvis, chest, heel, thigh pitch, knee bend, hand-to-shoulder Z.
const points=[
 [0,0,0,0,0,0,0.07],
 [0.16,32,44,0,0,0,0.07],
 [0.28,70,87,0,0,0,0.07],
 [0.43,86,136,0,0,0,0.044],
 [0.48,84,133,0,0,0,0.031],
 [0.555,112,149,13,0,0,-0.032],
 [0.62,142,166,46,5,36,-0.13],
 [0.675,161,166,46,-23,30,-0.14],
 [0.77,188,166,0,-83,26,-0.14],
 [0.9,187,168,0,-141,13,-0.092],
 [1,182,168,0,-179,5,-0.03]
]
const tangent=(k,i)=>{
 if(k<=0||k>=points.length-1)return 0
 const [lo,mid,hi]=points.slice(k-1,k+2),d0=mid[0]-lo[0],d1=hi[0]-mid[0],s0=(mid[i]-lo[i])/d0,s1=(hi[i]-mid[i])/d1
 return s0*s1>0?3*(d0+d1)/((2*d1+d0)/s0+(d1+2*d0)/s1):0
}
function scalar(s,i){
 let n=points.findIndex(r=>r[0]>=s)
 if(n<1)return points[n<0?points.length-1:0][i]
 const a=points[n-1],b=points[n],d=b[0]-a[0],u=(s-a[0])/d
 return lerp(a[i],b[i],u*u*(3-2*u))+d*u*(1-u)*((1-u)*tangent(n-1,i)-u*tangent(n,i))
}

// A smooth count for a complete alternating pedal stroke, with the
// two legs half a revolution apart. Ease into and out of the first turn.
function spin(t){
 const a=.1
 if(t<a)return t*t*t*(1-t/(2*a))/(a*a*(1-a))
 if(t>1-a)return 1-spin(1-t)
 return (t-a/2)/(1-a)
}
export function invertTarget(key,u){
 if(u<=0||u>=1)return Array(8).fill(0)
 if(key==='rise'){
  const pitch=scalar(u,2)
  const v=[scalar(u,1),pitch,scalar(u,3),scalar(u,4),scalar(u,5),-24*ease((pitch-95)/48),scalar(u,6)-.07,ease(u/.43)]
  return v.map((x,i)=>x-top[i]*ease(u))
 }
 const [role,size]=key.split('-'),power=size==='soft'?.68:size==='strong'?1.08:1
 const near=Math.min(u,1-u),hold=ease(near/.38),bloom=Math.sin(u*Math.PI)**2
 const q=[]
 for(const lead of [1,-1]){
  let tilt=0,bend=0,open=0
  if(role.startsWith('pedal')){
   const beats=Number(role.at(-1))
   const t=2*Math.PI*beats*spin(u),wave=lead*Math.sin(t)
   const rise=.665-.166*wave*power,forward=-.024-.198*lead*Math.cos(t)*power
   const knee=2*Math.acos(Math.hypot(rise,forward)/.877)
   const amp=ease(near*(.70+.95*beats)/.4)
   tilt=amp*((-Math.atan2(forward,rise)+knee*.5)*180/Math.PI-1)
   bend=amp*(knee*180/Math.PI-5)
   open=amp*(13+5*wave)
  }else if(role==='straddle'){
   open=power*(53*hold+2.5*Math.sin(Math.PI*hold)**2)
  }else if(role==='split'){
   const leadIn=lead===1?ease(u/.33)*ease((1-u)/.38):ease((u-.044)/.38)*ease((.965-u)/.38)
   tilt=(lead>0?60:-21)*power*leadIn
   open=(lead>0?21:13)*power*leadIn
  }else if(role==='float'){
   tilt=(lead>0?27:-8)*bloom
   bend=(lead>0?71:0)*bloom
   open=(lead>0?28:11)*bloom
  }else{
   tilt=1.3*bloom*Math.sin(2*Math.PI*u)
   bend=.6*bloom
  }
  q.push(tilt,bend,open)
 }
 // The chin follows the weight shift a fraction later.
 const tilt=role.startsWith('pedal')?-.041*ease(near*(.70+.95*Number(role.at(-1)))/.4):role==='press'?.0025*bloom:0
 q.push(tilt,bloom*Math.sin(2*Math.PI*(u-.13)))
 return q
}

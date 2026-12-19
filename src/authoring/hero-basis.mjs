// Kinematic anchors shared by the author, the small spline model and
// the recovery solver. Time here is relative to the landing (seconds).
export const clamp=x=>Math.min(1,Math.max(0,x))
export const ease=(t,a=0,b=1)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
export const mix=(a,b,u)=>a+(b-a)*u
export const vec=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u))
export const entry=offer=>offer?-1.87:.352
export const wrap=stand=>stand+1.83
export const stance=({offer,vow,comedy,burst,holdTime})=>
 offer?(vow?'vow':'offer')+(holdTime<0?'Short':holdTime>0?'Long':'Normal'):
 comedy?'sting':burst?'burst':'stare'

export function getUp(t,stand){
 const up=ease(t,stand,stand+.696)
 const reset=ease(t,stand+.61,stand+1.6)
 const lean=ease(t,stand+.13,stand+.533)*(1-ease(t,stand+.65,stand+.946))
 return {up,reset,lean}
}

// 0..5 trunk/head, 6..9 trailing arm, 10..16 leading arm,
// 17..22 thumb and finger curl, spread, wrist offset (m), palm and release,
// 23..24 the two independent flight accents (arms reaching and knee tuck).
const standing=[0,0,0,0,0,0,16,8,23,0,16,8,23,0,1.5,0,0]
const contact=[44,77,48,3,60,5,38,-39,14,0,29,8,33,4,1.2,0,0]
export function heroBase(offer,t,stand,lifted=false){
 const f=offer?standing:vec(contact,standing,ease(t,stand,stand+1.6))
 return [...f,0,0,0,0,0,lifted?ease(t,stand,stand+.7):Number(Boolean(offer)),0,0]
}

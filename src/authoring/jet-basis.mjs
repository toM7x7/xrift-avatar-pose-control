// The flight poses share a launch. All lengths are normalized to the
// reference skeleton. Shoulder angle, plane, elbow bend, roll, ankle x,
// z, lift, toe out, heel, elbow pole, palm pitch, pole lift, shrug, fist.
const arm=[52,38,34,0,.15,0,0,12,4.3,1.5,0,0,0,0]
export const jetBase=Object.freeze([0,0,0,0,0,0,0,0,0,...arm,...arm])
export function shot(body,left,right=left){return [...body,...left,...right]}
export const glideRest=Object.freeze(jetBase.map((x,i)=>i===13||i===27?0:x))
export const fold=Object.freeze(shot([0,17,0,0,-9,0,0,10,0],[52,49,75,-17,.168,.033,.354,29,33,.86,0,.25,0,.32]))

// All learned deltas and their first derivatives vanish at a boundary.
// The end of each stroke is the beginning of the next, for any count.
const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t*t*(3-2*t))
export function jetBasis(key,t){
 if(key==='dash')return jetBase
 if(key==='glide')return glideRest
 if(key==='stroke')return fold
 if(key==='in')return blend(jetBase,fold,t)
 return blend(fold,jetBase,t)
}

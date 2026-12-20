const handsDown=[.31,-.51,.14,30,79,-6,1,0]
const chestRest=[0,0,0,0,0,0]
const base=[...chestRest,...handsDown,...handsDown]
const courtRest=base

// After the release, keep watching the invisible prop through touchdown.
// 0..1 spans anticipation, surprise, a choice of ending, then recovery.
// Wrist and torso targets share court coordinates, so a second prop is
// never needed. Pelvis y and z are offsets from the ordinary resting pose.
export const comebackRest=[...courtRest,0,0,0,0]
function curve(rows,x){
 if(x<=rows[0][0])return rows[0].slice(1)
 if(x>=rows.at(-1)[0])return rows.at(-1).slice(1)
 const idx=rows.findIndex(r=>r[0]>x)
 const b=rows[idx-1],c=rows[idx],a=rows[idx-2],d=rows[idx+1]
 const dt=c[0]-b[0],u=(x-b[0])/dt
 const v=u*u*(3-2*u)
 return b.slice(1).map((n,i)=>{
  const slope=(l,r)=>l&&r?(r[i+1]-l[i+1])/(r[0]-l[0]):0
  const tangent=(l,m,r)=>{
   const s=slope(l,m),t=slope(m,r)
   return s*t>0?2*s*t/(s+t):0
  }
  return n+(c[i+1]-n)*v+dt*u*(1-u)*((1-u)*tangent(a,b,c)-u*tangent(b,c,d))
 })
}

const watching=[.39,-.436,.037,18,85,-5,2,1]
const relaxed=[.317,-.45,.163,38,80,-10,1,1]
const low=[.36,-.435,.198,45,86,-6,3,1]
const body=[
 [.158,0,-8,0,0,-30,0],
 [.24,0,-11,0,0,-22,0]
]
const hands=[[.182,...watching]]
const stance=[[.19,0,-.017,.008,0]]
const recoil={
 body:[...body,[.309,0,-20,-4,0,-32,-6],[.39,0,-15,-8,7,-13,-9],
  [.565,9,21,9,-9,5,6],[.72,8,16,5,-10,0,-6],[.828,4,12,2,-7,2,-3]],
 lead:[...hands,[.265,.465,-.384,.086,44,88,25,2,1],
  [.363,.638,-.04,.181,115,63,55,9,1],[.448,.44,.088,.28,146,73,15,10,1],
  [.574,.103,.097,.257,153,118,-38,8,1],[.641,.123,.114,.247,160,118,-37,9,1],
  [.72,.105,.099,.243,151,116,-38,8,1],[.792,.118,.096,.226,150,113,-38,8,1],
  [.89,.275,-.143,.39,92,89,-21,5,1],[.94,...low]],
 guide:[...hands,[.267,.451,-.344,.132,48,86,24,2,1],
  [.355,.621,.052,.138,127,53,51,8,1],[.48,.5,-.188,.177,71,85,32,5,1],
  [.623,.226,-.177,.409,90,85,-6,5,1],[.737,.255,-.096,.459,95,94,1,4,1],
  [.804,.251,-.123,.439,92,89,-1,3,1],[.934,...relaxed]],
 pelvis:[...stance,[.36,.023,-.107,-.034,0],[.573,-.029,-.187,-.077,0],
  [.68,-.037,-.146,-.069,1],[.785,-.033,-.133,-.05,1],[.873,0,-.082,-.028,0]]
}
const hold=[
 ...hands,[.267,.442,-.195,.292,81,74,26,7,1],
 [.347,.273,.096,.396,143,69,-8,10,1],
 [.399,.15,.053,.436,141,87,-12,7,1],
 [.505,.151,-.135,.333,115,98,-14,5,1],
 [.574,.153,-.147,.341,109,102,-15,5,1],
 [.739,.151,-.069,.445,109,104,-8,6,1],
 [.812,.154,-.068,.445,111,103,-10,6,1],
 [.897,.176,-.218,.385,89,106,-19,4,1],[.945,...relaxed]
]
const save={
 body:[...body,[.345,0,-1,0,0,-9,0],[.51,0,19,0,0,13,0],
  [.582,0,18,0,0,9,0],[.73,0,-6,0,0,-17,0],[.81,0,-7,0,0,-15,0]],
 lead:hold,guide:hold,
 pelvis:[...stance,[.34,0,-.066,-.043,0],[.53,0,-.247,-.117,0],
  [.578,0,-.235,-.109,0],[.761,0,.003,.005,0],[.834,0,0,0,0]]
}
const duck={
 body:[...body,[.311,4,0,16,9,-18,9],
  [.424,12,31,34,13,-24,4],[.512,18,33,29,16,-21,6],
  [.71,-23,18,-12,-44,-8,-12],[.785,-24,15,-13,-49,-9,-8],
  [.908,-6,8,-4,-18,-2,-4]],
 lead:[...hands,[.319,.53,-.273,.128,63,107,24,4,1],
  [.437,.751,-.416,.169,77,107,44,4,1],[.52,.683,-.381,.241,71,103,35,5,1],
  [.705,.113,-.224,.388,95,81,-32,6,1],[.81,.138,-.209,.409,88,85,-24,3,1],[.926,...relaxed]],
 guide:[...hands,[.317,.515,.035,.252,114,50,35,12,1],
  [.433,.514,-.274,-.023,24,67,26,2,1],[.529,.434,-.323,-.034,27,86,12,2,1],
  [.714,.413,.068,.212,143,59,27,8,1],[.813,.422,.009,.234,131,61,34,6,1],
  [.927,...low]],
 pelvis:[...stance,[.321,.031,-.097,-.042,0],[.447,.079,-.282,-.125,0],
  [.543,.081,-.257,-.121,0],[.713,-.046,-.183,-.095,0],[.818,-.052,-.156,-.087,0]]
}
const scenarios={face:recoil,catch:save,evade:duck}
export function comebackTarget(key,t){
 if(t<=0||t>=1)return comebackRest.map(()=>0)
 const {body,lead,guide,pelvis}=scenarios[key]
 const sample=(rows,a,b)=>{
  const rest=comebackRest.slice(a,b)
  return curve([[0,...rest],...rows,[1,...rest]],t)
 }
 return [...sample(body,0,6),...sample(lead,6,14),...sample(guide,14,22),...sample(pelvis,22,26)].map((n,i)=>n-comebackRest[i])
}

// Time is warped around the instant of contact. 0.28 = tap, 0.6 =
// touchdown. The neck leads, both elbows react, then one hand arrives.
// Shoulders remain closer to the spin axis on the rotating jump.
const blend=(a,b,w)=>a.map((v,i)=>v+(b[i]-v)*w)
function smooth(x,a,b){
 const t=Math.min(1,Math.max(0,(x-a)/(b-a)))
 return t*t*t*(10+t*(6*t-15))
}
export function bumpTeacher(id,u){
 if(id.startsWith('duck-'))return duckTeacher(id.slice(5),u)
 const r=(a,b)=>smooth(u,a,b)
 const w=(a,b,c,d)=>r(a,b)-r(c,d)
 const spin=id==='airspin',float=id==='levitate',boost=id==='boost'
 const low=id==='jump'
 const lift=w(.012,.232,.705,1)
 const arm=w(0,.212,.739,1)
 const tap=w(.275,.378,.411,.53)
 const brace=w(spin?.235:.261,spin?.372:.354,.39,.536)
 const catchUp=r(.364,spin||low?.634:.57)
 const reach=w(.339,spin?.607:.55,.683,.88)
 const curl=w(.278,.384,.427,.536)
 const kneel=w(.488,.681,.718,.94)
 const rub=Math.sin((u-.58)*31)*w(.552,.651,.746,.866)
 // Reference angles are local to the chest. Keep world translation,
 // turn count and all lengths in the solver, even on the slow take.
 const trunk=[-5+11*reach,-5+(float?23:24)*curl+24*kneel,5-13*reach+5*kneel]
 const head=[-5+9.5*reach,-21+53*tap+52*kneel+2.7*rub,-2+13*reach]
 const tuck=spin?7:0
 const leading=blend([boost?33:low?43:spin?32:65,spin?29:6,spin?82:48,0,1.5,spin?.25:.1],
  [63-tuck,13,92,-7,1.22,.946],brace)
 const hand=blend(leading,[121+2.2*rub,16+2*rub,120+2.9*rub,-18,1.5,1],catchUp)
 const trail=blend(blend([boost?52:low?45:spin?31:67,spin?32:11,spin?74:36,0,1.5,spin?.26:.12],
   [61-tuck,16,87,-7,1.22,.941],brace),[71-22*kneel,12+18*kneel,21+14*kneel,6,1.5,0],catchUp)
 const weight=v=>v.map(x=>x*arm)
 return [lift,...trunk.map(x=>x*lift),...head.map(x=>x*lift),arm,...weight(hand),...weight(trail),
  15*brace,9*brace+4*reach,brace,
  w(.161,.361,.408,.594)*(low?0:spin?.112:float?.17:.214),
  w(.186,.385,.41,.591)*(low?0:spin?.05:.105),
  w(.1,.247,.32,.537)*(boost?.075:0)]
}


// The sighting precedes the obstacle. Curl before it passes, stay low
// through the clearance window, open both arms, then glance up again.
function duckTeacher(id,u){
 const r=(a,b)=>smooth(u,a,b)
 const w=(a,b,c,d)=>r(a,b)-r(c,d)
 const spin=id==='airspin',low=id==='jump',double=id==='boost'
 const torso=w(.012,.156,.70,1)
 const arm=w(.002,.202,.716,1)
 const tuck=w(.064,.248,.354,.516)
 const look=w(.310,.587,.721,.977)
 const wings=w(.311,.526,.565,.786)
 const face=w(.053,.226,.344,.536)
 const wave=w(.064,.251,.398,.67)
 const glance=w(.44,.688,.774,.961)
 const body=[-2.75+5*tuck-12*glance,-4+49*tuck-6*wings+11*glance,5-11*tuck+5*look]
 const head=[4+2*tuck-41*glance,-26+81*face-10*glance,-3-3*tuck+7*glance]
 const hand=d=>{
  const seek=[spin?40:44+d*7,spin?24:17,spin?78:66-10*d,-5,1.42,.33]
  const cover=[spin?49:61+d*4,spin?25:20,spin?92:63-d*5,-7,1.25,.93]
  const open=[(spin?57:64)+d*18,6-13*d,30-6*d,8*d,1.46,.13]
  const follow=d===1?wings:w(.382,.589,.628,.796)
  const drop=[27-d*8,17-10*d,32+8*d,4,1.54,0]
  return blend(blend(blend(seek,cover,wave),open,follow),drop,r(d===1?.553:.611,d===1?.723:.81)).map(x=>x*arm)
 }
 return [torso,...body.map(x=>x*torso),...head.map(x=>x*torso),arm,...hand(1),...hand(-1),
  12*wave,8*wave+7*wings,w(.052,.197,.555,.756),
  w(.07,.247,.339,.532)*(low?0:spin?.123:.185),
  w(.064,.221,.348,.529)*(low?0:spin?.056:.097),
  w(.048,.204,.253,.49)*(double?.036:0)]
}

// The silhouette is authored facing positive Z. Positive X is the
// performer's left. Mirror at playback; do not train on duplicate sides.
const clamp=x=>Math.min(1,Math.max(0,x))
const ramp=(u,a,b)=>{const t=clamp((u-a)/(b-a));return t*t*t*(10+t*(-15+6*t))}
const pulse=(u,a,b,c,d)=>ramp(u,a,b)-ramp(u,c,d)
export function balanceTarget(key,u){
 if(u<=0||u>=1)return Array(24).fill(0)
 const [role,size]=key.split('-')
 const power={soft:.72,normal:1,strong:1.145}[size]
 const wheel=role==='wheel',brake=role==='brake'
 const pattern=(delay,fall,back,echo)=>{
  const t=u-delay
  return brake?
   fall*pulse(t,0,.23,.33,.58)-back*pulse(t,.39,.585,.60,.82)+echo*pulse(t,.65,.74,.76,.918):
   wheel?
   fall*pulse(t,0,.19,.215,.392)-back*pulse(t,.24,.409,.43,.60)+echo*pulse(t,.46,.615,.64,.795):
   fall*pulse(t,0,.223,.251,.48)-back*pulse(t,.30,.489,.518,.72)+echo*pulse(t,.548,.68,.70,.901)
 }
 const sway=pattern(0,1,wheel?.74:brake?.22:.47,wheel?.43:brake?.038:.14)*power
 const tilt=pattern(.039,1,wheel?.79:brake?.176:.535,wheel?.49:.18)*power
 const face=pattern(.058,1,wheel?.68:brake?.105:.42,wheel?.46:.12)*power
 const drop=pulse(u,.025,brake?.235:.223,brake?.426:.33,brake?.78:.625)
 const settle=pulse(u,.421,.56,.62,.872)
 const h=power*(brake?.164*drop:.075*drop+.055*settle)
 const arms=pulse(u,0,brake?.205:wheel?.154:.211,brake?.52:wheel?.732:.61,.964)
 const open=pulse(u,.03,.164,.735,.962)
 const ready=pulse(u,.36,.497,.638,.925)
 const pose=d=>{
  const low=d===1
  // Drive the lower palm forward, with the trailing sleeve below the face.
  if(brake)return [
   arms*(low?61:37)*(1+.21*(power-1)),
   arms*(low?49:-75),arms*(low?20:11),arms*(low?16:-18),arms*(low?4:-2)]
  if(wheel){
   // Opposing arm circles with a small phase offset, not a shared flap.
   const a=(u-.149)*Math.PI*2*2.76+(low?.40:3.04)
   return [arms*(76+(31+15*power)*Math.cos(a)),arms*(-6+48*Math.sin(a)),
     arms*(18+10*Math.sin(a+.47)),arms*9*Math.sin(a-.4),arms*(3+3*Math.cos(a))]
  }
  const reach=arms*(.23*power+.77)
  return [reach*(61-14*d*tilt)-ready*(low?8:4),
    reach*(19+2*d*face)-ready*5,reach*(9+3*d*tilt),-reach*(10+8*d*face),reach*(2-2*d*tilt)]
 }
 return [
  (brake?.08:.073)*sway,-h,brake?-.086*drop*power:-.034*drop,
  (brake?13:-5)*sway,brake?13*drop:h*42,-5*sway,
  (brake?27:-10)*tilt,brake?21*drop:10*drop+3*settle,-(wheel?20:brake?12:18)*tilt,
  (brake?-13:-22)*face,(brake?4:14)*drop-4*ready,(brake?-4:-10)*face,
  ...pose(1),...pose(-1),arms,open]
}

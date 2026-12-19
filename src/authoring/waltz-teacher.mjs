// Score from gathering the feet through release. Positive yaw in this
// table is that of the dancer starting forward. Reflect only yaw, roll
// and the hand side for the partner. Both follow the same vertical path.
const ramp=(b,a,z)=>{
 const t=Math.max(0,Math.min(1,(b-a)/(z-a)))
 return t*t*t*(10+t*(-15+6*t))
}
export function waltzTeacher(name,t){
 const n=Number(name.at(-1))*6
 const b=t*(n+5)-2.5,a=b*Math.PI/3
 const ready=ramp(b,-2.5,-.14)*(1-ramp(b,n+.38,n+2.5))
 const dance=ramp(b,-.78,.05)*(1-ramp(b,n-.14,n+.86))
 const rise=(.5-.5*Math.cos(2*a-.3))*dance
 const sway=-Math.sin(a-.44)*dance
 const twist=-Math.cos(a-.27)*dance
 const high=ramp(b,-2.4,-.36)*(1-ramp(b,n+.78,n+2.5))
 const low=ramp(b,-2.26,-.15)*(1-ramp(b,n+.52,n+2.35))
 const reach=ramp(b,-2.48,-1.98)*(1-ramp(b,n+2,n+2.49))
 return [
  ready,dance,rise,high,low,
  .045*rise-.026*ready,.026*rise+.014*ready,
  5.5*twist,-1.3*sway,
  -12*ready+8*twist,-4.2*ready-3*rise,8.8*sway,
  22*ready+4*twist,-5*ready-2*rise,4.2*sway-3.2*ready,
  .044*Math.sin(a+.18)*reach,.073*rise+.028*sway,(.006+.0043*Math.cos(a-.08))*dance,
  .02*Math.sin(a+.32)*reach,.071*rise+.028*sway
 ]
}

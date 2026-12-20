// Connect only a short flinch between a visible return and a fall.
// Hold the verification window for the hit, catch or duck. Let the
// shoulders recoil while the arms are still coming back, and carry
// that weight into the drop. The foot and knee tracks own the descent.
import {lerpFrame} from './clip.mjs'
const smooth=x=>x*x*x*(10+x*(-15+6*x))
const snap=x=>Math.round(60*x)/60

export function flinchTiming(returned,row,next,length){
 if(row.length!==1||row[0]!=='shock'||next?.[0]!=='collapse'||
   !returned)return
 const span=snap(.35*length)
 return {length:span,peak:.46}
}

export const flinchTail=length=>Math.min(.56,length*.113)

export function throughFlinch(steps,i,base,w,info,sample){
 const a=steps[i-1],b=steps[i],c=steps[i+1]
 const source=a.incoming??a.air
 const dt=w.time-b.start
 const lead=Math.min(.5,(a.length-source.cue)*.155)
 const tail=flinchTail(c.length)
 if(dt<=-lead||dt>=b.length+tail)return
 // The omitted beginnings and ends were the returns to neutral.
 const u=Math.max(0,.244+.411*dt/b.length)
 const recoil=sample(b,base,w,info,u)
 if(dt<0){
  const prior=sample(a,base,w,info,1+dt/a.length)
  const k=smooth(1+dt/lead)
  const frame=lerpFrame(prior,recoil,k)
  for(const side of ['left','right'])frame.hands[side].reachArc=(1-k)*(prior.hands[side].reachArc??0)
  return {...frame,phase:prior.phase,weight:1,layers:w}
 }
 if(dt<=b.length)return recoil
 const fall=sample(c,base,w,info,(dt-b.length)/c.length)
 const k=smooth((dt-b.length)/tail)
 // Rebase the elbows and head onto the collapsing pelvis. Preserve the
 // knee solver's own phase even when the hands are still retreating.
 const shift=fall.pelvis.offset.map((v,j)=>k*(v-recoil.pelvis.offset[j]))
 for(const side of ['left','right']){
  const p=recoil.hands[side].position
  for(const j of [0,1,2])p[j]+=shift[j]
 }
 // Both samples must share the actual foot contacts here. Otherwise
 // the generic pose interpolator adds a second lateral weight shift as
 // soon as the first foot moves more than 2 cm during the kneel.
 recoil.feet=fall.feet
 const upper=lerpFrame(recoil,fall,k)
 for(const part of ['head','torso','hands','elbows','clavicles','fingers'])fall[part]=upper[part]
 fall.pelvis.offset[0]=upper.pelvis.offset[0]
 fall.pelvis.rot=upper.pelvis.rot
 return fall
}

// The hand that just protected the face recoils first. The far hand
// follows, stopping lower. Keep the learned turn of the head and chest.
export function guardArm(step,d,u,angle,plane,flex){
 const lead=d===step.flinch
 const cut=x=>smooth(Math.max(0,Math.min(1,x)))
 const rise=cut((u-(lead?.09:.21))/.29)
 const give=1-cut((u-(lead?.45:.57))/.29)
 const v=rise*give*(.51+.49*step.power)
 return [angle+v*(lead?23:11),plane+v*(lead?12:21),flex+v*(lead?14:5),v*19,v*(lead?.93:.79),v*4]
}

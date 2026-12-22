// Read joint angles back from a finished cycle and compare them with published curves.
import {DEG,at} from './math.mjs'
import {forward} from './body.mjs'
const pitchOf=(rest,q)=>{const v=rest.clone().applyQuaternion(q);return (Math.atan2(v.z,-v.y)-Math.atan2(rest.z,-rest.y))/DEG}
/** Sagittal angles of one leg over one stride from its own contact: hip against the pelvis, knee, ankle (deg). */
export function legAngles(plan,side='left',points=101){
 const {body,frames}=plan,n=frames.length,leg=body.legs[side],hip=[],knee=[],ankle=[],foot=[]
 for(const f of frames){const {r}=forward(body,f,true),th=pitchOf(leg.thigh,r[side+'UpperLeg']),sh=pitchOf(leg.shin,r[side+'LowerLeg'])
  const F=r[side+'Foot'],t=leg.ball.clone().setX(0).applyQuaternion(F),b=leg.ball.clone().setX(0),lat=leg.ball.clone().set(1,0,0).applyQuaternion(F),run=(t.z*lat.x-t.x*lat.z)/Math.hypot(lat.x,lat.z)
  const ft=-(Math.atan2(t.y,run)-Math.atan2(b.y,b.z))/DEG // `run` turns negative past the vertical: a foot at push-off goes there
  const pel=leg.hip.clone().set(0,0,1).applyQuaternion(r.hips),tilt=-Math.asin(pel.y)/DEG
  hip.push(th+tilt);knee.push(th-sh);ankle.push(-sh-ft);foot.push(ft)}
 const start=plan.steps.find(s=>s.side===side).t0/plan.duration,cut=a=>Array.from({length:points},(_,i)=>at(a,start+i/(points-1)/plan.strides))
 return {hip:cut(hip),knee:cut(knee),ankle:cut(ankle),foot:cut(foot)}
}
export const JOINTS=['hip','knee','ankle']
/** Root mean square difference in degrees and in the published between-person SDs, after a fixed zero offset. */
export function compare(angles,ref,zero={hip:0,knee:0,ankle:0}){
 const out={};let zz=0
 for(const j of JOINTS){let a=0,b=0,in2=0;for(let i=0;i<101;i++){const d=angles[j][i]+zero[j]-ref[j].m[i],s=Math.max(1.5,ref[j].s[i]);a+=d*d;b+=(d/s)**2;in2+=Math.abs(d)<=2*s}
  out[j]={rmsDeg:Math.sqrt(a/101),rmsSd:Math.sqrt(b/101),within2sd:in2/101,range:Math.max(...angles[j])-Math.min(...angles[j]),refRange:Math.max(...ref[j].m)-Math.min(...ref[j].m)};zz+=b/101}
 return {...out,rmsSd:Math.sqrt(zz/3)}
}
export const comRange=(plan,k)=>{const a=plan.frames.map(f=>f.com[k]);return Math.max(...a)-Math.min(...a)}
/** How fast shoulder, elbow and wrist turn (degrees per second), to see who leads and who follows. */
export function armSpeeds(clip,side='right'){const N=clip.frames.length,dt=clip.duration/N,k=Math.max(1,Math.round(1/60/dt)),w=i=>(i%N+N)%N
 return Object.fromEntries([['shoulder','UpperArm'],['elbow','LowerArm'],['wrist','Hand']].map(([n,b])=>[n,clip.frames.map((_,i)=>clip.frames[w(i-k)].q[side+b].angleTo(clip.frames[w(i+k)].q[side+b])/DEG/(2*k*dt))]))}
/** Height of the centre of mass (cm, from its first value) and the push from below that its movement needs (body weights). */
export function vertical(clip){const N=clip.frames.length,dt=clip.duration/N,k=Math.max(1,Math.round(.02/dt)),w=i=>(i%N+N)%N,y=clip.frames.map(f=>(f.com??forward(clip.body,f,true).com).y)
 return {height:y.map(v=>(v-y[0])*100),push:y.map((v,i)=>1+(y[w(i+k)]-2*v+y[w(i-k)])/(k*dt)**2/9.81)}}
/** Published curves at any speed between the measured ones. */
export function refAt(walk,speed){let i=0;while(i<walk.length-2&&speed>walk[i+1].speed)i++;const a=walk[i],b=walk[i+1],t=(speed-a.speed)/(b.speed-a.speed);if(t<-.05||t>1.05)return null
 return Object.fromEntries(JOINTS.map(j=>[j,Object.fromEntries(['m','s'].map(k=>[k,a[j][k].map((v,n)=>v+(b[j][k][n]-v)*t)]))]))}

/** The eight phases of a stride, named by what ends them (contacts, heel rise, feet passing, shin upright). */
export const PHASES=['初期接地','荷重応答期','立脚中期','立脚終期','前遊脚期','遊脚初期','遊脚中期','遊脚終期']
/** A gait read the way a therapist reads it: one stride of the left leg from its own contact.
 * The pelvis is the midpoint of the two hip joints, never the `hips` bone, which sits higher and swings with every tilt.
 * contact: {left, right}, booleans per frame (from the audit). Everything here is this figure's own movement, not a norm. */
export function gaitReport(clip,contact){
 const {body,frames,duration:D}=clip,N=frames.length,w=i=>((i%N)+N)%N,from=contact.left.findIndex((v,i)=>v&&!contact.left[w(i-1)]);if(from<0)return null
 const strides=contact.left.filter((v,i)=>v&&!contact.left[w(i-1)]).length,n=Math.round(N/strides),T=D/strides,F=Array.from({length:n},(_,i)=>forward(body,frames[w(from+i)],true)),on=s=>F.map((_,i)=>contact[s][w(from+i)])
 const c=F.map(f=>f.p.leftUpperLeg.clone().add(f.p.rightUpperLeg).multiplyScalar(.5)),line=F.map(f=>f.p.leftUpperLeg.clone().sub(f.p.rightUpperLeg)),span=a=>Math.max(...a)-Math.min(...a),top=(a,i0=0,i1=n)=>{let k=i0;for(let i=i0;i<i1;i++)if(a[i]>a[k])k=i;return k}
 const turn=(f,b)=>{const x=body.legs.left.hip.clone().set(1,0,0).applyQuaternion(f.r[b]);return Math.atan2(-x.z,x.x)/DEG},x=c.map(v=>v.x),y=c.map(v=>v.y),list=line.map(v=>Math.atan2(v.y,Math.hypot(v.x,v.z))/DEG),yaw=line.map(v=>Math.atan2(-v.z,v.x)/DEG)
 const A=legAngles({body,frames:F.map((_,i)=>frames[w(from+i)]),steps:[{side:'left',t0:0}],duration:T,strides:1},'left',n+1),L=on('left'),R=on('right'),shank=F.map(f=>{const v=f.p.leftLowerLeg.clone().sub(f.p.leftFoot);return Math.atan2(v.z,v.y)/DEG})
 const ankle=s=>F.map((f,i)=>f.p[s+'Foot'].z-c[i].z),l=ankle('left'),r=ankle('right'),next=(f,a)=>{for(let i=a;i<n;i++)if(f(i))return i;return null}
 const off=next(i=>!L[i],1),rOn=next(i=>R[i]&&!R[i-1],1),rOff=R[0]?next(i=>!R[i],1):0,rise=next(i=>A.foot[i]>4,Math.max(1,rOff)),pass=next(i=>l[i]>r[i],off),upright=next(i=>shank[i]<0,pass??off),dt=T/n,k=Math.round(.1/dt)
 const kneeTop=top(A.knee,off,n),hipTop=top(A.hip,off,n),pct=i=>i===null?null:+(i/n*100).toFixed(1),one=v=>+v.toFixed(1),mid=Math.max(0,rOn-Math.round(n/32)),hand=F.map(f=>f.p.leftHand.z-f.p.leftUpperLeg.z),bend=F.map(f=>{const u=f.p.leftLowerArm.clone().sub(f.p.leftUpperArm),v=f.p.leftHand.clone().sub(f.p.leftLowerArm);return u.angleTo(v)/DEG})
 // Remarks, not verdicts: a style may want any of these. Correlation over the stride tells who goes with whom.
 const near=(a,b)=>{const m=a.reduce((x,y)=>x+y)/n,k=b.reduce((x,y)=>x+y)/n;let ab=0,aa=0,bb=0;for(let i=0;i<n;i++){ab+=(a[i]-m)*(b[i]-k);aa+=(a[i]-m)**2;bb+=(b[i]-k)**2}return ab/Math.sqrt(aa*bb||1)}
 const ahead=l.map((v,i)=>v-r[i]),hands=F.map(f=>f.p.leftHand.z-f.p.rightHand.z),both=L.filter((v,i)=>v&&R[i]).length/n,notes=[]
 if(span(yaw)>2&&near(yaw,ahead)>.3)notes.push('骨盤のひねりが逆（前に出た脚と反対の腰が前に出る）')
 if(span(hands)<.06*body.leg)notes.push('腕がほとんど振れていない')
 else if(near(hands,ahead)>.3)notes.push('腕と脚が同じ側で前に出る')
 if(both<.12&&y[k]-y[0]>-.005*body.leg)notes.push('走りなのに、着地のあと腰が沈まない')
 return {notes,seconds:+T.toFixed(3),stepsPerMinute:one(120/T),both:pct(Math.round((L.filter((v,i)=>v&&R[i]).length))),
  pelvis:{upDownCm:one(span(y)*100),sideCm:one(span(x)*50),list:one(Math.max(...list.map(Math.abs))),yaw:one(span(yaw)/2),sideTop:pct(top(x,0,n>>1)),listTop:pct(top(list,0,n>>1)),after100msCm:one((y[k]-y[0])*100)},
  trunkYawAtContact:Object.fromEntries(['hips','spine','chest','upperChest','neck','head'].filter(b=>F[0].r[b]).map(b=>[b,one(turn(F[0],b))])),
  knee:{contact:one(A.knee[0]),after100ms:one(A.knee[k]),swingTop:one(A.knee[kneeTop]),swingTopAt:pct(kneeTop)},hip:{contact:one(A.hip[0]),back:one(Math.min(...A.hip)),top:one(A.hip[hipTop]),topAt:pct(hipTop)},kneeBeforeHipMs:Math.round((hipTop-kneeTop)*dt*1000),
  footAheadCm:one(l[0]*100),beforeOtherFootLands:{shank:one(shank[mid]),foot:one(A.foot[mid]),ankle:one(A.ankle[mid]),knee:one(A.knee[mid])},
  hand:{back:one(Math.min(...hand)*100),front:one(Math.max(...hand)*100),elbow:[one(Math.min(...bend)),one(Math.max(...bend))]},
  phases:[0,rOff?1:0,rOff,rise,rOn,off,pass,upright].map((v,i)=>({name:PHASES[i],at:v===null?null:pct(v)}))}
}

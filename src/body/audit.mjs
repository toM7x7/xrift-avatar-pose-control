// Look at a finished clip from its bones alone: contacts, slip, balance, jolts, joint limits, timing.
// Works on any VRMA. A clip may carry a contract, the list of rules it breaks on purpose; the audit then
// separates "broken as declared" from "broken by accident", and reports promises that were not used.
import {DEG,G,balanced,clamp,v3} from './math.mjs'
import {ADULT_LEG,forward} from './body.mjs'
import {humeral} from './stand.mjs'
const SIDES=['left','right'],SG={left:1,right:-1}
export const RULES={
 ground:'足が床に着いている（空中は跳んだときだけ）',slip:'着いている足が滑らない',sink:'靴底が床に沈まない',balance:'圧力の中心が足の裏に収まる',gravity:'空中では自由落下し、床は体を引っ張らない',
 smooth:'急な加速がない',seam:'終わりと始まりがつながる',limits:'関節が曲がる範囲に収まる',hands:'手と前腕が胴や太ももに入り込まない',
}
const PLACE={hips:'骨盤',spine:'腰',chest:'胸',upperChest:'胸',neck:'首',head:'頭',Shoulder:'鎖骨',UpperArm:'肩',LowerArm:'肘',Hand:'手首',UpperLeg:'股関節',LowerLeg:'膝',Foot:'足首',Toes:'つま先'}
/** 'leftLowerLeg 0.33s' → '左膝、0.33 秒' */
const where=a=>{const [b,t]=a.split(' '),m=/^(left|right)(.+)/.exec(b);return (m?(m[1]==='left'?'左':'右')+PLACE[m[2]]:PLACE[b]??b)+'、'+parseFloat(t).toFixed(2)+' 秒'}
/** Rules a style may waive. Seams and joint limits are never a style. */
export const WAIVABLE=['ground','slip','balance','gravity','smooth']
const hull=p=>{p=[...p].sort((a,b)=>a.x-b.x||a.z-b.z);const c=(o,a,b)=>(a.x-o.x)*(b.z-o.z)-(a.z-o.z)*(b.x-o.x),h=l=>{const s=[];for(const q of l){while(s.length>1&&c(s.at(-2),s.at(-1),q)<=0)s.pop();s.push(q)}s.pop();return s};return p.length<3?p:[...h(p),...h(p.reverse())]}
/** Distance from q to a convex hull (0 inside), metres. */
/** Closest point of the hull to q. */
const onto=(q,p)=>{const h=hull(p);if(outside(q,p)===0)return q;let best=h[0],d=1e9;for(let i=0;i<h.length;i++){const a=h[i],b=h[(i+1)%h.length],e={x:b.x-a.x,z:b.z-a.z},l=e.x*e.x+e.z*e.z||1e-9,t=clamp(((q.x-a.x)*e.x+(q.z-a.z)*e.z)/l),c={x:a.x+e.x*t,z:a.z+e.z*t},r=Math.hypot(q.x-c.x,q.z-c.z);if(r<d){d=r;best=c}}return best}
const outside=(q,p)=>{const h=hull(p);let inside=h.length>2,d=1e9;for(let i=0;i<h.length;i++){const a=h[i],b=h[(i+1)%h.length],e={x:b.x-a.x,z:b.z-a.z},l=e.x*e.x+e.z*e.z||1e-9,t=clamp(((q.x-a.x)*e.x+(q.z-a.z)*e.z)/l);d=Math.min(d,Math.hypot(q.x-a.x-e.x*t,q.z-a.z-e.z*t));if(e.x*(q.z-a.z)-e.z*(q.x-a.x)<0)inside=false}return inside?0:d}
const quant=(a,p)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(p*s.length))]??0}

export function audit(clip,{speed=clip.speed??0,loop=true,contract=clip.spec?.contract??{},touch=Math.max(.0015,.005*clip.body.leg)}={}){
 const {body,frames,duration:D}=clip,N=frames.length,dt=D/N,w=i=>loop?(i%N+N)%N:clamp(i,0,N-1),L=body.leg,F=frames.map(f=>forward(body,f))
 const travel=i=>speed*i*dt,diff=(a,i,k=1)=>(a(i+k)-a(i-k))/(2*k*dt)
 // --- contact: three points of each sole, in the world the body travels through ---------------------------
 const pts=SIDES.flatMap(s=>['heel','ball','tip'].map(n=>({s,n,p:F.map((f,i)=>{const leg=body.legs[s],A=f.p[s+'Foot'],q=f.r[s+'Foot'],o=n==='tip'?A.clone().add(leg.ball.clone().applyQuaternion(q)).add(v3(0,0,leg.tip.z-leg.ball.z).applyQuaternion(f.r[s+'Toes']??q)):A.clone().add(leg[n].clone().applyQuaternion(q));o.z+=travel(i);return o})})))
 const world=(p,i)=>{const j=w(i),k=Math.round((i-j)/N);return {x:p[j].x,y:p[j].y,z:p[j].z+(loop?k*speed*D:0)}}
 const vel=pts.map(q=>frames.map((_,i)=>{const a=world(q.p,i-1),b=world(q.p,i+1);return Math.hypot(b.x-a.x,b.z-a.z)/(2*dt)}))
 // On the floor: touching it, or a hair above it and at rest. A foot that passes low, or is still on its way down, is not a contact.
 const down=pts.map((q,k)=>q.p.map((v,i)=>v.y<touch||v.y<touch*3&&Math.hypot(vel[k][i],(q.p[w(i+1)].y-q.p[w(i-1)].y)/(2*dt))<.25))
 // Slip: metres a point travels while it stays on the floor, landing and leaving instants (20 ms) left out.
 let slip=0,slipMax=0,sink=0,slipAt=0;const e=Math.max(1,Math.round(.02/dt))
 pts.forEach((q,k)=>{for(let i=0;i<N;i++){sink=Math.max(sink,-q.p[i].y);let on=true;for(let j=-e;j<=e+1&&on;j++)on=down[k][w(i+j)];if(!on)continue;const a=world(q.p,i),b=world(q.p,i+1);slip+=Math.hypot(b.x-a.x,b.z-a.z);if(vel[k][i]>slipMax){slipMax=vel[k][i];slipAt=i*dt}}})
 const foot=Object.fromEntries(SIDES.map(s=>[s,frames.map((_,i)=>pts.some((q,k)=>q.s===s&&down[k][i]))])),air=frames.map((_,i)=>!foot.left[i]&&!foot.right[i])
 const runs=a=>{const r=[];let i0=0;while(i0<N&&a[i0]===a[w(i0-1)])i0++;if(i0===N)return a[0]?[[0,N]]:[];for(let k=0;k<N;){const i=(i0+k)%N;if(a[i]){let n=0;while(n<N&&a[(i+n)%N])n++;r.push([i,n]);k+=n}else k++}return r}
 const steps=SIDES.map(s=>runs(foot[s])),duty=SIDES.map((s,j)=>foot[s].filter(Boolean).length/N/Math.max(1,1)),flights=runs(air).filter(r=>r[1]*dt>.02)
 const first=SIDES.map((s,j)=>steps[j].filter(r=>r[1]<N).map(([i])=>{const h=['heel','ball','tip'].map(n=>pts.find(q=>q.s===s&&q.n===n).p[i].y);return h[0]<=Math.min(h[1],h[2])+.002&&Math.abs(h[0]-h[2])<.006?'平ら':h[0]<h[2]?'かかと':'つま先'})).flat()
 // --- mass: where the floor must push to give this movement ------------------------------------------------
 const com=F.map((f,i)=>({x:f.com.x,y:f.com.y,z:f.com.z})),kk=Math.max(1,Math.round(.025*Math.min(1,Math.sqrt(L/ADULT_LEG))/dt)),acc=(a,i)=>(com[w(i+kk)][a]-2*com[w(i)][a]+com[w(i-kk)][a])/(kk*dt)**2
 // Hands, knees, elbows, seat or head on the floor carry weight too.
 const rest=[['Hand',.07],['LowerLeg',.1],['LowerArm',.08]].flatMap(([b,h])=>SIDES.map(s=>[s+b,h])).concat([['hips',.17],['head',.14]]).map(([b,h])=>F.map(f=>f.p[b]&&f.p[b].y<h*L?f.p[b]:null)),leant=frames.map((_,i)=>rest.some(r=>r[i]))
 let far=0,farAt=0,outTime=0,fall=[],pull=9;const feetAt=com.map(c=>({x:c.x,z:c.z})),lift=new Float64Array(N);for(let i=0;i<N;i++){const ay=acc('y',i)+G;if(air[i]&&!leant[i]){if([...Array(2*kk+1)].every((_,j)=>air[w(i-kk+j)]))fall.push(acc('y',i)/G);continue}
  if([...Array(2*kk+1)].some((_,j)=>air[w(i-kk+j)]&&!leant[w(i-kk+j)]))continue // a landing inside the window mixes two worlds
  // Where the push of the floor would have to act; how far that is off the soles, weighed by the push itself.
  // 0.05 m here means: a hand would have to steady the body with a torque of 5 cm × its weight.
  if([...Array(2*kk+1)].every((_,j)=>foot.left[w(i-kk+j)]||foot.right[w(i-kk+j)]))pull=Math.min(pull,ay/G)
  const push=Math.max(.05,ay/G),z={x:com[i].x-com[i].y*acc('x',i)/G/push,z:com[i].z-com[i].y*acc('z',i)/G/push+travel(i)},P=pts.filter((q,k)=>[...Array(2*kk+1)].some((_,j)=>down[k][w(i-kk+j)])).flatMap(q=>{const p=q.p[i],r=.035*L/.8;return [{x:p.x-r,z:p.z},{x:p.x+r,z:p.z}]}).concat(rest.filter(q=>q[i]).flatMap(q=>[-1,1].flatMap(a=>[-1,1].map(b=>({x:q[i].x+a*.05*L,z:q[i].z+travel(i)+b*.05*L}))))),d=outside(z,P)*push,o=onto(z,P);feetAt[i]={x:o.x,z:o.z-travel(i)};lift[i]=Math.max(0,ay)/com[i].y;if(d>.04*L)outTime+=dt;if(d>far){far=d;farAt=i*dt}}
 // Where the mass would travel if the floor pushed only through the soles: the distance to that path, in metres.
 const drift=loop&&lift.some(v=>v>0)?(()=>{const ax=balanced(lift,feetAt.map(p=>p.x),dt),az=balanced(lift,feetAt.map(p=>p.z),dt);return Math.sqrt(com.reduce((s,c,i)=>s+(c.x-ax[i])**2+(c.z-az[i])**2,0)/N)})():null
 // --- joints ---------------------------------------------------------------------------------------------
 const names=body.core.filter(b=>frames[0].q[b]),av={},aa={},step=(b,i)=>frames[w(i)].q[b].angleTo(frames[w(i+1)].q[b])/DEG
 // Jerkiness as an eye at 60 pictures a second meets it: how much a joint's step from one picture to the next
 // differs from the step before, in degrees. Kinks between samples closer than that cannot be seen.
 let jolt=0,joltAt='';const kf=Math.max(1,Math.round(1/60/dt)),dts=kf*dt*60;for(const b of names){const ws=frames.map((_,i)=>step(b,i)/dt);av[b]=Math.max(...ws)
  const vec=i=>{const q=frames[w(i)].q[b].clone().invert().multiply(frames[w(i+kf)].q[b]),s=q.w<0?-2:2;return v3(q.x*s,q.y*s,q.z*s).multiplyScalar(1/DEG)}
  let A=0,At=0;const V=frames.map((_,i)=>vec(i));for(let i=loop?0:kf;i<N-(loop?0:kf);i++){const a=V[i].distanceTo(V[w(i-kf)])/dts**2*(/Toes/.test(b)?.6:1);if(a>A){A=a;At=i}}aa[b]=A;if(A>jolt){jolt=A;joltAt=b+' '+(At*dt).toFixed(2)+'s'}}
 // An avatar whose skin was measured also has a seat that can sink into the floor.
 const seat=body.shape?.belly?Math.max(0,...F.map(f=>body.shape.belly*v3(0,1,0).applyQuaternion(f.r.hips).y-f.p.hips.y)):0
 const last=N-1,seamPos=loop?Math.max(...names.map(b=>step(b,last)))-Math.max(...names.map(b=>Math.max(step(b,last-1),step(b,0)))):0,med=names.map(b=>quant(frames.map((_,i)=>step(b,i)),.98)),seam=loop?Math.max(...names.map((b,j)=>step(b,last)-Math.max(med[j],step(b,last-1),step(b,0)))):0
 const lim={},note=(k,v,lo,hi)=>{const o=lim[k]??={min:1e9,max:-1e9,lo,hi};o.min=Math.min(o.min,v);o.max=Math.max(o.max,v)}
 for(const f of F)for(const s of SIDES){const sg=SG[s],leg=body.legs[s],R=f.r
  const kr=R[s+'UpperLeg'].clone().invert().multiply(R[s+'LowerLeg']);note('膝',2*Math.atan2(kr.x,kr.w)/DEG,-4,155)
  const u=v3(sg,0,0).applyQuaternion(R[s+'UpperArm']),e=v3(sg,0,0).applyQuaternion(R[s+'LowerArm']),C=(R.upperChest??R.chest??R.spine??R.hips).clone().invert(),h=humeral(u.clone().applyQuaternion(C),e.clone().applyQuaternion(C),sg);if(h!==null&&u.angleTo(e)>25*DEG)note('上腕のひねり',h,-125,95)
  note('肘',u.angleTo(e)/DEG,-2,150);const hr=R[s+'LowerArm'].clone().invert().multiply(R[s+'Hand']),tw=Math.atan2(hr.x*Math.sign(hr.w||1),Math.abs(hr.w)),fd=v3(sg,0,0).applyQuaternion(hr).applyAxisAngle(v3(1,0,0),-2*tw);note('手首の横曲げ',Math.asin(clamp(fd.z,-1,1))/DEG,-40,40);note('手首の曲げ',Math.asin(clamp(-fd.y,-1,1))/DEG,-75,85)
  const t=v3(0,-1,0).applyQuaternion(R.hips.clone().invert().multiply(R[s+'UpperLeg']));note('股の曲げ',Math.atan2(t.z,-t.y)/DEG,-35,130);note('股の開き',Math.asin(clamp(t.x*sg,-1,1))/DEG,-30,55)}
 const broke=Object.entries(lim).filter(([,o])=>o.min<o.lo||o.max>o.hi).map(([k,o])=>`${k} ${o.min.toFixed(0)}〜${o.max.toFixed(0)}°`)
 // --- hands and forearms through the body ----------------------------------------------------------------
 // The core any figure has, from its own bones: thighs as rods, the trunk as an oval column. A point counts as
 // inside when the middle of the hand or forearm is in that core, so touching a hip or a knee is fine.
 let deep=0,deepAt='';{const rod=(a,b,p)=>{const e=b.clone().sub(a),t=clamp(p.clone().sub(a).dot(e)/e.lengthSq());return p.distanceTo(a.clone().addScaledVector(e,t))}
  F.forEach((f,i)=>{const P=f.p,top=P.neck??P.head,tall=top.distanceTo(P.hips),wide=P.leftUpperArm.distanceTo(P.rightUpperArm)*.38,thick=tall*.17,back=(f.r.chest??f.r.spine??f.r.hips).clone().invert(),mid=P.hips.clone().add(top).multiplyScalar(.5)
   for(const s of SIDES){const e=P[s+'LowerArm'],h=P[s+'Hand'],k=h.clone().add(v3(SG[s]*.3*e.distanceTo(h),0,0).applyQuaternion(f.r[s+'Hand']))
    for(const [n,p] of [['前腕',e.clone().lerp(h,.6)],['手首',h],['手',k]]){let d=0,on='';for(const l of SIDES){const a=P[l+'UpperLeg'],b=P[l+'LowerLeg'],r=a.distanceTo(b)*.16-rod(a,b,p);if(r>d){d=r;on='太もも'}}
     const c=p.clone().sub(mid).applyQuaternion(back);if(Math.abs(c.y)<tall*.42){const r=(1-Math.hypot(c.x/wide,c.z/thick))*thick;if(r>d){d=r;on='胴'}}
     if(d>deep){deep=d;deepAt=`${s==='left'?'左':'右'}${n}が${on}に、${(i*dt).toFixed(2)} 秒`}}}})}
 // --- things to read, not to pass or fail -----------------------------------------------------------------
 const yaw=b=>F.map(f=>{const x=v3(1,0,0).applyQuaternion(f.r[b]??f.r.hips);return Math.atan2(-x.z,x.x)/DEG}),span=a=>Math.max(...a)-Math.min(...a),range=k=>span(com.map(c=>c[k]))
 const pend=(()=>{if(!speed)return null;const m=1,V=com.map((_,i)=>({x:(com[w(i+1)].x-com[w(i-1)].x)/(2*dt),y:(com[w(i+1)].y-com[w(i-1)].y)/(2*dt),z:(com[w(i+1)].z-com[w(i-1)].z)/(2*dt)+speed})),pe=com.map(c=>m*G*c.y),kf=V.map(v=>.5*v.z**2),kv=V.map(v=>.5*v.y**2),up=a=>a.reduce((s,_,i)=>s+Math.max(0,a[w(i+1)]-a[i]),0),v=pe.map((e,i)=>e+kv[i]),t=v.map((e,i)=>e+kf[i]);return 1-up(t)/(up(v)+up(kf))})()
 const headAcc=frames.map((_,i)=>{const a=F[w(i+kk)].p.head,b=F[i].p.head,c=F[w(i-kk)].p.head;return a.clone().add(c).addScaledVector(b,-2).length()/(kk*dt)**2})
 const m={duration:D,speed,duty:duty.map(v=>+v.toFixed(3)),flight:flights.map(r=>+(r[1]*dt).toFixed(3)),first:[...new Set(first)],slipMm:slip*1000,slipMax,sinkMm:sink*1000,seatMm:seat*1000,torque:far,torqueAt:farAt,torqueOut:outTime/D,driftMm:drift===null?null:drift*1000,fall:fall.length?fall.reduce((a,b)=>a+b)/fall.length:null,jolt,joltAt,peak:av,seam,comMm:['x','y','z'].map(k=>+(range(k)*1000).toFixed(1)),pendulum:pend,yaw:{pelvis:span(yaw('hips')),chest:span(yaw('upperChest')),head:span(yaw('head'))},joints:aa,headAcc:Math.sqrt(headAcc.reduce((a,b)=>a+b*b,0)/N),limits:lim,handMm:deep*1000,contacts:foot}
 // A body caught before its feet are down: no trick explains that, so no contract covers it.
 const early=Math.max(0,...flights.map(([i0,n])=>{let k=0;const usual=quant(Array.from({length:n},(_,j)=>acc('y',w(i0+j))),.4);for(let j=kk+1;j<Math.min(n-kk,Math.round(.2/dt));j++)if((acc('y',w(i0+n-j))-usual)/G>.5)k=j;return k*dt}))
 const long=air.filter(Boolean).length*dt,free=fall.length>2&&Math.abs(m.fall+1)<.25&&Math.max(...fall)<-.5 // on average, and at every moment
 // Small bodies move in quicker time (by the square root of their leg length), so their joints may turn faster.
 const quick=6*clamp(ADULT_LEG/L,1,2)
 const fail={ground:early>.03||long>.02&&!((free||contract.gravity)&&air.some(v=>!v)&&flights.every(r=>r[1]*dt<1.6)),slip:slipMax>.12&&slip>.006,sink:sink>.008||seat>.01*L,balance:drift>.0075*L||far>.08*L&&outTime/D>.05,gravity:long>.06&&!free||pull<-.1,smooth:jolt>quick,seam:seam>1.2,limits:broke.length>0,hands:deep>.012*L}
 const say={ground:long>.02?`空中 ${long.toFixed(2)} 秒${early>.03?`・足が着く ${(early*1000).toFixed(0)} ms 前に体が受け止められている`:''}`:'',slip:`合計 ${(slip*1000).toFixed(1)} mm・最大 ${(slipMax*100).toFixed(0)} cm/s`,sink:`${(sink*1000).toFixed(1)} mm${seat?`・胴 ${(seat*1000).toFixed(0)} mm`:''}`,balance:`${drift===null?'':`重心のずれ ${(drift*1000).toFixed(0)} mm・`}足の裏で支えきれない時間 ${(outTime/D*100).toFixed(0)}%${far>.0005?`（最大 ${(far*100).toFixed(1)} cm 外）`:''}`,gravity:(m.fall===null?(long>.06?'自由落下でない':'空中なし'):`空中の加速度 ${m.fall.toFixed(2)} G`)+(pull<-.1?`・床に引かれる力 体重の ${(-pull).toFixed(1)} 倍`:''),smooth:`1コマの変わり方 最大 ${jolt.toFixed(1)}°（${where(joltAt)}）`,seam:`段差 ${Math.max(0,seam).toFixed(2)}°`,limits:broke.join('、')||'範囲内',hands:deep>.0005?`${(deep*1000).toFixed(0)} mm（${deepAt}）`:'入り込みなし'}
 const findings=Object.keys(RULES).map(k=>{const waived=contract[k]&&WAIVABLE.includes(k)&&!(k==='ground'&&early>.03);return {rule:k,label:RULES[k],value:say[k],state:fail[k]?(waived?'declared':'broken'):(waived?'unused':'ok'),reason:contract[k]}})
 return {metrics:m,findings,contact:foot,pass:findings.every(f=>f.state!=='broken')}
}

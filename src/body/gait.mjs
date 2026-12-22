// A locomotion cycle built from the ground up:
//   footsteps → pressure path → centre of mass (balance) → pelvis → legs (stance on the floor, swing in the
//   joints) → trunk, head and arms answering the legs.
// Nothing here is a recorded motion. Sway, fore-aft drift and foot placement under the body are results of
// the balance equation, not inputs. Frames are in a frame that travels with the mean speed.
import {DEG,G,TAU,at,balanced,clamp,follow,grid,harmonics,lerp,lowpass,mul,rebuild,rx,ry,rz,settle,smooth,smoother,spline,trunk,v3,wrap,X} from './math.mjs'
import {ADULT_LEG,FINGERS,forward,spineShares} from './body.mjs'
import {ankleFrom,flexFor,lowest,pitchFor,reach,rollFoot,solveLeg} from './leg.mjs'
import {BODY,LEG,pick} from './params.mjs'

const SIDES=['left','right'],SG={left:1,right:-1}
/** Hip-to-ankle length of the adults behind the published curves (0.491 of their mean height). */
export {ADULT_LEG}
/** Speed of that adult which is dynamically similar (same Froude number) to v on this leg. */
export const similar=(v,leg)=>v*Math.sqrt(ADULT_LEG/leg)
export const froude=(v,leg)=>v*v/(G*leg)
/** Stride time from a constant walk ratio (step length / cadence), scaled with the leg. */
export function strideTime(v,leg,ratio=.0065){const c=Math.sqrt(60*Math.max(.1,similar(v,leg))/ratio);return 120/c*Math.sqrt(leg/ADULT_LEG)}

/** Regular left/right footsteps for a loop of `strides` strides; vary(i, step) may move any of them. */
export function footsteps(body,o){
 const {T,duty,speed,strides=1,width,toeOut,vary}=o,steps=[]
 for(let i=0;i<2*strides;i++){
  const side=i%2?'right':'left',t0=i*T/2,s={side,i,t0,t1:t0+duty*T,x:SG[side]*width/2,z:speed*t0,yaw:SG[side]*toeOut*DEG}
  steps.push(vary?{...s,...vary(i,s)}:s)
 }
 return steps
}

export function planGait(body,spec={}){
 const L=body.leg,speed=spec.speed??1.2,vr=similar(speed,L),ds=vr-1.2
 const set={...LEG,...BODY,...spec.set},p=Object.fromEntries(Object.entries(set).map(([k,v])=>[k,pick(v,ds)]))
 for(const k of ['lean','curl','pelvisTilt','sideLean','pelvisList','chestSide'])p[k]*=body.agile
 // A shoe that is long for its leg cannot be tipped as far: heel strike and push-off shrink with that ratio.
 const shoe=Math.min(1,.27*L/((body.legs.left.tip.z+body.legs.right.tip.z)/2));for(const k of ['strike','toeOff','tipOff','land'])p[k]*=shoe
 // Room under the seat and beside the body, as measured on this avatar's skin.
 const SH=spineShares(body,{spine:.28,chest:.62,upperChest:1},spec.shared)
 const S=body.shape,leg0=body.legs.left;if(S?.belly){const low=S.belly+.05*L+leg0.hip.y+leg0.heel.y,most=flexFor(leg0,Math.min(low,reach(leg0,0))).flex/DEG-p.kneeMid-4;p.crouch=Math.min(p.crouch,Math.max(0,most))}
 const wide=Math.max(0,(S?.out??0)-p.armOut)
 const T=spec.stride??strideTime(speed,L,p.walkRatio),duty=spec.duty??clamp(p.duty,.3,.74),strides=spec.strides??1,D=T*strides
 const N=(spec.samples??240)*strides,h=D/N,K=spec.harmonics??11*strides
 const steps=footsteps(body,{T,duty,speed,strides,width:Math.max(p.width*Math.max(L,2*body.hipHalf/.21),2*(body.hipHalf-.18*L)),toeOut:p.toeOut,vary:spec.vary})
 const feet=Object.fromEntries(SIDES.map(s=>[s,steps.filter(k=>k.side===s)])),travel=speed*D
 const g=f=>grid(N,u=>f(u*D))
 // Which step holds a foot at time t, or which two it swings between. Positions follow the loop round.
 const where=(side,t)=>{
  const list=feet[side]
  for(let n=-1;n<=1;n++)for(let i=0;i<list.length;i++){
   const a=list[i],b=list[(i+1)%list.length],o=n*D,wrapB=i+1>=list.length?1:0
   if(t>=a.t0+o&&t<a.t1+o)return {on:true,step:a,s:(t-a.t0-o)/(a.t1-a.t0),shift:n*travel}
   if(t>=a.t1+o&&t<b.t0+o+wrapB*D)return {on:false,a,b,s:(t-a.t1-o)/(b.t0+wrapB*D-a.t1),dur:b.t0+wrapB*D-a.t1,shiftA:n*travel,shiftB:(n+wrapB)*travel}
  }
  throw new Error('no footstep at '+t)
 }
 // --- 1. How each foot takes the load, where the pressure is, and what the body mass does about it -----
 const walkLoad=s=>smooth((s-p.touch)/p.shift)*smooth((1-s)/p.shift),runLoad=s=>Math.sin(Math.PI*clamp(s))
 const load=(side,t)=>{const w=where(side,t);return w.on?lerp(walkLoad(w.s),runLoad(w.s),p.spring):0}
 const raw=Object.fromEntries(SIDES.map(s=>[s,g(t=>load(s,t))])),sum=raw.left.map((v,i)=>v+raw.right[i]),mean=sum.reduce((a,b)=>a+b)/N
 const share=s=>raw[s].map((v,i)=>p.spring<1?lerp(v/Math.max(1e-6,sum[i]),v/mean,p.spring):v/mean)
 const f={left:share('left'),right:share('right')}
 const T1=duty/.627
 const stancePitch=(s,k)=>{const u=s*duty,a=.13*T1,b=p.heelRise*T1,off=(k?.toeOff??p.toeOff)
  const start=p.land>0?p.land:-p.strike
  return (u<a?start*(1-u/a)**2:0)+(u>b?off*((u-b)/(duty-b))**p.heelPow:0)}
 // Pressure starts under what touches first and runs forward; it cannot lie behind the ball once the heel is up.
 const cop=(side,t)=>{const w=where(side,t);if(!w.on)return null
  const leg=body.legs[side],k=w.step,pt=stancePitch(w.s,k),back=leg.heel.z*.7,ball=leg.ball.z,front=lerp(leg.ball.z,leg.tip.z,.45);let r=p.land>4?lerp(ball,front,w.s):lerp(back,front,smooth(w.s*.92+.04))
  if(pt>0)r=lerp(r,Math.max(r,ball+(front-ball)*w.s),smooth(pt/5));else if(pt<0)r=lerp(r,Math.min(r,back),smooth(-pt/8))
  return {x:k.x+Math.sin(k.yaw)*r-SG[side]*.006,z:k.z+w.shift+Math.cos(k.yaw)*r}}
 const press=axis=>grid(N,u=>{const t=u*D,i=Math.round(u*N);let v=0,m=0;for(const s of SIDES){const c=cop(s,t);if(c){v+=f[s][i]*(c[axis]-(axis==='z'?speed*t:0));m+=f[s][i]}};return v/Math.max(m,1e-3)})
 // Balance: x'' = (g + y'')/y · (x − p). Its periodic answer is a softened copy of the pressure path: slow
 // steps carry the body over each foot, quick steps leave it almost straight ahead.
 const push={x:press('x'),z:press('z')};let com
 const balance=y=>{const q=y.map((v,i)=>Math.max(0,G+(y[(i+1)%N]-2*v+y[(i+N-1)%N])/(h*h))/v);com={x:balanced(q,push.x,h),z:balanced(q,push.z,h)}}
 balance(new Float64Array(N).fill(1.1*L*(1-.0035*p.crouch)))
 // --- 2. Slow drivers every upper part listens to --------------------------------------------------------
 const path=(side,t)=>{const w=where(side,t);return w.on?w.step.z+w.shift:lerp(w.a.z+w.shiftA,w.b.z+w.shiftB,smoother(w.s))}
 const step=Math.max(.12,speed*T/2),split=lowpass(g(t=>(path('right',t)-path('left',t))/step),4*strides)
 const weight=lowpass(f.left.map((v,i)=>v-f.right[i]),5*strides),split2=(()=>{const a=split.map(v=>v*v),m=a.reduce((x,y)=>x+y)/N;return a.map(v=>v-m)})()
 const lag=(arr,c)=>u=>at(arr,u-c/strides)
 const pel={yaw:u=>p.pelvisYaw*DEG*at(split,u),list:u=>p.pelvisList*DEG*at(weight,u-.035/strides),tilt:u=>(p.pelvisTilt+p.tiltSwing*at(split2,u))*DEG}
 // The chest hangs back against the pelvis; the shoulder girdle is lighter and answers a little later.
 const chestDrive=follow(split,D,p.armLoose*1.5,.8,6*strides)
 const cy=u=>(-p.chestYaw*at(chestDrive,u+chestLead)+(spec.turn?.(u)??0))*DEG,cp=u=>(p.lean+p.curl*.6+p.nod*at(split2,u-.06/strides))*DEG,cs=u=>-p.chestSide*pel.list(u-.03/strides)+p.sideLean*DEG*at(weight,u)
 const armDrive=follow(split,D,p.armLoose,.75,6*strides),foreDrive=follow(armDrive,D,p.armLoose,.7,6*strides),handDrive=follow(foreDrive,D,p.armLoose*1.2,.6,6*strides)
 // The joints are loose, but the swing is timed by the legs: the arm is furthest forward as the opposite heel lands.
 const when=arr=>{let a=0,b=0;arr.forEach((v,i)=>{const w=TAU*strides*i/N;a+=v*Math.cos(w);b+=v*Math.sin(w)});return Math.atan2(b,a)/(TAU*strides)},early=(arr,late)=>{const x=(when(arr)-when(split))*strides+(duty-.5)/2;return (x-Math.round(x)-late)/strides}
 const armLead=early(armDrive,p.armLate),chestLead=early(chestDrive,p.chestLate)
 const norm=arr=>{const m=Math.max(...arr.map(Math.abs))||1;return m}
 const amp={a:norm(armDrive)/norm(split),f:norm(foreDrive)/norm(split),h:norm(handDrive)/norm(split)}
 // --- 3. Pelvis and legs, iterated until the segment masses sit on the balance path -----------------------
 const q0=u=>trunk(pel.yaw(u),pel.tilt(u),pel.list(u))
 const c=p.crouch,kneeWant=spline([[0,p.kneeContact+c*.72],[.14*T1,p.kneeLoad+c],[.38*T1,p.kneeMid+c],[.50*T1,p.kneeMid+4+c*.96],[duty,p.kneeOff+c*.55]],140,150)
 let hipsX=new Float64Array(N),hipsZ=new Float64Array(N),hipsY=new Float64Array(N).fill(body.hips.y),off=null,frames,maxOver=0
 const brisk=9*Math.max(0,ds-.1) // a quick step lands on a knee kept further from straight
 const flatOf=(side,w)=>{const k=w.step;return {x:k.x,z:k.z+w.shift}}
 const hipAt=(side,u)=>v3(at(hipsX,u),at(hipsY,u),at(hipsZ,u)).add(body.legs[side].hip.clone().applyQuaternion(q0(u)))
 // The last contact rolls over the end of the toes, so the ankle travels on while the shoe leaves the floor.
 const tipOver=w=>(w.step.tip??p.tipOff)*smooth((w.s-p.tipAt)/(1-p.tipAt)*.5)*2
 const planted=(side,w,t)=>{const fl=flatOf(side,w),q=tipOver(w);fl.z-=speed*t;return rollFoot(body.legs[side],fl,w.step.yaw,(stancePitch(w.s,w.step)-q)*DEG,q*DEG)}
 // Joint view of a planted leg at any time: thigh pitch, knee and ankle, for joining the swing to it.
 const joints=(side,w,t)=>{const leg=body.legs[side],r=planted(side,w,t),hip=hipAt(side,t/D),d=r.ankle.clone().sub(hip),{flex}=flexFor(leg,Math.min(d.length(),reach(leg,.02)))
  const th=pitchFor(leg,flex,d.y,d.z);return {th,flex,ank:flex-th-stancePitch(w.s,w.step)*DEG,x:r.ankle.x,pit:stancePitch(w.s,w.step)*DEG,toeUp:tipOver(w)*DEG}}
 const edge=(side,w0,t0,dir)=>{// joints and their slopes at an end of the stance, from inside the stance
  const st=w0.step,dur=st.t1-st.t0,e=.006*T,J=k=>{const s=(dir>0?0:1)+dir*k*e/dur;return joints(side,{on:true,step:st,s,shift:w0.shift},t0+dir*k*e)}
  const a=J(0),b=J(1),c2=J(2),sl=q=>dir*(-3*a[q]+4*b[q]-c2[q])/(2*e);return {...a,dth:sl('th'),dflex:sl('flex'),dank:sl('ank')}}
 // How far the toes are bent back against the foot at an end of the stance.
 const bentBack=E=>Math.max(0,E.pit-E.toeUp)
 const smax=(a,b,k)=>{if(k<=1e-9)return Math.max(a,b);const h=clamp(.5+.5*(a-b)/k);return b+(a-b)*h+k*h*(1-h)}
 const swingCache=new Map(),room=s=>p.clear*L*smooth(s/.1)*smooth((1-s)/.13);let scrape=0
 const swing=(side,w,t)=>{// joint-space swing between two stances
  const key=side+w.a.i,tA=t-w.s*w.dur;let c3=swingCache.get(key)
  if(!c3||Math.abs(c3.tA-tA)>1e-6){
   const d=w.dur,A=edge(side,{step:w.a,shift:w.shiftA},tA,-1),B=edge(side,{step:w.b,shift:w.shiftB},tA+w.dur,1)
   const kc=p.kneeSwing+(w.b.lift??0)*20,th=p.thighPeak+(w.b.lift??0)*10,more=[0,0,0]
   const kneeKnots=()=>[[0,A.flex],[p.kneeSwingAt,Math.max((kc+more[0])*DEG,A.flex+4*DEG)],[.6,(kc*p.kneeLate+more[1])*DEG+B.flex*.3],[.8,kc*p.kneeEnd*DEG+B.flex*.55],[1,B.flex]]
   // The two late knots are wishes: trade them against the bending of the curve, so that the knee swings into its landing.
   const soften=(K,d0,d1,idx,keep)=>{const cost=v=>{const Q=K.map(k=>[...k]);idx.forEach((j,i)=>Q[j][1]=K[j][1]+v[i]);const f=spline(Q,d0,d1),h=1/40;let c=0;for(let i=1;i<40;i++)c+=((f((i+1)*h)-2*f(i*h)+f((i-1)*h))/h/h)**2/40;return c*keep+v.reduce((a,x)=>a+x*x,0)},m=idx.length,e=.1,z=Array(m).fill(0),u=i=>z.map((_,j)=>j===i?e:0),c0=cost(z),cp=z.map((_,i)=>cost(u(i))),cm=z.map((_,i)=>cost(u(i).map(x=>-x)))
    const H=z.map((_,i)=>z.map((_,j)=>i===j?(cp[i]+cm[i]-2*c0)/e/e:(cost(u(i).map((x,k)=>x+u(j)[k]))-cp[i]-cp[j]+c0)/e/e)),g=z.map((_,i)=>(cp[i]-cm[i])/2/e),v=m===1?[-g[0]/H[0][0]]:(()=>{const D=H[0][0]*H[1][1]-H[0][1]*H[1][0];return [-(g[0]*H[1][1]-g[1]*H[0][1])/D,-(H[0][0]*g[1]-H[1][0]*g[0])/D]})();return spline(K.map((k,j)=>[k[0],k[1]+(idx.includes(j)?v[idx.indexOf(j)]:0)]),d0,d1)}
   // A foot that is long for its leg stays flatter in the air, by the ratio that also limits its push-off.
   const level=(s,a)=>{if(shoe===1)return a*DEG;const n=spline(kneeKnots(),A.dflex*d,B.dflex*d)(s)-spline([[0,A.th],[.3,p.thighEarly*DEG],[p.thighPeakAt,(th+more[2])*DEG],[1,B.th]],A.dth*d,B.dth*d)(s);return n-shoe**2*(n-a*DEG)}
   const build=()=>({tA,A,B,rel:[bentBack(A),bentBack(B)],
    knee:soften(kneeKnots(),A.dflex*d,B.dflex*d,[2,3],p.swingSoft),
    thigh:spline([[0,A.th],[.3,p.thighEarly*DEG],[p.thighPeakAt,(th+more[2])*DEG],[1,B.th]],A.dth*d,B.dth*d),
    ankle:soften([[0,A.ank],[.42,level(.42,p.ankleEarly)],[.72,level(.72,p.ankleMid)],[1,B.ank]],A.dank*d,B.dank*d,[1,2],p.swingSoft),lift:()=>0})
   const M=64,lack=()=>Array.from({length:M+1},(_,i)=>{const s=i/M,q=swingPose(side,{...w,s},tA+s*d,c3),y=lowest(body.legs[side],q.ankle,q.foot,q.toe).y;return Math.max(0,room(s)-y)})
   // Keep the shoe off the floor the way a leg does it: bend the knee a little more where it would scrape.
   c3=build();let l=lack();scrape=Math.max(scrape,...l);for(let r=0;r<5&&Math.max(...l)>.004*L;r++){[[.05,.45],[.45,.7],[.7,.93]].forEach(([a,b],j)=>{more[j]+=Math.max(...l.slice(Math.round(a*M),Math.round(b*M)+1))/L*(j===2?90:120)});c3=build();l=lack()}
   // What is left is covered by the smoothest rise of the ankle over a few knots.
   const X=[0,.09,.2,.35,.5,.65,.8,.91,1],V=X.map(()=>0);let f=()=>0
   for(let r=0;r<40;r++){const miss=l.map((v,i)=>v-f(i/M));if(Math.max(...miss)<.0003)break;for(let j=1;j<X.length-1;j++){let m=0;miss.forEach((v,i)=>{const t=i/M,h=t<X[j]?(t-X[j-1])/(X[j]-X[j-1]):(X[j+1]-t)/(X[j+1]-X[j]);if(h>.3)m=Math.max(m,v*h)});V[j]+=m*.8}f=spline(X.map((x,j)=>[x,V[j]]),0,0)}
   c3.lift=f;c3.most=Math.max(...l);c3.more=more;swingCache.set(key,c3)
  }
  return swingPose(side,w,t,c3)
 }
 const swingPose=(side,w,t,c3)=>{
  const leg=body.legs[side],u=t/D,s=w.s,hip=hipAt(side,u),th=c3.thigh(s),fl=Math.max(.02,c3.knee(s)),x=lerp(c3.A.x,c3.B.x,smoother(s))+SG[side]*(p.round??0)*L*Math.sin(Math.PI*s)**2
  const ankle=hip.clone().add(ankleFrom(leg,th,fl,x-hip.x));ankle.y+=c3.lift(s)
  const pitch=fl-th-c3.ankle(s),yaw=lerp(w.a.yaw,w.b.yaw,smoother(s)),foot=mul(ry(yaw),rx(pitch))
  const ball=ankle.clone().add(leg.ball.clone().applyQuaternion(foot)),len=leg.tip.z-leg.ball.z
  // Toes relax to straight in the air and are ready before landing. Near the floor they give way a little.
  const free=Math.asin(clamp((ball.y-room(s))/len,0,1)),want=c3.rel[0]*(1-smoother(s/Math.max(.36,Math.min(.6,.17*Math.sqrt(L/ADULT_LEG)/w.dur))))+c3.rel[1]*smoother((s-.7)/.3),give=Math.max(smax(0,Math.min(pitch-free-want,15*DEG),6*DEG),smax(0,pitch-p.toeDrop*DEG-want,6*DEG))-1.5*DEG,rel=want+Math.max(0,give)*smooth(s/.2)*smooth((1-s)/.15),toe=mul(ry(yaw),rx(pitch-rel))
  return {ankle,foot,toe,pitch,yaw}
 }
 for(let pass=0;pass<4;pass++){
  if(off){hipsX=com.x.map((v,i)=>v-off.x[i]);hipsZ=com.z.map((v,i)=>v-off.z[i])}
  else{hipsX=com.x.slice();hipsZ=com.z.map(v=>v-.02)}
  // Height: the smooth path that leaves every planted knee closest to the flexion it was asked for (vault),
  // or the push of the ground (bounce). A nearly straight knee turns millimetres into degrees, so it has the say.
  const wish=SIDES.map(side=>{const leg=body.legs[side],y=new Float64Array(N),k=new Float64Array(N),a=leg.thigh.length(),b=leg.shin.length()
   for(let i=0;i<N;i++){const u=i/N,t=u*D,w=where(side,t);if(!w.on)continue;const r=planted(side,w,t),o=leg.hip.clone().applyQuaternion(q0(u)),want=Math.max(2,kneeWant(w.s*duty))*DEG,R=reach(leg,want),dx=r.ankle.x-hipsX[i]-o.x,dz=r.ankle.z-hipsZ[i]-o.z,up=Math.sqrt(Math.max(.1*R*R,R*R-dx*dx-dz*dz))
    y[i]=r.ankle.y+up-o.y;k[i]=(up/(a*b*Math.sin(Math.max(want,p.firm*DEG))))**2*(smooth((1-w.s)/.3)+.04)}
   return {y,w:k}})
  // Highest place of the pelvis from which both planted legs reach the floor, bent a trace, a little more on landing.
  const roof=new Float64Array(N).fill(1e3);for(let i=0;i<N;i++)for(const s of SIDES){const u=i/N,t=u*D,w=where(s,t);if(!w.on)continue
   const leg=body.legs[s],o=leg.hip.clone().applyQuaternion(q0(u)),r=planted(s,w,t),m=reach(leg,Math.min(3+(7+brisk)*(1-smooth(w.s/.16)),kneeWant(w.s*duty)+2.5+brisk)*DEG),dx=hipsX[i]+o.x-r.ankle.x,dz=hipsZ[i]+o.z-r.ankle.z;roof[i]=Math.min(roof[i],r.ankle.y+Math.sqrt(Math.max(0,m*m-dx*dx-dz*dz))-o.y)}
  const ease=p.ease*(TAU/D)**4/G**2,stop={y:roof,w:new Float64Array(N)},hard=Math.max(...wish.flatMap(k=>[...k.w]))
  for(let r=0;r<40;r++){hipsY=settle([...wish,stop],p.heave*strides,ease);let m=0;hipsY.forEach((v,i)=>{const e=v-roof[i];m=Math.max(m,e);if(e>0)stop.w[i]=Math.min(stop.w[i]*1.5+hard*(.3+e/(.001*L)),hard*400);else if(e<-.002*L)stop.w[i]*=.3});if(m<.00012*L)break}
  if(p.spring){const total=f.left.map((v,i)=>v+f.right[i]),y=rebuild(harmonics(total,K),N,k=>k?[-G/(TAU*k/D)**2,0]:[0,0])
   // Hang the bounce so that the deepest point has the wanted knee.
   const mid=hipsY.map((v,i)=>v-y[i]),low=[...y.keys()].sort((a,b)=>y[a]-y[b]).slice(0,Math.ceil(N/20)),base=low.reduce((s,i)=>s+mid[i],0)/low.length
   hipsY=hipsY.map((v,i)=>lerp(v,base+y[i]-(off?off.y[i]:0),p.spring))}
  // Whatever is still too high (a bounce, a very long step) is lowered softly.
  const over=hipsY.map((v,i)=>Math.max(0,v-roof[i])),W=Math.round(N/strides*.07);maxOver=Math.max(...over)
  if(maxOver>.0008*L){const env=over.map((_,i)=>{let m=0;for(let j=-W;j<=W;j++)m=Math.max(m,over[(i+j+N)%N]*(.5+.5*Math.cos(Math.PI*j/W)));return m}),sm=lowpass(env,10*strides);hipsY=hipsY.map((v,i)=>v-Math.max(0,sm[i])*1.02)}
  swingCache.clear();scrape=0;frames=[];const midY=hipsY.reduce((a,b)=>a+b)/N
  for(let i=0;i<N;i++){
   const u=i/N,t=u*D,q={},R={},P=q0(u),tag={t,u}
   R.hips=P
   const lv=(name,w,l)=>{const v=u-l*p.spineLag/strides,a=w=>[lerp(pel.yaw(v),cy(v),w),lerp(pel.tilt(v),cp(v),w)+p.curl*DEG*w*w*.6,lerp(pel.list(v),cs(v),w)];R[name]=trunk(...a(w))}
   lv('spine',SH.spine,.4);lv('chest',SH.chest,.8);lv('upperChest',1,1)
   const bob=hipsY[i]-midY,head=trunk(p.headYaw*DEG+p.headFree*cy(u-.05/strides)+(p.look*Math.sin(TAU*(strides*u-.1))+(spec.look?.(u)??0))*DEG,(p.headPitch+(spec.nod?.(u)??0))*DEG+Math.atan(bob/p.gaze)*1.2,p.headSide*DEG+.15*cs(u))
   R.head=head;R.neck=R.upperChest.clone().slerp(head,.5)
   for(const s of SIDES){
    const sg=SG[s],w=where(s,t),leg=body.legs[s],hip=hipAt(s,u)
    const r=w.on?{...planted(s,w,t),yaw:w.step.yaw}:swing(s,w,t)
    const lat=X.clone().applyQuaternion(ry(lerp(pel.yaw(u),r.yaw,.55)+sg*p.kneeOut*DEG)),k=solveLeg(leg,hip,r.ankle,lat)
    R[s+'UpperLeg']=k.thigh;R[s+'LowerLeg']=k.shin;R[s+'Foot']=r.foot;R[s+'Toes']=r.toe
    tag[s]={on:w.on,s:w.s,short:k.short,flex:k.flex,load:f[s][i],pitch:w.on?stancePitch(w.s,w.step):r.pitch/DEG}
    // Arms: the hand on the other side of the leading foot comes forward. Each joint follows the one above it.
    const A=spec.arm?.[s]??{},v=u+armLead,dr=sg*at(armDrive,v)/amp.a,df=sg*at(foreDrive,v)/amp.f,dh=sg*at(handDrive,v)/amp.h
    const sw=A.swing??p.armSwing,flex=(A.bias??p.armBias)+sw*dr+(p.lean+p.curl)*-.1,el=(A.elbow??p.elbow)+p.elbowSwing*(sw/Math.max(4,p.armSwing))*(.5+.5*df)
    armPose(R,s,{flex,abd:Math.max(A.out??p.armOut,(p.armOut+wide)*(1-smooth((el-40)/50)))+1.5*Math.abs(dr),twist:A.in??p.armIn,elbow:el,pronate:A.pronate??p.pronate,wrist:(A.wrist??p.wrist)+p.wristLoose*sw*(dh-df),up:p.shoulderUp+(A.up??0),fwd:p.shoulderFwd+p.shoulderSwing*dr},R.upperChest,cy(u),p.lean*DEG)
   }
   localize(body,R,q);if(pass===3&&!spec.bare)fingers(q,p.fingers,spec.arm)
   frames.push({hips:v3(hipsX[i],hipsY[i],hipsZ[i]),q,tag})
  }
  // Where the segment masses really are, relative to the pelvis.
  const o={x:[],y:[],z:[]};for(const fr of frames){const F=forward(body,fr,true);fr.com=F.com;o.x.push(F.com.x-fr.hips.x);o.y.push(F.com.y-fr.hips.y);o.z.push(F.com.z-fr.hips.z)}
  balance(lowpass(Float64Array.from(frames,f=>f.com.y),10*strides))
  off={x:lowpass(Float64Array.from(o.x),K),y:lowpass(Float64Array.from(o.y),K),z:lowpass(Float64Array.from(o.z),K)}
 }
 // Put the travelling origin under the mean pelvis, so that callers can place the body where they want it.
 const zero=hipsZ.reduce((a,b)=>a+b)/N;for(const f of frames){f.hips.z-=zero;f.com.z-=zero}
 const moved=steps.map(k=>({...k,z:k.z-zero})),pz=push.z.map(v=>v-zero)
 return {maxOver,scrape,body,spec,speed,T,duty,strides,duration:D,travel,steps:moved,p,frames,froude:froude(speed,L),pressure:{x:push.x,z:pz},load:f}
}

/** Shoulder girdle, upper arm, forearm, hand as world rotations from joint angles in degrees. */
export function armPose(R,s,a,chest,yaw,lean=0){
 const sg=SG[s],hang=mul(ry(yaw),rx(lean*.25))
 R[s+'Shoulder']=mul(chest,ry(-sg*(a.fwd??0)*DEG),rz(sg*(a.up??0)*DEG))
 R[s+'UpperArm']=mul(a.frame??hang,rx(-a.flex*DEG),rz(sg*a.abd*DEG),ry(-sg*a.twist*DEG),rz(-sg*Math.PI/2))
 R[s+'LowerArm']=mul(R[s+'UpperArm'],ry(-sg*a.elbow*DEG),rx(-a.pronate*.5*DEG))
 R[s+'Hand']=mul(R[s+'LowerArm'],rx(-a.pronate*.5*DEG),rz(-sg*(a.wrist??0)*DEG),ry(sg*(a.dev??0)*DEG))
}
/** World rotations → local rotations on the bones this avatar has. */
export function localize(body,R,q){for(const b of body.core){if(!R[b])continue;let p=body.bones[b].parent;q[b]=p?R[p].clone().invert().multiply(R[b]):R[b].clone()}}
/** A resting hand: fingers curl more towards the little finger. curl is a number or {left, right}. */
export function fingers(q,curl,per){
 for(const s of SIDES){const sg=SG[s],v=per?.[s]?.fingers??(typeof curl==='object'?curl[s]:curl),spread=per?.[s]?.spread??3
  FINGERS.forEach((f,i)=>{if(f==='Thumb'){q[s+'ThumbMetacarpal']=mul(ry(sg*v*.25*DEG),rx(sg*0));q[s+'ThumbProximal']=ry(sg*v*.45*DEG);q[s+'ThumbDistal']=ry(sg*v*.5*DEG);return}
   const c=v*(.8+.13*i),sp=(2.4-i)*spread*DEG*sg
   q[s+f+'Proximal']=mul(ry(-sp),rz(-sg*c*.8*DEG));q[s+f+'Intermediate']=rz(-sg*c*1.15*DEG);q[s+f+'Distal']=rz(-sg*c*.7*DEG)})}
}
/** Frame of a loop at time t (seconds), between stored samples. */
export function sample(plan,t){
 const n=plan.frames.length,x=wrap(t/plan.duration)*n,i=Math.floor(x)%n,f=x-Math.floor(x),a=plan.frames[i],b=plan.frames[(i+1)%n],q={}
 for(const k in a.q)q[k]=a.q[k].clone().slerp(b.q[k],f)
 return {hips:a.hips.clone().lerp(b.hips,f),q,tag:a.tag}
}

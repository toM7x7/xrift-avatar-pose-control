// Acting on the spot. A gesture is one phrase (raise, wave, lower) and a style says how a body does it:
// how fast each joint follows the one before, where the weight goes, how the trunk and head take part.
// As in gait.mjs the mass is balanced over a pressure path; feet stay where they are planted.
import {DEG,G,TAU,at,balanced,clamp,follow,grid,lerp,lowpass,mul,rx,ry,rz,smooth,smoother,trunk,v3,wrap,Quaternion} from './math.mjs'
import {Matrix4} from 'three'
import {forward,spineShares} from './body.mjs'
import {reach,rollFoot,solveLeg} from './leg.mjs'
import {fingers,localize} from './gait.mjs'
const SIDES=['left','right'],SG={left:1,right:-1}

/** Unit direction from elevation (up +) and azimuth (0 ahead, 90 out to the arm's own side), degrees. */
export const dir=(el,az,sg)=>v3(sg*Math.sin(az*DEG)*Math.cos(el*DEG),Math.sin(el*DEG),Math.cos(az*DEG)*Math.cos(el*DEG))
const frameOf=(x,y)=>{const a=x.clone().normalize(),b=y.clone().addScaledVector(a,-y.dot(a)).normalize();return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(a,b,a.clone().cross(b)))}
/** Hinge axis the elbow has when the upper arm swings from the T-pose to u without turning about itself, turned by rho (deg, + inward). */
const swingHinge=(u,sg,rho=0)=>v3(0,-sg,0).applyQuaternion(new Quaternion().setFromUnitVectors(v3(sg,0,0),u)).applyAxisAngle(u,rho*sg*DEG)
/** Turn of the upper arm about itself (deg, + inward) for a pair of directions; `nominal` where the elbow is too straight to tell. */
export function humeral(u,f,sg,nominal=null){const h=u.clone().cross(f),b=h.length();if(b<.12&&nominal===null)return null;if(b<1e-4)return nominal;h.normalize();const n=swingHinge(u,sg),r=Math.atan2(n.clone().cross(h).dot(u),n.dot(h))*sg/DEG;return nominal===null?r:nominal+(((r-nominal+540)%360)-180)*smooth((b-.12)/.45)}
/** An arm by its joints: direction u of the upper arm, its turn rho, elbow flexion, then pronation towards `palm`. All in `frame`. */
export function armSet(R,s,{frame,u,rho,flex,palm,wrist=0,dev=0}){
 const sg=SG[s],q=frameOf(u,swingHinge(u,sg,rho)).multiply(frameOf(v3(sg,0,0),v3(0,-sg,0)).invert()),bend=flex>6?flex:6-4*Math.tanh((6-flex)/4)
 const low=q.clone().multiply(ry(-sg*bend*DEG)),m=v3(0,-1,0).applyQuaternion(low),F=v3(sg,0,0).applyQuaternion(low);let tw=0
 if(palm){const w=palm.clone().addScaledVector(F,-palm.dot(F)),l=w.length();if(l>1e-3){w.multiplyScalar(1/l);tw=Math.atan2(m.clone().cross(w).dot(F),m.dot(w))*sg;const a=Math.abs(tw)/DEG;tw=Math.sign(tw)*(a<55?a:55+30*Math.tanh((a-55)/30))*smooth((180-a)/70)*smooth(l/.35)}}
 R[s+'UpperArm']=mul(frame,q);R[s+'LowerArm']=mul(frame,low,rx(tw*.5*DEG));R[s+'Hand']=mul(frame,low,rx(tw*DEG),rz(-sg*wrist*DEG),ry(sg*26*Math.tanh(dev/26)*DEG))
}
/** Directions of a two-bone arm that puts the wrist on `to`; pole says where the elbow points. */
export function armTo(body,s,from,to,pole){
 const {upper:a,fore:b}=body.arms[s],d=to.clone().sub(from),m=(a+b)*.995,e=d.length(),k=.05*(a+b),h=clamp(.5+.5*(m-e)/k),L=Math.max(Math.abs(a-b)*1.05,lerp(m,e,h)-k*h*(1-h)),x=d.normalize(),c=clamp((a*a+L*L-b*b)/(2*a*L),-1,1)
 const y=pole.clone().addScaledVector(x,-pole.dot(x)).normalize(),u=x.clone().multiplyScalar(c).addScaledVector(y,Math.sqrt(1-c*c)),f=x.clone().multiplyScalar(L).addScaledVector(u,-a).normalize()
 return {u,f,short:Math.max(0,from.distanceTo(to)-(a+b)*.995)}
}
/** Positive part of x with a rounded corner. */
const part=x=>x<-.1?0:x>.1?x:(x+.1)**2/.4
/** 0 → 1 → 0 with soft ends (seconds). */
export const gate=(t,a,rise,b,fall)=>smoother((t-a)/rise)*(1-smoother((t-b)/fall))
/** Hold, then move at constant speed, then hold: a motor that knows only positions. ring adds the shake of a hard stop. */
export function stepped(arr,D,tick,move,ring=0){
 const n=Math.round(D/tick),k=Array.from({length:n},(_,i)=>at(arr,i/n)),out=grid(arr.length,u=>{const x=wrap(u)*n,i=Math.floor(x)%n,f=clamp((x-Math.floor(x))/move);return lerp(k[(i+n-1)%n],k[i],f)})
 if(!ring)return out
 return grid(arr.length,u=>{const x=wrap(u)*n,i=Math.floor(x)%n,f=x-Math.floor(x),d=k[i]-k[(i+n-1)%n],s=(f-move)*tick;return at(out,u)+(s>0?d*ring*Math.exp(-s*16)*Math.sin(s*TAU*11):0)})
}
/** Height of the mass over a phrase with hops: quintic loads and landings, free fall in the air. The legs give a
 * little length as the feet (air) leave and take it back before they land, so no knee snaps. */
export function hopHeight(hops,n,D,weight=1){
 const g=G*weight
 const y=new Float64Array(n),air=new Float64Array(n),fly=new Float64Array(n),point=new Float64Array(n)
 const q5=(p0,v0,a0,p1,v1,a1,T)=>{const c=[p0,v0*T,a0*T*T/2],A=p1-c[0]-c[1]-c[2],B=v1*T-c[1]-2*c[2],C=a1*T*T-2*c[2];const d=10*A-4*B+C/2,e=-15*A+7*B-C,f=6*A-3*B+C/2;return s=>c[0]+s*(c[1]+s*(c[2]+s*(d+s*(e+s*f))))}
 // A chained hop pushes off straight out of the landing before it, the way a glad person bounces.
 const held=new Float64Array(n),list=hops.map(h=>({dip:.09,load:.26,push:.16,rise:.05,absorb:.2,settle:.4,slack:.03,...h}));list.forEach(h=>{h.land??=h.dip;h.v=Math.sqrt(2*g*h.height);h.T=2*h.v/g
  h.fly=u=>h.rise+h.v*u-g*u*u/2
  if(h.again){// a second push with nothing to push on, just past the top of the first leap
   h.again.after??=(h.again.apex??1.15)*h.v/g;const {after,height,kick=.1}=h.again,v1=h.v-g*after,y1=h.fly(after),v2=Math.sqrt(2*g*height),y2=y1+(v1+v2)/2*kick,f=q5(y1,v1,-g,y2,v2,-g,kick),t3=(v2+Math.sqrt(v2*v2+2*g*(y2-h.rise)))/g
   h.fly=u=>u<after?h.rise+h.v*u-g*u*u/2:u<after+kick?f((u-after)/kick):y2+v2*(u-after-kick)-g*(u-after-kick)**2/2;h.T=after+kick+t3;h.vEnd=v2-g*t3}});list.forEach((h,i)=>{if(h.chain){const p=list[i-1];h.t=p.t+p.T+p.absorb+h.push;h.dip=p.land;p.next=true}})
 // Nobody sinks faster than the floor lets them fall: a quick dip takes as long as it needs.
 for(const h of list)if(!h.chain)for(let i=0;i<30;i++){const f=q5(0,0,0,-h.dip,0,G*.6,h.load),e=.02,dd=s=>(f(s+e)-2*f(s)+f(s-e))/(e*h.load)**2;if(Math.min(...Array.from({length:24},(_,k)=>dd(.03+k*.04)))>-.6*g)break;h.load*=1.04}
 // Push-off and landing last as long as their depth asks for: the force rises once and falls once, without a gap.
 const lull=(f,T,a,b)=>{const e=.02;let m=1e9;for(let s=a;s<=b+1e-9;s+=.03)m=Math.min(m,(f(s+e)-2*f(s)+f(s-e))/(e*T)**2);return m}
 const best=(T0,make,a,b,floor)=>{let pick=T0,cost=1e9;for(let k=.55;k<=1.5;k+=.025){const T=T0*k,c=Math.max(0,floor-lull(make(T),T,a,b))/g+.15*Math.abs(Math.log(k));if(c<cost){cost=c;pick=T}}return pick}
 list.forEach((h,i)=>{if(!h.chain)h.push=best(h.push,T=>q5(-h.dip,0,G*.6,h.rise,h.v,-g,T),.04,.55,.5*g)
  h.absorb=best(h.absorb,T=>q5(h.rise,h.vEnd??-h.v,-g,-h.land,0,G*.6,T),.4,.96,-.1*g);const n=list[i+1];if(n?.chain)n.t=h.t+h.T+h.absorb+n.push})
 for(const h of list){const {t,dip,load,push,rise,absorb,settle,land,v,T}=h
  const seg=[...(h.chain?[]:[[t-push-load,load,q5(0,0,0,-dip,0,G*.6,load)]]),[t-push,push,q5(-dip,0,G*.6,rise,v,-g,push)],[t,T,null],[t+T,absorb,q5(rise,h.vEnd??-v,-g,-land,0,G*.6,absorb)],...(h.next?[]:[[t+T+absorb,settle,q5(-land,0,G*.6,0,0,0,settle)]])]
  const from=seg[0][0],to=seg.at(-1)[0]+seg.at(-1)[1]
  for(let i=0;i<n;i++){const x=i/n*D;for(const [a,d,f] of seg)if(x>=a&&x<a+d){const s=(x-a)/d;if(f)y[i]+=f(s);else{const at=h.fly(x-a);y[i]+=at;{const a=Math.max(0,at-rise),slack=h.slack;air[i]=a-slack*(1-Math.exp(-a/slack))}fly[i]=1}}
   held[i]=Math.max(held[i],(h.chain?+(x>=from):smoother((x-from+.1)/load))*(h.next?+(x<to):1-smoother((x-to+settle)/(settle*1.2))))
   point[i]=Math.max(point[i],smoother((x-t+push*.8)/(push*.8))*(1-smoother((x-t-T)/.12)))}}
 return {y,air,fly,point,held,hits:list.map(h=>h.t+h.T)}
}

const calm=(b,k)=>k===1?{...b}:Object.fromEntries(Object.entries(b).map(([n,v])=>[n,/^(lean|side|weight|sway|list|curl|pelvisTilt|round|wander)/.test(n)&&typeof v==='number'?v*k:v]))
export function planStand(body,style){
 const spine=spineShares(body,{spine:.30,chest:.64,upperChest:1},style.shared)
 const L=body.leg,D=style.D??5,N=Math.round(D*(style.fps??120)),K=Math.min(Math.round(D*28),N/4|0),B=calm(style.body,body.agile),side=style.side??'right',other=side==='right'?'left':'right',sg=SG[side]
 const g=f=>grid(N,u=>f(u*D)),f2=(a,f,z=.8)=>follow(a,D,f,z,K),q=style.stepped?a=>stepped(a,D,style.stepped.tick,style.stepped.move,style.stepped.ring):a=>a
 const T=style.time,W=style.wave,P=style.pose
 // --- the phrase: raise, wave, lower. Every joint gets the same phrase, each through its own spring -------
 const env=style.arms?g(t=>style.arms.reduce((v,[t0,r,t1,f,amp])=>v+amp*gate(t,t0,r,t1,f),0)):g(t=>gate(t,T.start,T.rise,T.start+T.rise+T.hold,T.fall)-(T.prep??0)*gate(t,T.start-.32,.28,T.start-.02,.26))
 const loose=style.loose??{},up=f2(env,loose.shoulder??2.4,loose.damp??.8),fore=f2(up,loose.elbow??2.6,loose.damp??.75),hand=f2(fore,loose.wrist??2.8,loose.damp??.7)
 // The elbow bends before the upper arm has risen and is the last to open again: the hand travels close to the body.
 const lead=f2(env,(loose.elbow??2.6)*1.5,.9)
 if(style.stepped){const a=Float64Array.from(env),late=k=>q(grid(N,u=>at(a,u-k*style.stepped.tick/D)));[up,fore,hand].forEach((v,k)=>v.set(late(k)));lead.set(fore)}
 const w0=T.start+T.rise*(W.from??.72),wn=W.count/W.f,beat=t=>{const x=(t-w0)*W.f;if(x<=0||x>=W.count)return 0
  if(W.flip)return Math.floor(x*2+.25)%2?-1:1
  const grow=smooth(x/.5)*smooth((W.count-x)/.6),fade=lerp(1,W.fade??1,x/W.count),odd=1+(W.odd??0)*Math.sin(2.4*x+.7);return Math.sin(TAU*(x+(W.drift??0)*Math.sin(1.7*x)))*grow*fade*odd}
 const drive=q(g(beat)),wUp=f2(drive,(loose.shoulder??2.4)*2,.7),wFore=f2(drive,(loose.elbow??2.6)*2.2,.6),wHand=f2(wFore,(loose.wrist??2.8)*1.3,.55)
 // --- slow life: breath, and a wander that closes over the phrase ---------------------------------------
 const br=Math.max(1,Math.round(D*(style.breath?.f??.27))),breath=g(t=>(style.breath?.amp??1)*(.5-.5*Math.cos(TAU*br*t/D))),sigh=g(t=>style.sigh?gate(t,style.sigh.t,.7,style.sigh.t+.75,.9)*style.sigh.amp:0)
 const wander=k=>{const a=B.wander??.4;return g(t=>a*(Math.sin(TAU*(t/D)+k*2.1)+.6*Math.sin(TAU*2*t/D+k*3.7+.4)+.35*Math.sin(TAU*3*t/D+k*1.3+2)))}
 const track=(base,gain,k,lagF)=>{const d=wander(k),e=f2(env,lagF??1.6,B.damp??.85);return q(grid(N,u=>base+gain*at(e,u)+at(d,u)))}
 const key=(list,f=1.8,z=.9)=>{if(!list)return new Float64Array(N);const a=g(t=>{let v=0;for(const [t0,r,t1,fl,amp] of list)v+=amp*gate(t,t0,r,t1,fl);return v});return q(f2(a,f,z))}
 const b=B,pel={yaw:track(b.pelvisYaw??0,b.pelvisYawUp??0,1),tilt:track(b.pelvisTilt??0,b.pelvisTiltUp??0,2)}
 const chest={yaw:track(b.chestYaw??0,b.chestYawUp??0,3,1.9),pitch:track(b.lean??0,b.leanUp??0,4,1.7),side:track(b.side??0,b.sideUp??0,5,1.8)}
 const head={yaw:track(b.headYaw??0,b.headYawUp??0,6,b.headF??2.2),pitch:track(b.headPitch??0,b.headPitchUp??0,7,b.headF??2.2),side:track(b.headSide??0,b.headSideUp??0,8,b.headF??2.2)}
 const extra=Object.fromEntries(['headYaw','headPitch','headSide','lean','side','chestYaw','weight','crouch','shrug'].map(k=>[k,key(style.keys?.[k])]))
 // --- feet and balance ----------------------------------------------------------------------------------
 const wide=b.width??.17,half=Math.max((wide>.2?.2+(wide-.2)*body.agile:wide)*Math.max(L,2*body.hipHalf/.21)/2,body.hipHalf-.1*L),float=style.float
 const home={left:{x:half,z:(b.leftFwd??0)*L,yaw:b.toeOut??9},right:{x:-half,z:(b.rightFwd??0)*L,yaw:-(b.toeOut??9)}}
 const foot=(s,t)=>{let p={...home[s],lift:0,tip:0};for(const k of style.steps??[]){if(k.side!==s||t<k.t0)continue
   // Up first, then across, then down: a foot that travels is off the floor. The gentle start and end of the
   // lift let a nearly straight knee unlock without a snap.
   const x=clamp((t-k.t0)/(k.t1-k.t0)),e=smoother((x-.2)/.6);p={x:lerp(p.x,k.home?home[s].x:home[s].x+k.x*L,e),z:lerp(p.z,k.home?home[s].z:home[s].z+k.z*L,e),yaw:lerp(p.yaw,home[s].yaw+(k.yaw??0),e),lift:(k.lift??.06)*L*(smoother(x/.5)*smoother((1-x)/.5))**1.7,tip:26*Math.sin(Math.PI*clamp(x*1.25))**2}}
  return p}
 // Small bodies hop in quicker time, like everything that falls a shorter way.
 const pace=Math.min(1,Math.sqrt(L/.77)),quick=h=>Object.fromEntries(Object.entries({load:.26,push:.16,absorb:.2,settle:.4,...h}).map(([k,v])=>[k,/^(load|push|absorb|settle)$/.test(k)?v*pace:v]))
 const hop=hopHeight((style.hops??[]).map(h=>({...quick(h),height:h.height*L,dip:(h.dip??.1)*L*body.agile,land:(h.land??.1)*L*body.agile,rise:(h.rise??.05)*L,slack:(h.slack??.04)*L,again:h.again&&{apex:h.again.apex,kick:(h.again.kick??.1)*pace,height:h.again.height*L}})),N,D,style.gravity??1)
 const t1st=style.hops?.[0]?.t??0,soon=t=>t<t1st?t:t1st+(t-t1st)*pace
 // The legs are let down again before the floor comes: feet that land late would leave the body held by nothing.
 const down4=t=>hop.hits.reduce((v,h)=>t<h?Math.min(v,smoother((h-t)/(.3*pace)-.12)):t<h+.5?0:v,1),tuck=g(t=>down4(t)*(style.tuck??[]).reduce((v,[t0,r,t1,f,amp])=>v+amp*gate(t,soon(t0),r*pace,soon(t1),f*pace),0))
 const wt=(()=>{const a=wander(9),e=f2(env,1.1,.95);return grid(N,u=>clamp((b.weight??0)+(b.weightUp??0)*at(e,u)+at(a,u)*.28*Math.min(1,.5/Math.max(.1,style.body.wander??.4))+at(extra.weight,u)*body.agile+(b.sway??0)*Math.sin(TAU*(b.swayN??2)*u)+(b.sway??0)*.45*Math.sin(TAU*((b.swayN??2)+1)*u+1.1),-1.05,1.05))})()
 const fz=(()=>{const a=wander(10);return grid(N,u=>(b.fore??0)*L+at(a,u)*.006*L+(b.sway??0)*.05*L*Math.sin(TAU*((b.swayN??2)+1)*u+.4))})()
 // A deep dip folds at the hips: the trunk comes forward with the bend of the knees and opens again as they push.
 const fold=lowpass(hop.y.map(v=>Math.max(0,-v)/L*(style.fold??110)*body.agile),Math.min(K,Math.round(D*7)))
 const px=grid(N,u=>{const l=foot('left',u*D),r=foot('right',u*D),k=(at(wt,u)+1)/2;return lerp(r.x,l.x,k)}),pz=grid(N,u=>{const l=foot('left',u*D),r=foot('right',u*D),k=(at(wt,u)+1)/2;return lerp(r.z,l.z,k)+at(fz,u)+body.legs.left.ball.z*(.42+.6*at(hop.held,u))+(body.legs.left.tip.z-body.legs.left.ball.z)*.3*at(hop.held,u)})
 const hu=dir(P.hang?.uEl??-80,P.hang?.uAz??78,1),hf=dir(P.hang?.fEl??-68,P.hang?.fAz??34,1),rest={hang:humeral(hu,hf,1,-12),hangFlex:hu.angleTo(hf)/DEG,up:humeral(dir(P.uEl,P.uAz,1),dir(P.fEl,P.fAz,1),1)??0}
 let h=1.12*L,off=null,tall=null,frames
 const list=q(lowpass(wt,Math.round(D*4)).map(v=>v*(b.list??4)))
 const hipsAt={x:null,y:null,z:null},SH=q
 for(let pass=0;pass<4;pass++){
  const q2=(tall??new Float64Array(N).fill(h)).map((v,i,a)=>hop.fly[i]?0:Math.max(0,G+(a[(i+1)%N]-2*v+a[(i+N-1)%N])/(D/N)**2)/v),cx=balanced(q2,px,D/N),cz=balanced(q2,pz,D/N)
  if(float){hipsAt.x=g(t=>float.drift*L*Math.sin(TAU*t/D));hipsAt.z=g(t=>float.drift*.6*L*Math.sin(TAU*2*t/D+.6))}
  else{hipsAt.x=q(cx.map((v,i)=>v-(off?off.x[i]:0)));hipsAt.z=q(cz.map((v,i)=>v-(off?off.z[i]:.0)))}
  const P0=u=>trunk(at(pel.yaw,u)*DEG,(at(pel.tilt,u)+at(fold,u)*.55)*DEG,(float?0:at(list,u))*DEG)
  // The straightest loaded leg decides the height; crouch and hops are added on top.
  let y=grid(N,u=>{const t=u*D;let m=1e9;for(const s of SIDES){const leg=body.legs[s],F=foot(s,t),share=s==='left'?(at(wt,u)+1)/2:(1-at(wt,u))/2,o=leg.hip.clone().applyQuaternion(P0(u)),R=lerp(reach(leg,3.5*DEG),reach(leg,(b.knee??6)*DEG),smooth(share*2)),A=rollFoot(leg,F,F.yaw*DEG,0).ankle
    const dx=A.x-at(hipsAt.x,u)-o.x,dz=A.z-at(hipsAt.z,u)-o.z;if(F.lift<.004)m=Math.min(m,A.y+Math.sqrt(Math.max(.1*R*R,R*R-dx*dx-dz*dz))-o.y)}return m})
  const roof=y.map(v=>v+(reach(body.legs.left,3.5*DEG)-reach(body.legs.left,(b.knee??6)*DEG)));y=lowpass(y,Math.round(D*5));const cr=extra.crouch
  y=y.map((v,i)=>v-((b.crouch??0)+cr[i])*L+hop.y[i]-(off?(off.y[i]-off.slow[i])*hop.held[i]*body.agile:0))
  // Standing legs cannot be longer than they are; ease into that limit instead of hitting it.
  y=y.map((v,i)=>{if(hop.fly[i]||hop.point[i]>.02)return v;const k=.012*L,h=clamp(.5+.5*(roof[i]-v)/k);return lerp(roof[i],v,h)-k*h*(1-h)})
  if(float)y=g(t=>body.hips.y+float.height*L+Math.max(0,body.legs.left.tip.z-.3*L)+float.bob*L*Math.sin(TAU*2*t/D+1))
  hipsAt.y=y;frames=[]
  for(let i=0;i<N;i++){
   const u=i/N,t=u*D,R={},PQ=P0(u),tag={t,u,env:env[i],air:hop.air[i]>1e-4||!!float}
   const br1=breath[i]+sigh[i]*1.5,cyaw=at(chest.yaw,u)+extra.chestYaw[i]+(W.trunk??0)*wUp[i]*6*sg,cpit=at(chest.pitch,u)+extra.lean[i]+fold[i]-br1*(b.breathLift??1.5)+sigh[i]*0,csid=at(chest.side,u)+extra.side[i]-(b.counter??.5)*at(list,u)+(W.trunk??0)*wUp[i]*9*-1*sg*-1
   const C=[cyaw,cpit,csid],Pv=[at(pel.yaw,u),at(pel.tilt,u)+fold[i]*.55,float?0:at(list,u)],curl=b.curl??0
   R.hips=PQ;const lv=(n,w,k)=>{R[n]=trunk(lerp(Pv[0],C[0],w)*DEG,(lerp(Pv[1],C[1],w)+curl*k)*DEG,lerp(Pv[2],C[2],w)*DEG)}
   lv('spine',spine.spine,.12);lv('chest',spine.chest,.5);lv('upperChest',1,1)
   const hd=trunk((at(head.yaw,u)+extra.headYaw[i]+C[0]*.25)*DEG,(at(head.pitch,u)+extra.headPitch[i])*DEG,(at(head.side,u)+extra.headSide[i]+C[2]*.2+(b.loll??0)*at(list,u-.25/D))*DEG)
   R.head=hd;R.neck=R.upperChest.clone().slerp(hd,.5)
   const hips=v3(hipsAt.x[i],hipsAt.y[i],hipsAt.z[i]),cy=ry((C[0])*DEG),tor=mul(cy,rx((C[1]+curl)*.35*DEG),rz(C[2]*.6*DEG))
   // Legs
   for(const s of SIDES){const leg=body.legs[s],F=foot(s,t),hip=hips.clone().add(leg.hip.clone().applyQuaternion(PQ));let r
    if(float){const sw=float.trail+4*Math.sin(TAU*2*t/D+(s==='left'?.5:0)+.4),fl=float.knee+(s==='left'?7:0)+4*Math.sin(TAU*2*t/D-.6),th=mul(PQ,rx(-sw*DEG),rz(SG[s]*2*DEG)),kn=mul(th,rx(fl*DEG)),pt=mul(kn,rx(float.point*DEG))
     R[s+'UpperLeg']=th;R[s+'LowerLeg']=kn;R[s+'Foot']=pt;R[s+'Toes']=mul(pt,rx(12*DEG));tag[s]={on:false,short:0,flex:fl*DEG};continue}
    const pit=hop.point[i]*(style.point??30)*(1-tuck[i])+F.tip+tuck[i]*(s==='left'?18:30);r=rollFoot(leg,F,F.yaw*DEG,pit*DEG);r.ankle.y+=F.lift+hop.air[i]+tuck[i]*L*(s==='left'?.40:.31);r.ankle.z+=tuck[i]*L*(s==='left'?.10:-.05)
    const lat=v3(1,0,0).applyQuaternion(ry(lerp(Pv[0],F.yaw+SG[s]*(b.kneeOut??0),.6)*DEG)),k=solveLeg(leg,hip,r.ankle,lat)
    R[s+'UpperLeg']=k.thigh;R[s+'LowerLeg']=k.shin;R[s+'Foot']=r.foot;{const up=F.lift+hop.air[i]+tuck[i]*L*.3,len=leg.tip.z-leg.ball.z;R[s+'Toes']=mul(ry(F.yaw*DEG),rx(Math.min(pit*DEG*.75*smooth(up/(.2*L)),Math.asin(clamp(up/len))*.8)))}
    tag[s]={on:!(hop.air[i]>1e-4||F.lift>.004),short:k.short,flex:k.flex}}
   // Shoulders and arms
   const sh=b.shrug??0,raise={[side]:(P.shoulder??8)*up[i],[other]:style.both?(P.shoulder??8)*up[i]:0}
   for(const s of SIDES){const z=SG[s];R[s+'Shoulder']=mul(R.upperChest,ry(-z*(b.round??0)*DEG),rz(z*(sh+extra.shrug[i]+raise[s]+br1*1.5)*DEG))}
   const posOf=s=>{const c=hips.clone();let bone='hips',chain=[];for(let n=s+'UpperArm';n;n=body.bones[n].parent)chain.unshift(n);for(let j=1;j<chain.length;j++){c.add(body.bones[chain[j]].offset.clone().applyQuaternion(R[chain[j-1]]??PQ))}return c}
   const turn=v=>v.applyQuaternion(tor)
   const inv=tor.clone().invert(),loc=v=>v.clone().applyQuaternion(inv),H=P.hang??{},wide=Math.max(0,(body.shape?.out??0)-10),down=el=>el+wide*smooth((-el-55)/25)
   const arm=(s,mir)=>{const z=SG[s],m=1,e=mir?.92:1,late=mir?(style.apart??0)/D:0,amp=mir?style.apartAmp??1:1,wU=amp*at(wUp,u-late),wF=amp*at(wFore,u-late),wH=amp*at(wHand,u-late),sway=(v,a)=>v.applyAxisAngle(v3(0,0,1),-z*m*a*DEG)
    // Raised pose with the wave in it, and hanging pose, both read as joints; the phrase moves between them.
    const uU=sway(dir(P.uEl+W.up*wU*.4,P.uAz,z),W.up*wU),fU=sway(dir(P.fEl,P.fAz,z),W.fore*wF+W.up*.6*wU),rU=humeral(uU,fU,z,rest.up),bU=uU.angleTo(fU)/DEG
    const lifted=part(up[i]),bent=Math.max(part(fore[i]),part(lead[i])),arc=(P.arc??44)*4*clamp(lifted)*(1-clamp(lifted)),ua=sway(dir(lerp(down(H.uEl??-80),P.uEl,lifted*e)+W.up*wU*.4,lerp(H.uAz??78,P.uAz,lifted)-arc,z),W.up*wU*clamp(up[i])).applyAxisAngle(v3(1,0,0),part(-up[i])*(style.back??230)*DEG)
    const pl=v3(-z*(1-hand[i])*.9,-.2*(1-hand[i]),hand[i]).lerp((P.palm?v3(P.palm[0]*z,P.palm[1],P.palm[2]):v3(0,0,1)),clamp(hand[i])).add(v3(0,-(P.turn??3.6)*clamp(hand[i])*(1-clamp(hand[i])),0)).normalize() // on its way through the front the palm looks at the floor
    armSet(R,s,{frame:tor,u:ua,rho:lerp(rest.hang,rU,bent),flex:lerp(rest.hangFlex,bU,bent*e),palm:pl,wrist:lerp(H.wrist??6,P.wrist??-4,hand[i]),dev:m*(W.hand*wH+(W.drag??.5)*W.fore*(wH-wF))+lerp(0,P.dev??0,hand[i])})}
   arm(side,false)
   const O=style.other??{}
   if(style.both)arm(other,true)
   else if(O.to){const z=SG[other],from=posOf(other),a=O.up?clamp(at(f2(env,1.7,.9),u)):1,bh=body.hipHalf*2,sw=body.shoulderHalf
    const to=O.to==='hip'?hips.clone().add(v3(z*(bh*.62+.07*L/.8),Math.max(.075*L,.15*(from.y-hips.y)),-.01).applyQuaternion(PQ)):O.to==='elbow'?posOf(side).add(body.bones[side+'LowerArm'].offset.clone().multiplyScalar(.93).applyQuaternion(R[side+'UpperArm'])).add(v3(z*(O.grip??.05),-.005,.05).multiplyScalar(L/.8).applyQuaternion(tor)):hips.clone().add(v3(z*O.at[0]*sw,O.at[1]*L,O.at[2]*L).applyQuaternion(tor))
    // Pass in front of the belly this avatar really has, not through it.
    const ahead=(body.shape?.front??.13*L)+(body.shape?.thick??.045*L)*1.6-loc(to.clone().sub(hips)).z;if(O.to==='elbow'&&ahead>0)to.add(turn(v3(0,0,ahead)))
    const k=armTo(body,other,from,to,turn(v3(z*(O.pole?.[0]??1),O.pole?.[1]??-.4,O.pole?.[2]??-.5)));const u=loc(k.u),f=loc(k.f);armSet(R,other,{frame:tor,u,rho:humeral(u,f,z,O.rho??-20),flex:u.angleTo(f)/DEG,palm:v3((O.palm?.[0]??-.6)*z,O.palm?.[1]??-.6,O.palm?.[2]??-.4),wrist:O.wrist??10})}
   else{const z=SG[other],sw=at(wt,u),v=dir(down(O.uEl??-80)+(O.balance??0)*Math.abs(sw)*14,O.uAz??78,z),f=dir((O.fEl??-66)+(O.balance??0)*sw*10,O.fAz??34,z);armSet(R,other,{frame:tor,u:v,rho:humeral(v,f,z,-12),flex:v.angleTo(f)/DEG,palm:v3((O.palm?.[0]??-.95)*z,O.palm?.[1]??-.1,O.palm?.[2]??-.1),wrist:O.wrist??6})}
   const lq={};localize(body,R,lq);const fg=lerp(P.restCurl??24,P.curl??6,clamp(hand[i]))+(W.curl??0)*Math.max(0,wHand[i])
   if(pass===3)fingers(lq,{[side]:fg,[other]:style.both?fg:(O.curl??24)},{[side]:{spread:lerp(2,P.spread??5,clamp(hand[i]))},[other]:{spread:style.both?lerp(2,P.spread??5,clamp(hand[i])):2}})
   frames.push({hips,q:lq,tag})
  }
  const o={x:[],y:[],z:[]};let my=0;for(const fr of frames){const F=forward(body,fr,true);fr.com=F.com;for(const a of ['x','y','z'])o[a].push(F.com[a]-fr.hips[a]);my+=F.com.y/N}
  h=my;tall=lowpass(Float64Array.from(frames,f=>f.com.y),K);off={x:lowpass(Float64Array.from(o.x),K),y:Float64Array.from(o.y),z:lowpass(Float64Array.from(o.z),K),slow:lowpass(Float64Array.from(o.y),Math.max(1,Math.round(D*.8)))}
 }
 const zero=frames.reduce((a,f)=>a+f.hips.z,0)/N;for(const f of frames){f.hips.z-=zero;f.com.z-=zero}
 return {body,spec:style,speed:0,T:D,duration:D,frames,steps:[],hop,weight:wt,pressure:{x:px,z:pz.map(v=>v-zero)},maxOver:Math.max(0,...frames.flatMap(f=>SIDES.map(s=>f.tag[s].short)))}
}

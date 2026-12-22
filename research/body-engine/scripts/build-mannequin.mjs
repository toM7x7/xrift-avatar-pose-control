// Sculpt the plain clay figure used for photos and the viewer: a distance field around the standard body's
// bones, meshed with surface nets and skinned by distance. Own shapes only; no avatar data goes in.
// node scripts/build-mannequin.mjs → viewer/assets/mannequin.json
import {writeFileSync} from 'node:fs'
import {Quaternion,Vector3} from 'three'
import {DEG,clamp,mul,ry,rz,v3} from '../../../src/body/math.mjs'
import {standardBody,forward,FINGERS} from '../../../src/body/body.mjs'
const body=standardBody(),T=forward(body,{hips:body.hips,q:{}}),SIDES=[['left',1],['right',-1]]
// Bind in a relaxed A-pose so the shoulders fold half as far either way.
const q={};for(const [s,x] of SIDES){q[s+'UpperArm']=rz(-x*48*DEG);q[s+'LowerArm']=ry(-x*18*DEG);q[s+'Shoulder']=rz(-x*4*DEG);q[s+'UpperLeg']=rz(x*9*DEG);q[s+'Foot']=rz(-x*9*DEG)}
const A=forward(body,{hips:body.hips,q}),FLOOR=A.p.leftFoot.y-T.p.leftFoot.y,put=(b,p)=>p.clone().sub(T.p[b]).applyQuaternion(A.r[b]).add(A.p[b])
// --- primitives: [bone, kind, points in the T-pose, radii] ------------------------------------------------
const B=[],H=[],cone=(o,b,a,c,r1,r2)=>o.push({b,k:'c',a:put(b,a),c:put(b,c),r1,r2}),egg=(o,b,c,r,tilt=0)=>o.push({b,k:'e',a:put(b,c),q:A.r[b].clone().multiply(new Quaternion().setFromAxisAngle(v3(1,0,0),tilt*DEG)).invert(),r})
const at=(p,x=0,y=0,z=0)=>p.clone().add(v3(x,y,z)),mix=(a,b,t)=>a.clone().lerp(b,t),P=T.p
egg(B,'hips',v3(0,.912,-.004),v3(.134,.092,.088));egg(B,'hips',v3(0,.868,.006),v3(.092,.066,.07))
egg(B,'spine',v3(0,1.04,.004),v3(.110,.175,.079));egg(B,'upperChest',v3(0,1.205,-.002),v3(.134,.158,.093),-7);egg(B,'upperChest',v3(0,1.315,-.018),v3(.098,.046,.056))
// what the trunk's skin follows: heights along the spine, not the sculpting shapes
const S=[];for(const [b,y,r] of [['hips',.90,.09],['spine',1.035,.07],['chest',1.14,.065],['upperChest',1.27,.085]])S.push({b,k:'c',a:v3(-.07,y,0),c:v3(.07,y,0),r1:r,r2:r})
cone(B,'neck',v3(0,1.33,-.024),v3(0,1.43,-.004),.053,.046)
egg(B,'head',v3(0,1.535,-.006),v3(.074,.083,.092));egg(B,'head',v3(0,1.478,.026),v3(.050,.056,.058),14);egg(B,'head',v3(0,1.452,.046),v3(.026,.022,.026));cone(B,'head',v3(0,1.522,.080),v3(0,1.492,.094),.009,.0135)
for(const [s,x] of SIDES){
 const n=k=>P[s+k],hip=n('UpperLeg'),knee=n('LowerLeg'),ank=n('Foot'),toe=n('Toes'),sh=n('UpperArm'),el=n('LowerArm'),wr=n('Hand')
 egg(B,'hips',at(hip,-.008*x,.018,-.052),v3(.074,.078,.066))
 cone(B,s+'Shoulder',v3(.035*x,1.345,-.03),at(sh,-.02*x,.012,-.004),.034,.044)
 cone(B,s+'UpperArm',at(sh,.004*x,0,0),mix(sh,el,.42),.053,.043);cone(B,s+'UpperArm',mix(sh,el,.42),el,.043,.0345)
 cone(B,s+'LowerArm',el,mix(el,wr,.30),.0345,.0375);cone(B,s+'LowerArm',mix(el,wr,.30),at(wr,.004*x,0,0),.0375,.0235)
 cone(B,s+'UpperLeg',at(hip,.008*x,-.01,.004),mix(hip,knee,.5),.077,.066);cone(B,s+'UpperLeg',mix(hip,knee,.5),knee,.066,.049);egg(B,s+'LowerLeg',at(knee,0,-.004,.018),v3(.036,.042,.034))
 cone(B,s+'LowerLeg',knee,mix(knee,ank,.5),.047,.040);cone(B,s+'LowerLeg',mix(knee,ank,.5),at(ank,0,.012,0),.040,.0305);cone(B,s+'LowerLeg',at(mix(knee,ank,.14),0,0,-.018),at(mix(knee,ank,.46),0,0,-.014),.038,.032)
 cone(B,s+'Foot',at(ank,0,-.046,-.032),at(ank,0,-.052,-.02),.036,.034);cone(B,s+'Foot',at(ank,0,-.008,0),at(toe,.010*x,.018,-.02),.036,.027);cone(B,s+'Foot',at(ank,0,-.05,-.01),at(toe,.02*x,.006,-.005),.034,.026);cone(B,s+'Foot',at(ank,-.004*x,-.05,-.01),at(toe,-.018*x,.008,0),.032,.027)
 cone(B,s+'Toes',at(toe,-.018*x,.004,0),at(toe,-.015*x,0,.050),.027,.0215);cone(B,s+'Toes',at(toe,.014*x,.002,-.004),at(toe,.012*x,-.002,.036),.025,.018);cone(B,s+'Toes',at(toe,.028*x,.001,-.006),at(toe,.026*x,-.003,.018),.021,.015)
 // hand: palm block plus five fingers, on its own finer grid
 const k=f=>P[s+f+'Proximal'];cone(H,s+'Hand',at(wr,-.045*x,0,0),at(wr,.012*x,0,0),.0268,.0235)
 for(const [f,z] of [['Index',0],['Middle',0],['Ring',0],['Little',0]])cone(H,s+'Hand',at(wr,.014*x,-.001,(k(f).z-wr.z)*.45),k(f),.0175,.0128)
 cone(H,s+'Hand',at(wr,.018*x,-.004,.012),P[s+'ThumbProximal'],.019,.0148)
 for(const f of FINGERS){const c=f==='Thumb'?['Proximal','Distal']:['Proximal','Intermediate','Distal'],r=f==='Thumb'?[.0132,.0112,.0098]:f==='Little'?[.0098,.0086,.0072]:[.0112,.0098,.0082]
  c.forEach((g,i)=>{const a=P[s+f+g],b=P[s+f+c[i+1]]??a.clone().add(a.clone().sub(P[s+f+c[i-1]]).normalize().multiplyScalar(f==='Thumb'?.024:f==='Little'?.015:.019));cone(H,s+f+g,a,b,r[i],r[i+1]??r[i]*.92)})}
}
const dCone=(p,o)=>{const ba=o.c.clone().sub(o.a),l2=ba.lengthSq(),pa=p.clone().sub(o.a),t=clamp(pa.dot(ba)/l2),d=pa.addScaledVector(ba,-t).length();return d-(o.r1+(o.r2-o.r1)*t)}
const dEgg=(p,o)=>{const v=p.clone().sub(o.a).applyQuaternion(o.q),r=o.r,k0=Math.hypot(v.x/r.x,v.y/r.y,v.z/r.z),k1=Math.hypot(v.x/r.x**2,v.y/r.y**2,v.z/r.z**2);return k1<1e-9?-Math.min(r.x,r.y,r.z):k0*(k0-1)/k1}
const dist=(p,o)=>o.k==='c'?dCone(p,o):dEgg(p,o)
function sculpt(prims,h,k,floor){
 const lo=v3(9,9,9),hi=v3(-9,-9,-9),m=k*5+2*h;for(const o of prims){const r=o.k==='c'?Math.max(o.r1,o.r2):Math.max(o.r.x,o.r.y,o.r.z);for(const e of [o.a,o.c??o.a]){lo.min(e.clone().subScalar(r+m));hi.max(e.clone().addScalar(r+m))}}
 const n=['x','y','z'].map(a=>Math.ceil((hi[a]-lo[a])/h)+1),id=(i,j,l)=>i+n[0]*(j+n[1]*l),sum=new Float64Array(n[0]*n[1]*n[2]),p=v3()
 for(const o of prims){const r=(o.k==='c'?Math.max(o.r1,o.r2):Math.max(o.r.x,o.r.y,o.r.z))+k*7,a=o.a.clone().min(o.c??o.a).subScalar(r),b=o.a.clone().max(o.c??o.a).addScalar(r),I=['x','y','z'].map((c,i)=>[Math.max(0,Math.floor((a[c]-lo[c])/h)),Math.min(n[i]-1,Math.ceil((b[c]-lo[c])/h))])
  for(let l=I[2][0];l<=I[2][1];l++)for(let j=I[1][0];j<=I[1][1];j++)for(let i=I[0][0];i<=I[0][1];i++){p.set(lo.x+i*h,lo.y+j*h,lo.z+l*h);sum[id(i,j,l)]+=Math.exp(-dist(p,o)/k)}}
 const F=sum;for(let l=0;l<n[2];l++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++){const q=id(i,j,l),d=F[q]>0?-k*Math.log(F[q]):1;F[q]=floor===undefined?d:Math.max(d,floor-(lo.y+j*h))}
 const field=p=>{let s=0;for(const o of prims){const d=dist(p,o);if(d<k*9)s+=Math.exp(-d/k)}const d=s?-k*Math.log(s):1;return floor===undefined?d:smax(d,floor-p.y,.006)}
 const smax=(a,b,k)=>{const t=clamp(.5+.5*(a-b)/k);return b+(a-b)*t+k*t*(1-t)}
 const V=[],vid=new Int32Array(F.length).fill(-1),tri=[],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]
 for(let l=0;l<n[2]-1;l++)for(let j=0;j<n[1]-1;j++)for(let i=0;i<n[0]-1;i++){const c=[];for(let e=0;e<8;e++)c.push(F[id(i+(e&1),j+(e>>1&1),l+(e>>2))]);const neg=c.filter(v=>v<0).length;if(!neg||neg===8)continue
  let x=0,y=0,z=0,m=0;for(const [a,b] of E)if((c[a]<0)!==(c[b]<0)){const t=c[a]/(c[a]-c[b]);x+=(a&1)+((b&1)-(a&1))*t;y+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;z+=(a>>2)+((b>>2)-(a>>2))*t;m++}
  vid[id(i,j,l)]=V.length;V.push(v3(lo.x+(i+x/m)*h,lo.y+(j+y/m)*h,lo.z+(l+z/m)*h))}
 const quad=(a,b,c,d,f)=>{if([a,b,c,d].some(v=>v<0))return;f?tri.push(a,b,c,a,c,d):tri.push(a,c,b,a,d,c)}
 for(let l=1;l<n[2]-1;l++)for(let j=1;j<n[1]-1;j++)for(let i=1;i<n[0]-1;i++){const s=F[id(i,j,l)]<0,g=(a,b,c)=>vid[id(i-a,j-b,l-c)]
  if(s!==F[id(i+1,j,l)]<0)quad(g(0,1,1),g(0,0,1),g(0,0,0),g(0,1,0),s);if(s!==F[id(i,j+1,l)]<0)quad(g(1,0,1),g(1,0,0),g(0,0,0),g(0,0,1),s);if(s!==F[id(i,j,l+1)]<0)quad(g(1,1,0),g(0,1,0),g(0,0,0),g(1,0,0),s)}
 const N=[],e=.0012,grad=p=>v3(field(p.clone().add(v3(e)))-field(p.clone().add(v3(-e))),field(p.clone().add(v3(0,e)))-field(p.clone().add(v3(0,-e))),field(p.clone().add(v3(0,0,e)))-field(p.clone().add(v3(0,0,-e)))).normalize()
 for(let i=0;i<V.length;i++){for(let r=0;r<2;r++){const d=field(V[i]);V[i].addScaledVector(grad(V[i]),-clamp(d,-h*.6,h*.6))}N.push(grad(V[i]))}
 return {V,N,tri}
}
// --- skin: nearest bones by distance to their own shapes; upper arm and forearm get twist helpers ---------
const names=[...body.order];for(const [s] of SIDES)names.push(s+'UpperArm0',s+'UpperArm1',s+'LowerArm0',s+'LowerArm1')
function skin({V},prims,sig){
 const by=new Map();for(const o of prims)by.set(o.b,[...(by.get(o.b)??[]),o]);const I=[],W=[]
 for(const v of V){const side=Math.abs(v.x)<.012?null:v.x>0?'left':'right',c=[];for(const [b,l] of by){if(side&&/^(left|right)/.test(b)&&!b.startsWith(side))continue;const d=Math.min(...l.map(o=>dist(v,o)));c.push([b,d])}
  const near=Math.min(...c.map(x=>x[1]));let w=c.map(([b,d])=>[b,Math.exp(-(d-near)/(typeof sig==='function'?sig(b):sig))]).filter(x=>x[1]>.01)
  w=w.flatMap(([b,k])=>{const m=b.match(/^(left|right)(UpperArm|LowerArm)$/);if(!m)return [[b,k]];const a=A.p[b],e=A.p[m[1]+(m[2]==='UpperArm'?'LowerArm':'Hand')],t=clamp(v.clone().sub(a).dot(e.clone().sub(a))/e.distanceToSquared(a))*2,r=clamp(t),z=clamp(t-1);return [[b+'0',k*(1-r)],[b+'1',k*r*(1-z)],[b,k*z]].filter(x=>x[1]>.002)})
  w.sort((a,b)=>b[1]-a[1]);w=w.slice(0,4);while(w.length<4)w.push([names[0],0]);const s=w.reduce((a,x)=>a+x[1],0);let q=w.map(x=>Math.round(x[1]/s*255));q[0]+=255-q.reduce((a,b)=>a+b);I.push(...w.map(x=>names.indexOf(x[0])));W.push(...q)}
 return {I,W}
}
const t0=Date.now(),bodyMesh=sculpt(B,.0095,.0125,FLOOR),handMesh=sculpt(H,.0042,.0036),parts=[[bodyMesh,skin(bodyMesh,[...B.filter(o=>!/^(hips|spine|chest|upperChest)$/.test(o.b)),...S],b=>/head|neck/.test(b)?.012:/spine|chest|Chest/.test(b)?.03:/UpperLeg|hips/.test(b)?.022:/Shoulder|UpperArm/.test(b)?.017:.012)],[handMesh,skin(handMesh,H,.004)]]
const b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'),out={bones:names,bind:Object.fromEntries(Object.entries(q).map(([b,v])=>[b,v.toArray().map(x=>+x.toFixed(6))])),scale:2/32767,parts:parts.map(([m,s])=>({count:m.V.length,position:b64(Int16Array.from(m.V.flatMap(v=>v.toArray().map(x=>Math.round(x/2*32767))))),normal:b64(Int8Array.from(m.N.flatMap(v=>[...v.toArray().map(x=>Math.round(x*127)),0]))),skinIndex:b64(Uint8Array.from(s.I)),skinWeight:b64(Uint8Array.from(s.W)),index:b64(Uint16Array.from(m.tri))}))}
for(const [m] of parts)if(m.V.length>65535)throw new Error('too many vertices')
const text=JSON.stringify(out);writeFileSync(new URL('../viewer/assets/mannequin.json',import.meta.url),text)
console.log('vertices',parts.map(p=>p[0].V.length).join('+'),'triangles',parts.map(p=>p[0].tri.length/3).join('+'),(text.length/1024).toFixed(0)+' KB',((Date.now()-t0)/1000).toFixed(1)+' s')

// Fit the leg parameters (a + b·speed) and one zero offset per joint on three walking speeds, by damped
// least squares (ROUNDS=0 only refreshes the zero offsets). The other published speeds are never looked at here; scripts/score.mjs scores them.
import {readFileSync,writeFileSync} from 'node:fs'
import {Worker,isMainThread,parentPort} from 'node:worker_threads'
import {standardBody} from '../../../src/body/body.mjs'
import {ADULT_LEG,planGait} from '../../../src/body/gait.mjs'
import {LEG} from '../../../src/body/params.mjs'
import {JOINTS,comRange,legAngles} from '../../../src/body/measure.mjs'
const FIT=[.8,1.2,1.6]
const ref=JSON.parse(readFileSync(new URL('../data/gait-reference.json',import.meta.url))).walk,body=standardBody(),own=Math.sqrt(body.leg/ADULT_LEG)
const rows=FIT.map(v=>ref.find(r=>r.speed===v))
// How far the sole is tipped, from the three joint angles alone. Counted from mid-stance, where it lies flat,
// so no zero offset is left in it. Without this the fit hides a heel that never rises behind the ankle's offset.
const sole=a=>{const f=i=>a.knee[i]-a.hip[i]-a.ankle[i],z=[16,18,20,22,24].reduce((s,i)=>s+f(i),0)/5;return Array.from({length:66},(_,i)=>f(i)-z)},soles=rows.map(r=>sole(Object.fromEntries(JOINTS.map(j=>[j,r[j].m]))))
// name: [allowed range, natural step]
const FREE={walkRatio:[.0050,.0068,.0003],duty:[.57,.67,.012],strike:[8,28,4],toeOff:[50,66,4],tipOff:[8,34,4],tipAt:[.7,.92,.05],heelRise:[.2,.46,.03],heelPow:[1.8,3.6,.3],kneeContact:[2,8,2],kneeLoad:[6,30,4],kneeMid:[2,12,3],kneeOff:[18,48,4],kneeSwing:[48,72,4],kneeSwingAt:[.2,.42,.03],
 kneeLate:[.5,.85,.06],kneeEnd:[.1,.42,.06],thighEarly:[0,22,4],thighPeak:[12,34,4],thighPeakAt:[.6,.88,.05],ankleEarly:[-8,10,4],ankleMid:[0,8,3]}
const keys=Object.keys(FREE),unit=keys.flatMap(k=>[FREE[k][2],FREE[k][2]*1.2]),toSet=x=>Object.fromEntries(keys.map((k,i)=>[k,[x[2*i]*unit[2*i],x[2*i+1]*unit[2*i+1]]]))
function residual(x){
 const set=toSet(x),r=[],P=FIT.map(v=>planGait(body,{speed:v*own,set,samples:80,bare:true})),A=P.map(g=>legAngles(g)),zero={}
 for(const j of JOINTS){let s=0,w=0;A.forEach((a,k)=>{for(let i=0;i<101;i++){const q=1/Math.max(1.5,rows[k][j].s[i])**2;s+=q*(rows[k][j].m[i]-a[j][i]);w+=q}});zero[j]=j==='knee'?0:s/w}
 A.forEach((a,k)=>{for(const j of JOINTS){const m=rows[k][j].m;for(let i=0;i<101;i++)r.push((a[j][i]+zero[j]-m[i])/Math.max(1.5,rows[k][j].s[i])/30)
  // the change per percent of the cycle as well, so that a good score cannot hide a wobble
  for(let i=2;i<99;i+=2)r.push(((a[j][i+2]-a[j][i-2])-(m[i+2]-m[i-2]))/4*.06)}})
 A.forEach((a,k)=>sole(a).forEach((v,i)=>r.push((v-soles[k][i])/(i>=24&&i<=56?2.5:6)/30*1.3)))
 // Vertical travel of the centre of mass: 2.7 cm at 0.7 m/s to 4.8 cm at 1.6 m/s in ten adults (Orendurff 2004).
 P.forEach((g,k)=>r.push((comRange(g,'y')/(body.leg/ADULT_LEG)-(.0274+.0209*(FIT[k]-.7)/.9))/.008*.35))
 // The floor can neither pull nor hammer: outside 0.65–1.35 body weights the push counts against the fit.
 P.forEach(g=>{const n=g.frames.length,dt=g.duration/n,c=g.frames.map(f=>f.com.y);for(let i=0;i<n;i+=2){const a=1+(c[(i+2)%n]-2*c[i]+c[(i-2+n)%n])/(2*dt)**2/9.81;r.push((Math.max(0,a-1.35)+Math.max(0,.65-a))*.5)}
  r.push(g.maxOver/.002*.05,Math.max(0,g.scrape-.004)/.01*.18)})
 keys.forEach((k,i)=>{const [lo,hi,u]=FREE[k];for(const d of [-.75,.8]){const v=x[2*i]*unit[2*i]+x[2*i+1]*unit[2*i+1]*d;r.push((Math.max(0,v-hi)-Math.max(0,lo-v))/u);r.push(x[2*i+1]*.02)}})
 return {r,zero}
}
if(!isMainThread){parentPort.on('message',({id,x})=>parentPort.postMessage({id,...residual(x)}))}
else{
 const pool=Array.from({length:10},()=>new Worker(new URL(import.meta.url))),wait=new Map();let n=0
 pool.forEach(w=>w.on('message',m=>{wait.get(m.id)(m);wait.delete(m.id)}))
 const run=x=>new Promise(ok=>{const id=n++;wait.set(id,ok);pool[id%pool.length].postMessage({id,x})}),sq=r=>r.reduce((s,v)=>s+v*v,0)
 let x=keys.flatMap((k,i)=>[LEG[k][0]/unit[2*i],LEG[k][1]/unit[2*i+1]]),cur=await run(x),e=sq(cur.r),mu=.05;console.log('start',e.toFixed(3))
 for(let it=0;it<+(process.env.ROUNDS??28);it++){
  const h=.04,J=await Promise.all(x.map((_,i)=>run(x.map((v,j)=>j===i?v+h:v)))),M=x.length,H=[],b=[]
  const cols=J.map(c=>c.r.map((v,i)=>(v-cur.r[i])/h))
  for(let i=0;i<M;i++){H.push(cols.map(c=>c.reduce((s,v,k)=>s+v*cols[i][k],0)));b.push(-cols[i].reduce((s,v,k)=>s+v*cur.r[k],0))}
  const tries=await Promise.all([mu*.2,mu,mu*5,mu*25,mu*200].map(async m=>{const A=H.map((r,i)=>r.map((v,j)=>i===j?v+m*(1+v):v).concat(b[i]))
   for(let i=0;i<M;i++){let q=i;for(let k=i+1;k<M;k++)if(Math.abs(A[k][i])>Math.abs(A[q][i]))q=k;[A[i],A[q]]=[A[q],A[i]];for(let k=i+1;k<M;k++){const f=A[k][i]/A[i][i];for(let j=i;j<=M;j++)A[k][j]-=f*A[i][j]}}
   const d=Array(M);for(let i=M-1;i>=0;i--){d[i]=A[i][M];for(let j=i+1;j<M;j++)d[i]-=A[i][j]*d[j];d[i]/=A[i][i]}
   const y=x.map((v,i)=>v+Math.max(-.8,Math.min(.8,d[i]))),c=await run(y);return {m,y,c,e:sq(c.r)}}))
  const t=tries.reduce((a,b)=>b.e<a.e?b:a);if(!(t.e<e-1e-4)){mu*=30;if(mu>50)break;continue}
  const gain=(e-t.e)/e;x=t.y;cur=t.c;e=t.e;mu=Math.max(1e-4,t.m);if(it%4===0||gain<.002)console.log(it,e.toFixed(3));if(gain<.0008)break
 }
 pool.forEach(w=>w.terminate())
 const set=Object.fromEntries(Object.entries(toSet(x)).map(([k,v])=>[k,v.map(a=>+a.toFixed(5))]));console.log('end',e.toFixed(3),cur.zero);for(const k of keys)console.log(k,JSON.stringify(set[k]))
 writeFileSync(new URL('../data/calibration.json',import.meta.url),JSON.stringify({speeds:FIT,zero:Object.fromEntries(Object.entries(cur.zero).map(([k,v])=>[k,+v.toFixed(2)])),set},null,1)+'\n')
}

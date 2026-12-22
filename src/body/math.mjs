// Small math kit: quaternions about the anatomical axes, C2 splines with given end slopes, and a
// Fourier view of one cycle. Working on harmonics keeps every loop closed by construction and lets
// a mass (balance.mjs) or a trailing limb (follow) answer a periodic input in its steady state.
import {Quaternion,Vector3} from 'three'
export {Quaternion,Vector3}
export const DEG=Math.PI/180,TAU=Math.PI*2,G=9.81
export const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1)
export const v3=(x=0,y=0,z=0)=>new Vector3(x,y,z)
export const rx=a=>new Quaternion().setFromAxisAngle(X,a),ry=a=>new Quaternion().setFromAxisAngle(Y,a),rz=a=>new Quaternion().setFromAxisAngle(Z,a)
export const mul=(...q)=>q.reduce((a,b)=>a.clone().multiply(b))
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const lerp=(a,b,t)=>a+(b-a)*t
export const wrap=u=>((u%1)+1)%1
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
export const smoother=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10)}
/** World rotation of a trunk segment: yaw (left +), pitch (forward +), side (left side up +), radians. */
export const trunk=(yaw,pitch,side)=>mul(ry(yaw),rx(pitch),rz(side))

/** C2 cubic spline through knots [[x,y]...] with the end slopes d0, d1. Returns f(x). */
export function spline(knots,d0,d1){
 const n=knots.length-1,x=knots.map(k=>k[0]),y=knots.map(k=>k[1]),a=[],b=[],c=[],r=[]
 for(let i=0;i<=n;i++){
  if(i===0){a[i]=0;b[i]=1;c[i]=0;r[i]=d0;continue}
  if(i===n){a[i]=0;b[i]=1;c[i]=0;r[i]=d1;continue}
  const h0=x[i]-x[i-1],h1=x[i+1]-x[i]
  a[i]=1/h0;b[i]=2*(1/h0+1/h1);c[i]=1/h1;r[i]=3*((y[i]-y[i-1])/h0**2+(y[i+1]-y[i])/h1**2)
 }
 for(let i=1;i<=n;i++){const m=a[i]/b[i-1];b[i]-=m*c[i-1];r[i]-=m*r[i-1]}
 const d=[];d[n]=r[n]/b[n];for(let i=n-1;i>=0;i--)d[i]=(r[i]-c[i]*d[i+1])/b[i]
 return t=>{let i=0;while(i<n-1&&t>x[i+1])i++;const h=x[i+1]-x[i],s=(t-x[i])/h
  return y[i]*(1+2*s)*(1-s)**2+d[i]*h*s*(1-s)**2+y[i+1]*s*s*(3-2*s)+d[i+1]*h*s*s*(s-1)}
}
/** Periodic sample of a grid over one cycle (Catmull-Rom). */
export function at(arr,u){
 const n=arr.length,p=wrap(u)*n,i=Math.floor(p),f=p-i,g=k=>arr[(i+k+n)%n]
 const a=g(-1),b=g(0),c=g(1),d=g(2)
 return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
}
export const grid=(n,f)=>Float64Array.from({length:n},(_,i)=>f(i/n))
/** First K harmonics of a cycle: [[mean,0],[cos,sin]...]. */
export function harmonics(arr,K){
 const n=arr.length,out=[]
 for(let k=0;k<=K;k++){let c=0,s=0;for(let i=0;i<n;i++){c+=arr[i]*Math.cos(TAU*k*i/n);s+=arr[i]*Math.sin(TAU*k*i/n)};out.push(k?[2*c/n,2*s/n]:[c/n,0])}
 return out
}
/** Rebuild a cycle from harmonics, each passed through a complex gain gain(k) → [re, im]. */
export function rebuild(h,n,gain=()=>[1,0]){
 const g=h.map((_,k)=>gain(k))
 return grid(n,u=>h.reduce((s,[c,d],k)=>{const w=TAU*k*u,[re,im]=g[k],cs=Math.cos(w),sn=Math.sin(w);return s+re*(c*cs+d*sn)+im*(-c*sn+d*cs)},0))
}
export const lowpass=(arr,K)=>rebuild(harmonics(arr,K),arr.length)
/**
 * Steady answer of a trailing part to a periodic drive: a damped spring of natural frequency f (Hz) and
 * damping ratio z. A low f is a loose, heavy, late part; a high f follows rigidly. Closed over the cycle.
 */
export function follow(arr,T,f,z=.7,K=12){
 return rebuild(harmonics(arr,K),arr.length,k=>{const r=k/(T*f),a=1-r*r,b=2*z*r,d=a*a+b*b;return [a/d,-b/d]})
}
/** Periodic x with x'' = q(t)·(x − p(t)) on a grid of step h: a mass held up by a push at p. q may vary, and be 0 in the air. */
export function balanced(q,p,h){
 // Second differences give a cyclic tridiagonal system; Sherman–Morrison splits its two corners off.
 const n=q.length,g0=-2-q[0]*h*h,D=i=>i===0?2*g0:-2-q[i]*h*h+(i===n-1?1/g0:0),run=r=>{const c=new Float64Array(n),d=new Float64Array(n);c[0]=1/D(0);d[0]=r[0]/D(0);for(let i=1;i<n;i++){const m=D(i)-c[i-1];c[i]=1/m;d[i]=(r[i]-d[i-1])/m}for(let i=n-2;i>=0;i--)d[i]-=c[i]*d[i+1];return d}
 const u=new Float64Array(n);u[0]=-g0;u[n-1]=1;const y=run(q.map((v,i)=>-v*h*h*p[i])),z=run(u),vy=y[0]-y[n-1]/g0,vz=z[0]-z[n-1]/g0
 return y.map((v,i)=>v-z[i]*vy/(1+vz))
}
/** Smooth cycle of K harmonics closest to several weighted wishes [{y, w}], with λ holding back its acceleration. */
export function settle(wishes,K,lambda=0){
 const n=wishes[0].y.length,M=2*K+1,A=Array.from({length:M},()=>new Float64Array(M+1)),B=Array.from({length:n},(_,i)=>{const r=new Float64Array(M);r[0]=1;for(let k=1;k<=K;k++){r[2*k-1]=Math.cos(TAU*k*i/n);r[2*k]=Math.sin(TAU*k*i/n)}return r})
 for(const {y,w} of wishes)for(let i=0;i<n;i++){if(!w[i])continue;const b=B[i];for(let a=0;a<M;a++){const v=w[i]*b[a];for(let c=0;c<M;c++)A[a][c]+=v*b[c];A[a][M]+=v*y[i]}}
 for(let k=1;k<=K;k++){const v=lambda*n*k**4;A[2*k-1][2*k-1]+=v;A[2*k][2*k]+=v}
 for(let i=0;i<M;i++){let q=i;for(let k=i+1;k<M;k++)if(Math.abs(A[k][i])>Math.abs(A[q][i]))q=k;[A[i],A[q]]=[A[q],A[i]];for(let k=i+1;k<M;k++){const f=A[k][i]/A[i][i];if(f)for(let j=i;j<=M;j++)A[k][j]-=f*A[i][j]}}
 const x=new Float64Array(M);for(let i=M-1;i>=0;i--){x[i]=A[i][M];for(let j=i+1;j<M;j++)x[i]-=A[i][j]*x[j];x[i]/=A[i][i]}
 return grid(n,u=>{let s=0;const b=B[Math.round(u*n)];for(let a=0;a<M;a++)s+=x[a]*b[a];return s})
}

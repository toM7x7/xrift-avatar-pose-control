// Finished motion as one flat array: quick to hand from the worker to the page, and quick to play.
import {Quaternion,Vector3} from 'three'
import {makeBody,forward} from '../../../src/body/body.mjs'
export function packBody(b){const rest={};for(const n of b.order){const {parent,offset}=b.bones[n],p=parent?rest[parent]:[0,0,0];rest[n]=[p[0]+offset.x,p[1]+offset.y,p[2]+offset.z]}
 return {name:b.name,rest,shape:b.shape,sole:Object.fromEntries(['left','right'].map(s=>[s,{y:b.legs[s].heel.y,heel:b.legs[s].heel.z,toe:b.legs[s].tip.z}]))}}
export function unpackBody(p){const b=makeBody(p.name,Object.fromEntries(Object.entries(p.rest).map(([k,v])=>[k,new Vector3(...v)])),p.sole);b.shape=p.shape;return b}
export function pack(clip,extra={}){const names=clip.body.order.filter(n=>clip.frames[0].q[n]),w=6+names.length*4,data=new Float32Array(w*clip.frames.length)
 clip.frames.forEach((f,i)=>{const c=f.com??forward(clip.body,f,true).com;data.set([f.hips.x,f.hips.y,f.hips.z,c.x,c.y,c.z],i*w);names.forEach((n,j)=>{const q=f.q[n];data.set([q.x,q.y,q.z,q.w],i*w+6+j*4)})})
 return {names,n:clip.frames.length,duration:clip.duration,speed:clip.speed??0,data,...extra}}
/** Pose at time t (seconds) of a looping packed clip. */
export function read(c,t,out={hips:new Vector3(),com:new Vector3(),q:{}}){
 const w=6+c.names.length*4,x=((t/c.duration)%1+1)%1*c.n,i=Math.floor(x)%c.n,j=(i+1)%c.n,f=x-Math.floor(x),d=c.data,a=i*w,b=j*w,m=k=>d[a+k]+(d[b+k]-d[a+k])*f
 out.hips.set(m(0),m(1),m(2));out.com.set(m(3),m(4),m(5));for(let k=0;k<c.names.length;k++)Quaternion.slerpFlat((out.q[c.names[k]]??=new Quaternion())._flat??=[0,0,0,1],0,d,a+6+k*4,d,b+6+k*4,f),out.q[c.names[k]].fromArray(out.q[c.names[k]]._flat)
 return out}

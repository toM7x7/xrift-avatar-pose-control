// VRM Animation files in and out. Rotations are already the normalized humanoid's local rotations, so
// writing is only packing; reading gives back {body, frames} that every tool here understands.
import {Quaternion,v3} from './math.mjs'
import {ORDER,PARENT,makeBody} from './body.mjs'

export function writeVrma({body,frames,duration,name='motion',fps=60,note}){
 const order=body.order,D=duration,n=Math.round(D*fps),times=Float32Array.from({length:n+1},(_,i)=>i/n*D),M=frames.length
 const pick=i=>{const x=(i%n)/n*M,a=Math.floor(x)%M,f=x-Math.floor(x);return [frames[a],frames[(a+1)%M],f]}
 const nodes=order.map(b=>({name:b,translation:body.bones[b].offset.toArray().map(v=>+v.toFixed(6))}));order.forEach((b,j)=>{const k=order.map((c,i)=>body.bones[c].parent===b?i:-1).filter(i=>i>=0);if(k.length)nodes[j].children=k})
 const chunks=[],views=[],accessors=[];let size=0
 const add=(a,type,extra)=>{const c={SCALAR:1,VEC3:3,VEC4:4}[type];views.push({buffer:0,byteOffset:size,byteLength:a.byteLength});chunks.push(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));size+=a.byteLength;accessors.push({bufferView:views.length-1,componentType:5126,count:a.length/c,type,...extra});return accessors.length-1}
 const input=add(times,'SCALAR',{min:[0],max:[D]}),still=add(new Float32Array([0]),'SCALAR',{min:[0],max:[0]}),samplers=[],channels=[]
 order.forEach((b,j)=>{const v=new Float32Array((n+1)*4);let last=null,moves=false
  for(let i=0;i<=n;i++){const [a,c,f]=pick(i),q=(a.q[b]??new Quaternion()).clone().slerp(c.q[b]??new Quaternion(),f).normalize();if(last&&q.dot(last)<0)q.set(-q.x,-q.y,-q.z,-q.w);if(last&&q.angleTo(last)>1e-6)moves=true;last=q;v.set([q.x,q.y,q.z,q.w],i*4)}
  samplers.push({input:moves?input:still,output:add(moves?v:v.slice(0,4),'VEC4'),interpolation:'LINEAR'});channels.push({sampler:samplers.length-1,target:{node:j,path:'rotation'}})})
 {const v=new Float32Array((n+1)*3);for(let i=0;i<=n;i++){const [a,c,f]=pick(i);v.set(a.hips.clone().lerp(c.hips,f).toArray(),i*3)}samplers.push({input,output:add(v,'VEC3'),interpolation:'LINEAR'});channels.push({sampler:samplers.length-1,target:{node:order.indexOf('hips'),path:'translation'}})}
 const json=new TextEncoder().encode(JSON.stringify({asset:{version:'2.0',generator:'motion-note body-engine (research)',...(note?{extras:note}:{})},extensionsUsed:['VRMC_vrm_animation'],extensions:{VRMC_vrm_animation:{specVersion:'1.0',humanoid:{humanBones:Object.fromEntries(order.map((b,j)=>[b,{node:j}]))}}},scene:0,scenes:[{nodes:[order.indexOf('hips')]}],nodes,animations:[{name,channels,samplers}],accessors,bufferViews:views,buffers:[{byteLength:size}]}))
 const pad=Math.ceil(json.length/4)*4,out=new Uint8Array(28+pad+size),dv=new DataView(out.buffer);[[0,0x46546C67],[4,2],[8,out.length],[12,pad],[16,0x4E4F534A],[20+pad,size],[24+pad,0x004E4942]].forEach(([o,x])=>dv.setUint32(o,x,true))
 out.set(json,20);out.fill(32,20+json.length,20+pad);let o=28+pad;for(const c of chunks){out.set(c,o);o+=c.length}
 return out
}

/** Any VRMA → {name, body, duration, frames}. The file's own rest pose is removed, as the format asks. */
export function readVrma(bytes,{fps=120,sole=null}={}){
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),jl=dv.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jl))),bin=bytes.subarray(28+jl)
 const read=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],c={SCALAR:1,VEC3:3,VEC4:4}[a.type];if(a.componentType!==5126||v.byteStride&&v.byteStride!==c*4)throw new Error('only packed float tracks are read');return new Float32Array(bin.slice((v.byteOffset??0)+(a.byteOffset??0),(v.byteOffset??0)+(a.byteOffset??0)+a.count*c*4).buffer)}
 const hb=g.extensions.VRMC_vrm_animation.humanoid.humanBones,boneOf=new Map(Object.entries(hb).map(([b,x])=>[x.node,b])),up=new Map();g.nodes.forEach((n,i)=>n.children?.forEach(c=>up.set(c,i)))
 const T=[],R=[],world=i=>{if(T[i])return;const n=g.nodes[i],p=up.get(i),t=v3(...(n.translation??[0,0,0])),r=new Quaternion(...(n.rotation??[0,0,0,1]));if(p===undefined){T[i]=t;R[i]=r}else{world(p);T[i]=t.applyQuaternion(R[p]).add(T[p]);R[i]=R[p].clone().multiply(r)}};g.nodes.forEach((_,i)=>world(i))
 const pos={};for(const [b,{node}] of Object.entries(hb))if(ORDER.includes(b))pos[b]=T[node].clone()
 const an=g.animations[0],tr={};let D=0;for(const c of an.channels){const b=boneOf.get(c.target.node);if(!b)continue;const s=an.samplers[c.sampler],t=read(s.input),v=read(s.output);D=Math.max(D,t.at(-1));(tr[b]??={})[c.target.path]={t,v,step:s.interpolation==='STEP'}}
 const val=(k,t,c)=>{const n=k.t.length;let i=0,j=n-1;if(t<=k.t[0])j=0;else if(t>=k.t[n-1])i=j;else{while(j-i>1){const m=(i+j)>>1;k.t[m]<=t?i=m:j=m}}const f=i===j||k.step?0:(t-k.t[i])/(k.t[j]-k.t[i]),a=[...k.v.subarray(i*c,i*c+c)],b=[...k.v.subarray(j*c,j*c+c)];return c===4?new Quaternion(...a).slerp(new Quaternion(...b),f):v3(...a).lerp(v3(...b),f)}
 const N=Math.max(2,Math.round(D*fps)),frames=[];for(let i=0;i<N;i++){const t=i/N*D,q={};for(const b in pos){const nd=hb[b].node,p=up.get(nd),k=tr[b]?.rotation;if(!k)continue;const W=p===undefined?new Quaternion():R[p],rest=new Quaternion(...(g.nodes[nd].rotation??[0,0,0,1]));q[b]=W.clone().multiply(val(k,t,4)).multiply(rest.invert()).multiply(W.clone().invert())}
  const h=tr.hips?.translation,p=up.get(hb.hips.node);frames.push({hips:h?(p===undefined?val(h,t,3):val(h,t,3).applyQuaternion(R[p]).add(T[p])):pos.hips.clone(),q})}
 return {name:an.name??'',body:makeBody(an.name??'vrma',pos,sole),duration:D,frames,note:g.asset?.extras}
}
/** Put a clip on another body the way VRMA players do: same joint rotations, hip travel scaled by hip height. */
export function wear(clip,body){const k=body.hips.y/clip.body.hips.y;return {...clip,body,frames:clip.frames.map(f=>({hips:f.hips.clone().multiplyScalar(k),q:f.q}))}}

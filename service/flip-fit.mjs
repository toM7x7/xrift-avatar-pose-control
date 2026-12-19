// A short-legged avatar has a much smaller translation scale than its
// head radius suggests. Fit only a predicted floor crossing during a flip.
// Keep the original generation immutable and all adjustments local.
import {AnimationMixer,Matrix4,Vector3} from 'three'
import {makeRoutine} from '../src/authoring/routine.mjs'

const point=node=>node.getWorldPosition(new Vector3())

// Called once, before the first animation is bound to a user-supplied rig.
export function flipProfile(vrm,height){
 const hips=vrm.humanoid.getNormalizedBoneNode('hips')
 const head=vrm.humanoid.getNormalizedBoneNode('head')
 if(!hips||!head||!(height>0))return
 const rest=vrm.humanoid.normalizedRestPose?.hips?.position?.[1]
 const ratio=rest/height
 if(!(ratio>.05&&ratio<.46))return
 const cap=height-point(head).y
 if(!(cap>0&&cap<height*.65))return
 // Estimate a centre above the neck. The reference point travels with
 // the head, including during a somersault. No vertex data are retained.
 const center=head.worldToLocal(point(head).add(new Vector3(0,.37*cap,0)))
 const sign=vrm.meta?.metaVersion==='0'?-1:1
 return {head,hips,center,cap,height,rest,sign}
}

// Accept only the dense, unstrided float triplets produced by bakeVrma.
// No caller-provided buffer, including a Node Buffer, is ever mutated.
function copyTranslation(bytes,track){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength<28)return
 const out=new Uint8Array(bytes)
 const data=new DataView(out.buffer)
 const word=i=>data.getUint32(i,true)
 if(word(0)!==0x46546c67||word(4)!==2||word(8)!==out.length||word(16)!==0x4e4f534a)return
 const length=word(12)
 if(length%4||length+28>out.length)return
 if(word(24+length)!==0x004e4942)return
 const doc=JSON.parse(new TextDecoder().decode(out.subarray(20,20+length)))
 const index=doc.extensions?.VRMC_vrm_animation?.humanoid?.humanBones?.hips?.node
 const animation=doc.animations[0]
 const channel=animation.channels.find(c=>c.target.node===index&&c.target.path==='translation')
 if(!channel)return
 const sampler=animation.samplers[channel.sampler]
 const a=doc.accessors[sampler.output],v=doc.bufferViews[a.bufferView]
 if(sampler.interpolation!=='LINEAR'||a.type!=='VEC3'||a.componentType!==5126||
   a.count!==track.times.length||a.sparse||a.min||a.max||v.buffer!==0||v.byteStride||v.byteLength!==a.count*12)return
 const offset=28+length+(v.byteOffset??0)+(a.byteOffset??0)
 const basis=doc.nodes[index].translation?.[1]
 if(!(basis>0)||offset+12*a.count>out.length)return
 return {out,basis,raw:new Float32Array(out.buffer,offset,a.count*3)}
}
const ramp=u=>{
 const t=Math.min(1,Math.max(0,u))
 return t*t*(3-2*t)
}

export function fitFlips(vrm,profile,clip,intent,bytes){
 if(!profile||intent?.motion!=='routine'||!intent.plan.split('-').includes('flip'))return
 const {height,head,hips,center,cap,rest,sign}=profile
 const track=clip.tracks.find(t=>t.name===hips.name+'.position')
 if(!track||track.times.length<2||track.values.length!==3*track.times.length)return
 const rawCopy=copyTranslation(bytes,track)
 if(!rawCopy)return
 const {out,raw,basis}=rawCopy
 const scale=rest/basis
 const original=track.values.slice(),values=original.slice()
 const {idle}=makeRoutine(intent)
 if(Math.abs(idle.duration-clip.duration)>.001)return
 const mixer=new AnimationMixer(vrm.scene)
 const action=mixer.clipAction(clip).play()
 action.paused=true
 const ranges=[]
 try{
  for(const step of idle.routine){
   if(step.row[0]!=='flip')continue
   const seg=step.air.segments[0]
   const from=Math.round((step.start+seg.start)*60)
   const to=Math.round((step.start+seg.end)*60)
   if(from<=0||to>=track.times.length||to-from<6)return
   const points=[]
   for(let i=from;i<=to;i++){
    if(Math.abs(track.times[i]-i/60)>.001)return
    action.time=track.times[i];mixer.update(0)
    const h=head.localToWorld(center.clone())
    const com=point(hips).lerp(h,.56)
    points.push({i,u:(i-from)/(to-from),com,low:h.y-cap*.73})
   }
   const before=Math.min(...points.map(p=>p.low))
   if(before>=0)continue
   const begin=points[0].com,end=points.at(-1).com
   const worldToLocal=new Matrix4().copy(hips.parent.matrixWorld).invert()
   const origin=new Vector3().applyMatrix4(worldToLocal)
   let extra=0
   for(const p of points){
    const {u}=p
    const envelope=ramp(Math.min(u,1-u)/.14)
    const arc=4*u*(1-u)
    const desired=begin.clone().lerp(end,u)
    desired.y+=arc*seg.rise*height/1.77
    p.shift=desired.sub(p.com).multiplyScalar(envelope)
    p.shift.y=Math.max(0,p.shift.y)
    p.weight=arc*envelope
    if(p.weight>.15)extra=Math.max(extra,(.065*height-p.low-p.shift.y)/p.weight)
   }
   // Transform a world displacement to the normalized hips parent.
   // VRM 0.x reverses local X and Z when playing a VRMA.
   for(const {i,shift,weight} of points.slice(1,-1)){
    shift.y+=weight*extra
    if(!(shift.length()<2*height))return
    shift.applyMatrix4(worldToLocal).sub(origin)
    for(let k=0;k<3;k++){
     const j=i*3+k,factor=scale*(k===1?1:sign)
     if(Math.abs(original[j]-raw[j]*factor)>1e-5)return
     raw[j]+=shift.getComponent(k)/factor
     values[j]=raw[j]*factor
    }
   }
   ranges.push({from,to})
  }
 }finally{
  mixer.stopAllAction()
  mixer.uncacheRoot(vrm.scene)
 }
 if(!ranges.length)return
 return {source:bytes,bytes:out,ranges,apply(active){track.values.set(active?values:original)}}
}

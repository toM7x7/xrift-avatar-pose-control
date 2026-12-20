// A short-legged avatar has a much smaller translation scale than its
// head radius suggests. Fit only a predicted floor crossing during an inversion.
// Keep the original generation immutable and all adjustments local.
import {AnimationMixer,Matrix4,Vector3} from 'three'
import {courtEnvelope} from './court-fit.mjs'
import {denseVrmaCopy} from './dense-vrma.mjs'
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
 // the head, including during a somersault. Only support samples are kept for hand clearance.
 const center=head.worldToLocal(point(head).add(new Vector3(0,.37*cap,0)))
 const sign=vrm.meta?.metaVersion==='0'?-1:1
 return {head,hips,center,cap,height,rest,sign,court:courtEnvelope(vrm,head,cap)}
}

const ramp=u=>{
 const t=Math.min(1,Math.max(0,u))
 return t*t*(3-2*t)
}

export function fitFlips(vrm,profile,clip,intent,bytes){
 if(!profile||intent?.motion!=='routine'||!intent.plan.split('-').some((id,i)=>id==='flip'||id==='glide'&&intent['spin'+(i+1)]))return
 const {height,head,hips,center,cap,rest,sign}=profile
 const track=clip.tracks.find(t=>t.name===hips.name+'.position')
 if(!track||track.times.length<2||track.values.length!==3*track.times.length)return
 const copy=denseVrmaCopy(bytes)
 const raw=copy?.channel('hips','translation',track.times.length)
 if(!raw)return
 const {out,basis}=copy
 const scale=rest/basis
 const original=track.values.slice(),values=original.slice()
 const {idle}=makeRoutine(intent)
 if(Math.abs(idle.duration-clip.duration)>.001)return
 const mixer=new AnimationMixer(vrm.scene)
 const action=mixer.clipAction(clip).play()
 action.paused=true
 const ranges=[],parts=new Set()
 try{
  for(const step of idle.routine){
   const rolling=step.row[0]==='glide'&&step.air.spin
   if(step.row[0]!=='flip'&&!rolling)continue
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
    if(rolling){
     // A roll travels along the original axis. Lift the entire body on
     // one smooth envelope, never just a few frames below the floor.
     const x=Math.min(1,Math.min(u,1-u)/.42)
     p.weight=x*x*x*(10+x*(-15+6*x))
     p.shift=new Vector3()
     if(p.weight>.15)extra=Math.max(extra,(.065*height-p.low)/p.weight)
     continue
    }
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
   parts.add(rolling?'glide':'flip')
  }
 }finally{
  mixer.stopAllAction()
  mixer.uncacheRoot(vrm.scene)
 }
 if(!ranges.length)return
 return {source:bytes,bytes:out,ranges,parts:parts.has('glide')?parts:undefined,apply(active){track.values.set(active?values:original)}}
}

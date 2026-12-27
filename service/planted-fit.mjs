import {encounterMoves} from '../src/authoring/encounter.mjs'
import {runAnchors,stepAnchors} from './step-anchors.mjs'
import {pulseMoves} from '../src/authoring/pulse.mjs'
import {strideMoves} from '../src/authoring/stride.mjs'
import {stringMoves} from '../src/authoring/strings.mjs'
import {flinchTail} from '../src/authoring/through-flinch.mjs'
// Retarget a stationary contact after VRMA has rescaled the hips. The
// main solver only needs normalized bones. The three point landing
// also measures support surfaces on the local avatar, in memory.
import {AnimationMixer,LoopOnce,Quaternion,Vector3} from 'three'
import {courtMoves} from '../src/authoring/court.mjs'
import {fitCourt} from './court-fit.mjs'
import {mimeMoves} from '../src/authoring/mime.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {denseVrmaCopy} from './dense-vrma.mjs'
import {fitTemple,temple,characterTemples} from './temple-fit.mjs'
import {fitApplause} from './applause-fit.mjs'
import {isSkyBeat} from '../src/authoring/sky-basis.mjs'
import {fitMusic} from './music-fit.mjs'
import {fitInvert} from './invert-fit.mjs'
import {fitHero} from './hero-fit.mjs'
import {fitKneel} from './kneel-fit.mjs'
import {fitFlips} from './flip-fit.mjs'

const pos=n=>n.getWorldPosition(new Vector3())
const rot=n=>n.getWorldQuaternion(new Quaternion())
const between=(a,b)=>new Quaternion().setFromUnitVectors(a.normalize(),b.normalize())
const ramp=u=>{
 const t=Math.max(0,Math.min(1,u))
 return t*t*t*(10+t*(-15+6*t))
}

// Preserve the bend plane and hand/foot orientation. The second joint
// follows the nearest side of the circle defined by the two bone lengths.
function match(nodes,target,inverse){
 const [a,b,c]=nodes,A=pos(a),B=pos(b),C=pos(c)
 const u=B.sub(A),v=C.sub(A),fore=v.clone().sub(u)
 const dir=target.clone().sub(A)
 const hi=u.length(),lo=fore.length(),dist=dir.length()
 if(!(dist>Math.abs(hi-lo)+1e-6&&dist<hi+lo-1e-6))return
 dir.divideScalar(dist)
 const along=(dist*dist+hi*hi-lo*lo)/(2*dist)
 const bend=u.clone().addScaledVector(v,-u.dot(v)/v.lengthSq())
 bend.addScaledVector(dir,-bend.dot(dir))
 if(!(bend.length()>hi*.005))return
 const elbow=bend.setLength(Math.sqrt(Math.max(0,hi*hi-along*along))).addScaledVector(dir,along)
 const first=between(u,elbow.clone()).multiply(rot(a))
 const second=between(fore,dir.multiplyScalar(dist).sub(elbow)).multiply(rot(b))
 const end=rot(c)
 if(inverse)end.premultiply(inverse)
 return [rot(a.parent).invert().multiply(first),first.invert().multiply(second),second.invert().multiply(end)]
}

const parts={feet:['UpperLeg','LowerLeg','Foot'],wall:['UpperArm','LowerArm','Hand']}
function chain(vrm,clip,side,part){
 const names=parts[part].map(s=>side+s)
 const nodes=names.map(n=>vrm.humanoid.getNormalizedBoneNode(n))
 if(nodes.some((n,i)=>!n||i&&n.parent!==nodes[i-1]))return
 const tracks=nodes.map(n=>clip.tracks.find(t=>t.name===n.name+'.quaternion'))
 const total=Math.round(clip.duration*60)+1
 if(tracks.some(t=>!t||t.times.length!==total||t.values.length!==total*4))return
 return {nodes,tracks,names,part}
}

// A wide pelvis and very short legs can turn a small sideways tilt into
// a large loss of support at one shoe. Align the ankle baseline first.
// Cancel that rotation at the spine and feet to preserve the performance.
function recenter(vrm,clip){
 const bone=n=>vrm.humanoid.getNormalizedBoneNode(n)
 const hip=bone('hips'),spine=bone('spine')
 if(!hip||spine?.parent!==hip)return
 const find=(n,p)=>clip.tracks.find(t=>t.name===n.name+'.'+p)
 const spin=find(hip,'quaternion'),upper=find(spine,'quaternion'),travel=find(hip,'position')
 if([spin,upper,travel].some(t=>t?.times.length!==Math.round(clip.duration*60)+1))return
 const mid=([l,r])=>l.clone().lerp(r,.5)
 const line=([l,r])=>l.clone().sub(r)
 return (pair,anchors,i)=>{
  const feet=pair.map(p=>pos(p.nodes[2]))
  const delta=between(line(feet),line(anchors)),inverse=delta.clone().invert()
  const next=delta.clone().multiply(rot(hip))
  const parent=hip.parent
  const newLocal=rot(parent).invert().multiply(next)
  const centre=pos(hip)
  const translated=mid(anchors).sub(mid(feet).sub(centre).applyQuaternion(delta))
  if(inverse.angleTo(new Quaternion())>.3||translated.distanceTo(centre)>hip.position.y*.32)return
  const changes=[
   {name:'hips',i,track:spin,q:newLocal},
   {name:'spine',i,track:upper,q:next.invert().multiply(rot(spine))},
   {name:'hips',i,track:travel,position:parent.worldToLocal(translated.clone())}
  ]
  return {changes,inverse,targets:anchors.map(p=>p.clone().sub(translated).applyQuaternion(inverse).add(centre))}
 }
}

// Reject a whole pair if any sample would require a stretch, a pole flip
// or an abrupt change to the original joint motion. Never clamp one frame.
function align(pair,step,mixer,action,balance,vrm){
 if(pair.some(p=>!p))return
 const part=pair[0].part
 const seconds=part==='feet'?step.length:2.32+.72*step.beats
 const start=Math.round(step.start*60),end=Math.round((step.start+step.length)*60)
 const at=i=>{action.time=Math.min(i/60,action.getClip().duration);mixer.update(0)}
 at(part==='feet'?start:Math.round(start+.91*(end-start)/seconds))
 const origin=pair.map(p=>pos(p.nodes[2]))
 const targets=step.encounter?.id==='jog'?runAnchors(vrm,pair,step,start,pos):step.nuance?stepAnchors(vrm,pair,step,at,start,pos):()=>origin
 if(!targets)return
 const changes=[]
 const previous=new Map()
 let peak=0
 for(let i=start+1;i<end;i++){
  const dt=(i-start)*seconds/(end-start)
  const w=part==='wall'?ramp((dt-.09)/.795)*ramp((seconds-.609-dt)/.491):1
  if(w<1e-7)continue
  at(i)
  const anchors=targets(i)
  const adjustment=balance?.(pair,anchors,i)
  if(balance&&!adjustment)return
  if(adjustment)changes.push(...adjustment.changes)
  for(const [j,{nodes,names,tracks}] of pair.entries()){
   const current=pos(nodes[2])
   const target=adjustment?.targets[j]??current.clone().lerp(anchors[j],w)
   peak=Math.max(peak,current.distanceTo(target))
   const corrected=match(nodes,target,adjustment?.inverse)
   if(!corrected)return
   for(const [k,q] of corrected.entries()){
    const name=names[k],track=tracks[k]
    const local=nodes[k].quaternion
    if(q.dot(local)<0)q.set(-q.x,-q.y,-q.z,-q.w)
    const diff=q.clone().multiply(local.clone().invert())
    if(!(Math.abs(track.times[i]-i/60)<.001&&q.angleTo(local)<.6&&
      diff.angleTo(previous.get(name)??new Quaternion())<.105))return
    previous.set(name,diff)
    changes.push({name,track,i,q})
   }
  }
 }
 if(peak<.0006||[...previous.values()].some(d=>d.angleTo(new Quaternion())>.105))return
 return {part,peak,changes}
}

function fitContacts(vrm,profile,clip,intent,bytes,afterBow=false){
 const gesture=id=>profile?.court&&['wave','scratch','cheer','jump','wild'].includes(id.split('.')[0])
 const has=id=>encounterMoves.includes(id)||id==='nuance'||gesture(id)||id==='gravity'||id==='invert'||id==='violin'||id==='hero'||id==='kneel'||isSkyBeat(id)||profile&&(id==='dogeza'||profile.court&&(courtMoves.includes(id)||stringMoves.includes(id)||pulseMoves.includes(id)||strideMoves.includes(id)))||mimeMoves.includes(id)||['knock','comfort','refuse','worry'].includes(id)
 if(intent?.motion!=='routine')return
 const hasTap=profile&&(intent.plan.split('-').includes('bonk')||
  Object.entries(intent).some(([k,v])=>k.startsWith('impact')&&v!=='avoid'))
 if(!hasTap&&!intent.plan.split('-').some(has))return
 const copy=denseVrmaCopy(bytes)
 if(!copy)return
 const {idle}=makeRoutine(intent)
 if(Math.abs(clip.duration-idle.duration)>.001)return
 const mixer=new AnimationMixer(vrm.scene)
 const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.paused=true
 action.clampWhenFinished=true
 const parts=new Set(),tracks=new Map()
 const sign=vrm.meta?.metaVersion==='0'?-1:1
 try{
  for(const [index,step] of idle.routine.entries()){
   const incident=hasTap&&temple(step)
   const flinch=profile?.court&&step.flinch
   if(afterBow?step.row[0]!=='dogeza':!flinch&&!incident&&!has(step.row[0]))continue
   const tail=flinch?flinchTail(idle.routine[index+1].length):0
   const jobs=step.encounter?['feet']:step.nuance?['feet','court']:afterBow||flinch||step.pulse||step.strides||step.strings||step.air?.court||step.incoming||gesture(step.row[0])?['court']:step.gravity||step.invert?['invert']:step.row[0]==='violin'?['violin']:step.hero?['hero']:isSkyBeat(step.row[0])?['applause']:step.row[0]==='dogeza'?['kneel']:incident?[incident]:['feet',...characterTemples(step)]
   if(step.row[0]==='wall')jobs.push('wall')
   for(const target of jobs){
    const part=typeof target==='string'?target:'temple'
    const pair=part==='invert'||part==='violin'||part==='temple'||part==='hero'?null:['left','right'].map(s=>chain(vrm,clip,s,['court','kneel','applause'].includes(part)?'wall':part))
    let alignment=part==='court'?fitCourt(profile,pair,step,mixer,action,tail):
     part==='invert'?fitInvert(vrm,clip,step,mixer,action,match,chain,idle.routine):
     part==='violin'?fitMusic(vrm,clip,step,mixer,action,match,chain):
     part==='hero'?fitHero(vrm,clip,step,mixer,action,match,chain):
     part==='applause'?fitApplause(pair,step,mixer,action,match,vrm):part==='kneel'?fitKneel(profile,pair,step,mixer,action,match,vrm):part==='temple'?
     fitTemple(profile,chain(vrm,clip,target.side,'wall'),target,mixer,action,match):
     align(pair,step,mixer,action,undefined,vrm)
    if(!alignment&&(step.row[0]==='dodge'||(step.nuance||step.encounter)&&part==='feet')){
     const balance=recenter(vrm,clip)
     if(balance)alignment=align(pair,step,mixer,action,balance,vrm)
    }
    if(!alignment)continue
    parts.add(alignment.floating?'invertedFloat':part)
    for(const {name,track,i,q,position} of alignment.changes){
     const size=position?3:4
     const scale=position?vrm.humanoid.normalizedRestPose.hips.position[1]/copy.basis:1
     const factor=j=>scale*((j%size)%2?1:sign)
     if(!tracks.has(track)){
      const raw=copy.channel(name,position?'translation':'rotation',track.times.length)
      if(!raw||raw.some((x,j)=>!(Math.abs(track.values[j]-x*factor(j))<1e-5)))return
      tracks.set(track,{track,raw,old:track.values.slice(),next:track.values.slice()})
     }
     const {raw,next}=tracks.get(track)
     const base=i*size
     const value=position??q
     value.toArray(next,base)
     for(let j=0;j<size;j++){
      raw[base+j]=next[base+j]/factor(j)
      next[base+j]=raw[base+j]*factor(j)
     }
    }
   }
  }
 }finally{
  mixer.stopAllAction()
  mixer.uncacheRoot(vrm.scene)
 }
 if(!tracks.size)return
 return {bytes:copy.out,parts,apply(on){
  for(const {track,next,old} of tracks.values())track.values.set(on?next:old)
 }}
}

// Apply corrections to the last exported channels. Keep the input
// immutable and unwind in reverse so that even a shared joint is restored.
export function fitBody(vrm,profile,clip,intent,bytes){
 let fit=fitFlips(vrm,profile,clip,intent,bytes)
 function layer(fn){
  const base=fit
  let next
  base?.apply(true)
  try{next=fn(base?.bytes??bytes)}
  finally{base?.apply(false)}
  if(!next)return
  const parts=new Set(next.parts)
  if(base)for(const kind of base.parts??['flip'])parts.add(kind)
  fit={source:bytes,bytes:next.bytes,parts,apply(active){
   if(active)base?.apply(true)
   next.apply(active)
   if(!active)base?.apply(false)
  }}
 }
 layer(source=>fitContacts(vrm,profile,clip,intent,source))
 // In a deep bow the adapted spine and the palms move together. Measure
 // arm clearance after that change on short-legged, large-headed avatars.
 if(profile?.court&&intent?.motion==='routine'&&intent.plan.split('-').includes('dogeza'))
  layer(source=>fitContacts(vrm,profile,clip,intent,source,true))
 return fit
}

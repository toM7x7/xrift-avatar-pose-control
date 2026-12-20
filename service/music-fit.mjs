// Fit the imaginary string plane to the local player. It sits at the
// left collar and travels with the torso. The bow hand may travel across
// it freely. Only motion parallel to the string is corrected.
import {Quaternion,Vector3} from 'three'
const v=(...a)=>new Vector3(...a)
const pos=n=>n.getWorldPosition(v())
const rot=n=>n.getWorldQuaternion(new Quaternion())
const ramp=x=>{
 const t=Math.max(0,Math.min(1,x))
 return t*t*t*(10+t*(-15+6*t))
}
const normal=(p,axis)=>p.addScaledVector(axis,-p.dot(axis))

export function musicStand(vrm){
 const bone=name=>vrm.humanoid.getNormalizedBoneNode(name)
 const neck=bone('neck'),chest=bone('upperChest')??bone('chest')
 const arm=['UpperArm','LowerArm','Hand'].map(n=>bone('right'+n))
 const left=bone('leftIndexDistal'),right=bone('rightIndexDistal')
 if(!neck||!chest||!left||!right||arm.some(n=>!n))return
 const [a,b,c]=arm.map(pos),span=a.distanceTo(b)+b.distanceTo(c)
 const sign=vrm.meta?.metaVersion==='0'?-1:1
 const scale=span/.506
 if(!(scale>.05&&scale<9))return
 const axis=v(sign*.692,0,sign*Math.sqrt(1-.692**2))
 const perch=v(sign*.074,.031,sign*.093).multiplyScalar(scale)
 const frog=v(-sign*.087,-.032,0).multiplyScalar(scale)
 return {scale,at(){
  const torso=rot(chest),line=axis.clone().applyQuaternion(torso)
  const origin=pos(neck).add(perch.clone().applyQuaternion(torso))
  const bridge=origin.clone().addScaledVector(line,.17*scale)
  const grip=pos(arm[2]).add(frog.clone().applyQuaternion(rot(arm[2])))
  return {torso,line,origin,bridge,grip,left:pos(left),right:pos(right)}
 }}
}

export function fitMusic(vrm,clip,part,mixer,action,match,chain){
 const stand=musicStand(vrm)
 const pair=['left','right'].map(s=>chain(vrm,clip,s,'wall'))
 if(!stand||pair.some(p=>!p))return
 const {scale}=stand
 const {step,meter}=part.music,beats=part.beats*meter
 const start=(part.start+step*2.5)*60
 const end=beats-(part.role==='snap'?1.22:0)
 const frame=b=>Math.round(start+b*step*60)
 const seek=i=>{
  action.time=i/60
  mixer.update(0)
  return stand.at()
 }
 // Calibrate a single translation at the first downbeat so the
 // plucking hand can still recoil and left-hand articulation survives.
 const initial=seek(frame(0))
 const {torso,line,bridge}=initial
 const pluck=part.role==='pluck'
 const offsets=[initial.left,initial.right].map(p=>
  normal(bridge.clone().sub(p),line).applyQuaternion(torso.clone().invert()))
 const closing=seek(frame(end))
 const plane=f=>f.bridge.clone().sub(f.grip).dot(f.line)
 const firstOffset=plane(initial),lastOffset=plane(closing)
 const changes=[],prev=new Map()
 let peak=0
 const last=frame(beats+1.22)
 for(let i=frame(-1.25);i<=last;i++){
  const beat=(i-start)/(60*step)
  const f=seek(i)
  for(const [j,{nodes,tracks,names}] of pair.entries()){
   const onString=j===0||pluck
   const fade=j===1?end:beats
   const w=ramp((beat+1.23)/1.19)*ramp((fade-beat+.96)/.92)
   if(w===0)continue
   // Outside the playing interval fade the boundary correction.
   // Following the plane during release would freeze the broken bow.
   const offset=beat<0?firstOffset:beat>end?lastOffset:plane(f)
   const delta=onString?offsets[j].clone().applyQuaternion(f.torso):
    f.line.clone().multiplyScalar(offset)
   if(delta.length()>.067*scale)return
   delta.multiplyScalar(w)
   peak=Math.max(peak,delta.length())
   const moved=match(nodes,pos(nodes[2]).add(delta))
   if(!moved)return
   for(const [k,q] of moved.entries()){
    const name=names[k],track=tracks[k],local=nodes[k].quaternion
    if(q.dot(local)<0)q.set(-q.x,-q.y,-q.z,-q.w)
    const diff=q.clone().multiply(local.clone().invert())
    if(!(Math.abs(track.times[i]-i/60)<.001&&q.angleTo(local)<.4&&
        diff.angleTo(prev.get(name)??new Quaternion())<.058))return
    prev.set(name,diff)
    changes.push({name,track,i,q})
   }
  }
 }
 if(peak<.0006*scale)return
 return {part:'violin',peak,changes}
}

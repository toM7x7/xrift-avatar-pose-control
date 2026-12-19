// A composite bow uses the kneeling track of the standard body.
// A large head may reach the ground before the palms. Reduce the bend
// of the back and neck while leaving pelvis and legs unchanged.
import {Quaternion,Vector3} from 'three'

const axis=new Vector3(1,0,0)
const point=b=>b.getWorldPosition(new Vector3())
const world=b=>b.getWorldQuaternion(new Quaternion())
const unit=t=>Math.max(0,Math.min(1,t))
const smooth=x=>{const t=unit(x);return t*t*(3-2*t)}

export function fitKneel(profile,pair,step,mixer,action,match,vrm){
 if(!profile||step.row[0]!=='dogeza'||pair.some(p=>!p))return
 const {head,center,height,cap,sign}=profile,clip=action.getClip()
 const start=Math.round(step.start*60),end=Math.round((step.start+step.length)*60)
 const at=i=>{action.time=i/60;mixer.update(0)}
 // Use the front of the head, not the crown used for inversions.
 const clearance=()=>head.localToWorld(center.clone()).y-.55*cap
 const bones=['spine','chest','neck','head'].map((name,i)=>{
  const node=vrm.humanoid.getNormalizedBoneNode(name)
  const track=node&&clip.tracks.find(t=>t.name===node.name+'.quaternion')
  return {name,node,track,weight:[.60,.40,.86,.34][i]}
 })
 // Static channels are single samples. In a motion with no head
 // animation, find the shallower bow using only the two back joints.
 if(bones.slice(2).some(({track})=>!track||track.times.length===1))bones.length=2
 if(bones.some(({track})=>!track||track.times.length!==Math.round(clip.duration*60)+1||
    track.values.length!==4*track.times.length))return
 if(!(start>=0&&end<bones[0].track.times.length&&end-start>20))return
 let lowest=Infinity,peak
 const distances=[]
 for(let i=start;i<=end;i++){
  at(i)
  const d=clearance()
  distances.push(d)
  if(d<lowest){lowest=d;peak=i}
 }
 if(!(lowest<0&&peak>start&&peak<end))return
 const ceil=Math.min(distances[0],distances.at(-1))
 if(!(ceil>.015*height))return
 function bend(i,amount){
  for(const {node,track,weight} of bones)
   node.quaternion.fromArray(track.values,4*i).premultiply(new Quaternion().setFromAxisAngle(axis,-sign*amount*weight))
 }
 // Find one depth for the hold, not independently clamped samples.
 let a=0,b=.62
 at(peak)
 try{
  bend(peak,b)
  if(clearance()<height*.008)return
  for(let n=0;n<12;n++){
   const half=(a+b)/2
   bend(peak,half)
   if(clearance()<height*.008)a=half
   else b=half
  }
 }finally{bend(peak,0)}
 // Solve the hold once. Interpolate a joint-space offset as the
 // shoulders descend, so the arms remain reachable during the approach.
 const wrists=pair.map(({nodes})=>world(nodes[2]))
 const adjustments=[]
 try{
  bend(peak,b)
  // The world direction of the bow follows the actor, including a
  // VRM 0.x rig with its normalized root turned around.
  const forward=point(head).sub(point(profile.hips))
  forward.y=0
  forward.normalize()
  for(const [j,{nodes,names,tracks}] of pair.entries()){
   const target=point(nodes[2])
   // Small bodies often have proportionally large gloves. Leave room
   // for the palm below the wrist in both tall and round proportions.
   target.y=Math.max(height*.06,cap*.17)
   const inverse=wrists[j].clone().multiply(world(nodes[2]).invert())
   let corrected
   // Reaching a little farther can keep the wrist near neutral on
   // long-armed characters. Never force a full extension.
   for(let n=0;n<=14;n++){
    const reach=target.clone()
    reach.addScaledVector(forward,height*.01*n)
    const pose=match(nodes,reach,inverse)
    if(!pose||pose[2].angleTo(new Quaternion())>Math.PI/6)continue
    if(pose.some((q,j)=>q.angleTo(nodes[j].quaternion)>.75))continue
    corrected=pose
    break
   }
   if(!corrected)return
   for(const [k,q] of corrected.entries()){
    const delta=q.clone().multiply(nodes[k].quaternion.clone().invert())
    adjustments.push({track:tracks[k],name:names[k],delta})
   }
  }
 }finally{bend(peak,0)}
 const changes=[],previous=new Map()
 const record=(name,track,i,q)=>{
  const local=new Quaternion().fromArray(track.values,i*4)
  if(q.dot(local)<0)q.set(-q.x,-q.y,-q.z,-q.w)
  const diff=q.clone().multiply(local.invert())
  const magnitude=diff.angleTo(new Quaternion()),speed=diff.angleTo(previous.get(name)??new Quaternion())
  if(!(Math.abs(track.times[i]-i/60)<.001&&magnitude<.9&&speed<.13))return false
  previous.set(name,diff)
  changes.push({name,track,i,q})
  return true
 }
 for(let i=start+1;i<end;i++){
  const w=smooth((ceil-distances[i-start])/(ceil-lowest))
  if(w<1e-7)continue
  at(i)
  try{
   bend(i,b*w)
   if(clearance()<-height*.001)return
   for(const {name,node,track} of bones){
    if(!record(name,track,i,node.quaternion.clone()))return
   }
   for(const {name,track,delta} of adjustments){
    const q=new Quaternion().fromArray(track.values,i*4).premultiply(new Quaternion().slerp(delta,w))
    if(!record(name,track,i,q))return
   }
  }finally{bend(i,0)}
 }
 if(!changes.length||[...previous.values()].some(d=>d.angleTo(new Quaternion())>.13))return
 return {part:'kneel',changes}
}

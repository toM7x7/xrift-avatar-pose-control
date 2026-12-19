import {Quaternion,Vector3} from 'three'
import {bumpPhase} from '../src/authoring/bump.mjs'
import {linkedPhase} from '../src/authoring/bump-link.mjs'

// Short arms cannot reach over a large head. Let the wrist approach
// the temple instead. The floor, jump, face and other arm stay untouched.
// This estimates a head envelope from rest proportions, not a mesh.
const p=n=>n.getWorldPosition(new Vector3())
const ramp=u=>{
 const t=Math.max(0,Math.min(1,u))
 return t*t*t*(10+t*(-15+6*t))
}
export function temple(step){
 const {play}=step
 if(play&&step.start!==play.original.start)return
 const original=play?.original??step
 const part=original.bump??original
 const flight=part.air?.impact
 if((!flight&&step.row[0]!=='bonk')||flight==='avoid')return
 const side=flight||step.hand
 const start=step.start,length=play?.length??step.length
 const weight=t=>{
  if(!flight){
   const u=(t-start)/length
   return ramp((u-.075)/.235)*ramp((.93-u)/.235)
  }
  const u=bumpPhase(part,play?linkedPhase(play,t)*original.length:t-start)??0
  return ramp((u-.303)/.28)*ramp((.989-u)/.259)
 }
 return {side,start,length,weight}
}

// Listen on the knocking side. Hold both temples while stooping. Delay
// the ear correction until after the hand has left the door.
export function characterTemples(step){
 const [id]=step.row
 const {start,length,beats:n}=step
 if(id==='knock'){
  const weight=t=>{
   const left=(1-(t-start)/length)*(2.4+.44*n)
   return ramp((1.53-left)/.57)*ramp((left-.233)/.595)
  }
  return [{side:step.hand,start,length,weight,listen:true}]
 }
 if(id==='worry'){
  const weight=t=>{
   const u=(t-start)/length
   return ramp((u-.159)/.196)*ramp((.978-u)/.225)
  }
  return ['left','right'].map(side=>({side,start,length,weight,hold:true}))
 }
 return []
}

// Smooth the relative rotation in a symmetric window so a fast change
// of elbow direction does not introduce a snap. Near the boundaries
// pad with identity. Leave a real pole flip uncorrected.
function filtered(offsets,i){
 const q=new Quaternion(0,0,0,0)
 for(let j=-6;j<=6;j++){
  const v=offsets.get(i+j)??new Quaternion()
  const w=Math.exp(-j*j/8)
  q.x+=v.x*w;q.y+=v.y*w;q.z+=v.z*w;q.w+=v.w*w
 }
 return q.normalize()
}

export function fitTemple(profile,arm,incident,mixer,action,solve){
 if(!profile||!arm)return
 const {head,cap,sign}=profile
 const {side,start,length,weight}=incident
 const {nodes,names,tracks}=arm
 const [a,b,c]=nodes
 const reach=p(a).distanceTo(p(b))+p(b).distanceTo(p(c))
 if(!(cap>.82*reach&&cap<2.5*reach))return
 const outward=sign*(side==='left'?1:-1)
 // With very short arms, use some of the remaining reach to go up
 // the side of the head. Keep both wrists at the same height.
 const short=incident.hold?ramp((cap/reach-1.32)/.37):0
 const changes=[]
 const offsets=nodes.map(()=>new Map())
 const first=Math.round(start*60)+1,last=Math.round((start+length)*60)-1
 let peak=0
 for(let i=first;i<=last;i++){
  const w=weight(i/60)
  if(w<1e-6)continue
  action.time=i/60;mixer.update(0)
  const wrist=p(c),shoulder=p(a)
  const t=head.worldToLocal(wrist.clone()).divideScalar(cap)
  if(incident.listen)t.set(outward*.625,.098+.11*t.y,sign*.04+.16*t.z).multiplyScalar(cap)
  else t.set(outward*(.61+.01*short),.139+.079*short+(.186-.106*short)*t.y,
   sign*(.281-.101*short)+(.12+.01*short)*t.z).multiplyScalar(cap)
  head.localToWorld(t)
  t.sub(shoulder).clampLength(reach*.29,reach*(.86+.05*short)).add(shoulder)
  const target=wrist.clone().lerp(t,w)
  peak=Math.max(peak,target.distanceTo(wrist))
  const corrected=solve(nodes,target)
  if(!corrected)return
  for(const [j,q] of corrected.entries()){
   const local=nodes[j].quaternion,track=tracks[j]
   if(q.dot(local)<0)q.set(-q.x,-q.y,-q.z,-q.w)
   const diff=q.clone().multiply(local.clone().invert())
   if(Math.abs(track.times[i]-i/60)>.001||q.angleTo(local)>1.58)return
   offsets[j].set(i,diff)
  }
 }
 if(peak<.005)return
 for(const [j,track] of tracks.entries()){
  let previous=new Quaternion()
  for(let i=first;i<=last;i++){
   const diff=filtered(offsets[j],i)
   if(diff.angleTo(previous)>.217)return
   previous=diff
   if(diff.w>1-1e-12)continue
   const q=diff.clone().multiply(new Quaternion().fromArray(track.values,i*4)).normalize()
   changes.push({name:names[j],track,i,q})
  }
  if(previous.angleTo(new Quaternion())>.05)return
 }
 return {part:'temple',peak,changes}
}

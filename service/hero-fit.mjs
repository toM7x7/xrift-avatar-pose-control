// Match the exact floor contact on the user's avatar. A bulky trouser
// knee, a short arm and a long sleeve change three different distances.
// Bone lengths alone could not explain the differences in the pictures.
import {Quaternion,Vector3} from 'three'

const zero=new Quaternion(),down=new Vector3(0,-1,0)
const pos=node=>node.getWorldPosition(new Vector3())
const rot=node=>node.getWorldQuaternion(new Quaternion())
const step=x=>{x=Math.min(1,Math.max(x,0));return x*x*(3-2*x)}

// Inspect one stationary pose. Keep four distances in memory, never
// persist geometry, and ignore accessories outside the supporting limbs.
function measure(vrm,side,front,fist){
 const bone=name=>vrm.humanoid.getRawBoneNode(name)
 const kinds=new Map()
 for(const name of ['UpperLeg','LowerLeg'])kinds.set(bone(side+name),0)
 for(const name of ['Foot','Toes']){
  kinds.set(bone(side+name),1)
  kinds.set(bone(front+name),2)
 }
 if(fist)bone(side+'Hand')?.traverse(n=>kinds.set(n,3))
 kinds.delete(null)
 kinds.delete(undefined)
 const lowest=Array(fist?4:3).fill(Infinity),point=new Vector3()
 vrm.humanoid.update()
 vrm.scene.updateMatrixWorld(true)
 vrm.scene.traverseVisible(m=>{
  if(!m.isSkinnedMesh)return
  const {skinIndex:ids,skinWeight:weights}=m.geometry.attributes
  if(!ids||!weights)return
  const classes=m.skeleton.bones.map(b=>kinds.get(b))
  if(classes.every(k=>k===undefined))return
  m.skeleton.update()
  for(let i=0;i<weights.count;i++){
   let high=.28,kind
   for(let j=0;j<4;j++){
    const w=weights.getComponent(i,j)
    if(w<=high)continue
    high=w
    kind=classes[ids.getComponent(i,j)]
   }
   if(kind===undefined)continue
   m.getVertexPosition(i,point)
   const y=point.applyMatrix4(m.matrixWorld).y
   if(y<lowest[kind])lowest[kind]=y
  }
 })
 return lowest
}

function aim(nodes,pivot,target,match,height){
 // Search the reachable cone by inclining the trunk toward the support
 // shoulder. Keep the loaded wrist facing down, clear of the front knee.
 const [a,b,c]=nodes
 const A=pos(a),B=pos(b),C=pos(c)
 const axis=new Vector3().crossVectors(A.clone().sub(pivot),down).normalize()
 const radius=A.distanceTo(B)+B.distanceTo(C)
 if(axis.length()<.99||radius<.23*height)return
 let best
 for(let j=0;j<=28;j++){
  const bend=j*.018
  if(best&&bend>best.cost)break
  const q=new Quaternion().setFromAxisAngle(axis,bend)
  const inverse=q.clone().invert()
  const offset=A.clone().sub(pivot).applyQuaternion(q).add(pivot).sub(C)
  offset.y=0
  for(let k=0;k<=13;k++){
   const next=target.clone().addScaledVector(offset,k/16)
   const saved=next.clone().sub(pivot).applyQuaternion(inverse).add(pivot)
   if(saved.distanceTo(A)>radius*.988)continue
   const answer=match(nodes,saved,inverse)
   if(!answer||answer[2].angleTo(zero)>.62)continue
   const angle=answer.map((q,i)=>q.angleTo(nodes[i].quaternion))
   if(Math.max(...angle)>.89)continue
   const cost=bend+1.48*next.distanceTo(target)/height+.16*angle[0]+.14*angle[1]+.21*angle[2]
   if(!best||cost<best.cost)best={cost,q,answer}
  }
 }
 return best
}

export function fitHero(vrm,clip,part,mixer,action,match,chain){
 const h=part.hero
 const name=h.hand,front=name==='right'?'left':'right'
 const end=part.start+h.end
 const index=t=>Math.round((end+t*h.rate)*60)
 action.time=index(.49)/60
 mixer.update(0)
 const bone=s=>vrm.humanoid.getNormalizedBoneNode(s)
 const height=vrm.humanoid.normalizedRestPose.hips.position[1]
 const hip=bone('hips'),spine=bone('spine'),neck=bone('neck')
 if(!(height>.05&&spine&&neck&&hip))return
 const supports=[name,front].map(s=>chain(vrm,clip,s,'feet'))
 const arm=chain(vrm,clip,name,'wall')
 if(supports.some(s=>!s)||!h.offer&&!arm)return
 const contact=measure(vrm,name,front,!h.offer)
 const clear=.001*height
 const [knee,shoe,sole,hand]=contact
 const seesHand=!h.offer&&Number.isFinite(hand)
 const floating=contact.slice(0,3).every(y=>y===Infinity)
 if(floating){
  if(h.offer||!Number.isFinite(hand)||Math.abs(hand)>height*.06)return
 }else if(!contact.slice(0,seesHand?4:3).every((x,j)=>Math.abs(x)<=height*(j===3?.22:.096)))return
 // Tilting the shin changes where its clothing touches. Re-solve the
 // rear ankle once at trial height and measure the residual at the knee.
 let lift=floating?0:Math.max(0,clear-knee)
 const turnLeg=(leg,dY)=>{
  const p=pos(leg.nodes[2])
  p.y+=dY
  return match(leg.nodes,p)
 }
 if(lift>.004*height){
  const leg=supports[0],trial=turnLeg(leg,clear-shoe-lift)
  if(!trial)return
  const old=leg.nodes.map(n=>n.quaternion.clone())
  try{
   leg.nodes.forEach((node,i)=>node.quaternion.copy(trial[i]))
   const next=measure(vrm,name,front,false)[0]+lift
   if(!Number.isFinite(next))return
   const response=(next-knee)/lift
   if(response<.45||response>1.8)return
   lift=(.0028*height-knee)/response
   if(lift>.082*height)return
  }finally{
   leg.nodes.forEach((n,i)=>n.quaternion.copy(old[i]))
   vrm.humanoid.update()
   vrm.scene.updateMatrixWorld(true)
  }
 }
 const changes=[]
 const start=Math.round(part.start*60),stop=Math.round((part.start+part.length)*60)
 const adjust=(track,name,delta,top=false)=>{
  if(!track||track.times.length!==Math.round(clip.duration*60)+1)return false
  let last=new Quaternion()
  for(let i=start+1;i<stop;i++){
   const t=(i/60-end)/h.rate
   const until=top&&(h.comedy||h.burst)?.838:h.stand
   const entry=h.offer?step(1+t/.585):top?step((t+.026)/.344):step((t+.15)/.274)
   const w=entry*step(1-(t-until)/(top?.543:.585))
   if(!w)continue
   if(Math.abs(track.times[i]-i/60)>.001)return false
   if(name==='hips'){
    const position=new Vector3().fromArray(track.values,3*i).addScaledVector(delta,w)
    changes.push({name,track,i,position})
   }else{
    const turn=new Quaternion().slerp(delta,w)
    if(turn.angleTo(last)>.121)return false
    last=turn
    const local=new Quaternion().fromArray(track.values,4*i)
    const q=turn.clone().multiply(local)
    changes.push({name,track,i,q})
   }
  }
  return last.angleTo(zero)<.121
 }
 const get=(node,field='quaternion')=>clip.tracks.find(t=>t.name===node.name+'.'+field)
 const transform=(node,q)=>{
  const p=rot(node.parent)
  return p.clone().invert().multiply(q).multiply(p)
 }
 const record=(limb,pose,top)=>pose?.every((q,j)=>{
  const delta=q.clone().multiply(limb.nodes[j].quaternion.clone().invert())
  if(delta.angleTo(zero)>(top?.89:.5))return false
  return adjust(limb.tracks[j],limb.names[j],delta,top)
 })
 if(!floating){
  const shift=new Vector3(0,lift,0)
  if(!adjust(get(hip,'position'),'hips',hip.parent.worldToLocal(pos(hip).add(shift)).sub(hip.position)))return
 }
 if(seesHand){
  const target=pos(arm.nodes[2])
  target.y+=clear-hand-lift
  const solution=aim(arm.nodes,pos(spine),target,match,height)
  if(!solution||!record(arm,solution.answer,true))return
  if(!adjust(get(spine),'spine',transform(spine,solution.q),true))return
  if(!adjust(get(neck),'neck',transform(neck,solution.q.clone().invert()),true))return
 }
 // A wide body with very short legs can fail full ankle locking
 // during the transfer. Limit its retargeting to the stationary pose.
 const reach=arm?pos(arm.nodes[0]).distanceTo(pos(arm.nodes[1]))+
  pos(arm.nodes[1]).distanceTo(pos(arm.nodes[2])):0
 if(!floating&&reach>height*.90){
  for(const [i,leg] of supports.entries()){
   if(!record(leg,turnLeg(leg,clear-(i?sole:shoe)-lift),false))return
  }
 }else if(!floating){
  const targets=supports.map((leg,j)=>{
   const target=pos(leg.nodes[2])
   target.y+=clear-(j?sole:shoe)
   return target
  })
  const offsets=[]
  if(!h.offer){
   action.time=index(0)/60
   mixer.update(0)
   targets.forEach((p,j)=>offsets.push(p.clone().sub(pos(supports[j].nodes[2]))))
  }
  const prev=new Map()
  for(let i=start+1;i<stop;i++){
   const t=(i/60-end)/h.rate
   const past=Math.max(h.offer?-t:0,t-h.stand)
   if(past>=1.36||!h.offer&&t<=-.16)continue
   const rise=(h.offer?1:step((t+.15)/.274))*step(1-past/.585)
   action.time=i/60
   mixer.update(0)
   for(const [j,leg] of supports.entries()){
    const w=(h.offer?1:step((t+.16)/.16))*step(1-(past-(j?1.19:.48))/(j?.17:.15))
    if(!w)continue
    const p=pos(leg.nodes[2])
    const target=t<0&&!h.offer?p.clone().addScaledVector(offsets[j],w):p.clone().lerp(targets[j],w)
    target.y-=lift*rise
    const answer=match(leg.nodes,target)
    if(!answer)return
    for(const [k,q] of answer.entries()){
     const track=leg.tracks[k],name=leg.names[k]
     const local=leg.nodes[k].quaternion
     if(q.dot(local)<0)q.set(-q.x,-q.y,-q.z,-q.w)
     const delta=q.clone().multiply(local.clone().invert())
     const speed=delta.angleTo(prev.get(name)??zero)
     if(!(delta.angleTo(zero)<.53&&speed<.14))return
     prev.set(name,delta)
     changes.push({name,i,track,q})
    }
   }
  }
  if([...prev.values()].some(d=>d.angleTo(zero)>.14))return
 }
 return {changes}
}

// Keep the catching or striking hand clear of an unusually large head.
// Measure a small convex approximation on the local avatar in its rest
// pose. A paw can be skinned to the forearm instead of a hand bone.
import {Vector3,Quaternion} from 'three'
const pos=b=>b.getWorldPosition(new Vector3())
const rot=b=>b.getWorldQuaternion(new Quaternion())
const ident=new Quaternion()
function normals(n){
 const out=[]
 for(let i=0;i<n;i++){
  const y=1-(2*i+1)/n,r=Math.sqrt(1-y*y),a=i*2.39996323
  out.push(new Vector3(r*Math.cos(a),y,r*Math.sin(a)))
 }
 for(let i=0;i<3;i++)for(const x of [-1,1])out.push(new Vector3().setComponent(i,x))
 return out
}
const planes=normals(158)
const support=normals(34)
export function courtEnvelope(vrm,head,cap){
 if(!vrm.humanoid.getRawBoneNode||!vrm.scene?.traverseVisible)return
 // A VRM 0.x may just have been turned to face the camera. Refresh
 // SkinnedMesh.bindMatrixInverse too. A bounding-box query updates world
 // transforms but does not call SkinnedMesh.updateMatrixWorld.
 vrm.scene.updateMatrixWorld(true)
 const bone=name=>vrm.humanoid.getNormalizedBoneNode(name)
 const raw=name=>vrm.humanoid.getRawBoneNode(name)
 const groups=new Map()
 const shape=(node,dirs)=>({inverse:node.matrixWorld.clone().invert(),
  axes:dirs.map(n=>({n,h:-Infinity,p:new Vector3()}))})
 const hull=shape(head,planes)
 groups.set(raw('head'),hull)
 const arms={}
 for(const side of ['left','right']){
  const [a,b,c]=['UpperArm','LowerArm','Hand'].map(s=>bone(side+s))
  if(!a||!b||!c)return
  const reach=pos(a).distanceTo(pos(b))+pos(b).distanceTo(pos(c))
  if(!(cap>.82*reach&&cap<2.5*reach))return
  const arm=shape(b,support),palm=shape(c,support)
  groups.set(raw(side+'LowerArm'),arm)
  raw(side+'Hand')?.traverse(o=>groups.set(o,palm))
  arms[side]=[arm,palm]
 }
 const p=new Vector3()
 vrm.scene.traverseVisible(m=>{
  if(!m.isSkinnedMesh)return
  const {skinWeight:w,skinIndex:j}=m.geometry.attributes
  if(!w||!j)return
  const targets=m.skeleton.bones.map(b=>groups.get(b))
  if(!targets.some(Boolean))return
  for(let i=0;i<j.count;i++){
   let g,weight=.28
   for(let k=0;k<4;k++)if(w.getComponent(i,k)>weight){
    g=targets[j.getComponent(i,k)]
    weight=w.getComponent(i,k)
   }
   if(!g)continue
   m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld).applyMatrix4(g.inverse)
   for(const axis of g.axes){
    const a=axis.n.dot(p)
    if(a>axis.h){axis.h=a;axis.p.copy(p)}
   }
  }
 })
 if(!Number.isFinite(hull.axes[0].h))return
 const points=g=>{
  const list=[]
  for(const {p,h} of g.axes){
   if(Number.isFinite(h)&&!list.some(v=>v.distanceToSquared(p)<1e-9))list.push(p)
  }
  return list
 }
 for(const side of Object.keys(arms)){
  arms[side]=arms[side].map(points)
  if(!arms[side].some(ps=>ps.length))return
 }
 return {arms,planes:hull.axes.map(({n,h})=>({n,h}))}
}

// Look for a separating plane through the edge of the head. With the
// shoulder fixed, rotate the plane normal back into the moving arm.
// Each vertex must lie within a spherical cap. Project the worst miss
// onto its boundary until all points clear or that plane is rejected.
function turn(normals,points,base,gap,previous){
 let best,cost=Infinity
 const distance=Math.min(...points.map(p=>p.length()))
 const m=new Vector3(),v=new Vector3()
 for(const {n,h} of normals){
  const d=h+gap-n.dot(base)
  if(d>=distance)continue
  m.copy(n)
  for(let k=0;k<12;k++){
   let miss=1e-6,near
   for(const u of points){
    const t=d-m.dot(u)
    if(t>miss){miss=t;near=u}
   }
   if(!near){
    if(k===0)return ident
    const q=new Quaternion().setFromUnitVectors(m,n)
    const penalty=1-q.w+.75*(1-Math.abs(q.dot(previous)))
    if(penalty<cost){cost=penalty;best=q}
    break
   }
   const a=d/near.length()
   v.copy(near).normalize()
   m.addScaledVector(v,-v.dot(m))
   if(m.lengthSq()<1e-10)break
   m.setLength(Math.sqrt(1-a*a)).addScaledVector(v,a)
  }
 }
 return best??previous
}
function blur(offsets,i){
 const q=new Quaternion(0,0,0,0)
 for(let k=-7;k<=7;k++){
  const a=offsets[i+k]??ident,w=Math.exp(-k*k/10)
  q.x+=a.x*w;q.y+=a.y*w;q.z+=a.z*w;q.w+=a.w*w
 }
 return q.normalize()
}

// A wide glove can obscure both eyes even after it clears the face.
// Show its long axis above the outside of the head at the release.
const ramp=v=>{
 const t=Math.max(0,Math.min(1,v))
 return t*t*(3-2*t)
}
function release(step,time,arm){
 const {air}=step
 const source=air??step.incoming
 if(source?.recoil==='face'&&(source.replySide??source.side)===arm&&time>=step.start+source.cue){
  const v=(time-step.start-source.cue)/(step.length-source.cue)
  return ramp((v-.41)/.16)*ramp((.92-v)/.113)
 }
 if(!air?.court)return 0
 const seg=air.segments[0]
 const u=(time-step.start-seg.start)/seg.duration
 const lead=air.side===arm
 if(!lead&&air.court!=='twin'&&air.court!=='comet')return 0
 const [start,peak,last,end]=({shot:[-.31,.34,.47,.94],spike:[-.07,.34,.56,.83],
  dunk:[.025,.4,.56,.79],twin:[.025,.4,.56,.79],comet:[.12,.34,.57,.78]})[air.court]
 return ramp((u-start)/(peak-start))*ramp((end-u)/(end-last))
}

export function fitCourt(profile,pair,step,mixer,action,tail=0){
 if(!profile?.court||pair.some(a=>!a))return
 const {court,head,cap}=profile
 // Keep the final shoulder correction alive while the hands are still
 // recoiling over the start of a collapse.
 const start=Math.round(step.start*60),end=Math.round((step.start+step.length+tail)*60)
 const changes=[]
 for(const {nodes,names,tracks} of pair){
  const [a,b,c]=nodes
  const arm=court.arms[names[0].startsWith('left')?'left':'right']
  const reach=pos(a).distanceTo(pos(b))+pos(b).distanceTo(pos(c))
  const bulky=arm[1].some(p=>p.length()>.44*reach)
  const offsets=[ident]
  const lastJoint=tracks.map(t=>new Quaternion().fromArray(t.values,start*4))
  for(let i=start+1;i<end;i++){
   action.time=i/60;mixer.update(0)
   // On a rig where the same joint carries the entire glove, a deep
   // elbow bend or a wrist flick can swing its far edge through the face.
   // Use a more open bend before searching for a shoulder rotation.
   const restore=[]
   const d=names[0].startsWith('left')?1:-1
   const lift=bulky&&release(step,i/60,d)
   const face=lift&&(!step.air||i/60-step.start>=step.air.cue)
   const aim=new Quaternion()
   if(bulky){
    for(const k of [1,2]){
     const node=nodes[k],track=tracks[k],src=node.quaternion.clone()
     const angle=src.angleTo(ident)
     const scale=k===1?Math.min(1,(face?1.39-lift*.47:1.39)/angle):.31
     const u=Math.min(1,(i-start)/12,(end-i)/12)
     if(scale<1&&angle>1e-6||k===2&&lift){
      const q=src.clone().slerp(ident,(1-scale)*u*u*(3-2*u))
      if(lift&&k===2){
       const origin=pos(a)
       const wrist=pos(c).sub(origin).normalize()
       const show=new Vector3(d*profile.sign*(face?.46:.74),face?.28:.45,profile.sign*(face?.52:.33))
       const targetWrist=head.localToWorld(show.multiplyScalar(cap)).sub(origin).normalize()
       const shift=new Quaternion().setFromUnitVectors(wrist,targetWrist)
       aim.slerp(shift,lift)
       const parent=rot(a.parent)
       aim.premultiply(parent.clone().invert()).multiply(parent)

       const target=new Vector3(-.12*d*profile.sign,1,.02*profile.sign).normalize()
        .applyQuaternion(rot(head)).applyQuaternion(new Quaternion().slerp(shift,lift).invert()).applyQuaternion(rot(b).invert())
       const dir=c.position.clone().normalize().applyQuaternion(q)
       const delta=new Quaternion().setFromUnitVectors(dir,target)
       const fraction=Math.min(1,1.34/delta.angleTo(ident))
       q.premultiply(new Quaternion().slerp(delta,fraction*lift))
      }
      changes.push({name:names[k],track,i,q})
      restore.push([node,src])
      node.quaternion.copy(q)
     }
    }
   }
   const origin=pos(a),local=rot(a.parent).invert()
   const base=origin.clone().sub(pos(head)).applyQuaternion(local)
   const hr=local.clone().multiply(rot(head))
   const normals=court.planes.map(({n,h})=>({n:n.clone().applyQuaternion(hr),h}))
   const points=[]
   for(const [k,bone] of [b,c].entries()){
    if(arm[k].length===0)continue
    bone.updateWorldMatrix(true,false)
    for(const p of arm[k])points.push(p.clone().applyMatrix4(bone.matrixWorld).sub(origin).applyQuaternion(local))
   }
   let safe=true
   if(bulky)for(const k of [1,2]){
    const q=nodes[k].quaternion
    if(lastJoint[k].angleTo(q)>.407)safe=false
    lastJoint[k].copy(q)
   }
   for(const [node,q] of restore)node.quaternion.copy(q)
   if(!safe)return
   for(const p of points)p.applyQuaternion(aim)
   const prev=offsets.at(-1).clone().multiply(aim.clone().invert())
   const q=turn(normals,points,base,.05*cap,prev).clone().multiply(aim)
   const catchBall=(step.air??step.incoming)?.recoil==='catch'&&i/60>=step.start+(step.air?.cue??0)
   if(bulky&&(catchBall||['shot','twin'].includes(step.air?.court))){
    const n=new Vector3(d*profile.sign,0,0).applyQuaternion(hr)
    const solved=q.clone().multiply(aim.invert())
    for(const p of points)p.applyQuaternion(solved)
    q.premultiply(turn([{n,h:0}],points,base,.061*cap,ident))
   }
   if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w)
   offsets.push(q)
  }
  if(bulky)for(const k of [1,2]){
   if(lastJoint[k].angleTo(new Quaternion().fromArray(tracks[k].values,end*4))>.407)return
  }
  const track=tracks[0]
  let last=new Quaternion().fromArray(track.values,start*4)
  for(let i=start+1;i<=end;i++){
   const diff=i===end?ident:blur(offsets,i-start)
   const q=diff.clone().multiply(new Quaternion().fromArray(track.values,i*4)).normalize()
   if(diff.w<.61||q.angleTo(last)>.406)return
   last=q
   if(diff.w>=1-1e-12)continue
   changes.push({name:names[0],track,i,q})
  }
 }
 if(changes.length)return {part:'court',changes}
}

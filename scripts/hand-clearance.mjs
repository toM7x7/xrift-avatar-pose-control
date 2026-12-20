// Independent of the rest-pose fit. Read actual skinned vertices from
// the animation rebound from the saved file, including forearm paws.
import {Triangle,Vector3} from 'three'
import assert from 'node:assert/strict'

export function headClearance(vrm,attachments=false,lowerBody=false){
 const bone=name=>vrm.humanoid.getRawBoneNode(name)
 const head=bone('head')
 const group=new Map(lowerBody?[]:[[head,1]])
 for(const [i,s] of ['right','left'].entries()){
  if(lowerBody)bone(s+'UpperLeg')?.traverse(b=>group.set(b,1))
  bone(s+'Hand')?.traverse(b=>group.set(b,2+i))
  group.set(bone(s+'LowerArm'),2+i)
 }
 if(attachments&&!lowerBody)head.traverse(b=>group.set(b,1))
 const surfaces=[]
 vrm.scene.traverseVisible(m=>{
  if(!m.isSkinnedMesh)return
  const {skinIndex:joints,skinWeight:weights}=m.geometry.attributes
  if(!joints||!weights)return
  const indices=m.geometry.index?.array??Array.from({length:joints.count},(_,i)=>i)
  const tags=new Map(),points=new Map()
  for(const id of indices){
   if(tags.has(id))continue
   let kind=0,best=.28
   for(let j=0;j<4;j++)if(weights.getComponent(id,j)>best){
    best=weights.getComponent(id,j)
    kind=group.get(m.skeleton.bones[joints.getComponent(id,j)])??0
   }
   tags.set(id,kind)
   if(kind)points.set(id,new Vector3())
  }
  if(points.size)surfaces.push({m,points,tags})
 })
 const cloud=[null,[],[],[]]
 for(const {points,tags} of surfaces)for(const [i,p] of points)cloud[tags.get(i)].push(p)
 for(const points of cloud.slice(1))assert.ok(points.length>0)
 const prior=[new Vector3(1,0,0),new Vector3(-1,0,0)]
 const both=new Vector3(1,0,0)
 return ()=>{
  for(const {m,points} of surfaces){
   m.skeleton.update()
   for(const [id,p] of points)m.getVertexPosition(id,p).applyMatrix4(m.matrixWorld)
  }
  return [...prior.map((v,j)=>space(cloud[1],cloud[2+j],v)),space(cloud[2],cloud[3],both)]
 }
}

// Search for a direction with strictly disjoint projection intervals.
// Every positive value is a lower bound in metres for these two clouds.
// A nonpositive value only means that clearance wasn't established.
// Closest point updates on the Minkowski difference choose the next axis.
function space(head,hand,prior){
 let d=prior.clone().normalize(),best=-Infinity
 const o=new Vector3(),tri=new Triangle(),a=new Vector3()
 let hull=[]
 for(let i=0;i<32;i++){
  let hi=-Infinity,lo=Infinity,h,p
  for(const q of head){
   const k=q.dot(d)
   if(k>hi){hi=k;h=q}
  }
  for(const q of hand){
   const k=q.dot(d)
   if(k<lo){lo=k;p=q}
  }
  if(lo-hi>best){best=lo-hi;prior.copy(d)}
  const s=new Vector3().subVectors(p,h)
  if(hull.some(q=>s.distanceToSquared(q)<1e-15))break
  hull.push(s)
  if(i===0)d.copy(s)
  else if(hull.length===2){
   a.subVectors(s,hull[0])
   d.copy(hull[0]).addScaledVector(a,Math.min(1,Math.max(0,-a.dot(hull[0])/a.lengthSq())))
  }else{
   let next,dist=Infinity
   for(let j=0;j<hull.length-2;j++)for(let k=j+1;k<hull.length-1;k++){
    tri.set(hull[j],hull[k],s).closestPointToPoint(o,a)
    const l=a.lengthSq()
    if(l<dist){dist=l;d.copy(a);next=[hull[j],hull[k],s]}
   }
   if(!next)break
   hull=next
  }
  if(d.length()<1e-7||d.length()-best<5e-5)break
  d.normalize()
 }
 return best
}

// Independent of the rest-pose fit. Read actual skinned vertices from
// the animation rebound from the saved file, including forearm paws.
import {Triangle,Vector3} from 'three'
import assert from 'node:assert/strict'

export function headClearance(vrm,attachments=false,lowerBody=false,refine=false){
 const bone=name=>vrm.humanoid.getRawBoneNode(name)
 const head=bone('head')
 const group=new Map(lowerBody?[]:[[head,1]])
 if(lowerBody==='torso'){
  for(const key of ['hips','spine','chest','upperChest']){
   const b=bone(key)
   if(b)group.set(b,1)
  }
 }
 for(const [i,s] of ['right','left'].entries()){
  if(lowerBody===true)bone(s+'UpperLeg')?.traverse(b=>group.set(b,1))
  bone(s+'Hand')?.traverse(b=>group.set(b,2+i))
  group.set(bone(s+'LowerArm'),2+i)
 }
 if(attachments&&!lowerBody)head.traverse(b=>group.set(b,1))
 const surfaces=[],cells=[null,[],[],[]]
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
  if(points.size&&refine){
   for(let i=0;i<indices.length;i+=3){
    const ids=[indices[i],indices[i+1],indices[i+2]]
    const groups=new Set(ids.map(j=>tags.get(j)))
    for(const g of groups)if(g)cells[g].push(ids.map(j=>{
     if(!points.has(j))points.set(j,new Vector3())
     return points.get(j)
    }))
   }
  }
  if(points.size)surfaces.push({m,points,tags})
 })
 const cloud=[null,[],[],[]]
 for(const {points,tags} of surfaces)for(const [i,p] of points)cloud[tags.get(i)]?.push(p)
 for(const points of cloud.slice(1))assert.ok(points.length>0)
 const trees=refine&&cells.slice(1).map(parts)
 const prior=[new Vector3(1,0,0),new Vector3(-1,0,0)]
 const both=new Vector3(1,0,0)
 return ()=>{
  for(const {m,points} of surfaces){
   m.skeleton.update()
   for(const [id,p] of points)m.getVertexPosition(id,p).applyMatrix4(m.matrixWorld)
  }
  if(refine)return [check(trees[0],trees[1]),check(trees[0],trees[2]),check(trees[1],trees[2])]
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

// The convex hull of a bent sleeve can extend many centimetres
// beyond the cloth. Split triangles, never a bare set of vertices.
// Only accept a pair when a strict separating plane exists for the
// entire pair, or every pair of descendants passes independently.
function parts(triangles){
 const points=[...new Set(triangles.flat())]
 const prior=new WeakMap()
 const part={points,prior}
 if(triangles.length>1){
  part.split=()=>{
   if(!part.children){
    let longest=-1,axis
    for(const dim of ['x','y','z']){
     let lo=Infinity,hi=-Infinity
     for(const p of points){lo=Math.min(lo,p[dim]);hi=Math.max(hi,p[dim])}
     if(hi-lo>longest){longest=hi-lo;axis=dim}
    }
    const at=t=>t[0][axis]+t[1][axis]+t[2][axis]
    triangles.sort((a,b)=>at(a)-at(b))
    const half=Math.floor(triangles.length/2)
    part.children=[parts(triangles.slice(0,half)),parts(triangles.slice(half))]
    triangles=null
   }
   return part.children
  }
 }
 return part
}
function check(a,b){
 let d=a.prior.get(b)
 if(!d){d=new Vector3(1,0,0);a.prior.set(b,d)}
 const lower=space(a.points,b.points,d)
 if(lower>.001||!a.split&&!b.split)return lower
 const splitA=a.split&&(!b.split||a.points.length>=b.points.length)
 const [left,right]=(splitA?a:b).split()
 const gap=splitA?check(left,b):check(a,left)
 if(gap<=0)return gap
 return Math.min(gap,splitA?check(right,b):check(a,right))
}

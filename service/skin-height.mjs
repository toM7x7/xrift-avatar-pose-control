// Per-pose world Y of a skinned surface. The bind coordinates and
// joint weights are fixed inside one fitting pass. Evaluate the world
// height row of each bone transform once, instead of the full matrix
// for every influenced vertex. Keep calculations in double precision.
import {Mesh,Matrix4,SkinnedMesh,Vector3} from 'three'

export function heightProbe(mesh,buckets){
 const {skinIndex:ids,skinWeight:weights}=mesh.geometry.attributes
 const {bones,boneInverses}=mesh.skeleton
 const p=new Vector3()
 function reference(low,selected){
  for(const k of selected){
   for(const j of buckets[k]){
    mesh.getVertexPosition(j,p)
    low[k]=Math.min(low[k],p.applyMatrix4(mesh.matrixWorld).y)
   }
  }
 }
 if(mesh.getVertexPosition!==SkinnedMesh.prototype.getVertexPosition||
    mesh.applyBoneTransform!==SkinnedMesh.prototype.applyBoneTransform||
    ids.itemSize!==4||weights.itemSize!==4)return reference
 const n=ids.count
 const positions=new Float64Array(3*n)
 const indices=new Uint32Array(4*n)
 const factors=new Float64Array(4*n)
 for(let i=0;i<n;i++)for(let j=0;j<4;j++){
  const weight=weights.getComponent(i,j)
  if(!weight)continue
  const id=ids.getComponent(i,j)
  if(!bones[id]||!boneInverses[id])return reference
  indices[i*4+j]=4*id
  factors[i*4+j]=weight
 }
 let morph
 const refresh=()=>{
  morph=Array.from(mesh.morphTargetInfluences??[])
  for(let i=0;i<n;i++){
   Mesh.prototype.getVertexPosition.call(mesh,i,p)
   p.applyMatrix4(mesh.bindMatrix).toArray(positions,i*3)
  }
 }
 const row=new Float64Array(bones.length*4)
 const world=new Matrix4(),bone=new Matrix4()
 return function measure(low,selected){
  const now=mesh.morphTargetInfluences
  if(!morph||morph.length!==(now?.length??0)||morph.some((x,i)=>x!==now[i]))refresh()
  const outer=world.multiplyMatrices(mesh.matrixWorld,mesh.bindMatrixInverse).elements
  for(let i=0;i<bones.length;i++){
   const data=bone.multiplyMatrices(bones[i].matrixWorld,boneInverses[i]).elements
   for(let c=0;c<4;c++){
    const j=4*c
    row[i*4+c]=outer[1]*data[j]+outer[5]*data[j+1]+outer[9]*data[j+2]
   }
  }
  for(const k of selected){
   let min=low[k]
   for(const i of buckets[k]){
    const x=positions[3*i],y=positions[3*i+1],z=positions[3*i+2]
    // Translation after skinning is applied once, even when quantized
    // per-vertex weights do not add up to exactly one.
    let h=outer[13]
    for(let j=i*4;j<i*4+4;j++){
     const w=factors[j]
     if(!w)continue
     const d=indices[j]
     h+=w*(row[d]*x+row[d+1]*y+row[d+2]*z+row[d+3])
    }
    if(h<min)min=h
   }
   low[k]=min
  }
 }
}

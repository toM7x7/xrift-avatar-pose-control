import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,BoxGeometry,Float32BufferAttribute,Skeleton,SkinnedMesh,Uint16BufferAttribute,Vector3} from 'three'
import {heightProbe} from '../service/skin-height.mjs'

test('cached world height agrees with Three in each vertex group and follows morphs and rotations',()=>{
 for(const relative of [true,false]){
  const geom=new BoxGeometry(.5,1.5,1,3,3,3)
  const pos=geom.attributes.position
  const joints=[],weights=[],buckets=[[],[],[],[]]
  for(let i=0;i<pos.count;i++){
   joints.push(0,1,2,1)
   weights.push(.25,i%3===0?.29:.25,.50,0)
   buckets[i%4].push(i)
  }
  geom.setAttribute('skinIndex',new Uint16BufferAttribute(joints,4))
  geom.setAttribute('skinWeight',new Float32BufferAttribute(weights,4))
  geom.morphAttributes.position=[pos.clone(),pos.clone()]
  geom.morphTargetsRelative=relative
  for(const [j,attr] of geom.morphAttributes.position.entries()){
   for(let i=0;i<pos.count;i++)attr.setY(i,attr.getY(i)+.14*(2*j-1))
  }
  const mesh=new SkinnedMesh(geom)
  const bones=[new Bone(),new Bone(),new Bone()]
  mesh.add(bones[0])
  bones[0].add(bones[1])
  bones[1].position.set(.05,.12,0)
  bones[1].add(bones[2])
  bones[2].position.set(-.13,.41,.13)
  mesh.position.set(1,2,3)
  mesh.rotation.set(.12,.73,-.55)
  mesh.updateMatrixWorld(true)
  mesh.bind(new Skeleton(bones))
  const probe=heightProbe(mesh,buckets)
  const p=new Vector3()
  for(let j=0;j<23;j++){
   mesh.position.y=2+.01*j
   mesh.rotation.y+=.028
   bones[0].rotation.x=j*.29
   bones[1].rotation.z=j*.042
   bones[2].rotation.y=-j*.11
   mesh.morphTargetInfluences[0]=j<10?0:.35
   mesh.morphTargetInfluences[1]=j<17?0:.12
   mesh.updateMatrixWorld(true)
   const all=buckets.map(()=>Infinity),selected=j%2?[1,3]:[0,1,2,3]
   probe(all,selected)
   for(let k=0;k<4;k++){
    if(!selected.includes(k)){assert.equal(all[k],Infinity);continue}
    let y=Infinity
    for(const i of buckets[k]){
     mesh.getVertexPosition(i,p)
     y=Math.min(y,p.applyMatrix4(mesh.matrixWorld).y)
    }
    assert.ok(Math.abs(y-all[k])<1e-12)
   }
  }
 }
})

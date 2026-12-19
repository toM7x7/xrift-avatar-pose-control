import {Bone} from 'three'
import {framingProfile,aerialBounds,aerialView} from '../service/aerial-view.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {springPreview} from '../service/aerial-springs.mjs'

test('preview stabilization is reversible and respects authored spring centers',()=>{
 const hips={},joints=[{center:null},{center:null}]
 let reset=0
 const actor={scene:{updateMatrixWorld(){}},humanoid:{getRawBoneNode:()=>hips},springBoneManager:{joints,reset:()=>reset++}}
 assert.equal(springPreview({}),undefined)
 const on=springPreview(actor)
 on(true);on(true)
 assert.equal(reset,1)
 assert.ok(joints.every(j=>j.center===hips))
 on(false)
 assert.equal(reset,2)
 assert.ok(joints.every(j=>j.center===null))
 joints[1].center={}
 assert.equal(springPreview(actor),undefined)
 assert.equal(joints[0].center,null)
})

test('framing uses accessory reach, excluding the spine and both legs even under helper bones',()=>{
 const hips=new Bone()
 const child=(parent,z)=>{
  const node=new Bone()
  node.position.z=z
  parent.add(node)
  return node
 }
 const spine=child(child(hips,.1),1.2)
 const leftUpperLeg=child(hips,1.1)
 const rightUpperLeg=child(hips,1.1)
 const raw={hips,spine,leftUpperLeg,rightUpperLeg}
 const actor={humanoid:{getRawBoneNode:key=>raw[key]}}
 assert.equal(framingProfile(actor,1.6),0)
 child(child(hips,.25),.25)
 assert.ok(Math.abs(framingProfile(actor,1.6)-.58)<1e-8)
 child(hips,10)
 assert.equal(framingProfile(actor,1.6),1.6*.86)
})
test('camera fit includes the whole inversion and leaves the visible animation at its previous time',()=>{
 const head=new Bone(),hips=new Bone()
 const action={time:.25,getClip:()=>({duration:1})}
 const mixer={update(dt){
  assert.equal(dt,0)
  hips.position.y=1+Math.sin(Math.PI*action.time)
  head.position.y=1.6
 }}
 const actor={humanoid:{getNormalizedBoneNode:key=>({hips,head})[key]}}
 const bounds=aerialBounds(actor,action,mixer,1.8,undefined,1)
 assert.equal(bounds.inverted,true)
 assert.ok(bounds.points.some(([,y,,r])=>y===2&&r>=1))
 assert.equal(action.time,.25)
 assert.equal(hips.position.y,1+Math.sin(Math.PI*.25))
 const camera={fov:35,aspect:1}
 assert.ok(aerialView(bounds,0,camera,.5).distance>aerialView(bounds,0,camera,1).distance)
})

// An optimizer may keep only weighted joints in a skin's palette. A mascot whose hands carry no mesh then has no
// LeftHand/RightHand joints, while the hand nodes stay in the hierarchy. Without them the name reader refused, and the
// shape reader took the ears for arms ("bone names and skeleton shape disagree"). The hands are now read off the
// hierarchy under the lower arms, posed, and restored like joints.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Group,Vector3,Skeleton} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig,captureBones,restoreBones,offSkeletonBones,roleOf} from '../src/vendor/render-pose.mjs'
import {selectActorRig} from '../src/adapters/xrift.mjs'
import {authoringRig,applyAuthoredPose,sampleKey} from '../src/index.mjs'

const clip=JSON.parse(readFileSync(new URL('../specs/charge-wave.v1.json',import.meta.url),'utf8'))
const handSide=b=>{for(let o=b;o;o=o.parent){const r=roleOf(o.name);if(r==='leftHand'||r==='rightHand')return r}return null}
/** Rebind the mesh to a palette without the hands and fingers; their skin goes to the lower arm (the nearest kept joint). */
function dropHands(mesh){
 const old=mesh.skeleton,keep=old.bones.map((b,i)=>i).filter(i=>!handSide(old.bones[i])),at=new Map(keep.map((i,j)=>[i,j]))
 const kept=i=>{for(let b=old.bones[i];b;b=b.parent){const k=old.bones.indexOf(b);if(at.has(k))return at.get(k)}return 0}
 const idx=mesh.geometry.getAttribute('skinIndex')
 for(let v=0;v<idx.count;v++)for(let c=0;c<4;c++)idx.setComponent(v,c,kept(idx.getComponent(v,c)))
 idx.needsUpdate=true
 mesh.bind(new Skeleton(keep.map(i=>old.bones[i]),keep.map(i=>old.boneInverses[i].clone())),mesh.bindMatrix)
}
function stage(options,{prune=false}={}){
 const scene=new Scene(),f=createDetailedPoseFixture(options),root=new Group();root.add(f.mesh);scene.add(root);f.idle(0)
 if(prune)dropHands(f.mesh)
 scene.updateMatrixWorld(true)
 return {scene,f}
}

for(const shape of [undefined,'mascot']){
 const label=shape??'ordinary'
 test(`${label}: hands dropped from the skin palette are read from the hierarchy`,()=>{
  const {scene,f}=stage({shape},{prune:true}),rig=inspectHumanoidRigs(scene).find(r=>r.mesh===f.mesh)
  assert.equal(rig.skeleton.bones.includes(f.bones.leftHand),false)
  assert.equal(rig.supported,true,'missing '+rig.missing)
  assert.equal(rig.bones.leftHand,f.bones.leftHand);assert.equal(rig.bones.rightHand,f.bones.rightHand)
  assert.ok(offSkeletonBones(rig.skeleton).includes(f.bones.leftHand))
  const sel=selectActorRig({scene,userId:'me',isLocal:true,feet:new Vector3(0,0,0)})
  assert.equal(sel.status,'ready');assert.equal(sel.roles.method,'names')
 })
 test(`${label}: the charge stance with hands off the palette matches the full palette`,()=>{
  const pose=prune=>{
   const {scene,f}=stage({shape},{prune}),rig=prepareRig(inspectHumanoidRigs(scene).find(r=>r.mesh===f.mesh)),info=authoringRig(rig)
   const snap=captureBones(rig.skeleton),before=f.bones.leftHand.quaternion.clone()
   applyAuthoredPose(rig,sampleKey(clip,info,'charge'),{heading:0})
   const out=Object.fromEntries(['leftUpperArm','leftLowerArm','rightUpperArm','rightLowerArm','leftHand','rightHand'].map(r=>[r,f.bones[r].getWorldPosition(new Vector3())]))
   const moved=f.bones.leftHand.quaternion.angleTo(before)
   restoreBones(snap)
   return {out,moved,restored:f.bones.leftHand.quaternion.angleTo(before)}
  }
  const a=pose(false),b=pose(true)
  for(const role of Object.keys(a.out))assert.ok(a.out[role].distanceTo(b.out[role])<.002,`${role} ${(a.out[role].distanceTo(b.out[role])*1000).toFixed(1)} mm`)
  assert.ok(b.moved>.01,'hand was posed');assert.ok(b.restored<1e-6,'hand restored')
 })
}

test('a skeleton missing more than the hands is not completed from the hierarchy',()=>{
 const {scene,f}=stage({},{prune:true})
 const old=f.mesh.skeleton,keep=old.bones.filter(b=>b!==f.bones.leftLowerArm)
 f.mesh.bind(new Skeleton(keep,keep.map(b=>old.boneInverses[old.bones.indexOf(b)])),f.mesh.bindMatrix)
 const rig=inspectHumanoidRigs(scene).find(r=>r.mesh===f.mesh)
 assert.equal(rig.supported,false)
})

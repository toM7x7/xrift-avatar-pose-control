// Read a consented VRM 0.x and the six local claps without copying textures.
// Example after audit-clap.mjs, with AIR_VRM pointing to the local file:
// node scripts/audit-hand-contact.mjs <skin mesh suffix> <cuff mesh suffix>
// Intersections are edge-through-triangle tests, not a cloth simulation.
// Distances sample vertices against the other surface, in millimetres.
import {readFileSync,writeFileSync} from 'node:fs'
import {Vector3,AnimationMixer,LoopOnce,Triangle,Ray} from 'three'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {localRig} from './local-rig.mjs'
import assert from 'node:assert/strict'
const [skinSuffix,cuffSuffix]=process.argv.slice(2)
assert.ok(skinSuffix&&cuffSuffix&&skinSuffix!==cuffSuffix)
const {vrm,unpack}=await localRig()
const human=vrm.humanoid
const bone=n=>human.getRawBoneNode(n)
const point=n=>bone(n).getWorldPosition(new Vector3())
const bones=['leftHand','rightHand']
const groups=Object.fromEntries(bones.map(b=>[b,[]]))
vrm.scene.traverse(m=>{
 if(!m.isSkinnedMesh)return
 const {skinIndex:ids,skinWeight:weights,position:pos}=m.geometry.attributes
 const byIndex=new Map()
 for(const key of bones){
  const root=bone(key)
  const visit=b=>{
   const id=m.skeleton.bones.indexOf(b)
   if(id!==-1)byIndex.set(id,key)
  }
  root.traverse(visit)
 }
 const indices=new Set(m.geometry.index?.array??Array.from({length:pos.count},(_,i)=>i))
 for(const i of indices){
  const ww={}
  for(let j=0;j<4;j++){
   const key=byIndex.get(ids.getComponent(i,j))
   if(key)ww[key]=(ww[key]??0)+weights.getComponent(i,j)
  }
  for(const [key,w] of Object.entries(ww))if(w>.5)groups[key].push({m,i})
 }
})
const mm=n=>Math.round(n*10000)/10
function faces(side,materialName){
 const entries=groups[side+'Hand']
 const faces=[]
 for(const m of new Set(entries.map(r=>r.m))){
  if(!m.name.endsWith(materialName))continue
  const ids=new Set(entries.filter(x=>x.m===m).map(x=>x.i))
  const g=m.geometry,index=g.index?.array
  const n=index?.length??g.attributes.position.count
  for(let i=0;i<n;i+=3){
   const verts=[0,1,2].map(j=>index?.[i+j]??i+j)
   if(verts.every(j=>ids.has(j)))faces.push({m,verts})
  }
 }
 return faces
}
const position=surface=>{
 const cache=new Map()
 function p(m,i){
  const key=m.id+':'+i
  if(!cache.has(key))cache.set(key,m.getVertexPosition(i,new Vector3()).applyMatrix4(m.matrixWorld))
  return cache.get(key)
 }
 const acc=surface.map(({m,verts})=>{
  const corners=verts.map(i=>p(m,i))
  const [a,b,c]=corners
  return {corners,triangle:new Triangle(a,b,c),bounds:[Math.min(a.x,b.x,c.x),Math.max(a.x,b.x,c.x),Math.min(a.y,b.y,c.y),Math.max(a.y,b.y,c.y),Math.min(a.z,b.z,c.z),Math.max(a.z,b.z,c.z)]}
 })
 return acc
}
const dist=new Vector3(),hit=new Vector3(),line=new Ray(),testPt=new Vector3()
function crosses(a,b){
 for(let i=0;i<3;i++){
  const start=a[i],end=a[(i+1)%3]
  const length=dist.subVectors(end,start).length()
  if(length<1e-8)continue
  line.set(start,dist.normalize())
  if(line.intersectTriangle(...b,false,hit)&&hit.distanceTo(start)<=length)return true
 }
 return false
}
function analyze(v1,v2){
 let crossings=0,near=.06
 function verts(a,b){
  for(const v of a.corners){
   b.triangle.closestPointToPoint(v,testPt)
   near=Math.min(near,v.distanceTo(testPt))
  }
 }
 for(const a of v1)for(const b of v2){
  const x=a.bounds,y=b.bounds
  if(x[1]+near<y[0]||x[0]-near>y[1]||x[3]+near<y[2]||x[2]-near>y[3]||x[5]+near<y[4]||x[4]-near>y[5])continue
  if(x[0]<=y[1]&&y[0]<=x[1]&&x[2]<=y[3]&&y[2]<=x[3]&&x[4]<=y[5]&&y[4]<=x[5]&&
   (crosses(a.corners,b.corners)||crosses(b.corners,a.corners))){crossings++;near=0}
  else if(near>0){verts(a,b);verts(b,a)}
 }
 return [crossings,mm(near)]
}
const skin=['left','right'].map(s=>faces(s,skinSuffix))
const cuffs=['left','right'].map(s=>faces(s,cuffSuffix))
assert.ok([...skin,...cuffs].every(x=>x.length),'Check the two mesh suffixes')
const home='artifacts/air/clap/'
const metrics=JSON.parse(readFileSync(home+'metrics.json','utf8'))
const data=[]
const direction=Math.sign(point('leftHand').x-point('rightHand').x)
for(const {intent,file} of metrics){
 const step=makeRoutine(intent).idle.routine[0]
 const bytes=readFileSync(home+file)
 const vrma=(await unpack(bytes)).userData.vrmAnimations[0]
 const clip=createVRMAnimationClip(vrma,vrm)
 const mixer=new AnimationMixer(vrm.scene)
 const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.clampWhenFinished=true;action.paused=true
 const timings=Array.from({length:step.beats},(_,j)=>step.peak*step.length*(1+j*.52/1.05))
 const rows=[]
 const delta=n=>mm(direction*(point('left'+n).x-point('right'+n).x))
 for(const time of timings)for(let off=-10;off<=10;off++){
  // Dense 120 Hz sampling around each contact, including between keys.
  const t=time+off/120
  action.time=t;mixer.update(0);vrm.update(0);vrm.scene.updateMatrixWorld(true)
  const [crossings,gap]=analyze(...skin.map(position))
  const [cloth]=analyze(...cuffs.map(position))
  const fingers=['Index','Middle','Ring','Little','Thumb'].map(f=>delta(f+'Distal'))
  rows.push({t,off,wrist:delta('Hand'),fingers,crossings,gap,cloth})
 }
 const worst=k=>Math.max(...rows.map(r=>r[k]))
 const wrist=Math.min(...rows.map(r=>r.wrist))
 const finger=Math.min(...rows.flatMap(r=>r.fingers))
 const contact=rows.filter(r=>r.off===0).map(r=>r.gap)
 const hand=worst('crossings'),cuff=worst('cloth')
 const summary={file,wrist,finger,hand,cuff,contact}
 console.log(summary)
 data.push({intent,...summary,rows})
 mixer.stopAllAction();mixer.uncacheRoot(vrm.scene)
}
writeFileSync(home+'surfaces.json',JSON.stringify(data,null,2)+'\n')
assert.equal(data.length,6)
for(const {intent,wrist,finger,hand,cuff,contact} of data){
 assert.ok(wrist>0&&finger>0&&hand===0&&contact.every(v=>v<=4))
 if(intent.meet1==='tips')assert.equal(cuff,0)
}

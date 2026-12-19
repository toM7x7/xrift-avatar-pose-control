// Measure surface clearance in the saved and rebound clip. No mesh, pose or
// bone data leave the local machine. A missing contact is not a zero gap.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {AnimationMixer,Box3,LoopOnce,Vector3} from 'three'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {flipProfile} from '../service/flip-fit.mjs'
import {localRig} from './local-rig.mjs'
import {bindVerified} from './rig-clip.mjs'
import {waltzTakes} from './waltz-gallery.mjs'
const tag=process.argv[2]
assert.match(tag??'',/^[0-9a-z_-]+$/i)
if(process.argv.includes('--teacher'))globalThis.__AIR_TEACHERS__=true
const {vrm,unpack}=await localRig()
const height=new Box3().setFromObject(vrm.scene).max.y
const profile=flipProfile(vrm,height)
const bone=name=>vrm.humanoid.getRawBoneNode(name)
const groups=new Map([[bone('head'),1]])
const sides=['right','left']
for(const [i,s] of sides.entries()){
 bone(s+'Hand')?.traverse(b=>groups.set(b,2+i))
 groups.set(bone(s+'LowerArm'),4+i)
 groups.set(bone(s+'LowerLeg'),6+i)
 groups.set(bone(s+'UpperLeg'),6+i)
 groups.set(bone(s+'Foot'),8+i)
 groups.set(bone(s+'Toes'),8+i)
}
const meshes=[]
const counts=Array(10).fill(0)
vrm.scene.traverseVisible(m=>{
 if(!m.isSkinnedMesh)return
 const joints=m.geometry.attributes.skinIndex,weights=m.geometry.attributes.skinWeight
 const kind=[]
 for(let i=0;i<weights.count;i++){
  let k=0,best=.28
  for(let j=0;j<4;j++)if(weights.getComponent(i,j)>best){
   best=weights.getComponent(i,j)
   k=groups.get(m.skeleton.bones[joints.getComponent(i,j)])??0
  }
  kind.push(k)
  counts[k]++
 }
 meshes.push({m,kind})
})
const at=b=>bone(b).getWorldPosition(new Vector3())
const height0=at('hips').y
const point=new Vector3()
for(const obj of meshes){
 obj.data=[]
 for(let j=0;j<obj.kind.length;j++)if([2,3,8,9].includes(obj.kind[j]))obj.data.push([j,obj.kind[j]])
}
// The follower faces the other way about Y. Compare actual skin vertices
// with a fixed root separation. These are not continuous mesh distances.
// Near-contact Z projections include neighbours within 9 mm laterally.
function clear(a,b,gap){
 if(!a.length||!b.length)return {min:NaN,reach:NaN}
 let best=Infinity,reach=-Infinity
 for(const p of a){
  const z=gap-p[2]-b[0][2]
  if(z>0&&z*z>best&&p[2]+b[0][2]<=reach)break
  for(const q of b){
   const dz=gap-p[2]-q[2]
   if(dz>0&&dz*dz>best&&p[2]+q[2]<=reach)break
   const dx=p[0]+q[0],dy=p[1]-q[1]
   const xy=dx*dx+dy*dy
   if(xy<=.009**2&&p[2]+q[2]>reach)reach=p[2]+q[2]
   best=Math.min(best,xy+dz*dz)
  }
 }
 return {min:Math.sqrt(best),reach}
}
const gap=(Number(process.env.WALTZ_MM)||750)/1000
const delay=Number(process.env.WALTZ_DELAY_MS??0)/1000
assert.ok(delay>=0&&delay<1)
function project(){
 const skin=[[],[]]
 const surface=counts.map(()=>-Infinity)
 const soles=counts.map(()=>Infinity)
 for(const {m,data} of meshes){
  m.skeleton.update()
  for(const [j,kind] of data){
   m.getVertexPosition(j,point).applyMatrix4(m.matrixWorld)
   if(kind===2||kind===3)skin[kind-2].push(point.toArray())
   if(point.z>surface[kind])surface[kind]=point.z
   if(point.y<soles[kind])soles[kind]=point.y
  }
 }
 for(const h of skin)h.sort((p,q)=>q[2]-p[2])
 return {surface,soles,skin}
}

const traces=[]
const count=Number(process.argv[3]??12)
const keys=process.argv.includes('--all')?[0,1,2,3,4,5]:[0,3]
for(const i of keys){
 const intent=waltzTakes[i]
 const useLeft=intent.role1==='lead'
 const c=makeRoutine(intent),stage=c.idle.routine[0]
 const {clip,restore}=await bindVerified(vrm,unpack,bakeVrma(c),intent,false,profile)
 const mixer=new AnimationMixer(vrm.scene),action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.paused=true
 action.clampWhenFinished=true
 traces[i]=[]
 try{
  for(let f=0;f<=count*11;f++){
   const b=f/count-2.5
   action.time=Math.max(0,(b+2.5)*stage.waltz.step-(i>=3?delay:0))
   mixer.update(0)
   vrm.update(0)
   vrm.scene.updateMatrixWorld(true)
   const {surface,soles,skin}=project()
   let nearest
   if(i>=3){
    const a=traces[i-3][f]
    nearest=[clear(a.skin[1],skin[0],gap),clear(a.skin[0],skin[1],gap)]
    delete a.skin
   }
   const hand=at(useLeft?'leftHand':'rightHand')
   const elbow=at(useLeft?'rightLowerArm':'leftLowerArm')
   const open=at(useLeft?'rightHand':'leftHand')
   traces[i].push({b,skin:i<3?skin:null,nearest,hand,elbow,open,face:at('head'),top:surface[useLeft?3:2],other:surface[useLeft?2:3],left:soles[9],right:soles[8]})
  }
 }finally{
  mixer.stopAllAction()
  mixer.uncacheRoot(vrm.scene)
  restore()
 }
}
const pretty=n=>Number.isFinite(n)?+(n*1000).toFixed(2):null
const results=[]
for(const i of keys.filter(i=>i<3)){
 const pairs=traces[i].map((p,j)=>{
  const q=traces[i+3][j],r=p.hand.clone().add(q.hand)
  const [hi,lo]=q.nearest
  return {b:p.b,hi:hi.min,lo:lo.min,hiZ:hi.reach,loZ:lo.reach,z:r.z,x:r.x,y:p.hand.y-q.hand.y,contact:p.top+q.top,collision:p.other+q.other,
   rx:p.open.x+q.open.x,ry:p.open.y-q.open.y,rz:p.open.z+q.open.z,
   sole:Math.min(p.left,p.right,q.left,q.right),support:Math.max(Math.min(p.left,p.right),Math.min(q.left,q.right))}
 })
 const part=pairs.filter(p=>p.b>=0&&p.b<=6)
 const stat=(rows,key)=>[Math.min(...rows.map(r=>r[key])),Math.max(...rows.map(r=>r[key]))].map(pretty)
 const result={lateMs:delay*1000,gap:pretty(gap),stride:i,unit:pretty(height0),sampleCount:part.length,
   ...Object.fromEntries(['hi','lo','hiZ','loZ','x','y','z','contact','collision','rx','ry','rz'].map(k=>[k,stat(part,k)])),
   whole:['hi','lo','hiZ','loZ','contact','collision','sole','support'].map(k=>stat(pairs,k))}
 results.push(result)
 console.log(result)
}
writeFileSync('artifacts/air/'+tag+'.json',JSON.stringify(results))

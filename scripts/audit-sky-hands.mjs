// Inspect a supplied rig in memory. Keep numbers only, no mesh data.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {AnimationMixer,Box3,LoopOnce,Vector3} from 'three'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {flipProfile} from '../service/flip-fit.mjs'
import {localRig} from './local-rig.mjs'
import {bindVerified} from './rig-clip.mjs'
import {skyTakes} from './sky-gallery.mjs'
import {clapMarks,isSkyBeat} from '../src/authoring/sky-basis.mjs'

const tag=process.argv[2],fitOn=process.argv.includes('--fit')
assert.match(tag??'',/^[0-9a-z_-]+$/i)
if(process.argv.includes('--teacher'))globalThis.__AIR_TEACHERS__=true
const {vrm,unpack}=await localRig()
const height=new Box3().setFromObject(vrm.scene).max.y
const profile=flipProfile(vrm,height)
const bone=name=>vrm.humanoid.getRawBoneNode(name)
const sides=['left','right']
const at=b=>bone(b).getWorldPosition(new Vector3())
const groups=new Map()
for(const [i,s] of sides.entries())bone(s+'Hand').traverse(n=>groups.set(n,i+1))
// A mitten may be weighted to the forearm all the way to its end.
// Fall back to the distal portion only if both hands have no vertices.
const meshes=[]
const counts=[0,0]
vrm.scene.traverseVisible(m=>{
 if(!m.isSkinnedMesh)return
 const joints=m.geometry.attributes.skinIndex,weights=m.geometry.attributes.skinWeight
 const kind=[]
 for(let i=0;i<weights.count;i++){
  let k=0
  for(let j=0;j<4;j++)if(weights.getComponent(i,j)>.45)
   k=groups.get(m.skeleton.bones[joints.getComponent(i,j)])??k
  if(k){
   counts[k-1]++
   kind.push([i,k-1])
  }
 }
 if(kind.length)meshes.push({m,kind})
})
const proxy=counts.every(x=>!x)
if(proxy){
 const fore=sides.map(s=>bone(s+'LowerArm'))
 const dirs=sides.map((s,j)=>at(s+'Hand').sub(at(s+'LowerArm')))
 const start=fore.map(n=>n.getWorldPosition(new Vector3()))
 const p=new Vector3()
 vrm.scene.traverseVisible(m=>{
  if(!m.isSkinnedMesh)return
  m.skeleton.update()
  const joints=m.geometry.attributes.skinIndex,weights=m.geometry.attributes.skinWeight
  const kind=[]
  for(let i=0;i<weights.count;i++){
   for(let k=0;k<4;k++){
    if(weights.getComponent(i,k)<=.45)continue
    const j=fore.indexOf(m.skeleton.bones[joints.getComponent(i,k)])
    if(j<0)continue
    m.getVertexPosition(i,p)
    const d=p.applyMatrix4(m.matrixWorld).sub(start[j]).dot(dirs[j])/dirs[j].lengthSq()
    if(d>=.62){kind.push([i,j]);counts[j]++}
    break
   }
  }
  if(kind.length)meshes.push({m,kind})
 })
}
assert.ok(counts.every(Boolean),'no measurable hand landmarks')
const delta=(a,b)=>at(a).sub(at(b))
const shoulder=()=>delta('leftUpperArm','rightUpperArm').normalize()
const pair=part=>sides.map(s=>at(s+part))
const dist=part=>delta('left'+part,'right'+part).length()
const rest={span:dist('UpperArm'),head:height-at('head').y,palm:sides.map(s=>bone(s+'MiddleProximal')?delta(s+'MiddleProximal',s+'Hand').length():null)}
console.log(counts,height,rest)
const point=new Vector3()
function sample(){
 const axis=shoulder(),w=pair('Hand')
 const values=[[],[]]
 for(const {m,kind} of meshes){
  m.skeleton.update()
  for(const [i,j] of kind){
   m.getVertexPosition(i,point)
   values[j].push(point.applyMatrix4(m.matrixWorld).clone())
  }
 }
 const gap=w[0].dot(axis)-w[1].dot(axis)
 const mid=.5*(w[0].dot(axis)+w[1].dot(axis))
 const meanY=(w[0].y+w[1].y)*.5-at('head').y
 const fromMid=(pt,j)=>(pt.dot(axis)-mid)*(j===0?1:-1)
 const projected=values.map((group,j)=>group.map(v=>fromMid(v,j)).sort((a,b)=>a-b))
 const sum=p=>projected.reduce((s,x)=>s+x[Math.floor(x.length*p)],0)
 const nearest=values.map((group,j)=>{
  const points=group.filter(p=>fromMid(p,j)<.055*height+Math.max(0,gap*.5))
  return points.length?points:group
 })
 let distance=Infinity,handFace=Infinity
 const head=at('head')
 for(const p of nearest[0])for(const q of nearest[1])distance=Math.min(distance,p.distanceToSquared(q))
 for(const side of values)for(const p of side)handFace=Math.min(handFace,p.distanceToSquared(head))
 assert.ok(Number.isFinite(distance)&&Number.isFinite(handFace))
 return {gap,distance:Math.sqrt(distance),outside:sum(0),edge:sum(.025),inside:sum(.25),meanY,forearms:dist('LowerArm'),face:Math.sqrt(handFace),wrists:dist('Hand')}
}
const data=[]
for(const [id,intent] of skyTakes.entries()){
 if(!isSkyBeat(intent.plan))continue
 const built=makeRoutine(intent),{air}=built.idle.routine[0],seg=air.segments[0]
 const {clip,fit,restore}=await bindVerified(vrm,unpack,bakeVrma(built),intent,fitOn,profile)
 const mixer=new AnimationMixer(vrm.scene),action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.clampWhenFinished=action.paused=true
 const measurements=[]
 try{
  for(const u of clapMarks(intent.plan,air.claps)){
   action.time=Math.round((seg.start+seg.duration*u)*60)/60
   mixer.update(0);vrm.update(0);vrm.scene.updateMatrixWorld(true)
   measurements.push(sample())
  }
 }finally{
  mixer.stopAllAction();mixer.uncacheRoot(vrm.scene);restore()
 }
 console.log(id+1,...Object.values(measurements[0]).map(v=>Math.round(v*1000)))
 data.push({id:id+1,intent,adjusted:!!fit,measurements})
}
writeFileSync('artifacts/air/sky-hands-'+tag+'.json',JSON.stringify({height,counts,rest,proxy,data},null,2)+'\n')

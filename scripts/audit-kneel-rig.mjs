// Local regression for the kneel inside a routine. Use only self-provided
// rigs. Keep measurements and settings, never a vertex or a bone name.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {AnimationMixer,Box3,LoopOnce,Vector3} from 'three'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {flipProfile} from '../service/flip-fit.mjs'
import {localRig} from './local-rig.mjs'
import {bindVerified} from './rig-clip.mjs'
import {jetOptions} from './jet-gallery.mjs'
const tag=process.argv[2]
assert.match(tag??'',/^[0-9a-z_-]+$/i)
const {vrm,unpack}=await localRig()
const height=new Box3().setFromObject(vrm.scene).max.y
const profile=flipProfile(vrm,height)
const bone=name=>vrm.humanoid.getRawBoneNode(name)
const groups=new Map([[bone('head'),1]])
for(const side of ['left','right']){
 for(const name of ['UpperArm','LowerArm','Hand'])groups.set(bone(side+name),2)
 bone(side+'Hand')?.traverse(b=>groups.set(b,2))
}
const meshes=[]
const counts=[0,0,0]
vrm.scene.traverseVisible(m=>{
 if(!m.isSkinnedMesh)return
 const joints=m.geometry.attributes.skinIndex,weights=m.geometry.attributes.skinWeight
 const kind=[]
 for(let i=0;i<weights.count;i++){
  let k=0
  for(let j=0;j<4;j++)if(weights.getComponent(i,j)>.45)
   k=groups.get(m.skeleton.bones[joints.getComponent(i,j)])??k
  kind.push(k)
  counts[k]++
 }
 meshes.push({m,kind})
})
assert.ok(counts[1]>0&&counts[2]>0)
const hz=120
const point=new Vector3()
function sample(clip,part){
 const mixer=new AnimationMixer(vrm.scene)
 const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.paused=true
 action.clampWhenFinished=true
 const lowest=[Infinity,Infinity,Infinity],hits=[0,0,0]
 const from=Math.round(hz*part.start),to=Math.round(hz*(part.start+part.length))
 try{
  for(let i=from;i<=to;i++){
   action.time=i/hz
   mixer.update(0)
   vrm.update(0)
   vrm.scene.updateMatrixWorld(true)
   const bottom=[Infinity,Infinity,Infinity]
   for(const {m,kind} of meshes){
    m.skeleton.update()
    for(let j=0;j<kind.length;j++){
     m.getVertexPosition(j,point)
     const y=point.applyMatrix4(m.matrixWorld).y
     if(y<bottom[kind[j]])bottom[kind[j]]=y
    }
   }
   for(let k=0;k<3;k++){
    if(bottom[k]<0)hits[k]++
    lowest[k]=Math.min(lowest[k],bottom[k])
   }
  }
 }finally{
  mixer.stopAllAction()
  mixer.uncacheRoot(vrm.scene)
 }
 assert.ok(lowest.every(Number.isFinite))
 return {frames:to-from+1,lowest,hits}
}
const cases=process.argv.includes('--music')?[
 {plan:'violin-dogeza',role1:'snap'}
]:[
 {plan:'knock-glide-dogeza',size2:'soft'},
 {plan:'glide-dogeza',spin1:'right1',rate2:'fast'},
 {plan:'collapse-dogeza-collapse'},
 {plan:'dogeza-dogeza',size1:'soft',rate2:'slow'}
]
const data=[]
const grid=process.argv.includes('--grid')
if(grid)cases.push(...jetOptions({motion:'routine',plan:'dogeza'}))
for(const row of cases){
 const intent={motion:'routine',...row},routine=makeRoutine(intent)
 const bytes=bakeVrma(routine)
 const {clip,fit,restore,step}=await bindVerified(vrm,unpack,bytes,intent,true,profile)
 const changed=fit?.parts?.has('kneel')??false
 const parts=routine.idle.routine.filter(s=>s.row[0]==='dogeza')
 const fixed=parts.map(s=>sample(clip,s))
 restore()
 const original=changed?parts.map(s=>sample(clip,s)):fixed
 for(const [i,after] of fixed.entries()){
  const before=original[i]
  const pass=after.lowest[1]>.001&&after.lowest[2]>.001
  console.log(pass?'OK':'REVIEW',tag,intent.plan,i+1,changed,after.lowest.map(y=>Math.round(y*1e4)/10).join('/'))
  data.push({intent,changed,i,pass,step,before,after})
 }
}
writeFileSync('artifacts/air/kneel-'+tag+'.json',JSON.stringify({hz,counts,data},null,2)+'\n')
console.log(tag,counts,data.length,data.reduce((n,d)=>n+d.after.frames,0),data.filter(d=>d.pass).length)
assert.ok(data.every(d=>d.pass))

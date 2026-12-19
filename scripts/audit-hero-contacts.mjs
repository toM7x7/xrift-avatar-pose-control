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
import {jetOptions} from './jet-gallery.mjs'
import {heroTakes} from './hero-gallery.mjs'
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
const bot=()=>{
 const bottom=counts.map(()=>Infinity),point=new Vector3()
 for(const {m,kind} of meshes){
  m.skeleton.update()
  for(let j=0;j<kind.length;j++){
   m.getVertexPosition(j,point)
   const y=point.applyMatrix4(m.matrixWorld).y
   if(y<bottom[kind[j]])bottom[kind[j]]=y
  }
 }
 return bottom
}
const hz=process.argv.includes('--sweep')?120:0
const grid=process.argv.includes('--grid'),raw=process.argv.includes('--raw')
const strict=process.argv.includes('--human')
const cases=grid?['hero','kneel'].flatMap(plan=>[...jetOptions({motion:'routine',plan})]):heroTakes
const data=[]
for(const [j,intent] of cases.entries()){
 const routine=makeRoutine(intent),h=routine.idle.routine[0].hero
 const end=h.end,side=h.hand,index=Number(side==='left')
 const front=sides[1-index]
 const moving=[2+index,6+index,8+index,9-index]
 const watched=[side+'Hand',side+'LowerLeg',side+'Foot',front+'Foot']
 const bytes=bakeVrma(routine)
 const {clip,fit,step,restore}=await bindVerified(vrm,unpack,bytes,intent,!raw,profile)
 const mixer=new AnimationMixer(vrm.scene)
 const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.paused=true
 action.clampWhenFinished=true
 const lowest=moving.map(()=>Infinity),drift=moving.map(()=>0)
 const contact=moving.map(()=>[Infinity,-Infinity])
 const times=hz?Array.from({length:Math.round(hz*clip.duration)+1},(_,i)=>i/hz):
  [.37,.48,.64,.791,h.stand-.083].map(t=>Math.round((end+t*h.rate)*60)/60)
 const ref=[]
 try{
  for(const t of times){
   action.time=Math.min(clip.duration,t)
   mixer.update(0)
   vrm.update(0)
   vrm.scene.updateMatrixWorld(true)
   const d=(t-end)/h.rate
   const floor=bot()
   for(const [n,k] of moving.entries()){
    if(!counts[k])continue
    lowest[n]=Math.min(lowest[n],floor[k])
    if(d<.35||d>h.stand-.05||n===0&&(h.offer||d>.82&&(h.burst||h.comedy)))continue
    const p=at(watched[n])
    ref[n]??=p
    drift[n]=Math.max(drift[n],p.distanceTo(ref[n]))
    contact[n][0]=Math.min(contact[n][0],floor[k])
    contact[n][1]=Math.max(contact[n][1],floor[k])
   }
  }
 }finally{
  mixer.stopAllAction()
  mixer.uncacheRoot(vrm.scene)
  restore()
 }
 const adjusted=Boolean(fit?.parts?.has('hero'))
 const pass=adjusted&&moving.every((k,i)=>{
  if(i===0&&h.offer)return true
  return counts[k]>0&&Math.abs(contact[i][0])<.004&&Math.abs(contact[i][1])<.004&&
   drift[i]<.002&&lowest[i]>(i>=2?-.006:-.003)
 })
 data.push({intent,adjusted,lowest,drift,contact,step,sampled:times.length,pass})
 if(strict&&!pass)console.log('Review',j+1,adjusted,JSON.stringify({contact,drift,lowest}))
}
writeFileSync('artifacts/air/hero-contacts-'+tag+'.json',JSON.stringify({height,counts,hz,data},null,2)+'\n')
console.log(tag,'adjusted',data.filter(r=>r.adjusted).length,'of',data.length,'samples',
 data.reduce((n,d)=>n+d.sampled,0),'peak',Math.max(...data.map(d=>60*d.step)))
for(const [k,part] of ['fist','knee','rear','front'].entries()){
 const ready=data.filter(r=>Number.isFinite(r.contact[k][0]))
 if(!ready.length){console.log(part,'unmeasured');continue}
 const mm=n=>+(n*1000).toFixed(3)
 console.log(part,ready.length,'min',mm(Math.min(...ready.map(r=>r.lowest[k]))),'held',
  mm(Math.min(...ready.map(r=>r.contact[k][0]))),mm(Math.max(...ready.map(r=>r.contact[k][1]))),
  'drift',mm(Math.max(...ready.map(r=>r.drift[k]))))
}
if(strict)assert.ok(data.every(d=>d.pass))

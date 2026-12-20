// Measure surface clearance in the saved and rebound clip. No mesh, pose or
// bone data leave the local machine. A missing contact is not a zero gap.
import assert from 'node:assert/strict'
import {heightProbe} from '../service/skin-height.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {AnimationMixer,Box3,LoopOnce,Quaternion,Vector3} from 'three'
import {perform} from '../src/authoring/perform.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {flipProfile} from '../service/flip-fit.mjs'
import {localRig} from './local-rig.mjs'
import {bindVerified} from './rig-clip.mjs'
import {invertTakes} from './invert-gallery.mjs'
import {invertScenes} from './invert-scenes.mjs'
import {gravityTakes} from './gravity-gallery.mjs'
import {flightTakes} from './invert-flight.mjs'
const tag=process.argv[2]
assert.match(tag??'',/^[0-9a-z_-]+$/i)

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
 const sets=counts.map(()=>[])
 kind.forEach((k,i)=>sets[k].push(i))
 meshes.push({m,kind,measure:heightProbe(m,sets)})
})
const at=b=>bone(b).getWorldPosition(new Vector3())
const direct=()=>{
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



const selected=counts.map((_,i)=>i)
let elapsed=0,baseline=0,checks=0,maxError=0
const bot=verify=>{
 const start=performance.now()
 const low=counts.map(()=>Infinity)
 for(const {measure} of meshes)measure(low,selected)
 if(verify){
  const next=performance.now()
  const slow=direct()
  for(const [i,y] of low.entries()){
   if(y===slow[i])continue
   assert.ok(Math.abs(y-slow[i])<1e-9,'surface measurement changed')
   maxError=Math.max(maxError,Math.abs(y-slow[i]))
  }
  elapsed+=next-start
  baseline+=performance.now()-next
  checks++
 }
 return low
}
const hz=+(process.env.HZ||120)
assert.ok([60,120,240].includes(hz))
const solo=process.argv[3]
assert.ok(['gravity','invert','invert-scenes','invert-flight'].includes(solo))
const mode=process.argv[4]
assert.ok(['hands','float','raw'].includes(mode))
function closure(clip){
  let seamMm=0,seamDeg=0
  for(const t of clip.tracks){
   const a=t.values
   if(t.name.endsWith('.quaternion')){
    const read=i=>new Quaternion().fromArray(a,i).normalize()
    seamDeg=Math.max(seamDeg,read(0).angleTo(read(a.length-4))*180/Math.PI)
   }
   if(t.name.endsWith('.position')){
    seamMm=Math.max(seamMm,1000*new Vector3().fromArray(a).distanceTo(new Vector3().fromArray(a,a.length-3)))
   }
  }
  return {seamMm,seamDeg}
}

const rows=solo==='invert-flight'?flightTakes:solo==='invert-scenes'?invertScenes:solo==='gravity'?gravityTakes:invertTakes,results=[]
const folder='artifacts/air/'+tag
mkdirSync(folder,{recursive:true})
for(const [k,intent] of rows.entries()){
 // Use the same chosen performance as the browser, including the
 // generated lead-in or reaction outside the inversion.
 const {clip:routine,failed}=perform(intent)
 assert.ok(routine&&!failed,'unverified performance')
 const part=routine.idle.routine.find(s=>s.invert||s.gravity),g=part.gravity,h=part.invert??g.press.invert
 const bytes=bakeVrma(routine)
 const now=performance.now()
 const {clip,fit,step,restore}=await bindVerified(vrm,unpack,bytes,intent,mode!=='raw',profile)
 const bindMs=performance.now()-now
 const id=String(k+1).padStart(2,'0')
 if(mode!=='raw'){
  assert.ok(fit?.parts.has(mode==='hands'?'invert':'invertedFloat'))
  writeFileSync(folder+'/'+id+'.vrma',fit.bytes)
 }
 const mixer=new AnimationMixer(vrm.scene)
 const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.paused=true;action.clampWhenFinished=true
 const ref=[],strike=[]
 let prior
 const metrics={...closure(clip),arrivalMm:0,stepDeg:step,peak:0,wristMm:0,highHand:-Infinity,lowHand:Infinity,lowFoot:Infinity,highFoot:-Infinity,head:Infinity,low:Infinity,free:Infinity}
 const start=Math.round(part.start*hz),end=Math.round((part.start+part.length+(g?.save??0))*hz)
 const frames=Math.round(clip.duration*hz)+1
 try{
  for(let i=0;i<frames;i++){
   const t=(i-start)/hz
   action.time=Math.min(clip.duration,i/hz)
   mixer.update(0);vrm.update(0);vrm.scene.updateMatrixWorld(true)
   const floor=bot(process.argv.includes('--compare')||i%127===0||i===frames-1).map(y=>y*1000)
   const s=g?Math.min(1,t/h.up):Math.min(1,t/h.up,(end-i)/(hz*h.up))
   const held=i>=start&&i<=end&&s>=.43-1e-6&&(g?t<=g.take+1e-6:
    t<=h.up+1e-6||t>=h.up+h.stay-1e-6||h.role!=='float')
   if(held){
    const wrists=sides.map(side=>at(side+'Hand'))
    if(!ref.length)ref.push(...wrists)
    metrics.wristMm=Math.max(metrics.wristMm,...wrists.map((p,j)=>1000*p.distanceTo(ref[j])))
    metrics.lowHand=Math.min(metrics.lowHand,floor[2],floor[3])
    metrics.highHand=Math.max(metrics.highHand,floor[2],floor[3])
   }
   if(i>=start&&i<=end&&(s<=.62||g&&t>=g.take+g.duration-1e-6)){
    metrics.lowFoot=Math.min(metrics.lowFoot,...floor.slice(8))
    metrics.highFoot=Math.max(metrics.highFoot,...floor.slice(8))
   }
   if(g&&i<=end&&t>=g.take+g.duration-1e-6&&mode==='hands'){
    const feet=sides.map(side=>at(side+'Foot').setY(0))
    if(!strike.length)strike.push(...feet)
    metrics.arrivalMm=Math.max(metrics.arrivalMm,...feet.map((p,j)=>1000*p.distanceTo(strike[j])))
   }
   const low=Math.min(...floor)
   if(g&&t>=g.take+.04*g.duration&&t<g.take+.94*g.duration||
     h.role==='float'&&t>=h.up+.6&&t<=h.up+h.stay-.6)metrics.free=Math.min(metrics.free,low)
   metrics.head=Math.min(metrics.head,floor[1])
   metrics.low=Math.min(metrics.low,low)
   const p=at('hips'),v=prior?p.clone().sub(prior.p).multiplyScalar(hz):null
   if(prior?.v)metrics.peak=Math.max(metrics.peak,v.distanceTo(prior.v))
   prior={v,p}
  }
 }finally{
  mixer.stopAllAction()
  mixer.uncacheRoot(vrm.scene)
  restore()
 }
 const issues=[]
 const check=(ok,msg)=>{if(!ok)issues.push(msg)}
 if(mode!=='raw'){
  check(metrics.seamMm<.01&&metrics.seamDeg<.01,'loop')
  check(metrics.low>=-.1,'floor')
  check(metrics.head>=(mode==='hands'?80:6),'head')
  if(mode==='hands'){
   check(metrics.wristMm<2,'slip')
   if(g)check(metrics.arrivalMm<2,'landing slip')
   check(metrics.lowHand>=-.1&&metrics.highHand<4,'palms')
   check(metrics.lowFoot>=-.1&&metrics.highFoot<5,'soles')
  }
  if(g||h.role==='float')check(Number.isFinite(metrics.free)&&metrics.free>5,'flight')
 }
 results.push({intent,id,hz,bindMs,frames,issues,...metrics})
 console.log(id,Math.round(bindMs),issues.length?JSON.stringify(results.at(-1)):'ok')
 writeFileSync(folder+'/surface.json',JSON.stringify(results,null,2)+'\n')
}
console.log(JSON.stringify({checks,maxError,elapsed,baseline}))
assert.ok(results.every(r=>!r.issues.length))

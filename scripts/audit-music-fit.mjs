// Measure the retargeted clip after checking every rotation survives
// export and reload. Bird's-eye distances refer to the virtual string,
// not a mesh included in a VRMA or a test with a real accessory.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {AnimationMixer,LoopOnce,Quaternion,Vector3} from 'three'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {musicStand} from '../service/music-fit.mjs'
import {localRig} from './local-rig.mjs'
import {bindVerified} from './rig-clip.mjs'
import {musicTakes} from './music-gallery.mjs'
const tag=process.argv[2]
assert.match(tag??'',/^[0-9a-z_-]+$/i)
const {vrm,unpack}=await localRig()
const stand=musicStand(vrm)
const bone=n=>vrm.humanoid.getNormalizedBoneNode(n)
const rot=n=>bone(n).getWorldQuaternion(new Quaternion())
const rows=[]
const round=x=>Math.round(x*1e6)/1e3
async function inspect(intent,fitOn){
 const c=makeRoutine(intent)
 const part=c.idle.routine[0]
 const {role,music:{meter,step}}=part
 const {clip,restore,fit,step:angular}=await bindVerified(vrm,unpack,bakeVrma(c),intent,fitOn)
 const mixer=new AnimationMixer(vrm.scene),action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.paused=true
 action.clampWhenFinished=true
 const across=[],tip=[],support=[],stray=[],wrist=[],contacts=[]
 try{
  if(!stand)return {applied:!!fit,frames:0,deg:angular*60}
  const n=meter*part.beats
  const first=Math.round(2.5*step*60)
  const last=Math.floor((n+(role==='snap'?-1.22:0))*step*60+.001)
  for(let i=0;i<=last;i++){
   action.time=(i+first)/60
   mixer.update(0)
   const {grip,line,left,right,bridge,torso}=stand.at()
   const dist=p=>round(p.sub(bridge).cross(line).length())
   support.push(dist(left))
   wrist.push(rot('rightLowerArm').angleTo(rot('rightHand'))*180/Math.PI)
   const dx=grip.clone().sub(bridge)
   if(role==='pluck'){
    const gap=dist(right)
    tip.push(gap)
    if(i%Math.round(step*60)===0)contacts.push(gap)
   }else{
    stray.push(round(Math.abs(dx.dot(line))))
    across.push(round(dx.length()))
   }
  }
  const range=a=>a.length?Math.max(...a)-Math.min(...a):0
  return {applied:!!fit,frames:support.length,deg:angular*60,
   wrist:Math.max(0,...wrist),left:Math.max(0,...support),drift:Math.max(0,...stray),
   pluck:Math.max(0,...contacts),travel:range(across),flick:range(tip)}
 }finally{mixer.stopAllAction();mixer.uncacheRoot(vrm.scene);restore()}
}
for(const intent of musicTakes.filter(t=>t.plan==='violin')){
 const before=await inspect(intent,false)
 const after=await inspect(intent,true)
 rows.push({intent,before,after})
}
writeFileSync('artifacts/air/'+tag+'.json',JSON.stringify(rows))
if(!stand){
 const missing=['neck','chest','rightIndexDistal','leftIndexDistal'].filter(n=>!bone(n))
 console.log('No virtual strings on this skeleton',missing,'no distances measured')
 assert.ok(rows.every(r=>!r.after.applied))
}else for(const role of ['smooth','quick','pluck','snap']){
 const g=rows.filter(r=>(r.intent.role1??'smooth')===role)
 const peak=(key,k)=>Math.round(Math.max(...g.map(r=>r[key][k]))*100)/100
 console.log(role,g.filter(r=>r.after.applied).length,g.length,
  ['before','after'].map(k=>['left','drift','pluck','travel','flick','deg','wrist'].map(m=>peak(k,m)).join(' ')).join(' -> '))
}

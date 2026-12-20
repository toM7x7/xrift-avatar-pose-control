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
import {musicTakes} from './music-gallery.mjs'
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
 for(let j=0;j<obj.kind.length;j++)if([2,3].includes(obj.kind[j]))obj.data.push([j,obj.kind[j]])
}

// Use the projection of the two eye joints. A near miss in this
// orthographic proxy cannot rule out occlusion in a perspective camera.
const eyes=['leftEye','rightEye'].filter(id=>bone(id))
const sign=Math.sign(at('leftUpperArm').x-at('rightUpperArm').x)
const ranges=xs=>[Math.min(...xs),Math.max(...xs)]
const time=Number(process.argv.slice(3).find(x=>!x.startsWith('--'))??10)
assert.ok(Number.isInteger(time)&&time>0)
const all=process.argv.includes('--all')
const numbers=all?musicTakes.map((_,i)=>i):[0,2,6,12,18,20,24,29]
const data=[]
for(const i of numbers){
 const intent=musicTakes[i],c=makeRoutine(intent)
 const stage=c.idle.routine[0],{meter,step}=stage.music
 const {clip,restore}=await bindVerified(vrm,unpack,bakeVrma(c),intent,process.argv.includes('--fit'),profile)
 const mixer=new AnimationMixer(vrm.scene),action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.paused=true
 action.clampWhenFinished=true
 const samples=[]
 try{
  for(let f=0;f<=time*(meter*stage.beats+5);f++){
   const b=f/time-2.5
   action.time=(b+2.5)*step
   mixer.update(0);vrm.update(0);vrm.scene.updateMatrixWorld(true)
   const gaze=eyes.map(at)
   const chest=at(bone('upperChest')?'upperChest':'chest')
   const rhand=at('rightHand'),lhand=at('leftHand'),right=at('rightUpperArm')
   const tip=bone('rightIndexDistal')&&at('rightIndexDistal')
   // Also check two lower-face proxies, 55 mm below the eye joints on
   // this human at its original scale. They are not lip landmarks.
   const mark=gaze.length?gaze.concat(gaze.map(p=>p.clone().add(new Vector3(0,-.055,0)))):[at('head')]
   const gap=[Infinity,Infinity],armOffset=sign*(chest.x-rhand.x)
   const skin=[[Infinity,-Infinity],[Infinity,-Infinity]]
   for(const {m,data} of meshes){
    m.skeleton.update()
    for(const [j,kind] of data){
     m.getVertexPosition(j,point).applyMatrix4(m.matrixWorld)
     const k=kind-2
     skin[k][0]=Math.min(skin[k][0],point.x)
     skin[k][1]=Math.max(skin[k][1],point.x)
     for(const p of mark){
      if((point.z-p.z)*sign<0)continue
      const d2=(point.x-p.x)**2+(point.y-p.y)**2
      if(d2<gap[k])gap[k]=d2
     }
    }
   }
   const clearance=skin.every(s=>Number.isFinite(s[0]))?Math.max(skin[0][0]-skin[1][1],skin[1][0]-skin[0][1]):null
   samples.push({b,x:armOffset,y:rhand.y-chest.y,l:lhand.y-chest.y,width:sign*(chest.x-right.x),
    chest:chest.y,spacing:lhand.distanceTo(rhand),tip:tip?.y-chest.y,clearance,
    gap:gap.map(x=>Number.isFinite(x)?Math.sqrt(x):null)})
  }
 }finally{mixer.stopAllAction();mixer.uncacheRoot(vrm.scene);restore()}
 const active=samples.filter(({b})=>b>=0&&b<=meter*stage.beats)
 const read=key=>ranges(active.map(r=>r[key]).filter(Number.isFinite))
 const min=k=>Math.min(...samples.map(r=>r.gap[k]).filter(Number.isFinite))
 const row={take:i+1,intent,n:samples.length,between:read('spacing')[0],l:read('l'),x:read('x'),y:read('y'),
  out:Math.max(...active.map(r=>r.x-r.width)),width:read('width'),clear:read('clearance')[0],chest:read('chest'),
  r:min(0),left:min(1)}
 data.push(row)
 const fmt=v=>Number.isFinite(v)?Math.round(v*1000):'-'
 console.log(i+1,...['r','left','between','out','clear'].map(k=>fmt(row[k])),row.y.map(fmt),row.l.map(fmt))
}
console.log('eyes',eyes.length,'vertices',counts.slice(2,4))
writeFileSync('artifacts/air/'+tag+'.json',JSON.stringify({eyes:eyes.length,counts:counts.slice(2,4),data},null,2)+'\n')

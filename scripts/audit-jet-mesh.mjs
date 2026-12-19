// Sample the actual local skinned vertices across a roll, not just the
// estimated head and wrists. Never export a mesh, texture or bone name.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {AnimationMixer,Vector3,Box3,LoopOnce} from 'three'
import {flipProfile} from '../service/flip-fit.mjs'
import {bindVerified} from './rig-clip.mjs'
import {localRig} from './local-rig.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {jetOptions,jetTakes} from './jet-gallery.mjs'

const tag=process.argv[2]
assert.match(tag??'',/^[0-9a-z_-]+$/i)
const {vrm,unpack}=await localRig()
const height=new Box3().setFromObject(vrm.scene).max.y
const profile=flipProfile(vrm,height)
const meshes=[]
vrm.scene.traverseVisible(o=>{if(o.isSkinnedMesh)meshes.push(o)})
const vertices=meshes.reduce((n,m)=>n+m.geometry.attributes.position.count,0)
assert.ok(vertices>0)
const point=new Vector3()
function bottom(){
 let min=Infinity
 for(const m of meshes){
  const n=m.geometry.attributes.position.count
  m.skeleton.update()
  for(let i=0;i<n;i++){
   m.getVertexPosition(i,point)
   min=Math.min(min,point.applyMatrix4(m.matrixWorld).y)
  }
 }
 return min
}

const grid=process.argv.includes('--grid')
const samples=grid?[...jetOptions({motion:'routine',plan:'glide'})]:jetTakes
const hz=grid?120:60
const data=[]
for(const intent of samples.filter(t=>t.plan==='glide'&&t.spin1)){
 const routine=makeRoutine(intent)
 const step=routine.idle.routine[0],seg=step.air.segments[0]
 const bytes=bakeVrma(routine)
 const {clip,fit,restore}=await bindVerified(vrm,unpack,bytes,intent,true,profile)
 const from=Math.ceil(hz*(step.start+seg.start+.31*seg.duration))
 const to=Math.floor(hz*(step.start+seg.start+.66*seg.duration))
 const sample=()=>{
  const mixer=new AnimationMixer(vrm.scene)
  const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
  action.paused=true
  const values=[]
  try{
   for(let k=from;k<=to;k++){
    action.time=k/hz
    mixer.update(0)
    vrm.update(0)
    vrm.scene.updateMatrixWorld(true)
    values.push(bottom())
   }
  }finally{
   mixer.stopAllAction()
   mixer.uncacheRoot(vrm.scene)
  }
  const low=Math.min(...values)
  return {low,frame:from+values.indexOf(low),crossings:values.filter(v=>v<0).length}
 }
 const fixed=sample()
 restore()
 const original=fit?sample():fixed
 data.push({intent,from,to,original,fixed,changed:!!fit})
 if(!grid||fixed.low<.005)console.log(tag,intent.hand1??'right',intent.spin1,from,to,original.low,fixed.low,original.crossings,fixed.crossings)
}
writeFileSync('artifacts/air/jet-mesh-'+tag+'.json',JSON.stringify({vertices,height,hz,data},null,2)+'\n')
console.log('vertices',vertices,'frames per version',data.reduce((n,r)=>n+r.to-r.from+1,0))
assert.equal(data.length,grid?72:4)
console.log('range',...['original','fixed'].flatMap(key=>[Math.min(...data.map(r=>r[key].low)),data.reduce((n,r)=>n+r[key].crossings,0)]))
assert.ok(data.every(r=>r.fixed.low>.005))

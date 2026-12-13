// Compare exported teacher and learned VRMA on the same reference hierarchy.
// This measures saved animation fidelity, not two independent VRMA round trips.
import {readFileSync,writeFileSync} from 'node:fs'
import {AnimationMixer,LoopOnce,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import accepted from './master-acceptance.json' with {type:'json'}
import {createHash} from 'node:crypto'
const result={}
const points=['hips','head','leftHand','rightHand','leftFoot','rightFoot','leftLowerArm','rightLowerArm','leftLowerLeg','rightLowerLeg']
async function load(folder,id){
 const bytes=readFileSync('artifacts/item-motions/'+folder+'/'+id+'.vrma')
 if(folder==='teachers'&&createHash('sha256').update(bytes).digest('hex')!==accepted[id])throw Error('Teacher changed: '+id)
 const {scene,animations:[clip]}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
 const mixer=new AnimationMixer(scene)
 mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 const nodes=points.map(name=>scene.getObjectByName(name))
 return {duration:clip.duration,at(t){
  mixer.setTime(t)
  scene.updateMatrixWorld(true)
  return nodes.map(o=>o.getWorldPosition(new Vector3()))
 }}
}
for(const id of Object.keys(accepted)){
 const a=await load('teachers',id),b=await load('learned',id)
 if(a.duration!==b.duration)throw Error('Length mismatch: '+id)
 const distances=[],frames=Math.round(a.duration*60)
 let worst={mm:0}
 for(let i=0;i<frames;i++){
  const t=(i+.5)/60,A=a.at(t),B=b.at(t)
  for(const [j,p] of A.entries()){
   const mm=p.distanceTo(B[j])*1000
   if(!Number.isFinite(mm))throw Error('Nonfinite: '+id)
   if(mm>worst.mm)worst={mm,t,bone:points[j]}
   distances.push(mm)
  }
 }
 distances.sort((a,b)=>a-b)
 result[id]={frames,mean:distances.reduce((x,y)=>x+y,0)/distances.length,p95:distances[Math.floor(.95*distances.length)],worst}
 console.log(id,frames,'p95',result[id].p95.toFixed(3),'max',worst.mm.toFixed(3),worst.bone)
 if(worst.mm>.5)process.exitCode=1
}
writeFileSync('artifacts/item-motions/learned/fidelity.json',JSON.stringify(result,null,2)+'\n')

// node scripts/review-gesture-trajectories.mjs
// A synthetic motion check. Text recognition and visual review on actual VRMs are separate.
import {spawnSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {AnimationMixer,Scene,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {applyAuthoredPose} from '../src/authoring/solve.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {evaluateTimeline} from '../src/authoring/quality.mjs'

const styles=['groove','wave','robot','circle']
const cases={
 nominal:{sway:68,dip:68,bpm:110},
 small:{sway:24,dip:17,bpm:75},
 maximum:{sway:100,dip:100,bpm:150},
 lateral:{sway:100,dip:0,bpm:113},
 vertical:{sway:0,dip:100,bpm:147},
 leftHeld:{sway:36,dip:80,bpm:93,leftArm:'up',turn:-1},
 rightHeld:{sway:95,dip:22,bpm:134,rightArm:'front',turn:1},
 bothHeld:{sway:100,dip:100,bpm:150,leftArm:'open',rightArm:'down'}
}
const inputs=Object.entries(cases).flatMap(([name,params])=>styles.map(style=>({
 id:name+'-'+style,intent:{motion:'compose',style,...params}
})))
const dir=fileURLToPath(new URL('../artifacts/gesture-trajectories/',import.meta.url))
mkdirSync(dir,{recursive:true})
const spec=join(dir,'intents.json')
writeFileSync(spec,JSON.stringify(inputs,null,2)+'\n')
// Reuse the full existing review, including three body scales at 60 Hz, hand
// distances, baking and six retargeted bodies in the three-vrm read-back.
const gallery=fileURLToPath(new URL('review-gallery.mjs',import.meta.url))
const run=spawnSync(process.execPath,[gallery,spec,dir],{encoding:'utf8'})
if(run.error)throw run.error
if(run.signal||![0,1].includes(run.status)||run.stderr)throw Error(run.stderr||run.signal||'Gallery failed')
const {results}=JSON.parse(readFileSync(join(dir,'gallery.json'),'utf8'))
if(results.length!==inputs.length||results.some((r,i)=>r.id!==inputs[i].id))throw Error('Incomplete gallery')

const fps=240
function inspectFastMotion(intent){
 const clip=makeMotion(intent)
 const scene=new Scene(),fixture=createDetailedPoseFixture()
 try{
  scene.add(fixture.mesh)
  scene.updateMatrixWorld(true)
  const rig=prepareRig(inspectHumanoidRigs(scene)[0]),info=authoringRig(rig),state={}
  // Cross the loop boundary. A short jerk can be averaged away at bake rate.
  const {verdicts,maxSpeed,maxSpeedStep,maxSlide,score}=evaluateTimeline(rig,clip,{
   fps,total:clip.idle.duration+2/fps,hostPose:()=>fixture.idle(0),
   solve(t){
    const frame=sampleIdle(clip,info,t)
    return {frame,result:applyAuthoredPose(rig,frame,{headMode:'body',state})}
   }
  })
  return {score,maxSpeed,maxSpeedStep,maxSlide,verdicts}
 }finally{fixture.dispose()}
}

// Sample the baked model rather than the requested end-effector targets.
// Transform into upper-chest space and subtract each hand's own mean to
// exclude both a change of stance and a constant offset between styles.
const phases=128
async function wristPaths(file){
 const bytes=readFileSync(join(dir,file))
 const glb=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
 const {scene,animations:[anim]}=await new GLTFLoader().parseAsync(glb,'')
 const mixer=new AnimationMixer(scene)
 mixer.clipAction(anim).play()
 const chest=scene.getObjectByName('upperChest')
 const hands=['leftHand','rightHand'].map(name=>scene.getObjectByName(name))
 const paths=hands.map(()=>[])
 for(let i=0;i<phases;i++){
  mixer.setTime(anim.duration*i/phases)
  hands.forEach((hand,j)=>paths[j].push(chest.worldToLocal(hand.getWorldPosition(new Vector3()))))
 }
 mixer.stopAllAction()
 for(const path of paths){
  const mean=path.reduce((sum,p)=>sum.add(p),new Vector3()).divideScalar(phases)
  for(const p of path)p.sub(mean).multiplyScalar(1000)
 }
 return paths
}
function rms(a,b){
 const mm=Math.sqrt(a.reduce((sum,p,i)=>sum+p.distanceToSquared(b[i]),0)/phases)
 if(!Number.isFinite(mm))throw Error('Non-finite wrist path')
 return mm
}

const paths=new Map(),trials=[]
for(const row of results){
 const {id,status,check,bodies,handDistances}=row
 if(row.error){trials.push({id,status,error:row.error});continue}
 const fast=inspectFastMotion(row.intent)
 const alerts=Object.entries({...bodies,standard240:fast}).flatMap(([body,b])=>
  b.verdicts.filter(v=>['warn','fail'].includes(v.status)).map(v=>({body,...v})))
 const severity=[status,...alerts.map(a=>a.status)]
 paths.set(id,await wristPaths(row.file))
 trials.push({
  id,status:severity.includes('fail')?'fail':severity.includes('warn')?'warn':'pass',
  alerts,fast,readBackMm:check.worstMm,
  maxSlideMm:Math.max(fast.maxSlide,...Object.values(bodies).map(b=>b.maxSlide)),
  maxSeamMm:Math.max(...Object.values(check.shapes).map(s=>s.seamMm)),
  maxDriftMm:Math.max(...Object.values(check.shapes).map(s=>s.driftMm)),
  minPalmDistanceMm:handDistances.spatial.palms.mm
 })
}
const comparisons=[]
for(const name of Object.keys(cases))for(const [i,a] of styles.entries())for(const b of styles.slice(i+1)){
 const x=paths.get(name+'-'+a),y=paths.get(name+'-'+b)
 if(!x||!y)continue
 const leftMm=rms(x[0],y[0]),rightMm=rms(x[1],y[1])
 const rmsMm=Math.sqrt((leftMm**2+rightMm**2)/2)
 comparisons.push({name,a,b,leftMm,rightMm,rmsMm})
}
// Only test for duplicate paths with both arms free. Held wrists may match.
const nominal=comparisons.filter(r=>r.name==='nominal')
const distinct=nominal.length===6&&nominal.every(r=>r.rmsMm>1)
const counts=Object.fromEntries(['pass','warn','fail'].map(k=>[k,trials.filter(t=>t.status===k).length]))
const valid=trials.filter(t=>t.fast)
const summary={counts,distinct}
if(valid.length){
 const peak=valid.reduce((a,b)=>a.fast.maxSpeed.value>b.fast.maxSpeed.value?a:b)
 summary.peak240Hz={id:peak.id,...peak.fast.maxSpeed}
 for(const key of ['readBackMm','maxSlideMm','maxSeamMm','maxDriftMm'])summary[key]=Math.max(...valid.map(t=>t[key]))
 summary.minPalmDistanceMm=Math.min(...valid.map(t=>t.minPalmDistanceMm))
}
const report={scope:'synthetic',gallery:'gallery.json',fps,phases,summary,comparisons,trials}
writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(summary))
for(const {a,b,rmsMm} of nominal)console.log(a,b,'centered wrist RMS',rmsMm.toFixed(2),'mm')
for(const row of trials.filter(r=>r.status!=='pass')){
 const metrics=[...new Set(row.alerts?.map(a=>a.metric))]
 console.log(row.status,row.id,row.error||metrics.join(',')||'VRMA read-back or drift')
}
if(run.status||counts.fail||!distinct)process.exitCode=1

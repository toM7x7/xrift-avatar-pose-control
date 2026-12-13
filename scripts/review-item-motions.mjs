// node scripts/review-item-motions.mjs [stretch swing sidebend fold hoist push alternate ride] or routine / teachers / learned
// Synthetic fixtures only. Each selected exercise gets a full 3 x 3 sweep.
import {spawnSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {masters,makeMaster} from '../src/authoring/masters.mjs'
import {dogezaContact} from '../src/authoring/dogeza-contact.mjs'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {applyAuthoredPose} from '../src/authoring/solve.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {evaluateTimeline} from '../src/authoring/quality.mjs'

const motions=['stretch','swing','sidebend','fold','hoist','push','alternate','ride']
const selected=[...new Set(process.argv.slice(2))]
const mix=selected.length===1&&selected[0]==='routine'
const teachers=selected.length===1&&selected[0]==='teachers'
const learned=selected.length===1&&selected[0]==='learned'
if(!mix&&!teachers&&!learned&&selected.some(m=>!motions.includes(m)))throw Error('Choose from '+motions.join(', '))
const inputs=[]
if(learned){
 const {learnedNames}=await import('../src/authoring/dynamic-intent.mjs')
 for(const motion of Object.keys(learnedNames)){
  for(const pace of [undefined,'slow','fast'])inputs.push({id:motion+(pace?'-'+pace:''),intent:{motion,pace}})
 }
}else if(teachers){
 for(const id of Object.keys(masters))inputs.push({id,intent:{motion:'teacher',id}})
}else if(mix){
 for(const [i,plan] of ['wave.dip-bow','dip.wave-scratch','dance.cheer-bow','sway.open-nod','reach.tilt-dip'].entries()){
  for(const [speed,size] of [['fast','strong'],['normal','normal'],['slow','soft']]){
   const intent={motion:'routine',plan,...(i<2&&{hand1:'both'}),...(i===4&&{hand1:'right'})}
   if(speed!=='normal')Object.assign(intent,{rate1:speed,rate2:speed,size1:size,size2:size})
   inputs.push({id:'routine-'+i+'-'+speed,intent})
  }
 }
}else for(const motion of selected.length?selected:motions)
 for(const intensity of [undefined,'soft','strong'])
  for(const pace of [undefined,'slow','fast']){
   const id=[motion,intensity??'normal',pace??'normal'].join('-')
   inputs.push({id,intent:{motion,intensity,pace}})
   if(motion==='alternate')inputs.push({id:id+'-right',intent:{motion,intensity,pace,side:'right'}})
  }
const root=fileURLToPath(new URL('../artifacts/item-motions/',import.meta.url))
const batch=process.env.MOTION_BATCH
if(batch){
 if(!/^[a-z0-9-]+\/part-\d+$/.test(batch)||!(learned||teachers))throw Error('Invalid batch')
 const ids=new Set(process.env.MOTION_IDS.split(','))
 for(let i=inputs.length-1;i>=0;i--)if(!ids.has(inputs[i].id.split('-')[0]))inputs.splice(i,1)
 if(!inputs.length)throw Error('Empty batch')
}
const dir=batch?join(root,'..','cohorts',batch):selected.length?join(root,selected.join('-')):root
mkdirSync(dir,{recursive:true})
const spec=join(dir,'intents.json')
writeFileSync(spec,JSON.stringify(inputs,null,2)+'\n')
const gallery=fileURLToPath(new URL('review-gallery.mjs',import.meta.url))
const run=spawnSync(process.execPath,[gallery,spec,dir],{stdio:'inherit'})
if(run.error)throw run.error
if(![0,1].includes(run.status))throw Error(run.signal||'Gallery failed')
const {results}=JSON.parse(readFileSync(join(dir,'gallery.json'),'utf8'))
if(results.length!==inputs.length||results.some((r,i)=>r.id!==inputs[i].id))throw Error('Incomplete gallery')

const fps=240
function inspect(intent){
 const clip=teachers?makeMaster(intent.id):makeMotion(intent),scene=new Scene(),fixture=createDetailedPoseFixture()
 try{
  scene.add(fixture.mesh)
  scene.updateMatrixWorld(true)
  const rig=prepareRig(inspectHumanoidRigs(scene)[0]),info=authoringRig(rig),state={}
  // Run past the seam to measure the first two transitions on the next lap.
  const contact=clip.idle.dogeza?dogezaContact(rig):null
  const evaluation=evaluateTimeline(rig,clip,{
   fps,total:clip.idle.duration+2/fps,hostPose:()=>fixture.idle(0),
   solve(t){
    const frame=sampleIdle(clip,info,t)
    const result=applyAuthoredPose(rig,frame,{headMode:'body',state})
    contact?.measure(frame,result,t)
    return {frame,result}
   }
  })
  contact?.report(evaluation)
  const {score,verdicts,maxSpeed,maxSpeedStep,maxSlide}=evaluation
  return {score,verdicts,maxSpeed,maxSpeedStep,maxSlide}
 }finally{fixture.dispose()}
}

const trials=results.map(({id,intent,status,error,bodies,check})=>{
 if(error)return {id,status:'fail',error}
 const fast=inspect(intent)
 const all={...bodies,standard240:fast}
 const alerts=Object.entries(all).flatMap(([body,b])=>
  b.verdicts.filter(v=>v.status==='fail'||v.status==='warn').map(v=>({body,...v})))
 const severity=[status,...alerts.map(v=>v.status)]
 return {
  id,status:severity.includes('fail')?'fail':severity.includes('warn')?'warn':'pass',
  fast,alerts,readBackMm:check.worstMm,
  maxSlideMm:Math.max(...Object.values(all).map(b=>b.maxSlide)),
  maxSeamMm:Math.max(...Object.values(check.shapes).map(s=>s.seamMm)),
  maxDriftMm:Math.max(...Object.values(check.shapes).map(s=>s.driftMm))
 }
})
const counts=Object.fromEntries(['pass','warn','fail'].map(s=>[s,trials.filter(t=>t.status===s).length]))
const valid=trials.filter(t=>t.fast)
const summary={counts}
if(valid.length){
 const peak=valid.reduce((a,b)=>a.fast.maxSpeed.value>b.fast.maxSpeed.value?a:b)
 summary.peak240Hz={id:peak.id,...peak.fast.maxSpeed}
 for(const key of ['maxSlideMm','maxSeamMm','maxDriftMm','readBackMm']){
  summary[key]=Math.max(...valid.map(t=>t[key]))
  if(!Number.isFinite(summary[key]))throw Error('Invalid '+key)
 }
}
writeFileSync(join(dir,'report.json'),JSON.stringify({scope:'synthetic',fps,gallery:'gallery.json',summary,trials},null,2)+'\n')
console.log(JSON.stringify(summary))
for(const row of trials.filter(t=>t.status!=='pass')){
 const metrics=[...new Set(row.alerts?.map(v=>v.metric))]
 console.log(row.status,row.id,row.error||metrics.join(',')||'VRMA read-back or drift')
}
if(run.status||counts.fail)process.exitCode=1

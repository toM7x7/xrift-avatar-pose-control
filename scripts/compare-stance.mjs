import {Scene,Group} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {applyAuthoredPose} from '../src/authoring/solve.mjs'
import {evaluateTimeline} from '../src/authoring/quality.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {transfer} from '../src/authoring/nuance.mjs'
import {stanceFeatures} from '../src/authoring/stance-features.mjs'
import beta from '../src/authoring/stance-weights.v1.json' with {type:'json'}
import {observeStance} from './observe-stance.mjs'
import {nuanceTakes,firstNuances} from './nuance-gallery.mjs'

const options=process.argv.slice(2)
const label=options.includes('--test')?'transfer':'reviewed'
const motions=label==='reviewed'?nuanceTakes:firstNuances.flatMap((v,j)=>
 ['forward','back'].flatMap((signal1,i)=>[
  {...v,signal1,hand1:'left',hold1:'long'},
  {...v,signal1,hand1:i?'left':'right',size1:'strong',rate1:'slow'},
  {...v,signal1,hand1:'left',size1:'soft',rate1:'fast',hold1:'short'}
 ]))
const out='artifacts/nuance/stance-'+label
mkdirSync(out,{recursive:true})
const betas=frame=>frame.reduce((s,x,i)=>s+beta[i]*x,0)
const methods={
 untrained:()=>0,offset:({load})=>.018*load,
 base:()=>0,constant:({load})=>.018*load,
 squared:({load},mm)=>.026*Math.tanh(mm/22)*load**2,
 linear:({load},mm)=>.026*Math.tanh(mm/22)*load,
 smooth:({load},mm)=>.026*Math.tanh(mm/22)*load*(1.6-.6*load),
 deployed:null
}
const sample=(items,k,mode='mean')=>{const vs=items.map(v=>v.stats[k])
 const score=mode==='min'?Math.min(...vs):mode==='max'?Math.max(...vs):vs.reduce((a,b)=>a+b,0)/vs.length
 return score.toFixed(2)}
for(const [name,correction] of Object.entries(methods)){
 if(options.length&&!options.includes(name))continue
 const scene=new Scene(),f=createDetailedPoseFixture(),root=new Group()
 root.add(f.mesh);scene.add(root);f.idle(0);scene.updateMatrixWorld(true)
 const rig=prepareRig(inspectHumanoidRigs(scene)[0]),info=authoringRig(rig)
 const records=[]
 for(const intent of motions){
  const clip=makeRoutine(intent),n=clip.idle.routine[0].nuance
  if(!n.stride)continue
  if(['untrained','offset'].includes(name))n.timingOnly=true
  else if(correction)n.uncorrected=true
  const observer=observeStance(n),state={}
  evaluateTimeline(rig,clip,{total:clip.idle.duration,fps:60,hostPose:()=>f.idle(0),solve(t){
   const frame=sampleIdle(clip,info,t),phase=transfer(n,t)
   if(correction&&phase.load>0){
    const dx=-n.d*correction(phase,betas(stanceFeatures(frame,n,phase)))
    frame.pelvis.offset[0]+=dx
    frame.hands.left.position[0]+=dx
    frame.hands.right.position[0]+=dx
   }
   const result=applyAuthoredPose(rig,frame,{headMode:'body',state})
   observer.record(t,rig,result)
   return {frame,result}
  }})
  const stats=observer.finish()
  if(!(stats.rms<100&&stats.speed<3))throw Error('check support frame')
  records.push({intent,stats})
 }
 f.dispose()
 writeFileSync(out+'/'+name+'.json',JSON.stringify(records,null,2)+'\n')
 console.log(name,records.length,'minimum',sample(records,'minimum','min'),'dynamic',sample(records,'dynamic','min'),
  'axis error',sample(records,'rms'),'max speed',sample(records,'speed','max'),'max accel',sample(records,'accel','max'))
}
// Run after the synthetic sweep AND the separate local photo review.
// Only reference-body channels are serialized, never photographs or user prompts.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {makeMaster} from '../src/authoring/masters.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import labels from '../src/authoring/learned-labels.json' with {type:'json'}
import accepted from './master-acceptance.json' with {type:'json'}

const folder='artifacts/item-motions/teachers'
const {trials}=JSON.parse(readFileSync(folder+'/report.json','utf8'))
const scene=new Scene(),body=createDetailedPoseFixture()
scene.add(body.mesh);scene.updateMatrixWorld(true)
const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0]))
const examples={}
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
for(const [id,digest] of Object.entries(accepted)){
 const trial=trials.find(x=>x.id===id),clip=makeMaster(id)
 if(trial?.status!=='pass'||trial.alerts.length||trial.maxDriftMm>=2||trial.readBackMm>=.5||
  sha(readFileSync(folder+'/'+id+'.vrma'))!==digest||sha(bakeVrma(clip))!==digest)
  throw Error('Audit missing, failed or stale: '+id)
 const duration=clip.idle.duration,rows=[]
 const prior={}
 for(let i=0;i<Math.round(duration*120);i++){
  const f=sampleIdle(clip,info,i/120)
  const row=[...f.pelvis.offset,...f.pelvis.rot,...f.torso.rot,...f.head.rot]
  for(const s of ['left','right']){
   const {position,q}=f.hands[s]
   const flip=prior[s]&&q.reduce((sum,x,k)=>sum+x*prior[s][k],0)<0
   prior[s]=flip?q.map(x=>-x):q
   row.push(f.clavicles[s][1],...position,...prior[s])
  }
  if(row.length!==28||!row.every(Number.isFinite))throw Error(id)
  rows.push(row.map(x=>+x.toFixed(8)))
 }
 examples[id]={digest,duration,rows,...(labels[id]&&{phrases:labels[id].phrases})}
 console.log(id,rows.length)
}
body.dispose()
mkdirSync('artifacts/masters',{recursive:true})
writeFileSync('artifacts/masters/accepted.json',JSON.stringify(examples))

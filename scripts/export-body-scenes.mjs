// Run after human review. Only numeric targets from the reference body leave the lab.
import {writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'

const approved={
 "jump": "897da14404e74098831f62bab3fd3d1653563c568df6ac0478bd6aeeaf984b8f",
 "stomp": "23908ecc215a0f1a3fbe8186be5bf78922949f501fff939b95fc564c785245a4",
 "wild": "c9a8e8ceaf1604d32986f3999b40deacff9465f5d516fb27592a0e9ff355830f",
 "dogeza": "61a320f49d7269570d543da3658a98a167350f5cdbb2748d25f9d8fa88d1a542",
 "collapse": "2a4276abc8a1473d944ffc5dc809711f8db5a00e44f2e7de3ca5a1c6eaea4a55"
}
const body=createDetailedPoseFixture(),scene=new Scene()
scene.add(body.mesh);scene.updateMatrixWorld(true)
const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0])),examples={}
for(const [plan,hash] of Object.entries(approved)){
 const clip=makeRoutine({motion:'routine',plan})
 clip.idle.routine[0].teacher=true
 const {out,failed}=reviewLoop(clip)
 const digest=createHash('sha256').update(bakeVrma(clip)).digest('hex')
 if(failed||Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')))throw Error(plan)
 if(digest!==hash)throw Error('Needs a new photo audit: '+plan)
 const duration=clip.idle.duration,rows=[]
 for(let i=0;i<Math.round(duration*360);i++){
  const f=sampleIdle(clip,info,i/360)
  rows.push(['left','right'].flatMap(s=>f.hands[s].position.map((v,j)=>v-f.pelvis.offset[j])).map(v=>+v.toFixed(8)))
 }
 examples[plan]={duration,rows,digest}
}
mkdirSync('artifacts/fullbody',{recursive:true})
writeFileSync('artifacts/fullbody/approved.json',JSON.stringify(examples))
body.dispose()

// Only self-authored text and numeric targets from the synthetic rig leave the lab.
// Do not include photos, VRMs, user prompts, held-out inputs or expected answers.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {referenceChannels} from '../src/authoring/aerial.mjs'
import {signalTeacher} from '../src/authoring/hover-signal.mjs'
import {signalTakes,referenceTakes,edgeTakes,kickTakes} from './aerial-gallery.mjs'
import {readAir,checkAir,checkSignal} from './aerial-metrics.mjs'
import approved from './air-approved.json' with {type:'json'}
import signals from './signals-approved.json' with {type:'json'}
import kicks from './kicks-approved.json' with {type:'json'}
import {motionFeatures} from '../service/air-features.mjs'
import families from './air-stories.json' with {type:'json'}
import definitions from './air-definitions.json' with {type:'json'}
import anchors from './stage-anchors.json' with {type:'json'}

const labels=['tuck','airspin','levitate','boost','star','rebound','flip','back','double']
const trajectories={},poses={}
const reviewed=[...approved,...kicks,...signals]
assert.equal(signals.length,signalTakes.length)
assert.equal(approved.length,referenceTakes.length+edgeTakes.length)
assert.equal(kicks.length,kickTakes.length)
for(const [i,intent] of [...referenceTakes,...edgeTakes,...kickTakes,...signalTakes].entries()){
 const clip=makeRoutine(intent)
 const step=clip.idle.routine[0]
 step.teacher=true
 const {out,failed}=reviewLoop(clip)
 assert.ok(!failed&&!Object.values(out.bodies).some(b=>b.verdicts.some(v=>v.status==='warn')),intent.plan)
 const bytes=bakeVrma(clip)
 const digest=createHash('sha256').update(bytes).digest('hex')
 assert.deepEqual({intent,digest},reviewed[i],'Needs a new photo audit for take '+(i+1))
 const motion=await readAir(bytes)
 checkAir(motion,intent)
 if(intent.signal1){
  checkSignal(motion.frames,intent.signal1,step.air.segments[0])
  poses['hover-'+intent.signal1]=Array.from({length:481},(_,k)=>signalTeacher(intent.signal1,k/480).map(x=>+x.toFixed(7)))
  continue
 }
 if(i<labels.length)trajectories[labels[i]]=motion.samples
 if(i===approved.length)trajectories.airkick=motion.samples
 const key=intent.plan+(intent.hand1==='left'?'Left':'')
 for(const [n] of step.air.segments.entries()){
  const name=key+(key==='rebound'?n:'')
  if(poses[name])continue
  poses[name]=Array.from({length:481},(_,k)=>referenceChannels(step,n,k/480).map(x=>+x.toFixed(7)))
 }
}
assert.equal(Object.keys(poses).length,13+signals.length)
assert.equal(Object.keys(trajectories).length,10)
const known=new Set(families.flatMap(([, ...texts])=>texts))
const vocabulary=new Set([...known,...Object.values(definitions).flat()].map(t=>t.normalize('NFKC').toLowerCase()))
const negatives=Object.values(anchors).flat().filter(t=>!vocabulary.has(t.normalize('NFKC').toLowerCase()))
const features=[...known,...Object.values(definitions).flat(),...negatives].map(s=>motionFeatures(s.normalize('NFKC').toLowerCase()))
const packet={families,negatives,trajectories,poses,definitions,features}
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/approved.json',JSON.stringify(packet))
console.log('Approved',reviewed.length,'takes,',Object.keys(poses).length,'pose curves,',known.size,'captions,',negatives.length,'negative controls')

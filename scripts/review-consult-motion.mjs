import assert from 'node:assert/strict'
import {Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {directAndReview} from '../src/authoring/critic.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {routineFields} from '../src/authoring/routine.mjs'

const f=createDetailedPoseFixture(),scene=new Scene()
scene.add(f.mesh);scene.updateMatrixWorld(true)
const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0]))
let checks=0,frames=0,maxSpeed=0,maxSlide=0,maxReach=0
const variants=[]
for(const plan of ['release','approach','jump']){
 const intent={motion:'routine',plan}
 for(const idx of [null,0,-1]){
  const take={...intent}
  if(idx!==null)for(const field of routineFields(intent))take[field.key]=field.options.at(idx).value
  variants.push(take)
 }
}
for(const props of [
 {plan:'release',size1:'strong',hold1:'short',rate1:'fast',recoil1:'big'},
 {plan:'release',hand1:'left',hold1:'long',recoil1:'big'},
 {plan:'approach',hand1:'left'},{plan:'approach',hand1:'left',role1:'reply'},
 {plan:'approach',hand1:'both',rate1:'fast',size1:'strong'},
 {plan:'jump',beats1:'1'},{plan:'jump',beats1:'1',size1:'strong',swing1:'left'},
 {plan:'jump',beats1:'2',size1:'strong',landing1:'soft'},
 {plan:'jump',beats1:'3',size1:'strong',landing1:'stumble',rate1:'fast'},
 {plan:'jump',beats1:'3',size1:'strong',landing1:'softEnd',rate1:'fast'},
 {plan:'approach-jump-release',beats2:'1',recoil3:'big'}
])variants.push({motion:'routine',...props})

for(const intent of variants){
 const {clip,bodies,failed,issues}=directAndReview(intent)
 assert.ok(!failed&&!issues.length,JSON.stringify({intent,issues}))
 for(const b of bodies){
  checks++
  frames+=b.frames
  maxSpeed=Math.max(maxSpeed,b.maxSpeed.value)
  maxSlide=Math.max(maxSlide,b.maxSlide)
  maxReach=Math.max(maxReach,b.verdicts.find(v=>v.metric==='handReachErrorMm')?.value??0)
 }
 const bytes=bakeVrma(clip)
 const gltf=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+new DataView(bytes.buffer,bytes.byteOffset).getUint32(12,true))))
 assert.ok(gltf.extensions.VRMC_vrm_animation)
 const step=clip.idle.routine[0]
 const sample=u=>sampleIdle(clip,info,u*step.length)
 let peak=0,flights=0,air=false,overlap=0,wristTravel=0
 const wind=sample(.225)
 for(let j=0;j<=120;j++){
  const frame=sample(j/120),l=frame.feet.left.lift??0,r=frame.feet.right.lift??0
  if(l>0&&r>0&&!air)flights++
  air=l>0&&r>0
  peak=Math.max(peak,Math.min(l,r))
  if((l>.02||r>.02)&&frame.hands[step.hand==='left'?'left':'right'].position[1]>1.32)overlap++
  wristTravel=Math.max(wristTravel,...['left','right'].map(s=>frame.hands[s].position[2]-wind.hands[s].position[2]))
 }
 if(intent.plan==='jump'){
  assert.equal(flights,step.beats)
  assert.ok(Math.abs(peak-.19*step.power)<.004)
 }
 if(intent.plan==='approach'){
  assert.equal(flights,0)
  assert.ok(step.role==='reply'?overlap===0:overlap>=10)
 }
 if(intent.plan==='release')assert.ok(wristTravel>.22)
 console.log(intent.plan,step.hand,step.role??'',step.power,{peak:+peak.toFixed(3),flights,overlap,travel:+wristTravel.toFixed(3)})
}
console.log({takes:variants.length,checks,frames,maxSpeed,maxSlide,maxReach})

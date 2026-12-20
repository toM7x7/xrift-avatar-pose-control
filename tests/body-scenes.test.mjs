import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {makeRoutine,validateRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {readRequest} from '../service/request.mjs'
import {explicitBody} from '../service/explicit-body.mjs'
import {arrange} from '../service/scene-editor.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'
import {compileScore} from '../planner/score.mjs'
import {hints} from '../planner/hints.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import tracks from '../src/authoring/body-wrists.json' with {type:'json'}

const six='stomp-jump-collapse-lie-dogeza-wild'
const routine=plan=>({motion:'routine',plan})
test('full body order, simultaneous actions, and edit metadata',()=>{
 for(const [text,plan] of [
  ['地団駄、飛び跳ねる、崩れ落ちる、寝転がる、土下座、激しいダンス',six],
  ['ジャンプしてから屈伸','jump-dip'],['ジャンプしながらバンザイ','cheer.jump'],
  ['激しく踊ってから崩れ落ちて土下座','wild-collapse-dogeza'],
  ['飛び跳ねながら両手を振って','wave.jump'],
  ['寝転がってから激しく踊る','lie-wild']
 ])assert.equal(readRequest(text).intent.plan,plan,text)
 for(const s of ['ジャンプしない','飛び跳ねずに土下座','地団駄は禁止','寝転がりながらジャンプ','地団駄10回'])assert.equal(explicitBody(s),undefined,s)
 for(const plan of ['jump.stomp','lie.wave','wild-collapse.dogeza',six+'-jump'])assert.throws(()=>validateRoutine(routine(plan)))
 const intent=compileScore('stomp 3;jump fast;collapse;lie;dogeza;wild strong')
 assert.equal(intent.plan,six)
 assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
 assert.deepEqual(arrange(intent,[1,0,'wave']),{...routine('jump-stomp-wave'),rate1:'fast',beats2:'3'})
 assert.throws(()=>arrange(intent,[]))
 assert.deepEqual(hints('悔しさのあまり地団駄を踏む'),['stomp'])
 assert.deepEqual(hints('一緒に踊り狂おう'),['wild'])
 assert.ok(!tracks.lie)
})
test('dual support, aerial height, step counts and actual low poses',()=>{
 const f=createDetailedPoseFixture(),scene=new Scene()
 scene.add(f.mesh);scene.updateMatrixWorld(true)
 const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0]))
 for(const name of ['jump','stomp','wild']){
  for(const n of [1,2,3]){
   const clip=makeRoutine({...routine(name),beats1:String(n)})
   let flights=0,height=0,prior=false
   for(let i=0;i<=Math.round(clip.idle.duration*120);i++){
    const {left,right}=sampleIdle(clip,info,i/120).feet
    assert.equal(left.lift>0&&right.lift>0,name==='jump'&&left.lift>0)
    if(!prior&&right.lift>0)flights++
    prior=right.lift>0
    height=Math.max(height,right.lift)
   }
   assert.equal(flights,n)
   assert.ok(height>.065)
  }
 }
 const clip=makeRoutine(routine('collapse-dogeza'))
 const t=clip.idle.routine[1].start
 const pose=x=>sampleIdle(clip,info,x)
 assert.ok(pose(t).pelvis.offset[1]<-.4)
 const delta=(a,b)=>Math.hypot(...a.map((v,j)=>v-b[j]))
 for(const s of ['left','right'])assert.ok(delta(pose(t-1e-5).hands[s].position,pose(t+1e-5).hands[s].position)<.0001)
 const lie=makeRoutine(routine('lie'))
 assert.ok(sampleIdle(lie,info,lie.idle.duration/2).torso.rot[1]<-88)
 f.dispose()
})
test('ground contacts and mixed hand layers survive three-size audit',()=>{
 for(const plan of ['collapse-dogeza','lie','wave.jump-cheer.wild']){
  const {failed,out}=reviewLoop(makeRoutine(routine(plan)))
  assert.equal(failed,false,plan)
  for(const b of Object.values(out.bodies)){
   assert.ok(b.maxSlide<2)
   assert.ok(!b.verdicts.some(v=>v.status==='warn'),plan)
   if(b.floor)assert.ok(b.floor.sceneFloorPenetrationMm<=2)
  }
 }
})

test('no support snap at the start of kneeling or between a landing and collapse',async()=>{
 for(const plan of ['collapse','dogeza','puppet-collapse','beamup-collapse','limp-collapse']){
  const motion=makeRoutine({...routine(plan),rate1:plan.includes('-')?'slow':'fast',...plan.includes('-')&&{rate2:'fast'}})
  const {frames}=await readAir(bakeVrma(motion),{balance:true,music:true,gestures:true})
  const [a]=motion.idle.routine,b=motion.idle.routine.at(-1)
  const start=Math.round((a.strings?.end??b.start)*60)
  const grid=frames.slice(start,start+Math.round(60*(plan==='dogeza'?.44:.29)*b.length))
  const hips=grid.map(f=>f.xyz[0].y)
  let low=hips[0]
  for(const h of hips){
   low=Math.min(low,h)
   assert.ok(h-low<.001,plan+' bounced before the knees touched')
  }
  assert.ok(hips[0]-low>.18,plan)
  for(let i=2;i<grid.length;i++){
   for(const j of [0,1,2,3]){
    const a=grid[i].xyz[j].clone().add(grid[i-2].xyz[j]).addScaledVector(grid[i-1].xyz[j],-2)
    assert.ok(a.length()*3600<(j===0?20:j===1?35:45),plan+' support snap '+j+' at '+i)
   }
  }
 }
})

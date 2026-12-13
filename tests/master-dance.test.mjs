import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {makeDance,extraDance} from '../src/authoring/master-dance.mjs'
import {applyAuthoredPose} from '../src/authoring/solve.mjs'
import {evaluateTimeline} from '../src/authoring/quality.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'

function rigTest(run){
 const scene=new Scene(),f=createDetailedPoseFixture()
 try{
  scene.add(f.mesh)
  scene.updateMatrixWorld(true)
  const rig=prepareRig(inspectHumanoidRigs(scene)[0])
  run(rig,authoringRig(rig),f)
 }finally{f.dispose()}
}

test('A22 four hip dips, stronger pull and deeper squat on beats 2 and 4',()=>rigTest((rig,info)=>{
 const clip=makeDance('A22')
 const at=i=>sampleIdle(clip,info,i/240)
 const y=Array.from({length:1201},(_,i)=>at(i).pelvis.offset[1])
 const dips=y.map((v,i)=>v<y[i-1]&&v<y[i+1]?i:null).filter(i=>i!=null)
 assert.deepEqual(dips,[150,450,750,1050])
 const elbowDepth=(i,side)=>{
  applyAuthoredPose(rig,at(i),{headMode:'body',state:{},origin:[0,0,0]})
  const depth=name=>rig.skeleton.getBoneByName(side+name).matrixWorld.elements[14]
  return depth('LowerArm')-depth('UpperArm')
 }
 for(const i of [150,750]){
  assert.ok(y[i]-y[i+300]>.07)
  for(const side of ['left','right'])assert.ok(elbowDepth(i,side)-elbowDepth(i+300,side)>.08)
 }
 assert.deepEqual(at(1200),at(0))
}))

test('A71 eight steps, support under centre of mass and no slide across the seam',()=>rigTest((rig,info,f)=>{
 const clip=makeDance('A71'),state={}
 let swings=0,previous=false,minMargin=Infinity
 const check=evaluateTimeline(rig,clip,{
  fps:60,total:clip.idle.duration+2/60,hostPose:()=>f.idle(0),
  solve(t){
   const frame=sampleIdle(clip,info,t),result=applyAuthoredPose(rig,frame,{headMode:'body',state})
   const {left,right}=result.legs
   assert.ok(Math.min(left.liftMm,right.liftMm)<1e-6)
   const swing=Math.max(left.liftMm,right.liftMm)>5
   if(swing)minMargin=Math.min(minMargin,result.comMarginMm)
   if(swing&&!previous)swings++
   previous=swing
   return {frame,result}
  }
 })
 assert.equal(swings,8)
 assert.ok(minMargin>10)
 assert.ok(check.maxSlide<.5)
 assert.equal(check.score,'20/20')
 assert.deepEqual(sampleIdle(clip,info,8),sampleIdle(clip,info,0))
}))

test('A71 read-back checks ankle drift in stance only, for each landing',()=>{
 const clip=makeDance('A71'),dir=mkdtempSync(join(tmpdir(),'step-touch-'))
 try{
  const file=join(dir,'a.vrma'),spec=join(dir,'a.json')
  writeFileSync(file,bakeVrma(clip))
  writeFileSync(spec,JSON.stringify(clip))
  const script=fileURLToPath(new URL('../scripts/check-idle-vrma.mjs',import.meta.url))
  const r=spawnSync(process.execPath,[script,file,spec,'--json'],{encoding:'utf8'})
  assert.equal(r.status,0,r.stderr+r.stdout)
  const report=JSON.parse(r.stdout)
  assert.ok(report.ok)
  for(const {seamMm,driftMm} of Object.values(report.shapes)){
   assert.ok(seamMm<.01)
   assert.ok(driftMm<2)
  }
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('Additional dance scores close on a full frame and keep the support targets planted',()=>rigTest((rig,info)=>{
 for(const [id,views] of Object.entries(extraDance)){
  const clip=makeDance(id),{duration,fps}=clip.idle
  const at=u=>sampleIdle(clip,info,u*duration),base=at(0)
  assert.equal(fps,60)
  assert.ok(Number.isInteger(duration*fps))
  assert.deepEqual(at(1),base)
  assert.equal(new Set(views).size,4)
  for(const u of views){
   assert.ok(u>=0&&u<1)
   const f=at(u)
   assert.deepEqual(f.feet,base.feet)
   for(const side of ['left','right']){
    assert.ok(f.hands[side].position.every(Number.isFinite))
    assert.ok(Math.abs(Math.hypot(...f.hands[side].q)-1)<1e-6)
   }
  }
 }
}))

test('A25 centre beats keep fingertips on opposite sides even when the wrists are clear',()=>rigTest((rig,info)=>{
 const clip=makeDance('A25')
 for(const t of [0,4]){
  const frame=sampleIdle(clip,info,t)
  applyAuthoredPose(rig,frame,{headMode:'body',state:{},origin:[0,0,0]})
  const tips=rig.skeleton.bones.filter(b=>/Distal$/.test(b.name))
  const left=tips.filter(b=>b.name.startsWith('left')),right=tips.filter(b=>b.name.startsWith('right'))
  assert.equal(left.length,5)
  assert.equal(right.length,5)
  const x=b=>b.matrixWorld.elements[12]
  const gap=Math.min(...left.map(x))-Math.max(...right.map(x))
  assert.ok(gap>.03&&gap<.06)
 }
}))

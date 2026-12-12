import test from 'node:test'
import assert from 'node:assert/strict'
import {makeDogeza} from '../src/authoring/dogeza.mjs'
import {idleLoopErrors,idleWeights} from '../src/authoring/idle.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'

test('dogeza kneels, holds the bow at the preview marker and returns to the same kneel',()=>{
 for(const [pace,duration] of [['fast',2.4],[undefined,3.6],['slow',5]]){
  for(const [depth,pitch] of [['high',98],[undefined,106],['low',112.5]]){
   const clip=makeDogeza({pace,depth})
   assert.deepEqual(idleLoopErrors(clip),[])
   assert.equal(clip.idle.duration,duration)
   assert.equal(clip.keys.lower.torso.rot[1],pitch)
   const amount=u=>idleWeights(clip,u*duration).breath
   assert.equal(amount(0),0)
   assert.ok(amount(.2)>0&&amount(.2)<1)
   for(const u of [.38,clip.idle.breath.inhaleShare,.54])assert.equal(amount(u),1)
   assert.ok(amount(.75)>0&&amount(.75)<1)
   assert.equal(amount(1),0)
   delete clip.idle.breath
   assert.ok(idleLoopErrors(clip).length)
  }
 }
})

test('dogeza tracks floor contact on both sides, without suppressing the deep knee bend warning',()=>{
 const head=[]
 for(const depth of ['high',undefined,'low']){
  const {out,failed}=reviewLoop(makeDogeza({pace:'fast',depth}))
  assert.equal(failed,false)
  head.push(out.bodies.standard.floor.headClearanceMm)
  for(const {verdicts,floor,maxSlide} of Object.values(out.bodies)){
   assert.equal(verdicts.find(v=>v.metric==='kneeFlexDeg').status,'warn')
   assert.equal(verdicts.find(v=>v.metric==='wristLimitedDeg').value,0)
   assert.ok(verdicts.find(v=>v.metric==='comMarginMm').value>15)
   assert.ok(floor.kneeDriftMm<.01&&maxSlide<.01)
   assert.ok(floor.kneeGapMm<3&&floor.toeGapMm<.01)
   assert.ok(floor.headClearanceMm>30&&floor.floorPenetrationMm<2)
   assert.ok(floor.fingerGapMm<3&&floor.palmGapMm<15)
  }
 }
 assert.ok(head[0]>head[1]+80&&head[1]>head[2]+80)
})

test('a floating hand fails the floor check even when the other hand reaches the ground',()=>{
 const clip=makeDogeza({pace:'fast'})
 clip.keys.lower.hands.left.position[1]+=.05
 const {out,failed}=reviewLoop(clip)
 assert.ok(failed)
 assert.equal(out.bodies.standard.verdicts.find(v=>v.metric==='fingerGapMm').status,'fail')
})

test('extra headroom keeps both knees and hands down while raising the head at all depths',()=>{
 const heights=[]
 for(const depth of ['high',undefined,'low']){
  const clip=makeDogeza({pace:'fast',depth,headroom:'extra'})
  const {out,failed}=reviewLoop(clip)
  assert.equal(failed,false)
  heights.push(out.bodies.standard.floor.headClearanceMm)
  for(const {floor,verdicts} of Object.values(out.bodies)){
   assert.equal(verdicts.find(v=>v.metric==='wristLimitedDeg').value,0)
   assert.ok(floor.kneeGapMm<3&&floor.kneeDriftMm<.01)
   assert.ok(floor.palmGapMm<15&&floor.fingerGapMm<3)
  }
 }
 assert.ok(heights[0]>heights[1]&&heights[1]>heights[2]&&heights[2]>350)
})

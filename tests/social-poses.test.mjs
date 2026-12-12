import test from 'node:test'
import assert from 'node:assert/strict'
import {makeSocialPose} from '../src/authoring/social-poses.mjs'
import {makeBow} from '../src/authoring/bow.mjs'
import {idleLoopErrors,idleWeights} from '../src/authoring/idle.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'

test('bow depth, tempo and return to the standing pose are independent',()=>{
 const resting=makeBow().keys.base
 for(const [pace,duration] of [['slow',3.2],[undefined,2.4],['fast',1.6]]){
  let retreat=0
  for(const [depth,pitch] of [['high',15],[undefined,28],['low',42]]){
   const clip=makeBow({pace,depth})
   const {base,lower}=clip.keys
   assert.deepEqual(base,resting)
   assert.notEqual(base,resting)
   assert.deepEqual(idleLoopErrors(clip),[])
   assert.equal(clip.idle.duration,duration)
   assert.equal(lower.torso.rot[1],pitch)
   assert.equal(lower.head.rot[1],pitch+3)
   assert.ok(-lower.pelvis.offset[2]>retreat)
   retreat=-lower.pelvis.offset[2]
   assert.ok(idleWeights(clip,duration*.44).breath>.99999)
   assert.deepEqual(idleWeights(clip,duration),idleWeights(clip,0))
  }
 }
 const {out,failed}=reviewLoop(makeBow({depth:'low',pace:'fast'}))
 assert.ok(!failed)
 for(const body of Object.values(out.bodies)){
  assert.equal(body.score,'20/20')
  assert.ok(body.maxSlide<.01)
  assert.ok(body.verdicts.find(v=>v.metric==='handReachErrorMm').value<1)
 }
})

test('waving keeps the active wrist beside the face across four complete strokes',()=>{
 for(const side of ['right','left']){
  const outward=side==='left'?1:-1
  const other=side==='left'?'right':'left'
  const periods=['slow',undefined,'fast'].map(pace=>{
   const clip=makeSocialPose({motion:'wave',side,pace})
   const {idle,keys}=clip
   const period=idle.sway.period
   assert.deepEqual(idleLoopErrors(clip),[])
   assert.equal(idle.duration,4*period)
   assert.equal(idleWeights(clip,0).sway,idleWeights(clip,idle.duration).sway)
   const near=keys.inside.hands[side],far=keys.outside.hands[side]
   assert.ok(near.position[0]*outward>.3)
   assert.ok((far.position[0]-near.position[0])*outward>.1)
   for(const hand of [near,far]){
    assert.ok(hand.position[1]>.2&&hand.palm[2]>0&&hand.fingers[1]>0)
   }
   assert.ok(keys.base.hands[other].position[1]<-.4)
   return period
  })
  assert.ok(periods[0]>periods[1]&&periods[1]>periods[2])
 }
})

test('present turns the chest toward the offered palm; welcome and cheer change actual span',()=>{
 for(const side of ['left','right']){
  const heights=['low',undefined,'high'].map(height=>{
   const {keys:{base}}=makeSocialPose({motion:'present',side,height})
   const hand=base.hands[side]
   assert.ok(hand.palm[1]>0&&hand.position[0]*base.torso.rot[0]>0)
   return hand.position[1]
  })
  assert.ok(heights[0]<heights[1]&&heights[1]<heights[2])
 }
 for(const motion of ['welcome','cheer']){
  const spans=['narrow',undefined,'wide'].map(width=>{
   const clip=makeSocialPose({motion,width})
   assert.deepEqual(idleLoopErrors(clip),[])
   const {left,right}=clip.keys.base.hands
   for(const hand of [left,right])assert.equal(hand.position[1]>0,motion==='cheer')
   return left.position[0]-right.position[0]
  })
  assert.ok(spans[0]<spans[1]&&spans[1]<spans[2])
 }
})

test('fast wave keeps the feet planted and the wrists within range on three scales',()=>{
 const {out,failed}=reviewLoop(makeSocialPose({motion:'wave',side:'left',pace:'fast'}))
 assert.ok(!failed)
 for(const body of Object.values(out.bodies)){
  assert.equal(body.score,'20/20')
  assert.ok(body.maxSlide<.01)
  assert.ok(body.verdicts.find(m=>m.metric==='wristDeviationDeg').value<15)
 }
})

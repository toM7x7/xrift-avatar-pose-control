import test from 'node:test'
import assert from 'node:assert/strict'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {predictItem} from '../src/authoring/item-motion.mjs'
import {sampleIdle,idleLoopErrors} from '../src/authoring/idle.mjs'
import {Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'

const peaks={stretch:.375,swing:.25,sidebend:.25,fold:.3125,hoist:.5}
test('learned item channels retain the key gestures and heading at the seam',()=>{
 for(const motion in peaks){
  const row=u=>predictItem(motion,u)
  for(const u of [0,.143,.477,.99998]){
   const next=row(u+1)
   assert.ok(row(u).every((v,i)=>Math.abs(v-next[i])<1e-8))
  }
  const [pitch,lean,,height,,,,,,left,,right]=row(peaks[motion])
  if(motion==='stretch')assert.ok(left>1.99&&right>1.99&&pitch<-6)
  if(motion==='swing'){
   assert.ok(height>0&&left>1.6)
   for(const i of [1,3,5])assert.ok(row(i/8)[3]<-.12)
  }
  if(motion==='sidebend')assert.ok(lean<-29&&row(.75)[1]>29&&right>left+.98)
  if(motion==='fold')assert.ok(pitch>81&&row(.8125)[0]<-26)
  if(motion==='hoist')assert.ok(left>2.04&&left===right&&row(0)[9]<1.33)
 }
})
test('new tracks preserve the load, alternating forward reach and opposing bank',()=>{
 const load=predictItem('push',.42),reach=predictItem('push',.62)
 assert.ok(load[12]<-65&&load[10]<0&&reach[10]>.69&&reach[15]>.69)
 for(const t of [.125,.625]){
  const left=predictItem('alternate',t),right=predictItem('alternate',t+.25)
  assert.ok(left[10]-left[15]>.22&&right[15]-right[10]>.22)
 }
 const a=predictItem('ride',.25),b=predictItem('ride',.75)
 assert.ok(a[1]<-8&&b[1]>9&&b[2]-a[2]>.05)
 for(const name of ['push','alternate','ride']){
  const start=predictItem(name,0),end=predictItem(name,1)
  assert.equal(start.length,16)
  assert.ok(start.every((v,i)=>Math.abs(v-end[i])<1e-8))
 }
})

test('switching the first hand changes wrist depth, including after VRMA settings are edited',()=>{
 const scene=new Scene(),fixture=createDetailedPoseFixture()
 try{
  scene.add(fixture.mesh);scene.updateMatrixWorld(true)
  const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0]))
  for(const side of ['left','right'])for(const pace of ['fast','slow'])for(const intensity of ['soft','strong']){
   const clip=makeMotion({motion:'alternate',side,pace,intensity})
   const d=clip.idle.duration,sign=side==='left'?1:-1
   for(const t of [.125,.375,.625,.875]){
    const {hands,feet}=sampleIdle(clip,info,d*t)
    const travel=hands.left.position[2]-hands.right.position[2]
    assert.ok(travel*sign*(t%0.5<.25?1:-1)>.04,side+' '+t+' '+travel)
    assert.deepEqual(feet,sampleIdle(clip,info,0).feet)
   }
   assert.deepEqual(sampleIdle(clip,info,0),sampleIdle(clip,info,d))
  }
 }finally{fixture.dispose()}
})

test('item controls change amplitude and period independently, with feet fixed',()=>{
 const scene=new Scene(),fixture=createDetailedPoseFixture()
 try{
  scene.add(fixture.mesh);scene.updateMatrixWorld(true)
  const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0]))
  for(const [motion,peak] of Object.entries(peaks)){
   const high=[]
   for(const intensity of ['soft',undefined,'strong']){
    let ref
    for(const pace of ['slow',undefined,'fast']){
     const clip=makeMotion({motion,...intensity&&{intensity},...pace&&{pace}})
     const d=clip.idle.duration
     assert.equal(d,pace==='slow'?6.4:pace==='fast'?3.6:4.4)
     assert.equal(clip.idle.exercise.peak,peak)
     assert.deepEqual(idleLoopErrors(clip),[])
     const start=sampleIdle(clip,info,0)
     const key=sampleIdle(clip,info,d*peak)
     assert.deepEqual(start,sampleIdle(clip,info,d))
     assert.deepEqual(start.feet,key.feet)
     const value=motion==='sidebend'?Math.abs(key.torso.rot[2]):motion==='fold'?key.torso.rot[1]:key.hands.left.position[1]
     if(ref===undefined)ref=value
     else assert.ok(Math.abs(ref-value)<1e-7,motion)
    }
    high.push(ref)
   }
   assert.ok(high[0]<high[1]&&high[1]<high[2],motion+' '+high)
  }
 }finally{fixture.dispose()}
})

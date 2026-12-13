import test from 'node:test'
import assert from 'node:assert/strict'
import {Quaternion,Scene,Vector3} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {makeComic,extraComic} from '../src/authoring/master-comic.mjs'

test('comic cues survive the idle dispatch and close on the same pose',t=>{
 const f=createDetailedPoseFixture(),scene=new Scene()
 t.after(()=>f.dispose())
 scene.add(f.mesh)
 f.idle(0)
 scene.updateMatrixWorld(true)
 const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0]))
 const take=id=>{
  const clip=makeComic(id)
  const at=u=>{
   const {layers,...pose}=sampleIdle(clip,info,u*clip.idle.duration)
   return pose
  }
  assert.deepEqual(at(1),at(0))
  return at
 }
 const freeze=take('R51'),look=take('R52'),rebel=take('A41'),hide=take('A51')
 // Each stall is completely still, yet the pose clearly changes in between.
 for(const [a,b] of [[.28,.47],[.61,.72]]){
  for(let i=1;i<=20;i++)assert.deepEqual(freeze(a),freeze(a+(b-a)*i/20))
 }
 const wrist=(frame,side='right')=>new Vector3(...frame.hands[side].position)
 assert.ok(wrist(freeze(.32)).distanceTo(wrist(freeze(.66)))>.13)
 assert.ok(look(.18).head.rot[0]<-25&&Math.abs(look(.37).head.rot[0])<1)
 assert.ok(look(.65).head.rot[0]<2*look(.18).head.rot[0])
 assert.ok(look(.18).torso.rot[0]===0&&look(.65).torso.rot[0]<-20)
 // A41: right performs, hands meet below the chest, left takes over.
 assert.ok(wrist(rebel(.18)).y-wrist(rebel(.18),'left').y>.5)
 assert.ok(wrist(rebel(.45)).distanceTo(wrist(rebel(.45),'left'))<.10)
 const palm=frame=>info.hands.left.points.palmCenter.clone()
  .applyQuaternion(new Quaternion().fromArray(frame.hands.left.q)).add(wrist(frame,'left'))
 for(const u of [.45,.46,.47,.48,.49]){
  const pose=rebel(u)
  assert.ok(palm(pose).distanceTo(wrist(pose))<.055)
 }
 assert.ok(wrist(rebel(.44)).y-wrist(rebel(.49)).y>.04)
 assert.ok(wrist(rebel(.72),'left').y-wrist(rebel(.72)).y>.5)
 // A51: the same raised arm folds back to the temple as the gaze turns away.
 assert.ok(wrist(hide(.22)).x<-.3&&Math.abs(wrist(hide(.6)).x)<.2)
 assert.ok(wrist(hide(.6)).y>1.45&&hide(.6).head.rot[0]>0)
 assert.ok(wrist(hide(.7)).y-wrist(hide(.57)).y>.04)
 for(const [id,phases] of Object.entries(extraComic)){
  const frame=take(id)
  assert.equal(phases.length,4)
  for(const u of phases)assert.ok(Number.isFinite(wrist(frame(u)).length()))
 }
 const glass=take('R58')
 for(const side of ['left','right'])assert.deepEqual(wrist(glass(.34),side),wrist(glass(.62),side))
 assert.ok(glass(.62).torso.rot[1]>glass(.34).torso.rot[1])
 const dry=take('R55'),double=take('A54')
 assert.ok(dry(.5).head.rot[1]<dry(.23).head.rot[1])
 assert.ok(double(.56).torso.rot[1]>double(.70).torso.rot[1]&&double(.70).torso.rot[1]>15)
 assert.throws(()=>makeComic('R999'))
})

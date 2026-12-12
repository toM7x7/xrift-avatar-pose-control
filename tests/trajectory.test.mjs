import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import model from '../src/authoring/motion-trajectory-v1.json' with {type:'json'}
import {predictTrajectory} from '../src/authoring/trajectory.mjs'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {sampleIdle,idleLoopErrors} from '../src/authoring/idle.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'

test('the browser reproduces a held-out Colab prediction including hip timing',()=>{
 const {input,output}=model.check
 const style=model.styles[input.slice(0,4).indexOf(1)]
 const phase=Math.atan2(input[8],input[9])/(2*Math.PI)
 const actual=predictTrajectory({style,sway:input[4]*100,dip:input[5]*100,bpm:input[7]*40+110},phase)
 assert.equal(output.length,13)
 for(const [i,v] of actual.entries())assert.ok(Math.abs(v-output[i])<.00005,i+' '+v+' vs '+output[i])
})

test('the learned tracks close and respond to both speed and amplitude off the training grid',()=>{
 const point=values=>new Vector3(...values.slice(0,3))
 for(const style of model.styles){
  const settings={style,sway:68,dip:42,bpm:103}
  const sample=(u,params={})=>predictTrajectory({...settings,...params},u)
  const range=params=>Math.max(...Array.from({length:64},(_,i)=>sample(i/64,params)[1]))
  assert.ok(range({sway:97,dip:94})>range({sway:18,dip:9})+.06,style)
  const a=sample(.213),b=sample(1.213)
  assert.ok(a.every((x,i)=>Math.abs(x-b[i])<1e-10))
  assert.ok(point(a).distanceTo(point(sample(.213,{bpm:148})))>.001,style)
 }
})

test('robot and wave change wrist and hip paths at equal travel and tempo, fixed arms stay fixed',t=>{
 const scene=new Scene(),fixture=createDetailedPoseFixture()
 t.after(()=>fixture.dispose())
 scene.add(fixture.mesh)
 scene.updateMatrixWorld(true)
 const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0]))
 const tracks={}
 for(const style of model.styles){
  const clip=makeMotion({motion:'compose',style,bpm:110,sway:68,dip:68,rightArm:'up'})
  const sample=u=>sampleIdle(clip,info,u*clip.idle.duration)
  assert.deepEqual(idleLoopErrors(clip),[])
  assert.deepEqual(sample(0),sample(1))
  const frames=Array.from({length:128},(_,i)=>sample(i/128))
  const x=frames.map(f=>f.pelvis.offset[0]),y=frames.map(f=>f.pelvis.offset[1])
  assert.ok(Math.abs(Math.max(...x)-Math.min(...x)-.28*.68)<1e-6)
  assert.ok(Math.abs(Math.max(...y)-Math.min(...y)-.242*.68)<1e-6)
  for(const f of frames){
   assert.ok(f.hands.right.position[1]>f.hands.left.position[1],style)
   assert.deepEqual(f.feet,frames[0].feet)
  }
  const dwell=x.filter(mm=>Math.abs(mm)>.9*.14*.68).length/x.length
  tracks[style]={dwell,x,y}
 }
 assert.ok(tracks.robot.dwell>tracks.wave.dwell+.07)
 const delta=(a,b)=>Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)/a.length)*1000
 const hipX=delta(tracks.robot.x,tracks.wave.x),hipY=delta(tracks.robot.y,tracks.wave.y)
 t.diagnostic(JSON.stringify({hipX,hipY,robot:tracks.robot.dwell,wave:tracks.wave.dwell}))
 assert.ok(hipX>12&&hipY>5)
 assert.ok(makeMotion({motion:'dance'}).idle.trajectory)
 for(const motion of ['walk','dogeza','wave','standing','bow'])assert.ok(!makeMotion({motion}).idle.trajectory)
})

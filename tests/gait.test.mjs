import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {evaluateTimeline} from '../src/authoring/quality.mjs'
import {Scene,Group} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig,captureBones,restoreBones} from '../src/vendor/render-pose.mjs'
import {authoringRig,applyAuthoredPose,sampleIdle,idleLoopErrors,footAt,gaitParams} from '../src/index.mjs'

// A low walk in place, as the host plays it while moving the avatar at 2 m/s.
const clip={id:'gait-test',version:'0',keys:{base:{
 pelvis:{offset:[0,-0.33,-0.06],rot:[0,18,0]},torso:{rot:[0,40,0]},head:{mode:'body'},
 feet:{left:{pos:[0.1,0]},right:{pos:[-0.1,0]}},knees:{out:4},legs:{maxExtension:0.995,maxKnee:150},
 hands:{left:{anchor:'shoulders',position:[0.12,-0.12,0.36],fingers:[-0.3,-0.4,0.85],palm:[-0.85,-0.3,0.2],point:'wrist'},
  right:{anchor:'shoulders',position:[-0.14,-0.17,0.3],fingers:[0.3,-0.45,0.8],palm:[0.85,-0.3,0.2],point:'wrist'}}}},
 idle:{duration:0.7,fps:30,base:'base',gait:{speed:2,stance:0.53,lift:0.07,toeOff:55}}}
const maxDiff=(a,b)=>{if(typeof a==='number')return Math.abs(a-b);if(Array.isArray(a))return Math.max(0,...a.map((v,i)=>maxDiff(v,b[i])));if(a&&typeof a==='object')return Math.max(0,...Object.keys(a).filter(k=>k!=='layers').map(k=>maxDiff(a[k],b?.[k])));return 0}
function body(){const scene=new Scene(),f=createDetailedPoseFixture(),g=new Group();g.add(f.mesh);scene.add(g);scene.updateMatrixWorld(true);return {f,rig:prepareRig(inspectHumanoidRigs(scene)[0])}}

test('gait: whole frames per loop; a loop that does not fit the frame rate is reported',()=>{
 assert.deepEqual(idleLoopErrors(clip),[])
 assert.equal(idleLoopErrors({...clip,idle:{...clip.idle,duration:0.71}}).length,1)
})

test('gait: a planted foot travels back at the walking speed, the swing returns it, never both feet up',()=>{
 const p=gaitParams(clip),D=clip.idle.duration,dt=1/600
 for(let i=0;i<600*D;i++){
  const u=i*dt/D,a=footAt(u,p,D),b=footAt(u+dt/D,p,D)
  if(a.phase==='stance'&&b.phase==='stance')assert.ok(Math.abs((a.z-b.z)/dt-p.speed)<1e-9,'planted foot speed')
  const r=footAt(u+.5,p,D);assert.ok(a.phase==='stance'||r.phase==='stance','one foot down')
 }
 assert.ok(maxDiff(footAt(0,p,D),footAt(1,p,D))<1e-12)
})

test('gait: the loop closes and the solved feet stay where the cycle puts them',()=>{
 const {rig}=body(),info=authoringRig(rig),D=clip.idle.duration
 assert.ok(maxDiff(sampleIdle(clip,info,0),sampleIdle(clip,info,D))<1e-9)
 const snap=captureBones(rig.skeleton),state={}
 for(let i=0;i<21;i++){
  restoreBones(snap);const m=applyAuthoredPose(rig,sampleIdle(clip,info,i/30),{origin:[0,0,0],headMode:'body',state})
  for(const s of ['left','right'])assert.ok(m.legs[s].footReachErrorMm<1,`${s} foot reached at frame ${i}`)
 }
 restoreBones(snap)
})

test('reject invalid timing, ignored layers and unsupported gait settings before bake',()=>{
 for(const delta of [{duration:0},{duration:-.7},{fps:0},{fps:'30'},{sway:{}},{breath:{}},
  {gait:null},{gait:{speed:-2}},{gait:{stance:.2}},{gait:{toeOff:80}},{gait:{lift:NaN}},{gait:{typo:1}}]){
  assert.ok(idleLoopErrors({...clip,idle:{...clip.idle,...delta}}).length,JSON.stringify(delta))
 }
})

const crouch=kind=>JSON.parse(readFileSync(new URL('../specs/crouch-'+kind+'.v1.json',import.meta.url)))
test('crouch pair shares the same upper body and pelvis and closes at each duration',()=>{
 const idle=crouch('idle'),walk=crouch('walk')
 const {f,rig}=body(),info=authoringRig(rig)
 for(const key of ['hands','elbows','pelvis','torso','head'])assert.deepEqual(idle.keys.base[key],walk.keys.base[key])
 for(const c of [idle,walk]){
  assert.deepEqual(idleLoopErrors(c),[])
  assert.deepEqual(sampleIdle(c,info,0),sampleIdle(c,info,c.idle.duration))
 }
 f.dispose()
})

test('crouch walk: fixed 2 m/s cancels stance on the reference body, wrong speed still fails',()=>{
 const c=crouch('walk'),{f,rig}=body(),info=authoringRig(rig)
 function run(speed){
  const state={}
  return evaluateTimeline(rig,c,{fps:60,total:c.idle.duration,hostPose:()=>f.idle(0),solve(t){
   const frame=sampleIdle(c,info,t)
   return {frame,result:applyAuthoredPose(rig,frame,{headMode:'body',state,origin:[0,0,speed*t]})}
  }})
 }
 const good=run(2)
 assert.ok(good.maxSlide<.01)
 assert.deepEqual(good.verdicts.filter(v=>['warn','fail'].includes(v.status)),[])
 assert.ok(run(1.5).maxSlide>8)
 f.dispose()
})

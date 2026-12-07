import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {Scene,Group,Vector3,AnimationMixer} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMHumanoid} from '@pixiv/three-vrm-core'
import {VRMAnimationLoaderPlugin,createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig,captureBones,restoreBones} from '../src/vendor/render-pose.mjs'
import {authoringRig,applyAuthoredPose,sampleIdle,idleWeights,idleLoopErrors,breathCurve,mergeKey} from '../src/index.mjs'

const root=fileURLToPath(new URL('..',import.meta.url))
const clip=JSON.parse(readFileSync(join(root,'specs/standing-idle.v1.json'),'utf8'))
const VRMA=join(root,'exports/vrma/standing_idle.vrma')
function body(){const scene=new Scene(),f=createDetailedPoseFixture(),g=new Group();g.add(f.mesh);scene.add(g);scene.updateMatrixWorld(true);return {scene,f,rig:prepareRig(inspectHumanoidRigs(scene)[0])}}
const maxDiff=(a,b)=>{if(typeof a==='number')return Math.abs(a-b);if(Array.isArray(a))return Math.max(0,...a.map((v,i)=>maxDiff(v,b[i])));if(a&&typeof a==='object')return Math.max(0,...Object.keys(a).filter(k=>k!=='layers').map(k=>maxDiff(a[k],b?.[k])));return 0}

test('idle spec: every layer closes on the loop; broken periods are reported',()=>{
 assert.deepEqual(idleLoopErrors(clip),[])
 const bad=structuredClone(clip);bad.idle.breath.period=3;bad.idle.sway.from='nope'
 const errors=idleLoopErrors(bad)
 assert.ok(errors.some(e=>/breath period 3/.test(e)));assert.ok(errors.some(e=>/missing key nope/.test(e)))
})

test('breath curve: exhaled at the ends, inhaled at the turn, no step anywhere',()=>{
 assert.equal(breathCurve(0),0);assert.equal(breathCurve(.42,.42),1);assert.ok(breathCurve(.999)<1e-4)
 let worst=0;for(let i=1;i<=1000;i++)worst=Math.max(worst,Math.abs(breathCurve(i/1000)-breathCurve((i-1)/1000)))
 assert.ok(worst<.006,'largest step '+worst)
})

test('partial keys merge over the base: objects merge, arrays replace',()=>{
 const m=mergeKey({pelvis:{offset:[0,1,0],rot:[1,2,3]},feet:{left:{pos:[1,0]}}},{pelvis:{offset:[5,5,5]}})
 assert.deepEqual(m,{pelvis:{offset:[5,5,5],rot:[1,2,3]},feet:{left:{pos:[1,0]}}})
})

test('idle sampling: the loop end is the loop start and neighbouring frames are close',()=>{
 const {f,rig}=body(),info=authoringRig(rig),D=clip.idle.duration
 assert.ok(maxDiff(sampleIdle(clip,info,0),sampleIdle(clip,info,D))<1e-9)
 let worst=0;for(let i=1;i<=D*60;i++)worst=Math.max(worst,maxDiff(sampleIdle(clip,info,i/60),sampleIdle(clip,info,(i-1)/60)))
 assert.ok(worst<.25,'largest frame-to-frame change '+worst)
 const w=idleWeights(clip,D*.25);assert.ok(w.sway>.99,'weight fully on the right a quarter in')
 f.dispose()
})

test('standing idle: arms a little open, soft elbows and knees, feet planted',()=>{
 const {f,rig}=body(),info=authoringRig(rig),b=rig.bones,snap=captureBones(rig.skeleton),state={}
 const P=bone=>bone.getWorldPosition(new Vector3())
 const feet0=[];let first=true
 for(let i=0;i<=clip.idle.duration*10;i++){
  restoreBones(snap);const m=applyAuthoredPose(rig,sampleIdle(clip,info,i/10),{origin:[0,0,0],headMode:'body',state})
  for(const [side,sign] of [['left',1],['right',-1]]){
   const u=P(b[side+'LowerArm']).sub(P(b[side+'UpperArm']))
   const abd=Math.atan2(u.x*sign,-u.y)*180/Math.PI
   assert.ok(abd>11&&abd<17,`${side} upper arm ${abd.toFixed(1)}° off vertical`)
   assert.ok(m.arms[side].elbowFlexDeg>6&&m.arms[side].elbowFlexDeg<20)
   assert.ok(m.legs[side].kneeFlexDeg>2&&m.legs[side].kneeFlexDeg<14)
  }
  const fp=[P(b.leftFoot),P(b.rightFoot)];if(first){feet0.push(...fp);first=false}
  fp.forEach((p,j)=>assert.ok(p.distanceTo(feet0[j])<1e-4,'foot moved'))
 }
 restoreBones(snap);f.dispose()
})

test('baked .vrma is current with the spec (rebaking gives the same bytes)',()=>{
 const dir=mkdtempSync(join(tmpdir(),'idle-vrma-')),out=join(dir,'a.vrma')
 try{
  const r=spawnSync(process.execPath,['scripts/bake-idle-vrma.mjs','specs/standing-idle.v1.json','--out',out],{cwd:root,encoding:'utf8'})
  assert.equal(r.status,0,r.stderr)
  assert.ok(readFileSync(out).equals(readFileSync(VRMA)),'exports/vrma/standing_idle.vrma is stale: npm run bake:idle')
 }finally{rmSync(dir,{recursive:true,force:true})}
})

test('baked .vrma plays through three-vrm-animation as the solver posed it',async()=>{
 const buf=readFileSync(VRMA),ab=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)
 const json=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)).toString())
 assert.equal(json.extensions.VRMC_vrm_animation.specVersion,'1.0')
 const bones=Object.keys(json.extensions.VRMC_vrm_animation.humanoid.humanBones)
 for(const name of ['hips','spine','chest','neck','head','leftUpperArm','rightHand','leftUpperLeg','rightFoot','leftThumbMetacarpal','rightLittleDistal'])assert.ok(bones.includes(name),name)
 const loader=new GLTFLoader();loader.register(p=>new VRMAnimationLoaderPlugin(p))
 const gltf=await new Promise((res,rej)=>loader.parse(ab,'',res,rej)),anim=gltf.userData.vrmAnimations[0]
 const {scene,f,rig}=body(),info=authoringRig(rig),byName=new Map(rig.skeleton.bones.map(x=>[x.name,x]))
 const alias={leftThumbMetacarpal:'leftThumbProximal',leftThumbProximal:'leftThumbIntermediate',rightThumbMetacarpal:'rightThumbProximal',rightThumbProximal:'rightThumbIntermediate'}
 const human={};for(const name of bones){const bone=byName.get(alias[name]??name);if(bone)human[name]={node:bone}}
 const humanoid=new VRMHumanoid(human),holder=f.mesh.parent;holder.add(humanoid.normalizedHumanBonesRoot)
 const vrmClip=createVRMAnimationClip(anim,{humanoid,scene:holder,meta:{metaVersion:'1'},expressionManager:null,lookAt:null})
 assert.ok(Math.abs(vrmClip.duration-clip.idle.duration)<1e-6)
 const mixer=new AnimationMixer(holder);mixer.clipAction(vrmClip).play()
 const snap=captureBones(rig.skeleton),state={},D=clip.idle.duration
 for(let i=0;i<D*30;i++){restoreBones(snap);applyAuthoredPose(rig,sampleIdle(clip,info,i/30),{origin:[0,0,0],headMode:'body',state})}
 let worst=0
 for(const t of [0,1.5,3.3,5,7.9]){
  restoreBones(snap);applyAuthoredPose(rig,sampleIdle(clip,info,t),{origin:[0,0,0],headMode:'body',state});scene.updateMatrixWorld(true)
  const want=['leftHand','rightHand','leftFoot','rightFoot','head'].map(n=>byName.get(n).getWorldPosition(new Vector3()))
  restoreBones(snap);mixer.setTime(t);humanoid.update();scene.updateMatrixWorld(true)
  ;['leftHand','rightHand','leftFoot','rightFoot','head'].forEach((n,j)=>{worst=Math.max(worst,byName.get(n).getWorldPosition(new Vector3()).distanceTo(want[j]))})
 }
 assert.ok(worst<.0005,'played pose differs from the solver by '+(worst*1000).toFixed(2)+' mm')
 restoreBones(snap);f.dispose()
})

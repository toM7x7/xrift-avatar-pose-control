// Read a baked idle .vrma back the way XRift does (GLTFLoader + VRMAnimationLoaderPlugin +
// createVRMAnimationClip on a VRM humanoid), play it on the built-in test body and compare
// with the authoring solver: same hands, feet and head to a fraction of a millimetre, a loop
// that closes, feet that stay put, soles on the ground. Also plays it at other body sizes.
// Usage: node scripts/check-idle-vrma.mjs [exports/vrma/standing_idle.vrma] [specs/standing-idle.v1.json]
import {readFileSync} from 'node:fs'
import {Scene,Group,Vector3,AnimationMixer,LoopRepeat} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMHumanoid} from '@pixiv/three-vrm-core'
import {VRMAnimationLoaderPlugin,createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig,captureBones,restoreBones} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {applyAuthoredPose} from '../src/authoring/solve.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'

const args=process.argv.slice(2)
const file=args.find(a=>a.endsWith('.vrma'))??'exports/vrma/standing_idle.vrma'
const clipSpec=JSON.parse(readFileSync(args.find(a=>a.endsWith('.json'))??'specs/standing-idle.v1.json','utf8'))
const buf=readFileSync(file),ab=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)
const loader=new GLTFLoader();loader.register(p=>new VRMAnimationLoaderPlugin(p))
const gltf=await new Promise((res,rej)=>loader.parse(ab,'',res,rej))
const vrmAnimation=gltf.userData.vrmAnimations?.[0];if(!vrmAnimation)throw new Error('no VRM animation in '+file)

const VRM_NAMES={leftThumbMetacarpal:'leftThumbProximal',leftThumbProximal:'leftThumbIntermediate',rightThumbMetacarpal:'rightThumbProximal',rightThumbProximal:'rightThumbIntermediate'}
// Other proportions: bone offsets scaled per region (the skin is ignored; only joints are read).
const REGION=n=>/UpperLeg|LowerLeg|Foot|Toes/.test(n)?'legs':/Shoulder|Arm|Hand|Thumb|Index|Middle|Ring|Little/.test(n)?'arms':/neck|head/i.test(n)?'head':'torso'
function body(shape=1){
 const k=typeof shape==='number'?{legs:shape,arms:shape,torso:shape,head:shape}:shape
 const scene=new Scene(),f=createDetailedPoseFixture(),root=new Group();root.add(f.mesh);scene.add(root)
 const byName=new Map(f.mesh.skeleton.bones.map(b=>[b.name,b]))
 for(const b of f.mesh.skeleton.bones){const r=b.name==='hips'?'legs':REGION(b.name);b.position.multiplyScalar(k[r])}
 scene.updateMatrixWorld(true)
 const roles=['hips','spine','chest','upperChest','neck','head']
 for(const s of ['left','right']){for(const p of ['Shoulder','UpperArm','LowerArm','Hand','UpperLeg','LowerLeg','Foot','Toes'])roles.push(s+p);for(const fn of ['Thumb','Index','Middle','Ring','Little'])for(const seg of fn==='Thumb'?['Metacarpal','Proximal','Distal']:['Proximal','Intermediate','Distal'])roles.push(s+fn+seg)}
 const human={};for(const r of roles){const b=byName.get(VRM_NAMES[r]??r);if(b)human[r]={node:b}}
 const humanoid=new VRMHumanoid(human);root.add(humanoid.normalizedHumanBonesRoot)
 const vrm={humanoid,scene:root,meta:{metaVersion:'1'},expressionManager:null,lookAt:null}
 const clip=createVRMAnimationClip(vrmAnimation,vrm)
 const mixer=new AnimationMixer(root),action=mixer.clipAction(clip);action.setLoop(LoopRepeat,Infinity);action.play()
 const P=name=>byName.get(name).getWorldPosition(new Vector3())
 const at=t=>{mixer.setTime(t);humanoid.update();scene.updateMatrixWorld(true)}
 return {scene,f,root,byName,humanoid,clip,mixer,at,P}
}

// 1. Round trip on the bake body: VRMA through three-vrm vs. the solver.
const A=body(1)
const rig=prepareRig(inspectHumanoidRigs(A.scene)[0]),info=authoringRig(rig)
const POINTS=['leftHand','rightHand','leftFoot','rightFoot','head','leftLowerArm','rightLowerArm','leftIndexDistal','rightLittleDistal','hips']
const D=clipSpec.idle.duration
let worst=0,worstAt=null
const rest=captureBones(rig.skeleton),state={}
for(let i=0;i<D*30;i++){restoreBones(rest);applyAuthoredPose(rig,sampleIdle(clipSpec,info,i/30),{origin:[0,0,0],headMode:'body',state})} // warm continuity like the bake
for(let i=0;i<=D*30;i+=3){
 const t=i/30
 restoreBones(rest);applyAuthoredPose(rig,sampleIdle(clipSpec,info,t%D),{origin:[0,0,0],headMode:'body',state});A.scene.updateMatrixWorld(true)
 const solved=Object.fromEntries(POINTS.map(n=>[n,A.P(n)]))
 restoreBones(rest);A.at(Math.min(t,D-1e-6))
 for(const n of POINTS){const d=solved[n].distanceTo(A.P(n))*1000;if(d>worst){worst=d;worstAt=`${n} t=${t.toFixed(2)}`}}
}
console.log(`round trip (three-vrm-animation vs solver): worst ${worst.toFixed(3)} mm at ${worstAt}`)
console.log(`clip duration ${A.clip.duration.toFixed(3)} s, ${A.clip.tracks.length} tracks`)

// 2. Loop closes, feet planted, soles on the ground, at several sizes.
const SHAPES={'small 0.75':.75,'standard':1,'tall 1.3':1.3,'long legs':{legs:1.15,arms:.95,torso:.9,head:1},'chibi':{legs:.55,arms:.6,torso:.75,head:1.4},'long arms':{legs:1,arms:1.15,torso:1,head:1}}
for(const [label,shape] of Object.entries(SHAPES)){
 const B=body(shape),soles=[],slide=[]
 const sole=()=>['leftFoot','rightFoot'].map(n=>B.P(n))
 B.at(0);const first=Object.fromEntries(POINTS.map(n=>[n,B.P(n)])),feet0=sole()
 B.at(D-1e-4);let seam=0;for(const n of POINTS)seam=Math.max(seam,first[n].distanceTo(B.P(n))*1000)
 for(let i=0;i<=D*60;i++){B.at(i/60);const fp=sole();soles.push(...fp.map(p=>p.y));slide.push(Math.max(...fp.map((p,j)=>Math.hypot(p.x-feet0[j].x,p.z-feet0[j].z)*1000)))}
 const restAnkle=.07*(typeof shape==='number'?shape:shape.legs)
 console.log(`${label.padEnd(10)}: seam ${seam.toFixed(3)} mm, ankle height ${(Math.min(...soles)*1000).toFixed(1)}..${(Math.max(...soles)*1000).toFixed(1)} mm (rest ${(restAnkle*1000).toFixed(1)}), feet drift max ${Math.max(...slide).toFixed(2)} mm`)
}

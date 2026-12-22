// Read a baked idle .vrma back the way XRift does (GLTFLoader + VRMAnimationLoaderPlugin +
// createVRMAnimationClip on a VRM humanoid), play it on the built-in test body and compare
// with the authoring solver: same hands, feet and head to a fraction of a millimetre, a loop
// that closes, feet that stay put, soles on the ground. Also plays it at other body sizes.
// Usage: node scripts/check-idle-vrma.mjs [exports/vrma/standing_idle.vrma] [specs/standing-idle.v1.json]
import {readFileSync} from 'node:fs'
import {Scene,Group,Vector3,AnimationMixer,LoopOnce} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMHumanoid} from '@pixiv/three-vrm-core'
import {VRMAnimationLoaderPlugin,createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig,captureBones,restoreBones} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {applyAuthoredPose} from '../src/authoring/solve.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {footAt,gaitParams} from '../src/authoring/gait.mjs'
import {planEngineClip} from '../src/authoring/engine-clip.mjs'
import {sample} from '../src/body/gait.mjs'
import {forward} from '../src/body/body.mjs'
import {danceStep} from '../src/authoring/master-dance.mjs'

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
 const mixer=new AnimationMixer(root),action=mixer.clipAction(clip);action.setLoop(LoopOnce,1);action.clampWhenFinished=true;action.play()
 const P=name=>byName.get(name).getWorldPosition(new Vector3())
 const at=t=>{action.paused=false;mixer.setTime(t);humanoid.update();scene.updateMatrixWorld(true)}
 return {scene,f,root,byName,humanoid,clip,mixer,at,P}
}

// 1. Round trip on the bake body: VRMA through three-vrm vs. the solver.
const A=body(1)
const rig=prepareRig(inspectHumanoidRigs(A.scene)[0]),info=authoringRig(rig)
const POINTS=['leftHand','rightHand','leftFoot','rightFoot','head','leftLowerArm','rightLowerArm','leftIndexDistal','rightLittleDistal','hips']
const D=clipSpec.idle.duration,fps=clipSpec.idle.fps??30,N=Math.round(D*fps)
const plan=clipSpec.idle.engine?planEngineClip(clipSpec):null
const gait=clipSpec.idle.gait?gaitParams(clipSpec):plan?{speed:clipSpec.idle.engine.speed}:null
// The whole time the plan keeps this foot down, landing and push-off included.
const stands=(u,j)=>{
 if(!plan)return footAt(u+j*.5,gait,D).phase==='stance'
 return sample(plan,u*D).tag[['left','right'][j]].on
}
const balance=clipSpec.idle.masterBalance??clipSpec.idle.learned
const oneLeg=['R62','R64','R67','R70','R75','R78'].includes(balance)
const stepTouch=clipSpec.idle.masterDance==='A71'
const report={duration:A.clip.duration,tracks:A.clip.tracks.length,shapes:{}}
const json=args.includes('--json')
const log=(...args)=>{if(!json)console.log(...args)}
let worst=0,worstAt=null
const rest=captureBones(rig.skeleton),state={}
if(!plan)for(let i=0;i<N;i++){restoreBones(rest);applyAuthoredPose(rig,sampleIdle(clipSpec,info,i/fps),{origin:[0,0,0],headMode:'body',state})} // warm continuity like the bake
for(let i=0;i<=N;i++){
 const t=i===N?D:i/fps
 let solved
 if(plan){const {p}=forward(plan.body,sample(plan,t%D));solved=Object.fromEntries(POINTS.map(n=>[n,p[n]]))}
 else{restoreBones(rest);applyAuthoredPose(rig,sampleIdle(clipSpec,info,t%D),{origin:[0,0,0],headMode:'body',state});A.scene.updateMatrixWorld(true);solved=Object.fromEntries(POINTS.map(n=>[n,A.P(n)]))}
 restoreBones(rest);A.at(i===N?A.clip.duration:t)
 for(const n of POINTS){const d=solved[n].distanceTo(A.P(n))*1000;if(!Number.isFinite(d))throw new Error('non-finite joint position');if(d>worst){worst=d;worstAt=`${n} t=${t.toFixed(2)}`}}
}
log(`round trip (three-vrm-animation vs solver): worst ${worst.toFixed(3)} mm at ${worstAt}`)
log(`clip duration ${A.clip.duration.toFixed(3)} s, ${A.clip.tracks.length} tracks`)

// For a mixed routine read the support schedule from the source score.
// Ankle motion during a heel lift is intentional. Compare toe contacts,
// and for each flight compare the landing back to its own takeoff mark.
const routine=clipSpec.idle.routine
const steps=Math.ceil(D*Math.max(60,fps)-1e-8)
const contacts=routine&&Array.from({length:steps+1},(_,i)=>{
 const t=D*i/steps
 const step=routine.find(s=>t<s.start+s.length)??routine.at(-1)
 const f=sampleIdle(clipSpec,info,t%D)
 const flying=step.air?.segments.some(s=>t-step.start>s.start+1e-7&&t-step.start<s.end-1e-7)
 return ['left','right'].map(side=>flying?'air':(f.feet?.[side]?.lift??0)>.0005?'step':'plant')
})
const flights=routine?.reduce((sum,s)=>sum+(s.air?.segments.length??0),0)??0

// 2. Loop closes, feet planted, soles on the ground, at several sizes.
const SHAPES={'small 0.75':.75,'standard':1,'tall 1.3':1.3,'long legs':{legs:1.15,arms:.95,torso:.9,head:1},'chibi':{legs:.55,arms:.6,torso:.75,head:1.4},'long arms':{legs:1,arms:1.15,torso:1,head:1}}
for(const [label,shape] of Object.entries(SHAPES)){
 const B=body(shape),soles=[],slide=[]
 const sole=()=>['leftFoot','rightFoot'].map(n=>B.P(n))
 B.at(0);const first=Object.fromEntries(POINTS.map(n=>[n,B.P(n)])),feet0=sole()
 B.at(B.clip.duration);let seam=0;for(const n of POINTS)seam=Math.max(seam,first[n].distanceTo(B.P(n))*1000)
 // An ankle moves when the heel lifts. Measure the planted ball instead, adding
 // the same fixed world speed for every retargeted body (not scaled per avatar).
 const planted=[null,null]
 const previous=[null,null],landings=[]
 for(let i=0;i<=steps;i++){
  const t=D*i/steps
  B.at(i===steps?B.clip.duration:t)
  const fp=sole()
  soles.push(...fp.map(p=>p.y))
  if(contacts){
   for(const [j,name] of ['leftToes','rightToes'].entries()){
    const phase=contacts[i][j]
    if(phase!=='plant'){previous[j]=null;continue}
    const toe=B.P(name)
    const delta=from=>Math.hypot(toe.x-from.x,toe.z-from.z)*1000
    if(previous[j])slide.push(delta(previous[j]))
    if(contacts[i-1]?.[j]==='air'&&planted[j])landings.push(delta(planted[j]))
    planted[j]=previous[j]=toe
   }
  }else if(oneLeg){
   // These takes have a single supporting leg and a timed right foot lift.
   // Measure the left throughout. For the side lunge, the right has an
   // additional stationary plant. Always verify the return to its origin.
   const u=i/steps
   slide.push(fp[0].distanceTo(feet0[0])*1000)
   if(balance==='R78'&&u>=.355&&u<=.65){
    planted[1]??=fp[1]
    slide.push(fp[1].distanceTo(planted[1])*1000)
   }else if(balance==='R78'?(u<=.169||u>=.831):(u<=.214||u>=.786)){
    slide.push(fp[1].distanceTo(feet0[1])*1000)
   }
  }else if(stepTouch){
   // Contact windows come from the authored score, never inferred from drift.
   // Both ankles are flat in stance. Track each one from its own touchdown.
   const step=danceStep(8*i/steps)
   for(const [j,side] of ['left','right'].entries()){
    if(step[side].lift>.0005){planted[j]=null;continue}
    planted[j]??=fp[j]
    slide.push(fp[j].distanceTo(planted[j])*1000)
   }
  }else if(!gait)slide.push(Math.max(...fp.map((p,j)=>Math.hypot(p.x-feet0[j].x,p.z-feet0[j].z)*1000)))
  else for(const [j,name] of ['leftToes','rightToes'].entries()){
   if(!stands(i/steps%1,j)){planted[j]=null;continue}
   // Planned feet roll on the sole, so follow the point of the sole under the ball; authored ones turn about the toe joint.
   const side=['left','right'][j],toe=plan?B.byName.get(side+'Foot').localToWorld(plan.body.legs[side].ball.clone().multiplyScalar(typeof shape==='number'?shape:shape.legs)):B.P(name)
   toe.z+=gait.speed*t
   planted[j]??=toe
   slide.push(Math.hypot(toe.x-planted[j].x,toe.z-planted[j].z)*1000)
  }
 }
 const restAnkle=.07*(typeof shape==='number'?shape:shape.legs)
 if(landings.length!==2*flights)throw Error('missing takeoff or landing sample')
 report.shapes[label]={seamMm:seam,driftMm:Math.max(...slide),...(flights?{flights,landingMm:Math.max(...landings)}:{})}
 if(flights)log(label+' landing drift '+Math.max(...landings).toFixed(3)+' mm')
 B.f.dispose()
 log(`${label.padEnd(10)}: seam ${seam.toFixed(3)} mm, ankle height ${(Math.min(...soles)*1000).toFixed(1)}..${(Math.max(...soles)*1000).toFixed(1)} mm (rest ${(restAnkle*1000).toFixed(1)}), ${gait?'stance drift at fixed speed':'feet drift max'} ${Math.max(...slide).toFixed(2)} mm`)
}

A.f.dispose()
report.worstMm=worst
report.worstAt=worstAt
report.speedMps=gait?.speed??0
report.ok=Number.isFinite(worst)&&worst<.5&&Math.abs(A.clip.duration-D)<1e-5&&
 Object.values(report.shapes).every(s=>s.seamMm<.01&&Number.isFinite(s.driftMm))&&report.shapes.standard.driftMm<2&&(!flights||report.shapes.standard.landingMm<2)
if(json)console.log(JSON.stringify(report))
if(!report.ok)process.exitCode=1

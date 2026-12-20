// Bake an idle loop (specs/<id>.v1.json with an `idle` block) into a VRM Animation (.vrma).
//
// The pose is solved by the authoring solver on the built-in test body (identity rest,
// T-pose, facing +Z, like a normalized VRM 1.0 humanoid), so every bone's local rotation
// IS its normalized humanoid rotation. The file carries those rotations for every
// humanoid bone plus the hips translation, sampled at clip.idle.fps over one loop; the
// last sample equals the first. No private avatar is involved.
//
import {Scene,Group,Quaternion,Vector3} from 'three'
import {createDetailedPoseFixture} from '../vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig,captureBones,restoreBones} from '../vendor/render-pose.mjs'
import {authoringRig} from './rig.mjs'
import {applyAuthoredPose} from './solve.mjs'
import {sampleIdle,idleLoopErrors} from './idle.mjs'

// VRM 1.0 humanoid bone → fixture bone. The fixture's thumb has three segments named like VRM 0.x
// (Proximal/Intermediate/Distal); VRM 1.0 calls them Metacarpal/Proximal/Distal.
const CENTER=['hips','spine','chest','upperChest','neck','head']
const LIMB=['Shoulder','UpperArm','LowerArm','Hand','UpperLeg','LowerLeg','Foot','Toes']
const FINGER={Thumb:[['Metacarpal','Proximal'],['Proximal','Intermediate'],['Distal','Distal']]}
for(const f of ['Index','Middle','Ring','Little'])FINGER[f]=[['Proximal','Proximal'],['Intermediate','Intermediate'],['Distal','Distal']]
const MAP=[...CENTER.map(n=>[n,n])]
for(const s of ['left','right']){for(const p of LIMB)MAP.push([s+p,s+p]);for(const [f,segs] of Object.entries(FINGER))for(const [vrm,fix] of segs)MAP.push([s+f+vrm,s+f+fix])}


/** Bake a trusted lab spec in Node or a browser worker. No input avatar is required. */
export function bakeVrma(clip,log=null){
 const errors=idleLoopErrors(clip)
 if(errors.length)throw new Error(errors.join('\n'))
 const scene=new Scene(),f=createDetailedPoseFixture(),root=new Group();root.add(f.mesh);scene.add(root);scene.updateMatrixWorld(true)
 const rig=prepareRig(inspectHumanoidRigs(scene)[0]),info=authoringRig(rig)
 const byName=new Map(rig.skeleton.bones.map(b=>[b.name,b]))
 const bones=MAP.map(([vrm,fix])=>({vrm,bone:byName.get(fix)})).filter(x=>x.bone)
 const missing=MAP.filter(([,fix])=>!byName.has(fix)).map(([v])=>v);if(missing.length)console.warn('not in the test body:',missing.join(','))
 for(const {vrm,bone} of bones)if(bone.quaternion.angleTo(new Quaternion())>1e-9)throw new Error(`rest of ${vrm} is not identity: the bake assumes a normalized rest`)
 const rest=captureBones(rig.skeleton)
 const restPos=new Map(bones.map(({vrm,bone})=>[vrm,bone.position.clone()]))
 const hips=byName.get('hips'),restHips=hips.getWorldPosition(new Vector3())

 const fps=clip.idle.fps??30,D=clip.idle.duration,N=Math.round(D*fps)
 const options={origin:[0,0,0],heading:0,headMode:'body',state:{}}
 function solveAt(t,source=clip){restoreBones(rest);rig.skeleton.update();const frame=sampleIdle(source,info,t);const result=applyAuthoredPose(rig,frame,options);root.updateMatrixWorld(true);return {frame,result}}
 // Warm the solver's continuity state over one loop so the recorded loop starts where it ends.
 // A rebound can be edited independently after launch. The prior
 // arm swivel at the loop seam must not leak that later decision into
 // the initial aim. Use the same warm-up as the unedited take. Only
 // the recorded pass uses the new side. Never mutate the input.
 const changesSide=s=>s.air?.court&&s.air.replySide&&s.air.replySide!==s.air.side
 const seq=clip.idle.routine
 const warm=seq?.some(changesSide)?{...clip,idle:{...clip.idle,
  routine:seq.map(s=>changesSide(s)?{...s,air:{...s.air,replySide:s.air.side}}:s)}}:clip
 for(let i=0;i<N;i++)solveAt(i/fps,warm)
 const samples=[]
 for(let i=0;i<=N;i++){
  if(i===N&&(clip.idle.gait||clip.idle.repeatFirstFrame)){
   // The solver can retain IK history. Close on the recorded pose, allowing
   // independent quaternion signs for the shortest path into the final key.
   samples.push({...samples[0],t:D,q:samples[0].q.map(q=>q.clone())})
   break
  }
  const t=i===N?D:i/fps,{result}=solveAt(i===N?0:t)
  samples.push({t,q:bones.map(({bone})=>bone.quaternion.clone()),hips:hips.getWorldPosition(new Vector3()),metrics:result})
 }
 restoreBones(rest)

 // Keep quaternion signs continuous so linear sampling never takes the long way round.
 for(let j=0;j<bones.length;j++)for(let i=1;i<samples.length;i++){const a=samples[i-1].q[j],b=samples[i].q[j];if(a.dot(b)<0)b.set(-b.x,-b.y,-b.z,-b.w)}

 // ---- write the .vrma (glTF binary) --------------------------------------------------
 const nodes=[],nodeOf=new Map()
 for(const {vrm,bone} of bones){nodeOf.set(bone,nodes.length);nodes.push({name:vrm,translation:restPos.get(vrm).toArray().map(v=>+v.toFixed(6))})}
 for(const {bone} of bones){const kids=bones.filter(x=>x.bone.parent===bone).map(x=>nodeOf.get(x.bone));if(kids.length)nodes[nodeOf.get(bone)].children=kids}
 const chunks=[],accessors=[],bufferViews=[];let byteLength=0
 function addAccessor(array,type,extra={}){
  const bytes=new Uint8Array(array.buffer,array.byteOffset,array.byteLength),pad=(4-(bytes.length%4))%4
  bufferViews.push({buffer:0,byteOffset:byteLength,byteLength:bytes.length});chunks.push(bytes,new Uint8Array(pad));byteLength+=bytes.length+pad
  const n={SCALAR:1,VEC3:3,VEC4:4}[type];accessors.push({bufferView:bufferViews.length-1,componentType:5126,count:array.length/n,type,...extra});return accessors.length-1
 }
 const times=new Float32Array(samples.map(s=>s.t))
 const input=addAccessor(times,'SCALAR',{min:[times[0]],max:[times.at(-1)]})
 const channels=[],samplers=[]
 // A channel that never moves is written as one key (like the host's own files do for fingers).
 const still=j=>samples.every(s=>s.q[j].angleTo(samples[0].q[j])<1e-5)
 const single=addAccessor(new Float32Array([0]),'SCALAR',{min:[0],max:[0]})
 bones.forEach(({vrm},j)=>{
  const constant=still(j),src=constant?[samples[0]]:samples,v=new Float32Array(src.length*4)
  src.forEach((s,i)=>{const q=s.q[j];v.set([q.x,q.y,q.z,q.w],i*4)})
  samplers.push({input:constant?single:input,output:addAccessor(v,'VEC4'),interpolation:'LINEAR'});channels.push({sampler:samplers.length-1,target:{node:j,path:'rotation'}})
 })
 {const v=new Float32Array(samples.length*3);samples.forEach((s,i)=>v.set(s.hips.toArray(),i*3))
  samplers.push({input,output:addAccessor(v,'VEC3'),interpolation:'LINEAR'});channels.push({sampler:samplers.length-1,target:{node:nodeOf.get(hips),path:'translation'}})}
 const humanBones=Object.fromEntries(bones.map(({vrm},j)=>[vrm,{node:j}]))
 const gltf={
  asset:{version:'2.0',generator:'xrift-avatar-pose-control bake-idle-vrma',copyright:clip.copyright??undefined},
  extensionsUsed:['VRMC_vrm_animation'],
  extensions:{VRMC_vrm_animation:{specVersion:'1.0',humanoid:{humanBones}}},
  scene:0,scenes:[{nodes:[nodeOf.get(hips)]}],nodes,
  animations:[{name:clip.id,channels,samplers}],
  accessors,bufferViews,buffers:[{byteLength}],
 }
 const json=new TextEncoder().encode(JSON.stringify(gltf))
 const padded=Math.ceil(json.length/4)*4
 const total=12+8+padded+8+byteLength
 const bytes=new Uint8Array(total),view=new DataView(bytes.buffer)
 const word=(offset,value)=>view.setUint32(offset,value,true)
 word(0,0x46546C67);word(4,2);word(8,total)
 word(12,padded);word(16,0x4E4F534A)
 bytes.set(json,20);bytes.fill(0x20,20+json.length,20+padded)
 word(20+padded,byteLength);word(24+padded,0x004E4942)
 let cursor=28+padded
 for(const chunk of chunks){bytes.set(chunk,cursor);cursor+=chunk.byteLength}
 if(log){
  // ---- what went in --------------------------------------------------------------------
  const deg=r=>r*180/Math.PI
  const armAngles=s=>{const P=n=>byName.get(n).getWorldPosition(new Vector3());const sh=P(s+'UpperArm'),el=P(s+'LowerArm'),ha=P(s+'Hand'),out=s==='left'?1:-1,up=el.clone().sub(sh),fo=ha.clone().sub(el);return {abd:deg(Math.atan2(up.x*out,-up.y)),flex:deg(Math.atan2(up.z,-up.y)),elbow:deg(up.angleTo(fo))}}
  solveAt(0);const a0={left:armAngles('left'),right:armAngles('right')}
  const knees=samples.map(s=>Math.max(s.metrics.legs.left.kneeFlexDeg,s.metrics.legs.right.kneeFlexDeg))
  const hx=samples.map(s=>s.hips.x),hy=samples.map(s=>s.hips.y),hz=samples.map(s=>s.hips.z)
  const range=a=>`${(Math.min(...a)*100).toFixed(2)}..${(Math.max(...a)*100).toFixed(2)} cm`
  log(`${total} bytes  ${samples.length} samples @${fps}fps  ${D}s  ${bones.length} bones (${bones.filter((_,j)=>still(j)).length} still)`)
  log(`arms at t=0  L abd ${a0.left.abd.toFixed(1)}° flex ${a0.left.flex.toFixed(1)}° elbow ${a0.left.elbow.toFixed(1)}°  R abd ${a0.right.abd.toFixed(1)}° flex ${a0.right.flex.toFixed(1)}° elbow ${a0.right.elbow.toFixed(1)}°`)
  log(`hips x ${range(hx)}  y ${range(hy)} (rest ${(restHips.y*100).toFixed(1)})  z ${range(hz)}   knee flex max ${Math.max(...knees).toFixed(1)}°`)
  log(`hand reach error max ${Math.max(...samples.flatMap(s=>['left','right'].map(x=>s.metrics.arms?.[x]?.reachErrorMm??0))).toFixed(2)} mm`)
  restoreBones(rest)
  {const m=solveAt(0).result;for(const s of ['left','right']){const a=m.arms[s];log(`${s} wrist flex ${a.wristFlexDeg.toFixed(1)} dev ${a.wristDeviationDeg.toFixed(1)} pron ${a.pronationDeg.toFixed(1)} humeral ${a.humeralRotationDeg.toFixed(1)} limited ${a.wristLimitedDeg.toFixed(1)} elbowClear ${a.elbowClearanceMm?.toFixed(0)} (${a.elbowNearest})  knee ${m.legs[s].kneeFlexDeg.toFixed(1)}`)}
   const hc=m.handClearance;log('hand clearance',JSON.stringify(hc))}
  restoreBones(rest)
 }
 f.dispose?.()
 return bytes
}

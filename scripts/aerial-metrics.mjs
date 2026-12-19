// Independent readback of actual VRMA clips. This never calls the IK solver.
import assert from 'node:assert/strict'
import {AnimationMixer,LoopOnce,Vector3,Quaternion} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMAnimationLoaderPlugin,createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {robot} from '../service/robot.mjs'

const loader=new GLTFLoader().register(p=>new VRMAnimationLoaderPlugin(p))
const names=['hips','head','leftHand','rightHand','leftLowerLeg','rightLowerLeg',
 'leftFoot','rightFoot','leftToes','rightToes']
const angle=180/Math.PI
export async function readAir(bytes){
 const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 const animation=gltf.userData.vrmAnimations[0]
 const actor=robot(),mixer=new AnimationMixer(actor.scene)
 const clip=createVRMAnimationClip(animation,actor)
 const action=mixer.clipAction(clip)
 action.setLoop(LoopOnce,1);action.clampWhenFinished=true;action.play()
 const roots=['left','right'].map(side=>actor.humanoid.getRawBoneNode(side+'UpperLeg'))
 const bones=names.map(k=>actor.humanoid.getRawBoneNode(k))
 let seam=0,maxStep=0
 for(const track of clip.tracks){
  const {values,times}=track
  const n=track.getValueSize()
  assert.ok(values.every(Number.isFinite))
  if(times.length===1)continue
  const diff=sign=>Math.hypot(...Array.from({length:n},(_,i)=>values[i]-sign*values.at(i-n)))
  seam=Math.max(seam,n===4?Math.min(diff(1),diff(-1)):diff(1))
  if(n===4)for(let i=4;i<values.length;i+=4){
   const a=new Quaternion().fromArray(values,i-4).normalize()
   const b=new Quaternion().fromArray(values,i).normalize()
   assert.ok(a.dot(b)>0,'discontinuous quaternion samples')
   maxStep=Math.max(maxStep,a.angleTo(b)*angle)
  }
 }
 const count=Math.round(clip.duration*60),frames=[]
 let yaw=0,pitch=0,prev
 const intervals=[]
 for(let i=0;i<=count;i++){
  action.paused=false
  mixer.setTime(Math.min(clip.duration,i/60))
  actor.update(0)
  const xyz=bones.map(b=>b.getWorldPosition(new Vector3()))
  const q=bones[0].getWorldQuaternion(new Quaternion())
  // Track the projected lateral axis and inclination relative to it.
  // Summing world-X rotations as pitch is wrong when a tilted body
  // turns in yaw. The right axis also survives the inversion of a flip.
  const right=new Vector3(1,0,0).applyQuaternion(q)
  const up=new Vector3(0,1,0).applyQuaternion(q)
  const forward=new Vector3(0,0,1).applyQuaternion(q)
  assert.ok(Math.hypot(right.x,right.z)>.5,'pelvis roll obscured turn axis')
  const y=Math.atan2(-right.z,right.x),p=Math.atan2(-forward.y,up.y)
  const delta=a=>Math.atan2(Math.sin(a),Math.cos(a))*angle
  if(prev){
   yaw+=delta(y-prev.y)
   pitch+=delta(p-prev.p)
  }
  prev={y,p}
  const clearance=Math.min(...xyz.slice(8).map((p,j)=>p.y-(frames[0]?.xyz[8+j].y??p.y)))
  const airborne=clearance>.015
  if(airborne&&!frames.at(-1)?.airborne)intervals.push([i,i])
  if(airborne)intervals.at(-1)[1]=i
  const thighs=roots.map(b=>b.getWorldPosition(new Vector3()))
  frames.push({xyz,thighs,airborne,clearance,yaw,pitch})
 }
 const footPeaks=intervals.map(([a,b])=>Math.max(...frames.slice(a,b+1).map(f=>f.clearance)))
 const hips=frames.map(f=>f.xyz[0].y)
 const traits={seam,maxStep,footPeaks,yaw,pitch,intervals,
  minHead:Math.min(...frames.map(f=>f.xyz[1].y)),maxHip:Math.max(...hips),
  minHands:Math.min(...frames.map(f=>f.xyz[2].distanceTo(f.xyz[3]))),
  minFeet:Math.min(...frames.map(f=>f.clearance))}
 mixer.stopAllAction();mixer.uncacheRoot(actor.scene)
 actor.scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
 return {frames,samples:motionSamples(frames),traits}
}

export function motionSamples(frames){
 const count=frames.length-1
 return Array.from({length:33},(_,i)=>{
  const f=frames[Math.round(i*count/32)]
  return [...f.xyz.slice(0,8).flatMap((p,j)=>p.clone().sub(frames[0].xyz[j]).toArray()),
    (f.yaw-frames[0].yaw)/360,(f.pitch-frames[0].pitch)/360].map(x=>+x.toFixed(5))
 })
}

export function checkAir({frames,traits},intent){
 const {plan}=intent
 const {seam,maxStep,footPeaks,pitch,yaw,minHead,minHands,minFeet}=traits
 const count=plan==='rebound'?Number(intent.beats1??3):1
 assert.equal(footPeaks.length,count,plan+' contact pattern')
 assert.ok(footPeaks.every(m=>m>.06),plan+' did not leave floor')
 assert.ok(seam<1e-6&&maxStep<1400/60+.001,plan+' seam or speed')
 assert.ok(minHead>.52&&minHands>.15&&minFeet>-.003,plan+' head, hand or toe bounds')
 const turns=plan==='airspin'?(intent.look1==='left'?1:-1)*Number(intent.turns1??1):
  intent.spin1?(intent.spin1.startsWith('left')?1:-1)*Number(intent.spin1.at(-1)):0
 const rolls=plan==='flip'?(intent.flip1==='back'?-1:1):0
 assert.ok(Math.abs(yaw-360*turns)<.1&&Math.abs(pitch-360*rolls)<.1,plan+' angular displacement')
 if(turns||rolls){
  const key=turns?'yaw':'pitch',sign=Math.sign(turns||rolls)
  // The pelvis winds up on the ground. Demand monotonic rotation only in flight.
  assert.ok(frames.every((f,i)=>!i||!f.airborne||!frames[i-1].airborne||sign*(f[key]-frames[i-1][key])>=-.02),plan+' reversed spin')
 }
 if(rolls)assert.ok(frames.some(({xyz})=>xyz[1].y<xyz[0].y-.32),'no inversion')
 if(plan==='rebound')assert.ok(footPeaks.slice(1).every((p,j)=>p<footPeaks[j]-.015),'undamped hops')
 if(plan==='airkick'){
  const [[s,e]]=traits.intervals
  const side=intent.hand1==='left'?0:1
  const at=frame=>{
   const {xyz,thighs}=frame
   const lead=xyz[6+side],rear=xyz[7-side],knee=xyz[4+side]
   const up=thighs[side].clone().sub(knee),down=lead.clone().sub(knee)
   return {angle:180-up.angleTo(down)*angle,
    reach:lead.z-xyz[0].z,height:lead.y-xyz[0].y,
    knee:knee.y-xyz[0].y,rear:rear.z-xyz[0].z,
    leadX:lead.x-xyz[0].x,span:lead.z-rear.z}
  }
  const flight=frames.slice(s,e+1).map(at)
  const n=flight.length
  const first=flight.slice(0,Math.floor(n*.4)),last=flight.slice(Math.ceil(n*.62))
  const wind=Math.max(...first.map(v=>v.angle)),coil=Math.max(...last.map(v=>v.angle))
  const strike=flight.reduce((a,b)=>a.reach>b.reach?a:b)
  const t=flight.indexOf(strike)
  const lift=first.findIndex(v=>v.knee>-.17)
  const release=flight.findIndex(v=>v.reach>.63)
  traits.kick={...strike,wind,coil,peak:t/n,lift,release}
  assert.ok(strike.leadX*(side?-1:1)>.08,'crossed or wrong leg')
  assert.ok(wind>88&&coil>88&&strike.angle>8&&strike.angle<32,'fold, release and retract')
  assert.ok(strike.reach>.66&&strike.height>-.07&&strike.rear<-.14&&strike.span>.90,'forward silhouette')
  assert.ok(lift>=0&&release-lift>=3&&t/n>.38&&t/n<.67,'the thigh should lead the shoe')
 }
 if(plan==='boost'){
  const [[s,e]]=traits.intervals
  const y=frames.slice(s,e+1).map(f=>f.xyz[0].y)
  const first=Math.max(...y.slice(0,Math.floor(.36*y.length)))
  const second=Math.max(...y.slice(Math.ceil(.55*y.length)))
  const valley=Math.min(...y.slice(y.indexOf(first),y.indexOf(second)+1))
  assert.ok(first-valley>.05&&second-first>.1,'no second lift')
  traits.boost=[first,valley,second]
 }
}

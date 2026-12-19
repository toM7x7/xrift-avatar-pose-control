// Observe the final file on an actual local rig. Skin-weighted extents
// include clothing, footwear and headwear. They are projections, not a
// contact verdict. The triangle test in audit-hand-contact is separate.
import {createHash} from 'node:crypto'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {AnimationMixer,Box3,LoopOnce,Vector3} from 'three'
import {createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {flipProfile,fitFlips} from '../service/flip-fit.mjs'
import {springPreview} from '../service/aerial-springs.mjs'
import {aerialBounds,aerialView,framingProfile} from '../service/aerial-view.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {localRig} from './local-rig.mjs'
import {clapTakes,clapShots} from './clap-gallery.mjs'
import {verifyPhotos} from './air-photos.mjs'
import {airCases,airShots,referenceTakes,kickTakes,hoverTakes,signalTakes} from './aerial-gallery.mjs'

const tag=process.argv[2]
assert.match(tag??'',/^[a-zA-Z0-9_-]+$/)
const sweep=process.argv.includes('--sweep')
const capture=process.argv.find(a=>a.startsWith('--photos='))?.slice(9)
if(capture){assert.ok(!sweep);assert.match(capture,/^[a-z0-9_-]+$/i)}
const path='artifacts/director-photos/'+capture+'/'
const manifest=capture?JSON.parse(read(path+'manifest.json')):null
let maxDelta=0,images=0
const signal=process.argv.includes('--signal')
assert.ok(!signal||!sweep)
const clips=signal?signalTakes:sweep?[...airCases()].filter(r=>r.plan==='flip'):[...referenceTakes,hoverTakes[1],kickTakes[0],...clapTakes.filter(r=>r.beats1==='2')]
const {vrm,unpack}=await localRig()
const bone=n=>vrm.humanoid.getRawBoneNode(n)
const at=n=>bone(n).getWorldPosition(new Vector3())
const side=Math.sign(at('leftHand').x-at('rightHand').x)
const spring=springPreview(vrm)
const rig=['leftFoot','rightFoot','head','leftHand','rightHand','hips']
const meshes=[]
vrm.scene.traverse(m=>{
 if(!m.isSkinnedMesh)return
 const {skinIndex:ids,skinWeight:w,position}=m.geometry.attributes
 const label=[]
 // Hips are evaluated at the bone only. The head group includes hair.
 for(const [k,name] of rig.slice(0,5).entries())bone(name).traverse(b=>{
  const id=m.skeleton.bones.indexOf(b)
  if(id>=0)label[id]=k
 })
 const groups=Array.from({length:6},()=>[])
 const indices=new Set(m.geometry.index?.array??Array.from({length:position.count},(_,i)=>i))
 for(const i of indices){
  const weights=[0,0,0,0,0]
  for(let j=0;j<4;j++){
   const k=label[ids.getComponent(i,j)]
   if(k!=null)weights[k]+=w.getComponent(i,j)
  }
  const best=weights.findIndex(n=>n>.5)
  groups[best<0?5:best].push(i)
 }
 meshes.push({m,groups})
})
const counts=Array.from({length:6},(_,i)=>meshes.reduce((sum,{groups})=>sum+groups[i].length,0))
// Test perspective projection of the *mesh* rather than reusing the same
// bone envelopes which choose the camera. Includes hair and accessories.
// These three conservative insets approximate the rows covering the stage.
function frameCheck(action,mixer,height){
 const bounds=aerialBounds(vrm,action,mixer,height,profile,tail)
 const frames=[]
 const tilt=.12,cos=1/Math.hypot(1,tilt),sin=cos*tilt
 const slope=Math.tan(29*Math.PI/360)
 for(const [w,h,margin] of [[685,509,58],[360,309,49],[290,207,50]]){
  const safe=1-2*margin/h
  for(const a of [-90,-35,0,35,90]){
   const angle=a*Math.PI/180
   const {distance,y}=aerialView(bounds,angle,{fov:29,aspect:w/h},safe)
   frames.push({c:Math.cos(angle),s:Math.sin(angle),d:distance/cos,y,h,w,margin,angle:a})
  }
 }
 let clearance=Infinity,where
 const add=p=>{
  for(const f of frames){
   const dy=p.y-f.y,near=p.x*f.s+p.z*f.c,side=p.x*f.c-p.z*f.s
   const pixels=f.h/(2*slope*(f.d-near*cos-dy*sin))
   const gap=Math.min(f.w/2-Math.abs(side)*pixels,f.h/2-Math.abs(dy*cos-near*sin)*pixels-f.margin)
   if(gap<clearance){
    clearance=gap
    where=[f.w,f.angle,Math.round(action.time*1000)]
   }
  }
 }
 return {add,result:()=>({clearance:Math.round(clearance*100)/100,where})}
}
const p=new Vector3()
function extent(check){
 const bottom=Array(6).fill(Infinity)
 let top=-Infinity,left=Infinity,right=-Infinity
 for(const {m,groups} of meshes){
  for(const [k,group] of groups.entries()){
   for(const i of group){
    m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld)
    check?.add(p)
    bottom[k]=Math.min(bottom[k],p.y)
    top=Math.max(top,p.y)
    if(k===3)left=Math.min(left,side*p.x)
    if(k===4)right=Math.max(right,side*p.x)
   }
  }
 }
 const floor=Math.min(...bottom)
 assert.ok(Number.isFinite(top-floor))
 return {top,floor,feet:Math.min(...bottom.slice(0,2)),head:bottom[2],finger:left-right}
}
const home='artifacts/air/'
const files=signal?['fitted-signal']:['fitted','fitted-hover','fitted-kick','clap']
const samples=sweep?[]:files.flatMap(set=>JSON.parse(read(home+set+'/metrics.json','utf8')).map(r=>({...r,set})))
const key=intent=>JSON.stringify(Object.entries(intent).sort())
const mm=value=>Number.isFinite(value)?Math.round(value*1e4)/10:null
const metrics=[]
const rest=extent()
const height=new Box3().setFromObject(vrm.scene).max.y
const profile=flipProfile(vrm,height)
const tail=framingProfile(vrm,height)
for(const intent of clips){
 const row=samples.find(x=>key(x.intent)===key(intent))
 const bytes=sweep?bakeVrma(makeRoutine(intent)):read(home+row.set+'/'+row.file)
 const digest=createHash('sha256').update(bytes).digest('hex')
 if(!sweep){
  assert.deepEqual(row.issues,[])
  assert.equal(digest,row.digest)
 }
 const animation=(await unpack(bytes)).userData.vrmAnimations[0]
 const clip=createVRMAnimationClip(animation,vrm)
 const fit=fitFlips(vrm,profile,clip,intent,bytes)
 const adapted=!!fit&&process.argv.includes('--fit')
 if(adapted){
  fit.apply(true)
  const actual=(await unpack(fit.bytes)).userData.vrmAnimations[0]
  const test=createVRMAnimationClip(actual,vrm)
  assert.equal(test.tracks.length,clip.tracks.length)
  for(const [j,t] of test.tracks.entries())assert.deepEqual(t.values,clip.tracks[j].values)
 }
 const mixer=new AnimationMixer(vrm.scene)
 const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 const step=makeRoutine(intent).idle.routine[0]
 const flip=intent.plan==='flip'
 const contact=intent.plan==='clap'?clapShots(intent).seconds[2]:undefined
 action.clampWhenFinished=true
 action.paused=true
 spring?.(flip||intent.plan==='airspin'||!!intent.spin1)
 const check=step.air&&process.argv.includes('--frame')?frameCheck(action,mixer,height):null
 let inverted=false,seam=0,first,wrist=Infinity,finger=Infinity,feet=Infinity,head=Infinity,low=Infinity
 const peaks=step.air?.segments.map(()=>-Infinity)??[]
 const hz=sweep?120:60
 const frames=Math.round(clip.duration*hz)
 let count=0,prev,rootSpeed=0,headSpeed=0,startSpeed=0,endSpeed=0,delta=0,velocity
 let airFloor=Infinity,firstCross=Infinity,peak=0
 for(let i=0;i<=frames;i++){
  action.time=i*clip.duration/frames
  mixer.update(0)
  if(!i){vrm.update(0);vrm.springBoneManager?.reset()}
  vrm.update(i?1/hz:0)
  vrm.scene.updateMatrixWorld(true)
  const pos=rig.map(at)
  assert.ok(pos.every(v=>v.toArray().every(Number.isFinite)))
  if(prev&&flip){
   const v=pos[5].clone().sub(prev[5]).multiplyScalar(hz)
   if(velocity)delta=Math.max(delta,v.distanceTo(velocity))
   const seg=step.air.segments[0]
   if(Math.abs(action.time-seg.start)<.05)startSpeed=Math.max(startSpeed,v.length())
   if(Math.abs(action.time-seg.end)<.05)endSpeed=Math.max(endSpeed,v.length())
   rootSpeed=Math.max(rootSpeed,v.length())
   headSpeed=Math.max(headSpeed,pos[2].distanceTo(prev[2])*hz)
   velocity=v
  }
  prev=pos
  if(!i)first=pos
  if(i===frames)seam=Math.max(...pos.map((v,j)=>v.distanceTo(first[j])))
  if(pos[2].y<pos[5].y)inverted=true
  const touching=contact&&Math.abs(action.time-contact)<.12
  if(i%(flip?1:3)!==0&&!touching&&i!==frames)continue
  const data=extent(check)
  count++
  if(flip){
   const seg=step.air.segments[0]
   const t=(action.time-seg.start)/seg.duration
   if(t>.09&&t<.91)airFloor=Math.min(airFloor,data.floor)
   if(t>=0&&t<=1)peak=Math.max(peak,data.top)
   if(pos[2].y<pos[5].y)firstCross=Math.min(firstCross,data.floor)
  }
  feet=Math.min(feet,data.feet)
  low=Math.min(low,data.floor)
  head=Math.min(head,data.head)
  if(touching){
   wrist=Math.min(wrist,side*(pos[3].x-pos[4].x))
   finger=Math.min(finger,data.finger)
  }
  if(step.air)for(const [j,{start,end}] of step.air.segments.entries()){
   if(action.time>=start&&action.time<=end)peaks[j]=Math.max(peaks[j],data.floor)
  }
 }
 if(manifest){
  const j=metrics.length
  const shot=(intent.plan==='clap'?clapShots:airShots)(intent)
  const proof=verifyPhotos(path,j,manifest[j],shot,adapted?fit.bytes:bytes,adapted?1e-6:1e-7)
  maxDelta=Math.max(maxDelta,proof.maxDelta)
  images+=proof.images
 }
 const fittedDigest=adapted?createHash('sha256').update(fit.bytes).digest('hex'):undefined
 metrics.push({intent,digest,...check?.result(),adapted,fittedDigest,airFloor:mm(airFloor),firstCross:mm(firstCross),peak:mm(peak),rootSpeed,headSpeed,startSpeed,endSpeed,delta,frames:frames+1,samples:count,inverted,seam:mm(seam),floor:mm(low),foot:mm(feet),head:mm(head),
    peaks:peaks.map(mm),wrist:mm(wrist),projection:mm(finger)})
 mixer.stopAllAction()
 mixer.uncacheRoot(vrm.scene)
}
const result={counts,rest:{top:mm(rest.top),floor:mm(rest.floor),foot:mm(rest.feet)},metrics}
mkdirSync(home+'rigs',{recursive:true})
write(home+'rigs/'+tag+'.json',JSON.stringify(result,null,2)+'\n')
console.log(tag,counts,result.rest,'reach',tail)
if(manifest){
 assert.equal(manifest.length,metrics.length)
 assert.equal(images,metrics.length*15)
 console.log('photos',images,'maxDelta',maxDelta)
}
if(process.argv.includes('--frame')){
 const framed=metrics.filter(m=>m.clearance!=null).sort((a,b)=>a.clearance-b.clearance)
 console.log('frames',framed.length,'overlaps',framed.filter(m=>m.clearance<0).length,'worst',framed[0].clearance,framed[0].where,JSON.stringify(framed[0].intent))
}
if(sweep){
 assert.equal(metrics.length,36)
 for(const k of ['floor','head','airFloor','firstCross','seam','peak','rootSpeed','headSpeed','startSpeed','endSpeed','delta']){
  const values=metrics.map(m=>m[k])
  console.log(k,Math.min(...values),Math.max(...values))
 }
 console.log('adapted',metrics.filter(m=>m.adapted).length)
 assert.ok(metrics.every(m=>m.inverted&&m.seam<.1))
}else for(const m of metrics)console.log(m.intent.plan,m.adapted?'fit':'-',m.seam,m.floor,m.head,m.peaks,m.projection)

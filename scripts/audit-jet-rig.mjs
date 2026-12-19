// Sample a local model and the VRMA actually sent to the device.
// Markers are bone locations and a head-height proxy, not a mesh test.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {AnimationMixer,Vector3,Box3,LoopOnce} from 'three'
import {flipProfile} from '../service/flip-fit.mjs'
import {bindVerified} from './rig-clip.mjs'
import {localRig} from './local-rig.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {verifyPhotos} from './air-photos.mjs'
import {jetOptions,jetTakes,jetShot} from './jet-gallery.mjs'
import {jetMoves} from '../src/authoring/jet.mjs'

const tag=process.argv[2]
assert.match(tag??'',/^[0-9a-z_-]+$/i)
const {vrm,unpack}=await localRig()
const height=new Box3().setFromObject(vrm.scene).max.y
const profile=flipProfile(vrm,height)
const bone=name=>vrm.humanoid.getNormalizedBoneNode(name)
const at=b=>b.getWorldPosition(new Vector3())
const cap=height-at(bone('head')).y
const crown=bone('head').worldToLocal(at(bone('head')).add(new Vector3(0,cap,0)))
const data=[]
const capture=process.argv.find(s=>s.startsWith('--photos='))?.slice(9)
assert.ok(!capture||/^[0-9a-z_-]+$/i.test(capture))
const path='artifacts/director-photos/'+capture+'/'
const manifest=capture?JSON.parse(read(path+'manifest.json')):null

const grid=process.argv.includes('--grid')
const fitOn=process.argv.includes('--fit')
assert.ok(!grid||!capture)
const takes=grid?jetMoves.flatMap(plan=>[...jetOptions({motion:'routine',plan})]):jetTakes
if(capture)assert.equal(manifest.length,takes.length)
let images=0,delta=0
const min=xs=>Math.min(...xs),max=xs=>Math.max(...xs)
const stats=(rows,key)=>[min(rows.map(r=>r[key])),max(rows.map(r=>r[key]))].map(n=>+n.toFixed(4))
const sign=vrm.meta.metaVersion==='0'?-1:1
for(const [i,intent] of takes.entries()){
 const {plan}=intent
 const routine=makeRoutine(intent)
 const [part]=routine.idle.routine
 const bytes=bakeVrma(routine)
 const {clip,fit,step,restore}=await bindVerified(vrm,unpack,bytes,intent,fitOn,profile)
 if(capture){
  const shot=jetShot(intent)
  const audit=verifyPhotos(path,i,manifest[i],shot,fit?.bytes??bytes)
  images+=audit.images
  delta=Math.max(delta,audit.maxDelta)
 }
 const mixer=new AnimationMixer(vrm.scene)
 const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.paused=true
 action.clampWhenFinished=true
 const end=Math.round(clip.duration*60)
 const values=[]
 const [arc]=part.air.segments
 const start=Math.round(60*arc.start),endAir=Math.round(60*arc.end)
 const names=['hips','head','leftHand','rightHand','leftFoot','rightFoot']
 const raw=names.map(n=>vrm.humanoid.getRawBoneNode(n))
 const bones=names.map(bone)
 let peak=-1,rollSpace=Infinity
 for(let k=0;k<=end;k++){
  action.time=Math.min(clip.duration,k/60);mixer.update(0)
  vrm.update(0)
  vrm.scene.updateMatrixWorld(true)
  const points=bones.map(at)
  const hips=points[0],head=points[1],top=bone('head').localToWorld(crown.clone())
  const [l,r,lf,rf]=points.slice(2)
  const center=top.clone().lerp(head,.6)
  const f={k,points,raw:max(points.map((p,j)=>p.distanceTo(at(raw[j]))))/height,
   wrists:min([l,r].map(p=>p.y))/height,headFloor:min([top.y,head.y])/height,
   spread:l.distanceTo(r)/height,reach:min([l,r].map(p=>p.distanceTo(center)))/cap,
   level:min([lf,rf].map(p=>p.y))/height,alt:hips.y/height,
   extension:max([l,r].map(p=>(p.z-head.z)*sign))/height,
   drift:Math.abs(hips.x-(values[0]?.points[0].x??hips.x))/height}
  values.push(f)
  if(k>=start&&k<=endAir){
   peak=Math.max(peak,f.level-values[0].level)
   if(k>start+(endAir-start)*.327&&k<start+(endAir-start)*.647)
    rollSpace=Math.min(rollSpace,f.extension)
  }
 }
 const first=values[0]
 const seam=max(values.at(-1).points.map((p,j)=>p.distanceTo(first.points[j])))
 const low=k=>min(values.map(f=>f[k])),top=k=>max(values.map(f=>f[k]))
 const row={intent,step,adjusted:!!fit,frames:end+1,seam,peak,reach:low('reach'),spread:low('spread'),
  wrists:low('wrists'),headFloor:low('headFloor'),minAnkle:low('level')-first.level,
  drift:top('drift'),raw:top('raw'),fist:plan==='glide'?rollSpace:null}
 const issues=[]
 // A short arm can finish beside a large head. Describe this separately
 // from a floor crossing or a jump which never leaves the ground.
 for(const [k,good] of Object.entries({motion:seam<.00001,pose:row.raw<.0002,
  hands:row.spread>.035,air:row.peak>.05,head:row.headFloor>.005,wrists:row.wrists>.005}))
  if(!good)issues.push(k)
 if(issues.length)console.log('REVIEW',i+1,plan,issues)
 data.push({...row,issues})
 mixer.stopAllAction()
 mixer.uncacheRoot(vrm.scene)
 restore()
}
write('artifacts/air/jet-rig-'+tag+'.json',JSON.stringify(data,null,2)+'\n')
console.log(tag,takes.length,images,delta,'adjusted',data.filter(r=>r.adjusted).length)
for(const [k,g] of Object.entries(Object.groupBy(data,r=>r.intent.plan))){
 console.log(k,...['peak','wrists','headFloor','spread','reach','minAnkle','drift','raw','fist'].map(x=>x+':'+stats(g,x).join('/')))
}
assert.equal(data.filter(r=>r.issues.length).length,0)

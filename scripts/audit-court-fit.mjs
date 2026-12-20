import {headClearance} from './hand-clearance.mjs'
import {readFileSync} from 'node:fs'
import {verifyPhotos} from './air-photos.mjs'
import {courtTakes,courtShots} from './court-gallery.mjs'
import {comebackTakes,comebackShots} from './comeback-gallery.mjs'
import {AnimationMixer,Box3,LoopOnce} from 'three'
import {bindVerified} from './rig-clip.mjs'
import {localRig} from './local-rig.mjs'
import {perform,blendChannels} from '../src/authoring/perform.mjs'
import {makeRoutine,connectScenes} from '../src/authoring/routine.mjs'
import {seeds} from '../src/authoring/sprong.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {flipProfile} from '../service/flip-fit.mjs'
import assert from 'node:assert/strict'

const {vrm,unpack}=await localRig()
const height=new Box3().setFromObject(vrm.scene).max.y
const profile=flipProfile(vrm,height)

const args=process.argv.slice(2)
const cfg=k=>args.find(x=>x.startsWith('--'+k+'='))?.split('=')[1]
if(args.includes('--teacher'))globalThis.__AIR_TEACHERS__=true
const scenes=args.includes('--pulse-scenes')?(await import('./pulse-scenes.mjs')).pulseSceneShots():
 args.includes('--pulse')?(await import('./pulse-gallery.mjs')).pulseShots():
 args.includes('--stride-scenes')?(await import('./stride-scenes.mjs')).strideSceneShots():
 args.includes('--stride')?(await import('./stride-gallery.mjs')).strideShots():
 args.includes('--kneel')?(await import('./kneel-gallery.mjs')).kneelShots():args.includes('--string-scenes')?(await import('./strings-scenes.mjs')).stringSceneShots():args.includes('--strings')?(await import('./strings-gallery.mjs')).stringShots():
 args.includes('--scenes')?(await import('./court-scenes.mjs')).gameShots():null
const brush=()=>['right','left'].flatMap(hand1=>[null,'strong','soft'].flatMap(size1=>[null,'fast','slow'].map(rate1=>
 ({motion:'routine',plan:'scratch',hand1,...size1&&{size1},...rate1&&{rate1}}))))
// In a longer performance another scene can determine which seed
// wins. Stress every variation, including the unstyled fallback.
const flinch=args.includes('--flinch')
const tracks=[0,...seeds]
const stress=()=>brush().filter(r=>r.hand1==='right').flatMap(({hand1,...intent})=>
 tracks.map(()=>({...intent,plan:'shock'})))
// Cover a whole transition after the user changes direction, effort
// or pacing. Read the actual selected arrangement in each case.
const linked=args.includes('--linked')
const recover=()=>['left','right'].flatMap(look1=>[null,'fast','slow'].flatMap(rate2=>
 [null,'strong','soft'].flatMap(size2=>['face','evade','catch'].map(recoil1=>({
  motion:'routine',plan:'receive-shock-collapse',recoil1,...look1==='left'&&recoil1!=='catch'&&{look1},
  ...size2&&{size2},...rate2&&{rate2,rate3:rate2}
 })).filter(r=>look1==='right'||r.recoil1!=='catch'))))
assert.ok([!!scenes,flinch,linked,args.includes('--brush')].filter(Boolean).length<=1)
const all=linked?recover():flinch?stress():args.includes('--brush')?brush():scenes?scenes.map(shot=>shot.intent):[...courtTakes,...comebackTakes]
const inputs=cfg('takes')?.split(',').map(Number)??all.map((_,i)=>i+1)
const manifests=new Map()
function verify(n,bytes){
 const kind=scenes?'scenes':n<=courtTakes.length?'court':'comeback'
 const tag=cfg(kind)
 if(!tag)return
 assert.match(tag,/^[a-z0-9_-]+$/i)
 const path='artifacts/director-photos/'+tag+'/'
 if(!manifests.has(tag)){
  const shots=scenes??(kind==='court'?courtShots():comebackShots())
  const rows=JSON.parse(readFileSync(path+'manifest.json','utf8'))
  assert.equal(shots.length,rows.length)
  manifests.set(tag,{shots,rows})
 }
 const i=kind==='comeback'?n-courtTakes.length-1:n-1
 const {rows,shots}=manifests.get(tag)
 return verifyPhotos(path,i,rows[i],shots[i],bytes)
}
// After a source sheet passes check-finish-photos, a fitted sheet can
// be verified by binding the very bytes Chrome produced for that take.
// Validate the source hash, intent and time grid before each binding.
const standard=cfg('source')
function standardBytes(n,intent){
 if(standard){
  assert.match(standard,/^[a-z0-9_-]+$/i)
  assert.ok(scenes,'--source requires a reference gallery')
  const dir='artifacts/director-photos/'+standard+'/'
  const all=JSON.parse(readFileSync(dir+'manifest.json','utf8'))
  assert.equal(all.length,scenes.length)
  const bin=readFileSync(dir+String(n).padStart(2,'0')+'.vrma')
  verifyPhotos(dir,n-1,all[n-1],scenes[n-1],bin)
  return Uint8Array.from(bin)
 }
 if(flinch){
  const seed=tracks[(n-1)%tracks.length]
  const clip=makeRoutine(intent),[step]=clip.idle.routine
  if(seed)step.flow=blendChannels(step,seed).flow
  connectScenes(clip.idle.routine)
  return bakeVrma(clip)
 }
 const prepared=perform(intent)
 assert.ok(!prepared.failed)
 return bakeVrma(prepared.clip)
}
assert.ok(!args.includes('--legs')||!args.includes('--torso'),'Check torso and legs separately')
const surface=args.includes('--torso')?'torso':args.includes('--legs')
const check=headClearance(vrm,args.includes('--hair'),surface,args.includes('--triangles'))
const hz=Number(cfg('hz')??60)
assert.ok(hz>0&&hz<=480&&inputs.length>0)
const report=[]
for(const n of inputs){
 const intent=all[n-1]
 assert.ok(intent)
 // The editor arranges movement from adjacent scenes before solving.
 // Binding a raw routine would omit that layer on hand and chest poses.
 const bytes=standardBytes(n,intent)
 const t0=performance.now()
 const {clip,fit,step,restore}=await bindVerified(vrm,unpack,bytes,intent,args.includes('--fit'),profile)
 const ms=performance.now()-t0
 const photos=verify(n,fit?.bytes??bytes)
 const mixer=new AnimationMixer(vrm.scene)
 const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.paused=true;action.clampWhenFinished=true
 try{
  const count=Math.round(clip.duration*hz)
  let min=Infinity,at,failed=0,hands=Infinity,worst,near=0
  for(let j=0;j<=count;j++){
   action.time=j*clip.duration/count
   mixer.update(0);vrm.update(0);vrm.scene.updateMatrixWorld(true)
   const [g1,g2,g3]=check()
   const gap=1000*Math.min(g1,g2)
   if(g3*1000<hands){hands=g3*1000;worst=j}
   if(!(g3>0))near++
   if(gap<min){min=gap;at=j}
   if(!(gap>0))failed++
  }
  const row={n,plan:intent.plan,seed:flinch?tracks[(n-1)%tracks.length]:undefined,style:intent.recoil1,hand:linked?intent.look1:intent.hand1,size:linked?intent.size2:intent.size1,rate:linked?intent.rate2:intent.rate1,fit:!!fit,ms:+ms.toFixed(1),step:+step.toFixed(3),
   min:+min.toFixed(3),at,frames:count+1,failed,hands:+hands.toFixed(3),worst,near,...photos}
  report.push(row)
  console.log(JSON.stringify(row))
 }finally{mixer.stopAllAction();mixer.uncacheRoot(vrm.scene);restore()}
}
if(args.includes('--strict'))assert.ok(report.every(r=>r.failed===0&&r.near===0))

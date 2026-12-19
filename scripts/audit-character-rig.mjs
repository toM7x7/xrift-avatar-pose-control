// Check a local permitted avatar, never uploading its skin or joints.
// The head radius is a proxy based on rest height, not mesh clearance.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {AnimationMixer,Vector3,Box3,LoopOnce} from 'three'
import {flipProfile} from '../service/flip-fit.mjs'
import {bindVerified} from './rig-clip.mjs'
import {localRig} from './local-rig.mjs'
import {makeRoutine,routineFields} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {verifyPhotos} from './air-photos.mjs'
import {characterTakes,characterShot} from './character-gallery.mjs'
import {characterMoves} from '../src/authoring/character-actions.mjs'

const tag=process.argv[2]
assert.match(tag??'',/^[0-9a-z_-]+$/i)
const {vrm,unpack}=await localRig()
const height=new Box3().setFromObject(vrm.scene).max.y
const profile=flipProfile(vrm,height)
const bone=name=>vrm.humanoid.getNormalizedBoneNode(name)
const at=b=>b.getWorldPosition(new Vector3())
const cap=height-at(bone('head')).y
const center=bone('head').worldToLocal(at(bone('head')).add(new Vector3(0,.37*cap,0)))
const data=[]
const capture=process.argv.find(s=>s.startsWith('--photos='))?.slice(9)
assert.ok(!capture||/^[0-9a-z_-]+$/i.test(capture))
const path='artifacts/director-photos/'+capture+'/'
const manifest=capture?JSON.parse(read(path+'manifest.json')):null

const grid=process.argv.includes('--grid')
const fitOn=process.argv.includes('--fit')
assert.ok(!grid||!capture)
function* options(intent,fields=routineFields(intent)){
 if(!fields.length){yield intent;return}
 const [{key,options:list,defaultValue},...rest]=fields
 for(const {value} of list){
  const next=value===defaultValue?intent:{...intent,[key]:value}
  yield* options(next,rest)
 }
}
const takes=grid?characterMoves.flatMap(plan=>[...options({motion:'routine',plan})]):characterTakes
if(capture)assert.equal(manifest.length,takes.length)
let images=0,delta=0
const min=xs=>Math.min(...xs),max=xs=>Math.max(...xs)
const stats=(rows,key)=>[min(rows.map(r=>r[key])),max(rows.map(r=>r[key]))].map(n=>+n.toFixed(4))
const sides=['left','right'],head=bone('head')
const sign=vrm.meta.metaVersion==='0'?-1:1
for(const [i,intent] of takes.entries()){
 const {plan}=intent
 const routine=makeRoutine(intent)
 const [part]=routine.idle.routine
 const {beats:n,hand:lead}=part
 const bytes=bakeVrma(routine)
 const {clip,fit,step,restore}=await bindVerified(vrm,unpack,bytes,intent,fitOn,profile)
 if(capture){
  const shot=characterShot(intent)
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
 const primary=lead==='left'?0:1
 for(let k=0;k<=end;k++){
  const u=k/end,t=k/60
  action.time=Math.min(clip.duration,t);mixer.update(0)
  vrm.update(0)
  vrm.scene.updateMatrixWorld(true)
  const hands=sides.map(side=>at(bone(side+'Hand')))
  const feet=sides.map(side=>at(bone(side+'Foot')))
  const hips=at(bone('hips'))
  const target=head.localToWorld(center.clone())
  const arms=hands.map((p,j)=>{
   const raw=at(vrm.humanoid.getRawBoneNode(sides[j]+'Hand'))
   assert.ok(raw.distanceTo(p)<.0001)
   const q=head.worldToLocal(p.clone()).divideScalar(cap)
   return {gap:p.distanceTo(target)/cap,x:q.x*sign*(j?-1:1),y:q.y,z:q.z*sign}
  })
  const pair=plan==='knock'?[arms[primary]]:arms
  const minPair=key=>min(pair.map(p=>p[key]))
  values.push({u,points:[...hands,...feet,hips],gap:minPair('gap'),x:minPair('x'),y:minPair('y'),z:minPair('z'),
   width:hands[0].distanceTo(hands[1])/height,low:min(hands.map(h=>h.y))/height,
   feet:min(feet.map(h=>h.y))/height,hips:hips.y/height,
   slide:max(feet.map((p,j)=>p.distanceTo(values[0]?.points[2+j]??p)))/height})
 }
 const seam=max(values.at(-1).points.map((p,j)=>p.distanceTo(values[0].points[j])))
 assert.ok(seam<.00001)
 const near=plan==='knock'?(1.94+.44*(n-1))/(2.4+.44*n):.54
 const peak=values.filter(r=>Math.abs(r.u-near)<(plan==='knock'?.018:.18))
 const m={i:i+1,intent,active:fit?[...fit.parts]:[],seam,step,min:min(values.map(r=>r.gap)),
  held:min(peak.map(r=>r.gap)),x:min(peak.map(r=>r.x)),y:min(peak.map(r=>r.y)),z:min(peak.map(r=>r.z)),
  width:min(values.map(r=>r.width)),floor:min(values.map(r=>r.low)),feet:min(values.map(r=>r.feet)),
  hips:min(values.map(r=>r.hips)),slide:max(values.map(r=>r.slide))}
 assert.ok(m.width>.085&&m.min>.38&&m.floor>.009,'body proportions require visual review')
 if(fitOn&&plan!=='plop')assert.ok(m.slide<.0002,'feet have drifted after fitting')
 if(fitOn&&profile&&['knock','worry'].includes(plan)){
  assert.ok(m.active.includes('temple'),'missing head adjustment')
  assert.ok(m.min>.57&&m.held>.59&&m.x>.5&&m.x<.73&&m.y>.02,'wrist outside the temple during hold')
 }
 data.push(m)
 mixer.stopAllAction()
 mixer.uncacheRoot(vrm.scene)
 restore()
}
write('artifacts/air/ch-rig-'+tag+'.json',JSON.stringify(data,null,2)+'\n')
console.log(tag,takes.length,images,delta,'adjusted',data.filter(r=>r.active.length).length)
for(const [k,g] of Object.entries(Object.groupBy(data,r=>r.intent.plan))){
 console.log(k,...['min','held','x','y','width','floor','feet','hips','slide','step'].map(x=>stats(g,x).join('/')))
}

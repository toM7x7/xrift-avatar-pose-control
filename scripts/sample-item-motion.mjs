// Usage: node --experimental-strip-types scripts/sample-item-motion.mjs /path/to/items
// Trusted, locally checked-out MIT sources only. No VRMs, item assets or account data.
import {Scene} from 'three'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {prepareRig,inspectHumanoidRigs} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {resolveKey,lerpFrame} from '../src/authoring/clip.mjs'
import {sampleGestures} from './sample-gestures.mjs'

const items=resolve(process.argv[2]??'../../items')
const stage=join(items,'motion-stage'),orb=join(items,'ki-giant-orb')
const check=(dir,sha,files)=>{
 const git=(...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8'}).trim()
 if(git('rev-parse','HEAD')!==sha||git('status','--porcelain','--','LICENSE',...files))
  throw Error('Use a clean copy of the motion sources at '+sha)
 if(!readFileSync(join(dir,'LICENSE'),'utf8').includes('Copyright (c) 2026 toMo7x7'))throw Error('Check license')
}
check(stage,'fa7a2c6850c4ef9661b52b1c680099f53502c849',['src/motion','src/pose-lib'])
check(orb,'545e46bee9db3a91e731e5ecd7be09162b27737e',['src/pose/giant.v1.json'])
const {sampleRoutine}=await import(pathToFileURL(join(stage,'src/motion/taiso.ts')))
const scene=new Scene(),fixture=createDetailedPoseFixture()
scene.add(fixture.mesh)
scene.updateMatrixWorld(true)
const rig=prepareRig(inspectHumanoidRigs(scene)[0]),info=authoringRig(rig)
const {keys}=JSON.parse(readFileSync(join(orb,'src/pose/giant.v1.json'),'utf8'))
// The raised key takes a step in the item. Freeze the support points before
// interpolation to avoid learning a lateral weight transfer with no footstep.
const [low,high,top]=['hold','raise','raiseBig'].map(k=>resolveKey({...keys[k],feet:keys.hold.feet},info))
// The original is interactive. Use a symmetric lift and lower with a slow
// overhead extension. Only the lifting side supplies the arm cues.
function lift(u){
 const t=Math.min(u,1-u)*2
 const ease=x=>(1-Math.cos(Math.PI*x))/2
 return t<.6?lerpFrame(low,high,ease(t/.6)):lerpFrame(high,top,ease((t-.6)/.4))
}
const tracks={}
for(const [j,name] of ['stretch','swing','sidebend','fold','hoist'].entries()){
 tracks[name]=Array.from({length:264},(_,i)=>{
  const f=j===4?lift(i/264):sampleRoutine(info,4.4*j+i/60)
  const [x,y,z]=f.hands.left.position,r=f.hands.right.position
  // Palm-centre cues and axial channels, NOT literal wrist positions.
  const row=[f.torso.rot[1],f.torso.rot[2],...f.pelvis.offset,f.pelvis.rot[1],
   f.head.rot[1],f.head.rot[2],...(j===4?[-r[0],r[1],r[2]]:[x,y,z]),r[1]]
  if(row.length!==12||!row.every(Number.isFinite))throw Error('Invalid target')
  return row.map(v=>+v.toFixed(6))
 })
}
Object.assign(tracks,sampleGestures(items,info,rig,fixture))
fixture.dispose()
mkdirSync('artifacts/items',{recursive:true})
writeFileSync('artifacts/items/tracks.json',JSON.stringify(tracks))
console.log('Eight periodic training sequences, 264 samples each, 12 or 16 channels')

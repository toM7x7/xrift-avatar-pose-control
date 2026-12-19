// Match the pictures with a fresh export, including any local retargeting.
// Do not replace the independent 60 Hz sweep in audit-generated.mjs.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {Box3} from 'three'
import {flipProfile} from '../service/flip-fit.mjs'
import {bindVerified} from './rig-clip.mjs'
import {localRig} from './local-rig.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {verifyPhotos} from './air-photos.mjs'
import {skyShots} from './sky-gallery.mjs'

const tag=process.argv[2]
assert.match(tag??'',/^[0-9a-z_-]+$/i)
const dir='artifacts/director-photos/'+tag+'/'
const manifest=JSON.parse(read(dir+'manifest.json'))
if(process.argv.includes('--teacher'))globalThis.__AIR_TEACHERS__=true
const fitOn=process.argv.includes('--fit')
const {vrm,unpack}=await localRig()
const profile=flipProfile(vrm,new Box3().setFromObject(vrm.scene).max.y)
const shots=process.argv.includes('--hero-scenes')?(await import('./hero-scenes.mjs')).heroScenes():
 process.argv.includes('--hero')?(await import('./hero-gallery.mjs')).heroShots():
 process.argv.includes('--cast')?(await import('./cast-gallery.mjs')).castShots():
 process.argv.includes('--scenes')?(await import('./sky-scenes.mjs')).skyScenes():skyShots()
assert.equal(manifest.length,shots.length)
let images=0,delta=0,adjusted=0,speed=0,frames=0
for(const [i,shot] of shots.entries()){
 const {intent}=shot
 const {clip:original,failed,bodies,intent:applied}=perform(intent)
 assert.ok(!failed)
 assert.deepEqual(applied,intent)
 for(const body of bodies)assert.ok(body.verdicts.every(v=>v.status!=='fail'&&v.status!=='warn'))
 const bytes=bakeVrma(original)
 const {clip,fit,step,restore}=await bindVerified(vrm,unpack,bytes,intent,fitOn,profile)
 const audit=verifyPhotos(dir,i,manifest[i],shot,fit?.bytes??bytes)
 assert.deepEqual(manifest[i].times.map(t=>t.name),shot.phases)
 images+=audit.images
 delta=Math.max(delta,audit.maxDelta)
 if(fit)adjusted++
 speed=Math.max(speed,step*60)
 frames+=Math.round(clip.duration*60)+1
 restore()
}
console.log({shots:shots.length,images,delta,adjusted,speed,frames})

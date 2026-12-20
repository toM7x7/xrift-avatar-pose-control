import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {musicShots} from './music-gallery.mjs'
import {verifyPhotos} from './air-photos.mjs'
import {localRig} from './local-rig.mjs'
import {bindVerified} from './rig-clip.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'

const tag=process.argv[2]
assert.match(tag??'',/^[a-z0-9_-]+$/i)
const dir='artifacts/director-photos/'+tag+'/'
const records=JSON.parse(readFileSync(dir+'manifest.json'))
const shots=musicShots()
assert.equal(records.length,shots.length)
const {vrm,unpack}=await localRig()
let applied=0,images=0,maxDelta=0
for(const [i,s] of shots.entries()){
 const {clip,failed}=perform(s.intent)
 assert.ok(!failed)
 const bytes=bakeVrma(clip)
 const {fit,restore}=await bindVerified(vrm,unpack,bytes,s.intent,true)
 try{
  assert.equal(!!fit,s.intent.plan==='violin')
  if(fit){
   assert.ok(fit.parts.has('violin'))
   applied++
  }
  const sample=verifyPhotos(dir,i,records[i],s,fit?.bytes??bytes)
  images+=sample.images
  maxDelta=Math.max(maxDelta,sample.maxDelta)
 }finally{restore()}
}
console.log({shots:shots.length,applied,images,maxDelta})

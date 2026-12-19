import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {finishShots} from './finish-gallery.mjs'
import {verifyPhotos} from './air-photos.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {perform} from '../src/authoring/perform.mjs'

const tag=process.argv[2]
assert.match(tag??'',/^[a-z0-9_-]+$/i)
const dir='artifacts/director-photos/'+tag+'/'
const manifest=JSON.parse(read(dir+'manifest.json','utf8'))
const shots=process.argv[3]==='contact'?(await import('./contact-gallery.mjs')).contactShots():
 ['duck','bump'].includes(process.argv[3])?(await import('./bump-gallery.mjs')).bumpShots(process.argv[3]==='duck'):process.argv[3]==='mime'?(await import('./mime-gallery.mjs')).mimeShots():process.argv[3]==='links'?(await import('./link-gallery.mjs')).linkShots():finishShots()
assert.equal(manifest.length,shots.length)
let images=0,maxDelta=0
for(const [i,shot] of shots.entries()){
 const {clip,failed}=perform(shot.intent)
 assert.ok(!failed)
 const audit=verifyPhotos(dir,i,manifest[i],shot,bakeVrma(clip))
 images+=audit.images
 maxDelta=Math.max(maxDelta,audit.maxDelta)
}
console.log({shots:shots.length,images,maxDelta})

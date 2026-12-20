import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {finishShots} from './finish-gallery.mjs'
import {verifyPhotos} from './air-photos.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {perform} from '../src/authoring/perform.mjs'

if(process.argv.includes('--teacher'))globalThis.__AIR_TEACHERS__=true
const tag=process.argv[2]
assert.match(tag??'',/^[a-z0-9_-]+$/i)
const dir='artifacts/director-photos/'+tag+'/'
const manifest=JSON.parse(read(dir+'manifest.json','utf8'))
const type=process.argv[3]
const shots=type==='pulse'?(await import('./pulse-gallery.mjs')).pulseShots():
 type==='pulse-scenes'?(await import('./pulse-scenes.mjs')).pulseSceneShots():
 type==='stride-scenes'?(await import('./stride-scenes.mjs')).strideSceneShots():
 type==='stride'?(await import('./stride-gallery.mjs')).strideShots():
 type==='kneel'?(await import('./kneel-gallery.mjs')).kneelShots():type==='string-scenes'?(await import('./strings-scenes.mjs')).stringSceneShots():type==='strings'?(await import('./strings-gallery.mjs')).stringShots():type==='court-scenes'?(await import('./court-scenes.mjs')).gameShots():type==='invert-flight'?(await import('./invert-flight.mjs')).flightShots():
 type==='comeback'?(await import('./comeback-gallery.mjs')).comebackShots():type==='court'?(await import('./court-gallery.mjs')).courtShots():
 type==='invert-scenes'?(await import('./invert-scenes.mjs')).invertSceneShots():
 type==='gravity'?(await import('./gravity-gallery.mjs')).gravityShots():
 type==='invert'?(await import('./invert-gallery.mjs')).invertShots():
 type==='balance-finales'?(await import('./balance-scenes.mjs')).balanceFinales():
 type==='balance'?(await import('./balance-gallery.mjs')).balanceShots():
 type==='balance-scenes'?(await import('./balance-scenes.mjs')).balanceScenes():
 type==='music-scenes'?(await import('./music-scenes.mjs')).musicScenes():
 type==='music'?(await import('./music-gallery.mjs')).musicShots():
 type==='waltz'?(await import('./waltz-gallery.mjs')).waltzShots():
 type==='hero-scenes'?(await import('./hero-scenes.mjs')).heroScenes():
 type==='hero'?(await import('./hero-gallery.mjs')).heroShots():
 type==='cast'?(await import('./cast-gallery.mjs')).castShots():
 type==='sky-scenes'?(await import('./sky-scenes.mjs')).skyScenes():
 ['sky','skybeat','floatbeat','spinkick'].includes(type)?(await import('./sky-gallery.mjs')).skyShots(type==='sky'?null:type):
 type==='jet-scenes'?(await import('./jet-scenes.mjs')).jetScenes():
 ['jet','airdash','glide','airswim'].includes(type)?(await import('./jet-gallery.mjs')).jetShots(type==='jet'?null:type):
 type==='landings'?(await import('./landing-gallery.mjs')).landingShots():type==='fall'?(await import('./landing-gallery.mjs')).reactionLandings(process.argv.includes('--soft')):['character','plop','knock','worry','refuse','comfort'].includes(type)?(await import('./character-gallery.mjs')).characterShots(type==='character'?null:type):
 type==='contact'?(await import('./contact-gallery.mjs')).contactShots():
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

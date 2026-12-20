// The browser export must rebind to the exact sampled correction used
// by the local surface audit. Never publish or attach an avatar to it.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {verifyPhotos} from './air-photos.mjs'
import {invertShots} from './invert-gallery.mjs'
import {invertSceneShots} from './invert-scenes.mjs'
import {gravityShots} from './gravity-gallery.mjs'
import {flightShots} from './invert-flight.mjs'
const [kind,tag,audit]=process.argv.slice(2)
assert.ok(['invert','gravity','invert-scenes','invert-flight'].includes(kind))
for(const n of [tag,audit])assert.match(n??'',/^[0-9a-z_-]+$/i)
const dir='artifacts/director-photos/'+tag+'/'
const ref='artifacts/air/'+audit+'/'
const manifest=JSON.parse(read(dir+'manifest.json','utf8'))
const report=JSON.parse(read(ref+'surface.json','utf8'))
const takes=kind==='invert-flight'?flightShots():kind==='invert-scenes'?invertSceneShots():kind==='invert'?invertShots():gravityShots()
const total=process.argv.includes('--partial')?Math.min(takes.length,manifest.length,report.length):takes.length
if(!process.argv.includes('--partial')){
 assert.equal(manifest.length,takes.length)
 assert.equal(report.length,takes.length)
}
assert.ok(total>0)
let images=0,maxDelta=0
for(let i=0;i<total;i++){
 const shot=takes[i],row=report[i]
 assert.deepEqual(row.intent,shot.intent)
 assert.deepEqual(row.issues,[])
 assert.equal(row.id,String(i+1).padStart(2,'0'))
 const a=verifyPhotos(dir,i,manifest[i],shot,read(ref+row.id+'.vrma'))
 maxDelta=Math.max(maxDelta,a.maxDelta)
 images+=a.images
}
console.log({tag,total,images,maxDelta})

// Recheck the teaching take, including the exact VRMA from the lab
// and all three views at every marker. Approval still needs visual review.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {verifyPhotos} from './air-photos.mjs'
import {pulseShots} from './pulse-gallery.mjs'
const tag=process.argv[2]
assert.match(tag??'',/^[a-z0-9_-]+$/i)
const root='artifacts/air/pulse-teacher-quick/'
const dir='artifacts/director-photos/'+tag+'/'
const manifest=JSON.parse(read(dir+'manifest.json'))
const audit=JSON.parse(read(root+'audit.json'))
const shots=pulseShots()
assert.ok(shots.length===70&&shots.length===manifest.length&&shots.length===audit.length)
let maxDelta=0,images=0
for(const [i,shot] of shots.entries()){
 const {issues,intent,digest}=audit[i]
 assert.deepEqual(issues,[])
 assert.deepEqual(intent,shot.intent)
 const bin=read(root+String(i+1).padStart(2,'0')+'.vrma')
 assert.equal(createHash('sha256').update(bin).digest('hex'),digest)
 const entry=verifyPhotos(dir,i,manifest[i],shot,bin)
 images+=entry.images
 maxDelta=Math.max(maxDelta,entry.maxDelta)
}
console.log({takes:shots.length,images,maxDelta})

// Compare a local capture against the teacher to be approved. The UI
// and CLI can differ by machine epsilon in channels near zero. Check all
// float values and the complete GLB schema, not only the sample instants.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {verifyPhotos} from './air-photos.mjs'
import {airShots,referenceTakes,edgeTakes,hoverTakes,kickTakes,signalTakes} from './aerial-gallery.mjs'

import {clapTakes,clapShots} from './clap-gallery.mjs'
import {endShots,endingTakes} from './ending-gallery.mjs'

const [version,standard,edges]=process.argv.slice(2)
const reactions=version==='reactions'?JSON.parse(read('artifacts/air/reactions.json')):null
const clap=version==='clap'
const outcomes=version==='endings'
const signals=['teacher-signal','fitted-signal'].includes(version)
const kicks=['teacher-kick','fitted-kick'].includes(version)
assert.ok(reactions||clap||outcomes||signals||kicks||version==='teacher'||version==='fitted'||version==='fitted-hover')
const hovering=version==='fitted-hover'
const dir='artifacts/air/'+version+'/'
const metrics=JSON.parse(read(dir+'metrics.json'))
assert.equal(metrics.length,reactions?reactions.length:clap?clapTakes.length:outcomes?endingTakes.length:signals?signalTakes.length:kicks?kickTakes.length:hovering?hoverTakes.length:referenceTakes.length+edgeTakes.length)
const digest=buf=>createHash('sha256').update(buf).digest('hex')
let i=0,maxDelta=0,images=0
const shots=clap?clapShots:outcomes?endShots:airShots
for(const [folder,expected] of reactions?[[standard,reactions.map(r=>r.intent)]]:clap?[[standard,clapTakes]]:outcomes?[[standard,endingTakes.map(x=>x.intent)]]:signals?[[standard,signalTakes]]:kicks?[[standard,kickTakes]]:hovering?[[standard,hoverTakes]]:[[standard,referenceTakes],[edges,edgeTakes]]){
 assert.match(folder,/^[a-z0-9_-]+$/i)
 const path='artifacts/director-photos/'+folder+'/'
 const manifest=JSON.parse(read(path+'manifest.json'))
 assert.equal(manifest.length,expected.length)
 for(const [j,entry] of manifest.entries()){
  const ref=metrics[i++]
  assert.deepEqual(ref.intent,expected[j])
  assert.deepEqual(ref.issues,[])
  const cli=read(dir+ref.file)
  assert.equal(digest(cli),ref.digest)
  const result=verifyPhotos(path,j,entry,reactions?.[j]??shots(expected[j]),cli)
  images+=result.images
  maxDelta=Math.max(maxDelta,result.maxDelta)
 }
}
assert.ok(maxDelta<1e-7)
console.log({version,files:i,images,maxDelta})

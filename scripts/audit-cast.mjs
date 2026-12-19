// Verify the lead actor's trajectory, with a fresh decode of the VRMA.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {perform} from '../src/authoring/perform.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from './aerial-metrics.mjs'
import {castShots} from './cast-gallery.mjs'
const mm=x=>Math.round(x*1000)
const gap=({xyz})=>xyz[2].distanceTo(xyz[3])
export async function audition(intent){
 const {clip,failed,bodies,intent:applied}=perform(intent)
 assert.ok(!failed)
 assert.deepEqual(applied,intent)
 for(const body of bodies)assert.ok(body.verdicts.every(v=>v.status!=='fail'&&v.status!=='warn'))
 const packet=bakeVrma(clip),digest=createHash('sha256').update(packet).digest('hex')
 const {frames,samples,traits}=await readAir(packet)
 const {intervals,seam}=traits
 const hits=frames.flatMap((f,i)=>i&&gap(f)<.14&&gap(frames[i-1])>=.14?[i]:[])
 const zoom=fn=>frames.map(fn)
 const back=Math.min(...zoom(f=>f.xyz[0].z-frames[0].xyz[0].z))
 const hipDrop=frames[0].xyz[0].y-Math.min(...zoom(f=>f.xyz[0].y))
 const dx=Math.max(...zoom(f=>Math.abs(f.xyz[1].x-frames[0].xyz[1].x)))
 const down=frames[0].xyz[1].y-Math.min(...zoom(f=>f.xyz[1].y))
 const peak=Math.max(...zoom(f=>f.clearance))
 const wrists=Math.max(...zoom(f=>Math.min(...f.xyz.slice(2,4).map(p=>p.y-f.xyz[1].y))))
 const width=Math.max(...zoom(gap))
 const moves=intent.plan.split('-')
 assert.ok(seam<1e-6)
 assert.equal(hits.length,Number(moves.includes('clap')))
 if(!moves.includes('plop'))assert.equal(intervals.length,Number(moves.includes('jump')))
 if(hits.length)assert.ok(gap(frames[hits[0]+2])<.11)
 if(moves.includes('jump')){
  assert.ok(peak>.14)
  if(moves[0]==='clap')assert.ok(hits[0]<intervals[0][0])
  if(moves[1]==='clap'){
   const delay=hits[0]-intervals[0][1]
   assert.ok(intent.sync2?delay>=1&&delay<7:delay>60)
  }
 }
 if(moves.includes('dodge'))assert.ok(dx>.245&&down>.31)
 if(moves.includes('brace'))assert.ok(down>.19&&dx<.1&&wrists>-.22)
 if(moves.includes('collapse'))assert.ok(hipDrop>.48&&down>.73)
 if(moves.includes('plop'))assert.ok(hipDrop>.75&&back<-.45)
 if(intent.plan==='dip')assert.ok(hipDrop>.095)
 if(intent.plan==='shock')assert.ok(wrists>-.25&&width>.6)
 if(intent.plan==='cheer')assert.ok(wrists>.3&&width>1.1)
 return {intent,digest,samples,stats:{frames:frames.length,intervals,hits,seam,
  back:mm(back),hipDrop:mm(hipDrop),dx:mm(dx),down:mm(down),wrists:mm(wrists),gap:mm(Math.min(...zoom(gap))),width:mm(width),peak:mm(peak)}}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const rows=[]
 for(const {intent} of castShots()){
  const {samples,...row}=await audition(intent)
  rows.push(row)
  const {seam,...summary}=row.stats
  console.log(intent.plan,seam.toFixed(9),JSON.stringify(summary))
 }
 mkdirSync('artifacts/air',{recursive:true})
 writeFileSync('artifacts/air/cast-audit.json',JSON.stringify(rows,null,2)+'\n')
}

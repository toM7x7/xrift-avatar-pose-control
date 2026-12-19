// Validate the decoded VRMA, including the transition between supports.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {glides} from './jet-metrics.mjs'
import {readAir} from './aerial-metrics.mjs'
import {checkCharacter,characterMeasures} from './character-metrics.mjs'
import {landingMoves,landingIntent} from './landing-gallery.mjs'

const variants=[{}, {size1:'strong',rate1:'fast',rate2:'fast',size2:'strong',hand2:'left'},
 {size1:'strong',rate1:'slow',rate2:'fast',landing1:'soft'},
 {rate1:'fast',size1:'soft',rate2:'slow',size2:'soft',hand2:'left'},
 {rate1:'slow',size1:'soft',landing1:'soft',rate2:'slow'}]
const report=[]
const rise=xs=>Math.max(...xs.map((v,i)=>Math.max(...xs.slice(0,i+1))-v))
const cut=step=>Math.round(step*60)
const quick=process.argv.includes('--quick')
const reactions=process.argv.includes('--reactions')
for(const k of landingMoves)for(const v of quick?[{}]:variants)for(const beat of reactions?['shock','tilt']:[null]){
 const intent=landingIntent(k,v,beat)
 const single={motion:'routine',plan:k}
 for(const [key,val] of Object.entries(intent))if(key.endsWith('1'))single[key]=val
 const {clip,failed,bodies,arrangement}=perform(intent)
 assert.ok(!failed,k)
 const issues=bodies.flatMap(b=>b.verdicts.filter(v=>['warn','fail'].includes(v.status)))
 assert.deepEqual(issues,[],k)
 const [a,mid]=clip.idle.routine,b=clip.idle.routine.at(-1)
 if(beat)assert.equal(mid.fallTo,2)
 assert.ok(b.arrival)
 const {frames,traits}=await readAir(bakeVrma(clip),{gestures:true,glides:glides(clip.idle.routine)})
 checkCharacter(b,characterMeasures(frames,b))
 // Use the same Sprong take. Independent runs of the critic may prefer
 // different arm tracks when a second scene is added.
 const launch=perform(single,{seed:arrangement?.seed??0}).clip
 const source=await readAir(bakeVrma(launch),{glides:glides(launch.idle.routine)})
 const touch=a.air?.segments.at(-1).end??traits.intervals.filter(s=>s[0]<cut(b.start)).at(-1)[1]/60
 const takeoff=frames.slice(0,cut(touch)+1)
 const diff=Math.max(...takeoff.map((f,i)=>Math.max(...f.xyz.map((p,j)=>p.distanceTo(source.frames[i].xyz[j])))))
 const seat=frames.findIndex((f,i)=>i>cut(touch)&&frames[0].xyz[0].y-f.xyz[0].y>.789)
 const follow=frames.slice(cut(touch)+6,seat)
 const travel=axis=>follow.map(f=>frames[0].xyz[0][axis]-f.xyz[0][axis])
 const stats={intent,frames:frames.length,touch:cut(touch),seat,delay:seat-cut(touch),
  diff,rise:rise(travel('y')),drift:rise(travel('z')),speed:Math.max(...bodies.map(b=>b.maxSpeed.value))}
 if(beat){
  const f=frames[cut(mid.start+mid.peak*mid.length)]
  stats.look=f.face.y
  stats.tilt=f.face.x
  stats.wrists=.5*(f.xyz[2].y+f.xyz[3].y)-f.xyz[1].y
  stats.beat=beat
 }
 report.push(stats)
}
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/landings'+(reactions?'-reactions':'')+(quick?'-quick':'')+'.json',JSON.stringify(report))
const errors=report.filter(r=>r.diff>1e-5||r.rise>.001||r.drift>.002||r.delay<=0||r.delay>96||r.speed>1440)
const range=key=>[Math.min(...report.map(r=>r[key])),Math.max(...report.map(r=>r[key]))]
console.log({count:report.length,frames:report.reduce((n,r)=>n+r.frames,0),errors:errors.length,
 ...Object.fromEntries(['delay','diff','rise','drift','speed'].map(k=>[k,range(k)]))})
assert.deepEqual(errors.slice(0,2),[])
if(reactions){
 for(let i=0;i<report.length;i+=2){
  const shock=report[i],tilt=report[i+1]
  const {look2}=tilt.intent
  assert.ok(tilt.tilt*(look2==='left'?1:-1)>.05,'look toward the chosen side')
  assert.ok(shock.look-tilt.look>.21&&shock.wrists-tilt.wrists>.14,'look up and raise both hands')
 }
}

// Re-check the production fitter and VRMA at each stage boundary.
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {activeMoves,floorMoves} from '../src/authoring/body-scenes.mjs'
import assert from 'node:assert/strict'

function boundaryError(clip){
 const b=Buffer.from(bakeVrma(clip))
 const end=20+b.readUInt32LE(12),g=JSON.parse(b.subarray(20,end))
 const starts=clip.idle.routine.slice(1).map(s=>Math.round(s.start*60))
 let seam=0,degrees=0,mm=0
 for(const sampler of g.animations[0].samplers){
  const a=g.accessors[sampler.output],n=a.type==='VEC3'?3:4
  const data=new Float32Array(b.buffer,b.byteOffset+end+8+(g.bufferViews[a.bufferView].byteOffset||0)+(a.byteOffset||0),a.count*n)
  assert.ok(data.every(Number.isFinite))
  if(a.count===1)continue
  assert.equal(a.count,Math.round(clip.idle.duration*60)+1)
  function difference(i,j){
   const diff=sign=>Math.hypot(...Array.from({length:n},(_,k)=>data[i*n+k]-sign*data[j*n+k]))
   return n===4?Math.min(diff(-1),diff(1)):diff(1)
  }
  seam=Math.max(seam,difference(0,a.count-1))
  for(const j of starts){
   const distance=Math.max(difference(j-1,j),difference(j,j+1))
   if(n===4)degrees=Math.max(degrees,4*Math.asin(distance/2)*180/Math.PI)
   else mm=Math.max(mm,distance*1000)
  }
 }
 assert.ok(seam<1e-6&&degrees<5&&mm<2,JSON.stringify({seam,degrees,mm}))
 return {seam,degrees,mm}
}
const mixes=['stomp-jump-collapse-lie-dogeza-wild','collapse-dogeza','dogeza-collapse','wave.jump-wild-bow','cheer.jump-stomp-turn','sad.stomp-open.jump-cheer.wild']
for(const plan of process.argv.length>2?process.argv.slice(2):[...activeMoves,...floorMoves,...mixes]){
 const settings=[{}]
 if(!/[.-]/.test(plan))for(const [rate1,size1] of [['slow','soft'],['fast','strong'],['fast','soft'],['slow','strong']]){
  settings.push({rate1,size1,...(activeMoves.includes(plan)?{beats1:size1==='soft'?'1':'3'}:{})})
 }
 for(const options of settings){
  const intent={motion:'routine',plan,...options}
  const clip=makeRoutine(intent)
  const {failed,out}=reviewLoop(clip)
  const bodies=Object.values(out.bodies)
  const issues=bodies.flatMap(b=>b.verdicts.filter(v=>['warn','fail'].includes(v.status)))
  const boundary=options.rate1?null:boundaryError(clip)
  console.log(JSON.stringify({intent,boundary,maxSlide:Math.max(...bodies.map(b=>b.maxSlide)),
   maxSpeed:Math.max(...bodies.map(b=>b.maxSpeed.value)),floor:bodies[1].floor,issues}))
  if(failed||issues.length)process.exitCode=1
 }
}

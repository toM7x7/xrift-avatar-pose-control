// node scripts/review-imagination.mjs artifacts/takes.json > artifacts/review.json
// Input is an array of complete routine intents. No automatic settings or revisions.
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMAnimationLoaderPlugin} from '@pixiv/three-vrm-animation'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'

const file=process.argv[2]
if(!file)throw Error('Usage: node scripts/review-imagination.mjs <intents.json>')
const inputs=JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
if(!Array.isArray(inputs)||!inputs.length)throw Error('Expected a nonempty array of routine intents')

const loader=new GLTFLoader().register(parser=>new VRMAnimationLoaderPlugin(parser))
async function verifyExport(clip){
 const bytes=bakeVrma(clip)
 const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 const animation=gltf.userData.vrmAnimations?.[0]
 if(!animation||!Number.isFinite(animation.duration)||Math.abs(animation.duration-clip.idle.duration)>.0001)
  throw Error('Missing VRMA or duration mismatch')
 const {translation,rotation}=animation.humanoidTracks
 if(!translation.has('hips')||!rotation.has('head'))throw Error('Missing hips or head track')
 for(const track of [...translation.values(),...rotation.values()]){
  if(!track.times.length||!track.times.every(Number.isFinite)||!track.values.every(Number.isFinite)||!track.validate())
   throw Error('Invalid VRMA track '+track.name)
 }
}

const totals={inputs:inputs.length,takes:0,checks:0,frames:0,exports:0,warnings:0,failures:0,reachChecks:0}
const maxima={jointSpeedDegPerS:null,footSlideMm:null,handReachErrorMm:null}
const issues=[],seen=new Set()
for(const [index,intent] of inputs.entries()){
 const key=intent&&typeof intent==='object'?JSON.stringify(Object.keys(intent).sort().map(k=>[k,intent[k]])):JSON.stringify(intent)
 if(seen.has(key))continue
 seen.add(key)
 totals.takes++
 const problems=[]
 function fail(message){problems.push({status:'fail',message})}
 let clip
 try{
  if(intent?.motion!=='routine')throw Error('Expected motion=routine')
  clip=makeRoutine(intent)
  const {out}=reviewLoop(clip)
  if(Object.keys(out.bodies).length!==3)fail('Expected three body checks')
  for(const [body,b] of Object.entries(out.bodies)){
   totals.checks++
   totals.frames+=b.frames
   if(!b.frames)fail('No frames for '+body)
   function record(metric,value,at,bone){
    if(!Number.isFinite(value))return fail('Missing '+metric+' for '+body)
    if(!maxima[metric]||value>maxima[metric].value)maxima[metric]={value,index,intent,body,at,bone}
   }
   record('jointSpeedDegPerS',b.maxSpeed.value,b.maxSpeed.t,b.maxSpeed.bone)
   record('footSlideMm',b.maxSlide,b.verdicts.find(v=>v.metric==='footSlideMm')?.at)
   const reach=b.verdicts.find(v=>v.metric==='handReachErrorMm')
   if(reach?.value!=null){
    totals.reachChecks++
    record(reach.metric,reach.value,reach.at)
   }
   for(const v of b.verdicts)if(v.status==='warn'||v.status==='fail')problems.push({body,...v})
  }
 }catch(e){fail('Review: '+e.message)}
 if(clip){
  try{await verifyExport(clip);totals.exports++}
  catch(e){fail('VRMA: '+e.message)}
 }
 if(problems.length){
  if(problems.some(v=>v.status==='warn'))totals.warnings++
  if(problems.some(v=>v.status==='fail'))totals.failures++
  issues.push({index,intent,problems})
 }
}
console.log(JSON.stringify({totals,maxima,issues},null,2))
if(issues.length)process.exitCode=1

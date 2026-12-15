// node scripts/review-sprong.mjs [inputs.json] > artifacts/server/sprongReview1.json
// --simple uses the published pipeline and checks its automatic winner.
import {perform} from '../src/authoring/perform.mjs'
// Optional JSON array: plans or Japanese prompts, routine intents, or {text,intent}.
// The built-in matrix varies speed and amplitude on every scene. Supplied
// intents retain their exact controls. Every input runs on all three seeds.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMAnimationLoaderPlugin} from '@pixiv/three-vrm-animation'
import {loadGenerator} from '../service/sprong-runtime.mjs'
import {directAndReview} from '../src/authoring/critic.mjs'
import {arrangeWithModel,seeds,canAnimate} from '../src/authoring/sprong.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'

const simplePlans=['wave-scratch.turn','proud-scratch.turn','sad-cheer','shock-nod','proud-stomp',
 'cheer.proud-turn-wave.proud.sway','sad-collapse','sway','jump','open.dance-cheer.wild','turn-reach.proud','tilt-cheer-sad']
const plans=['shock','jump','scratch.turn','proud','sway','sad','proud-shock-scratch.turn','dip-cheer.proud']
const profiles=['normal','fast strong','slow soft']
function matrix(plan,profile){
 const intent={motion:'routine',plan}
 const [rate,size]=profile.split(' ')
 if(size)plan.split('-').forEach((_,i)=>{
  intent['rate'+(i+1)]=rate
  intent['size'+(i+1)]=size
 })
 return {intent,profile}
}
const simple=process.argv.includes('--simple')
const file=process.argv.slice(2).find(arg=>arg!=='--simple')
const inputs=file?JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,'')):
 (simple?simplePlans:plans).flatMap(plan=>profiles.map(profile=>matrix(plan,profile)))
if(!Array.isArray(inputs)||!inputs.length)throw Error('Expected a nonempty JSON array')

async function direct(input){
 if(typeof input==='string')input=/^[a-z.-]+$/.test(input)?{plan:input}:{text:input}
 let intent=input.intent??(input.plan?{motion:'routine',...input}:undefined)
 let brief
 if(input.text){
  const {readRequest}=await import('../service/request.mjs')
  const {criticBrief}=await import('../service/critic-brief.mjs')
  if(!intent){
   const draft=readRequest(input.text)
   if(!draft.intent)throw Error(draft.error??'No intent')
   intent=draft.intent
   if(!canAnimate(intent))intent=draft.takes?.find(t=>canAnimate(t.intent))?.intent??intent
  }
  brief=criticBrief(input.text,intent)
 }
 if(!canAnimate(intent))throw Error('No model-driven scene: '+JSON.stringify(intent))
 return directAndReview(intent,brief)
}

const model=simple?null:await loadGenerator(name=>readFileSync(new URL('../service/public/sprong/'+name,import.meta.url)))
const cache=new Map()
function generate(prompt,seed){
 const key=seed+' '+prompt
 if(!cache.has(key))cache.set(key,model(prompt,seed))
 return cache.get(key)
}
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
 return bytes
}

const totals={inputs:inputs.length,basicExports:0,takes:0,checks:0,frames:0,reachChecks:0,
 exports:0,differentFromBasic:0,distinctArranged:0,retriedTakes:0,retriedScenes:0,failures:0}
const maxima={jointSpeedDegPerS:null,footSlideMm:null,handReachErrorMm:null}
const labels=['small-0.75','standard','tall-1.3']
const issues=[],retries=[],distinct=new Set()
function measure(bodies,info){
 if(bodies.length!==labels.length)throw Error('Expected three body checks')
 for(const [i,b] of bodies.entries()){
  const body=labels[i]
  if(!Number.isInteger(b.frames)||b.frames<=0)throw Error('No frames for '+body)
  totals.frames+=b.frames
  totals.checks++
  function record(metric,value,at,bone){
   if(!Number.isFinite(value))throw Error('Missing '+metric+' for '+body)
   if(!maxima[metric]||value>maxima[metric].value)maxima[metric]={value,...info,body,at,bone}
  }
  record('jointSpeedDegPerS',b.maxSpeed.value,b.maxSpeed.t,b.maxSpeed.bone)
  record('footSlideMm',b.maxSlide,b.verdicts.find(v=>v.metric==='footSlideMm')?.at)
  const reach=b.verdicts.find(v=>v.metric==='handReachErrorMm')
  if(reach?.value!=null){totals.reachChecks++;record(reach.metric,reach.value,reach.at)}
 }
}
function report(issue){
 issues.push(issue)
 console.error(JSON.stringify(issue))
}
for(const [index,input] of inputs.entries()){
 const meta={index,profile:input?.profile,plan:input?.intent?.plan??input?.plan??input}
 let base,basic
 try{
  base=await direct(input)
  meta.plan=base.intent.plan
  if(base.failed||base.issues.length)throw Error('Basic quality: '+base.issues.join(', '))
  basic=await verifyExport(base.clip)
  totals.basicExports++
 }catch(e){
  report({...meta,stage:'basic',seeds,message:e.message})
  continue
 }
 for(const seed of (simple?[-1]:seeds)){
  totals.takes++
  const info={...meta,seed}
  const attempt=base
  let stage='arrange',bodies
  try{
   const result=simple?perform(base.intent,{seed}):arrangeWithModel(attempt,seed,generate)
   if(simple){
    const {arrangement:a}=result
    totals.checked=(totals.checked??0)+a.checked
    totals.passed=(totals.passed??0)+a.passed
    totals.joins=(totals.joins??0)+a.joins
    totals.winners??={}
    totals.winners[a.seed]=(totals.winners[a.seed]??0)+1
    if(!a.seed)throw Error('Only the base motion passed')
   }
   bodies=result.bodies
   const scenes=result.arrangement.scenes
   const changed=scenes.filter(s=>simple?s.substituted:s.seed!==seed)
   if(changed.length){
    totals.retriedTakes++
    totals.retriedScenes+=changed.length
    retries.push({...info,used:simple?result.arrangement.seed:scenes.map(s=>s.seed)})
   }
   stage='review'
   measure(bodies,info)
   if(result.failed||result.issues.length)throw Error('Arranged quality: '+result.issues.join(', '))
   stage='export'
   const bytes=await verifyExport(result.clip)
   totals.exports++
   distinct.add(createHash('sha256').update(bytes).digest('hex'))
   if(!Buffer.compare(basic,bytes))throw Error('VRMA identical to basic take')
   totals.differentFromBasic++
  }catch(e){
   // On quality rejection inspect the attempted clip to locate the bad frame.
   const issue={...info,stage,message:e.message}
   try{
    if(!bodies&&e.clip)bodies=Object.values(reviewLoop(e.clip).out.bodies)
    if(bodies){
     issue.frames=bodies.map(b=>b.frames)
     issue.problems=bodies.flatMap((b,i)=>b.verdicts.filter(v=>['fail','warn'].includes(v.status))
      .map(v=>({body:labels[i],...v})))
    }
   }catch(err){issue.diagnostic=err.message}
   report(issue)
  }
 }
}
totals.distinctArranged=distinct.size
totals.failures=issues.length
totals.generatedSources=cache.size
console.log(JSON.stringify({totals,maxima,retries,issues},null,2))
if(issues.length)process.exitCode=1

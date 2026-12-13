import test from 'node:test'
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {predictMotionText} from '../service/motion-language.mjs'
import {readRequest,prioritize} from '../service/request.mjs'
import {applyChanges} from '../service/controls.mjs'
import {encodeDraft,decodeDraft,interpret} from '../service/draft.mjs'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import compositions from './fixtures/motion-ja-compose-blind.json' with {type:'json'}
import grooves from './fixtures/motion-ja-groove-blind.json' with {type:'json'}
import mixed from './fixtures/motion-ja-after-training.json' with {type:'json'}
import finalBlind from './fixtures/motion-ja-final-blind.json' with {type:'json'}
import independent from './fixtures/motion-ja-independent.json' with {type:'json'}

// Ranges were chosen before evaluating the model. They score only the
// conditions actually requested; do not compare rounded predictions exactly.
function matches(expected,actual){
 if(typeof actual==='string')return expected===actual
 switch(expected){
  case 'large': return actual>=75&&actual<=100
  case 'small': return actual>0&&actual<=50
  case 'slow': return actual>=75&&actual<100
  case 'fast': return actual>120&&actual<=150
  case 'off': return actual===0||actual===undefined
  case 'on': return actual>0&&actual<=100
  default: return expected===actual
 }
}
const satisfied=(gold,intent)=>!!intent&&Object.entries(gold).every(([key,value])=>matches(value,intent[key]))

// The editor can realize the same verbal request as a named groove or as
// continuous values. Count raw exact predictions and editor matches separately.
function grooveMatches(gold,intent){
 if(intent?.motion!=='compose')return isDeepStrictEqual(gold,intent)
 const amount=gold.intensity==='soft'?'small':gold.intensity==='strong'?'large':'on'
 if(!matches(gold.motion==='vertical'?'off':amount,intent.sway))return false
 if(!matches(gold.motion==='lateral'?'off':amount,intent.dip))return false
 if(gold.pace&&!matches(gold.pace,intent.bpm))return false
 return gold.arms!=='open'||intent.leftArm==='open'&&intent.rightArm==='open'
}

// Initial held-out scores are recorded in docs. Once inspected, the prompts
// become regression cases and cannot measure future generalization.
for(const [name,rows,minimum] of [['mixed development',mixed,16],['round three',finalBlind,16],['independent',independent,20]]){
 test(name+' language evaluation keeps unsupported requests separate',t=>{
  const misses=[]
  let matched=0,blocked=0
  for(const [text,gold] of rows){
   const {intent}=readRequest(text)
   if(text==='土下座してからジャンプ！'){
    assert.deepEqual(intent,{motion:'routine',plan:'dogeza-jump'})
    continue
   }
   if(!gold){assert.ok(!intent,text);blocked++;continue}
   const ok=gold.motion==='dance'?grooveMatches(gold,intent):satisfied(gold,intent)
   if(ok)matched++
   else misses.push({text,gold,intent})
  }
  t.diagnostic(JSON.stringify({name,matched,blocked,misses}))
  assert.equal(blocked,name==='round three'?3:4)
  assert.equal(matched,minimum)
 })
}

test('Colab v2 groove predictions and final Web results are scored independently',t=>{
 const rows=grooves.filter(([,gold])=>gold)
 assert.equal(rows.length,12)
 const rawMiss=[],webMiss=[]
 for(const [text,gold] of rows){
  const {intent:raw}=predictMotionText(text)
  if(!isDeepStrictEqual(raw,gold))rawMiss.push({text,raw})
  const {intent}=readRequest(text)
  if(!grooveMatches(gold,intent))webMiss.push({text,intent})
 }
 t.diagnostic(JSON.stringify({grooves:rows.length,rawExact:rows.length-rawMiss.length,rawMiss,webMatch:rows.length-webMiss.length,webMiss}))
 assert.deepEqual(rawMiss,[])
 assert.deepEqual(webMiss,[])
})

test('free Japanese combinations meet the requested axes, tempo, arms and gaze',t=>{
 const rows=compositions.filter(([,gold])=>gold)
 assert.equal(rows.length,12)
 const misses=[]
 for(const [text,gold] of rows){
  const {intent,source}=readRequest(text)
  if(!satisfied(gold,intent)||source!=='suggestion')misses.push({text,gold,intent})
 }
 t.diagnostic(JSON.stringify({compositions:rows.length,webMatch:rows.length-misses.length,misses}))
 assert.deepEqual(misses,[])
})

test('both blind sets abstain on negative, sequential or unsupported instructions',t=>{
 const rows=[...compositions,...grooves].filter(([,gold])=>gold===null)
 assert.equal(rows.length,9)
 const mistakes=rows.filter(([text])=>{
  const {intent,error}=readRequest(text)
  return intent||!error
 })
 t.diagnostic(JSON.stringify({unsupported:rows.length,blocked:rows.length-mistakes.length,mistakes}))
 assert.deepEqual(mistakes,[])
 for(const text of ['右手を上げてBPM74で左右に揺れる','左腕を伸ばしてBPM151でダンス',
  '右腕を上げてBPM108、BPM112で揺れて','右手を上げて右腕は下にして',
  '顔を左と右の両方に向けて',
  '腕を広げて踊るのはやめて','右手を上げながら拍手して','左脚を上げて左右に振る',
  '土下座しないでくれない？','右手を上げてから左手を下ろして'])assert.ok(readRequest(text).error,text)
})

test('a learned floor bow does not require a model head for the editor-only clearance setting',()=>{
 const text='ひれ伏して謝って'
 const {intent,source}=readRequest(text)
 assert.equal(source,'suggestion')
 assert.equal(intent.motion,'dogeza')
 assert.equal(intent.headroom,undefined)
 assert.equal(applyChanges(intent,{headroom:'extra'}).headroom,'extra')
})

test('composed suggestions expose three sliders and four independent selectors before export',()=>{
 const text='左手を上げたまま上下に揺れて、BPM137'
 const {intent,source}=readRequest(text)
 assert.equal(source,'suggestion')
 assert.equal(intent.motion,'compose')
 assert.equal(intent.bpm,137)
 assert.equal(intent.leftArm,'up')
 const fields=prioritize(intent,text,true)
 const ranges=fields.filter(f=>!f.options).map(f=>[f.key,f.min,f.max,f.step]).sort()
 assert.deepEqual(ranges,[['bpm',75,150,1],['dip',0,100,1],['sway',0,100,1]])
 assert.deepEqual(fields.filter(f=>f.options).map(f=>f.key).sort(),['leftArm','rightArm','style','turn'])
 assert.ok(fields.filter(f=>f.key in intent).every(f=>f.mentioned))
 const edits={bpm:113,rightArm:'front',turn:-1,sway:25,dip:0}
 const changed=applyChanges(intent,edits)
 assert.deepEqual(changed,{...intent,...edits})
 assert.deepEqual(interpret(decodeDraft(encodeDraft(changed))),changed)
 assert.equal(intent.bpm,137)
 assert.ok(intent.dip>0)
})

test('all 12 compositions pass the three-size review and preserve tempo and hip travel in VRMA',t=>{
 let count=0
 let maxErrorMm=0
 for(const [text,gold] of compositions){
  if(!gold)continue
  const {intent}=readRequest(text)
  const restored=interpret(decodeDraft(encodeDraft(intent)))
  assert.deepEqual(restored,intent,text)
  const clip=makeMotion(restored)
  const {out,failed}=reviewLoop(clip)
  assert.equal(failed,false,text)
  assert.equal(Object.keys(out.bodies).length,3)
  for(const body of Object.values(out.bodies))assert.equal(body.score,'20/20',text)
  const bytes=bakeVrma(clip)
  const size=new DataView(bytes.buffer,bytes.byteOffset).getUint32(12,true)
  const gltf=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+size)))
  const hips=gltf.extensions.VRMC_vrm_animation.humanoid.humanBones.hips.node
  const anim=gltf.animations[0]
  const track=anim.channels.find(c=>c.target.node===hips&&c.target.path==='translation')
  const timeline=gltf.accessors[anim.samplers[track.sampler].input]
  assert.ok(timeline.count>1)
  assert.ok(Math.abs(timeline.max[0]-240/(intent.bpm??108))<1e-5,text)
  const output=gltf.accessors[anim.samplers[track.sampler].output]
  const view=gltf.bufferViews[output.bufferView]
  assert.equal(output.type,'VEC3')
  assert.equal(output.componentType,5126)
  assert.equal(output.count,timeline.count)
  // GLB header and JSON/BIN chunk headers occupy 28 bytes. Only the
  // normalized bake body is checked; avatar proportions can alter travel.
  const start=bytes.byteOffset+28+size+(view.byteOffset??0)+(output.byteOffset??0)
  const hipsXYZ=new Float32Array(bytes.buffer,start,3*output.count)
  for(const [axis,expectedMm] of [[0,2.8*(intent.sway??0)],[1,2.42*(intent.dip??0)]]){
   const values=hipsXYZ.filter((_,i)=>i%3===axis)
   const travelMm=(Math.max(...values)-Math.min(...values))*1000
   const errorMm=Math.abs(travelMm-expectedMm)
   // A peak may fall between adjacent samples at an odd number of frames per beat.
   assert.ok(errorMm<2,text+' travel '+travelMm)
   maxErrorMm=Math.max(maxErrorMm,errorMm)
  }
  count++
 }
 t.diagnostic(JSON.stringify({baked:count,bodyReviews:count*3,maxErrorMm}))
 assert.equal(count,12)
})

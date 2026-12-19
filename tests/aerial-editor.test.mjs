import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {airExamples,endingExamples} from '../service/air-examples.mjs'
import {arrange,palette} from '../service/scene-editor.mjs'
import {routineFields,validateRoutine} from '../src/authoring/routine.mjs'
import {aerialMoves} from '../src/authoring/aerial.mjs'
import {reactionMoves} from '../src/authoring/reactions.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'

test('reordering uses the same schema as direct edits and sharing',()=>{
 for(const k of [...aerialMoves,...reactionMoves])assert.ok(palette.includes(k))
 const a={motion:'routine',plan:'flip-airspin-levitate-clap-airkick',flip1:'back',turns2:'2',look2:'left',spin3:'right2',hand3:'left',hold3:'long',meet4:'tips',beats4:'1',landing5:'soft',hand5:'left'}
 const b=arrange(a,[3,4,1,0,2])
 assert.deepEqual(b,{motion:'routine',plan:'clap-airkick-airspin-flip-levitate',meet1:'tips',beats1:'1',landing2:'soft',hand2:'left',turns3:'2',look3:'left',flip4:'back',spin5:'right2',hand5:'left',hold5:'long'})
 assert.deepEqual(arrange(b,[3,2,4,0,1]),a)
 assert.equal(decodeDraft(encodeDraft(b)),describe(b))
 for(const id of palette){
  const r=arrange(undefined,[id])
  for(const {key,options} of routineFields(r)){
   for(const {value} of options){
    if(value===null)continue
    const test={...r,[key]:value}
    const second=arrange(test,['boost',0])
    assert.equal(second[key.slice(0,-1)+'2'],value)
    assert.deepEqual(arrange(second,[1]),test)
   }
  }
 }
})

test('the sampler uses actual requests and returns editable gestures and endings',()=>{
 const keys=['skybeat','floatbeat','floatbeat-tilt-worry','spinkick','spinkick-plop',
  'airdash','airdash','airdash-plop','glide','glide','bow-glide','airswim','airswim',
  'tuck','star','rebound','airspin','airspin','flip','flip','boost','airkick','levitate','levitate','star',
  'levitate','levitate','levitate','levitate','levitate','levitate','levitate-turn-sad',
  'flip-turn-sad','airspin-wave-curtain','airspin-stagger-collapse','boost-shock-bonk','boost','boost-shock-bonk','levitate-bow','boost-collapse','flip-shock-sad.dip',
  'boost-sad-lie','flip-scratch-turn','boost-proud-cheer','airkick-clap-proud','clap','curtain']
 const cases=[...airExamples,...endingExamples]
 assert.equal(keys.length,cases.length)
 for(const [i,[,text]] of cases.entries()){
  const r=readRequest(text)
  assert.equal(r.intent?.plan,keys[i],text)
  if(text.includes('バリア'))assert.equal(r.intent?.signal1,'shieldRight')
  if(text.includes('鳥みたい'))assert.equal(r.intent?.signal1,'flap')
  if(i>=airExamples.length-1&&i<airExamples.length+13)assert.equal(r.takes?.length,3)
  for(const {intent} of r.takes??[r]){
   validateRoutine(intent)
   assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
  }
 }
})

test('ambiguous comparisons can have two distinct actions, explicit directions retain their axis',()=>{
 const fire=readRequest('ロケット花火になって空へ上がる感じ')
 assert.equal(fire.intent.plan,'star')
 assert.ok(fire.takes.some(t=>t.intent.plan==='boost'))
 const r=readRequest('コマみたいに左に二回転する空中スピン')
 for(const {intent} of r.takes){
  const i=intent.plan.split('-').indexOf('airspin')+1
  assert.ok(i>0)
  assert.equal(intent['turns'+i],'2')
  assert.equal(intent['look'+i],'left')
 }
})

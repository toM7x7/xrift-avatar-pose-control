import test from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {consultation,revise,suggestions} from '../service/consultation.mjs'
import {requestOptions} from '../service/request-options.mjs'
import {applyChanges} from '../service/controls.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'
import {arrange} from '../service/scene-editor.mjs'
import {Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig} from '../src/authoring/rig.mjs'
import {sampleIdle} from '../src/authoring/idle.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'

test('short action, situation and polite requests work without an ending',()=>{
 for(const [plan,inputs] of Object.entries({
  release:['波動拳','はどうけん','パワーを溜めて放つ','手のひらから衝撃波'],
  approach:['親友が元気？って手を振りながら来た','友達が手を振りながら近づいてくる','手を振りながら歩く'],
  jump:['ジャンプ','ジャンプしてください','垂直ジャンプ','ジャンプして着地','思いっきりジャンプ','ぴょん']
 }))for(const text of inputs){
  const {intent}=readRequest(text)
  assert.equal(intent?.plan,plan,text)
  if(plan==='jump')assert.equal(intent.beats1,'1')
  for(const change of suggestions(intent)){
   const next=revise(change,intent)?.intent
   assert.equal(next?.plan,plan,change)
   assert.equal(decodeDraft(encodeDraft(next)),describe(next))
  }
 }
 assert.doesNotMatch(requestOptions('未解釈の入力').message,/ギャグ/)
})

test('edits inherit the current take, manual settings and ordered scenes',()=>{
 const first=Object.freeze(readRequest('ジャンプ').intent)
 const high=revise('もっと高く',first).intent
 const two=revise('そのまま2回',high).intent
 assert.deepEqual(two,{...first,size1:'strong',beats1:'2'})
 assert.deepEqual(revise('高さはそのまま、腕は下げて',two).intent,{...two,swing1:'down'})
 assert.ok(revise('10回にして',two).error)
 const wave=applyChanges(readRequest('手を振りながら近づいて').intent,{hand1:'left'})
 assert.deepEqual(revise('迎える側にして',wave).intent,{...wave,role1:'reply'})
 const r=readRequest('手を振りながら近づいて、それからジャンプしてから波動拳').intent
 assert.equal(r.plan,'approach-jump-release')
 const end=revise('最後だけ溜めを長くして',r).intent
 assert.deepEqual(end,{...r,hold3:'long'})
 assert.equal(arrange(end,[2,0,1]).hold1,'long')
 const power=revise('もっと溜めて、撃ったあと自分も吹っ飛ぶ感じで',readRequest('波動拳').intent)
 assert.equal(power.intent.hold1,'long')
 assert.equal(power.intent.recoil1,'big')
 assert.match(power.note,/上体/)
})

test('a new action with an adjective is not an edit of the previous take',()=>{
 for(const [first,text] of [['波動拳','ゆっくり手を振って'],['親友が手を振りながら来た','ゆっくり伸び']]){
  const previous=readRequest(first).intent
  assert.deepEqual(readRequest(text,previous).intent,readRequest(text).intent)
 }
})
test('last landing only affects the final recovery',()=>{
 const fixture=createDetailedPoseFixture(),scene=new Scene()
 scene.add(fixture.mesh)
 scene.updateMatrixWorld(true)
 const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0]))
 const initial=readRequest('2回ジャンプ').intent
 const last=revise('最後の着地を柔らかく',initial).intent
 const a=makeRoutine(initial),b=makeRoutine(last)
 const y=(clip,t)=>sampleIdle(clip,info,t).pelvis.offset[1]
 let changed=0
 for(let t=0;t<a.idle.duration;t+=1/60){
  const diff=y(a,t)-y(b,t)
  if(t<a.idle.duration/2)assert.equal(diff,0)
  changed=Math.max(changed,diff)
 }
 assert.ok(changed>.02)
})
test('combined actions and unsupported constraints stay out of the single-action route',()=>{
 for(const text of ['ジャンプ禁止','ジャンプしてから土下座','手を振ってから宙返りして','ジャンプしながら逆立ち','ジャンプの画像を作って','波動拳をしないで'])
  assert.equal(consultation(text),undefined,text)
 assert.equal(readRequest('ジャンプしてから土下座').intent.plan,'jump-dogeza')
})

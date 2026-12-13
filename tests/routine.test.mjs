import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig,sampleIdle} from '../src/index.mjs'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {readRequest} from '../service/request.mjs'
import {encodeDraft,decodeDraft,interpret} from '../service/draft.mjs'
import {adjustmentFields,applyChanges} from '../service/controls.mjs'

test('Japanese layering, order and scoped adjustments survive a preview link',()=>{
 for(const [text,plan] of [
 ['ゆっくり左手を振ってからぺこり','wave-bow'],
 ['踊りながら両手でバイバイ','dance.wave'],
 ['首をかしげながら右手を振る','tilt.wave'],
 ['ひざを曲げながらうなずく','dip.nod'],
 ['左右に体を揺らしながら手を振って','sway.wave'],
 ['ばんざいしたあと一礼する','cheer-bow'],
 ['頭をぽりぽりしてから会釈','scratch-bow'],
 ['手を振る→お辞儀→バンザイ','wave-bow-cheer'],
 ['軽く屈伸しながら手を前に伸ばす','dip.reach'],
 ['右手でバイバイして、次に左手でバイバイ','wave-wave'],
  ['手を振ってからお辞儀して','wave-bow'],['お辞儀してから手を振る','bow-wave'],
  ['踊りながらバンザイしてからお辞儀','dance.cheer-bow'],
  ['左右に揺れながら腕を広げて、最後にうなずく','sway.open-nod'],
  ['右手を前に出しながら首をかしげて、最後に屈伸','reach.tilt-dip'],
  ['屈伸してからバンザイして最後にお辞儀','dip-cheer-bow'],
  ['嬉しそうにぴょんぴょんしながら、両手を大きく振って、最後に照れくさそうに頭をかく','dip.wave-scratch']
 ]){
  const {intent}=readRequest(text)
  assert.equal(intent?.plan,plan,text)
  assert.deepEqual(interpret(decodeDraft(encodeDraft(intent))),intent)
 }
 const {intent}=readRequest('左手を振りながら3回屈伸して、最後にゆっくりお辞儀')
 assert.deepEqual(intent,{motion:'routine',plan:'wave.dip-bow',hand1:'left',beats1:'3',rate2:'slow'})
 assert.deepEqual(adjustmentFields(intent).map(x=>x.key),['rate1','size1','hand1','beats1','rate2','size2'])
 const changed=applyChanges(intent,{hand1:'both',size2:'strong'})
 assert.deepEqual(interpret(decodeDraft(encodeDraft(changed))),changed)
 assert.throws(()=>applyChanges(intent,{hand2:'left'}))
 assert.throws(()=>decodeDraft(encodeDraft(intent)+'&plan=nod'))
})
test('conflicting limbs and extra scenes fail closed',()=>{
 for(const text of ['手を振りながらバンザイ','手を振る→屈伸→お辞儀→うなずく','手を振る→未知の技'])
  assert.ok(readRequest(text).error,text)
})
test('count actual knee dips for each setting and check the neutral seam',()=>{
 const scene=new Scene(),f=createDetailedPoseFixture()
 scene.add(f.mesh);scene.updateMatrixWorld(true)
 const info=authoringRig(prepareRig(inspectHumanoidRigs(scene)[0]))
 for(const n of [1,2,3]){
  const clip=makeMotion({motion:'routine',plan:'wave.dip-bow',beats1:String(n)})
  const frame=t=>sampleIdle(clip,info,t)
  const boundary=clip.idle.routine[1].start
  const y=Array.from({length:241},(_,i)=>frame(i*boundary/240).pelvis.offset[1])
  assert.equal(y.filter((v,i)=>v<y[i-1]&&v<y[i+1]).length,n)
  for(const t of [boundary,clip.idle.duration]){
   const {layers,...pose}=frame(t),{layers:unused,...base}=frame(0)
   const rounded=frame=>JSON.stringify(frame,(_,v)=>typeof v==='number'?+v.toFixed(10):v)
   assert.equal(rounded(pose),rounded(base))
  }
 }
})

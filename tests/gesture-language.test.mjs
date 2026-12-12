import assert from 'node:assert/strict'
import test from 'node:test'
import {readRequest,prioritize} from '../service/request.mjs'
import {adjustmentFields,applyChanges} from '../service/controls.mjs'
import {decodeDraft,describe,encodeDraft,interpret} from '../service/draft.mjs'
import {parseMotion} from '../src/authoring/motion-intent.mjs'

test('trajectory choice survives the editor, worker grammar and settings link',()=>{
 const original={motion:'compose',leftArm:'up',sway:55,dip:0,bpm:117,turn:-1}
 const fields=adjustmentFields(original)
 assert.equal(fields.length,7)
 const field=fields.find(f=>f.key==='style')
 assert.equal(field.defaultValue,'groove')
 assert.deepEqual(field.options.map(o=>o.value),['groove','wave','robot','circle'])
 for(const {value,label} of field.options){
  const next=applyChanges(original,{style:value})
  assert.deepEqual(interpret('動き方'+label,original),next)
  assert.deepEqual(parseMotion(describe(next)),next)
  assert.deepEqual(interpret(decodeDraft(encodeDraft(next))),next)
  assert.deepEqual(applyChanges(next,{style:null}),original)
 }
 assert.deepEqual(interpret(decodeDraft(encodeDraft(original))),original)
 assert.throws(()=>applyChanges(original,{style:'undefined'}))
 assert.throws(()=>decodeDraft('#v=1&motion=compose&style=wave&style=circle'))
 assert.throws(()=>applyChanges({motion:'wave'},{style:'wave'}))
})

test('different upper-body trajectories can share the same Japanese timing request',()=>{
 const wave=readRequest('波のようにしなやかに踊る').intent
 const robot=readRequest('ロボットみたいにカクカク踊る').intent
 assert.equal(wave.style,'wave')
 assert.equal(robot.style,'robot')
 assert.deepEqual(robot,{...wave,style:'robot'})
 assert.equal(wave.motion,'compose')
 assert.ok(wave.sway>0&&wave.dip>0)
 assert.equal(readRequest('左手をゆっくり振って').intent.motion,'wave')
 assert.equal(readRequest('右手を上げたまま波のように踊る').intent.rightArm,'up')
 const onlyVertical=readRequest('顔を左に向けて、BPM120でロボットみたいに上下に揺れて').intent
 assert.equal(onlyVertical.turn,1)
 assert.equal(onlyVertical.bpm,120)
 assert.equal(onlyVertical.style,'robot')
 assert.ok(onlyVertical.dip>0&&!onlyVertical.sway)
})

test('circle requests distinguish an arm tracing the arc from one holding a pose',()=>{
 const both=readRequest('両腕で大きな円を描きながら踊る').intent
 assert.equal(both.style,'circle')
 assert.equal(both.rightArm,'auto')
 assert.equal(both.leftArm,'auto')
 assert.ok(both.sway>=75&&both.dip>=75)
 const text='右手を上げたまま、左腕で円を描いて、腰を左右に揺らして'
 const {intent}=readRequest(text)
 assert.equal(intent.style,'circle')
 assert.equal(intent.rightArm,'up')
 assert.equal(intent.leftArm,'auto')
 assert.ok(intent.sway>0&&!intent.dip)
 assert.equal(prioritize(intent,text)[0].key,'style')
 const right=readRequest('右腕で小さな円を描きながらゆっくりダンスして').intent
 assert.equal(right.leftArm,'down')
 assert.equal(right.rightArm,'auto')
 assert.ok(right.sway>0&&right.sway<=50&&right.bpm<100)
})

test('conflicting, negative and unsupported gestures do not become dancing',()=>{
 for(const text of [
  'ロボットみたいに踊らないで','波のように踊るのはやめて','腕で円を描くな',
  '両腕で円を描きながら全身で一回転して','ロボットダンスをしながら回って',
  '人差し指で円を描くように踊る','つま先で大きな円を描いて',
  '腰で円を描きながらゆっくり踊る','左手を上げたまま両手で円を描いて',
  '両腕を下ろしてから大きな円を描く','ロボット風のウェーブダンス',
  'ロボットみたいにジャンプして','ロボットの画像を作って'
 ])assert.ok(readRequest(text).error,text)
})

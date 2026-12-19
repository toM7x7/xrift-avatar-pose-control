import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {revise} from '../service/consultation.mjs'
import {arrange} from '../service/scene-editor.mjs'
import {decodeDraft,encodeDraft,describe} from '../service/draft.mjs'
import {makeRoutine,routineFields,validateRoutine} from '../src/authoring/routine.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir,checkAir,checkSignal} from '../scripts/aerial-metrics.mjs'
import {hasAerial} from '../service/air-directives.mjs'
import {rankSignal} from '../service/hover-director.mjs'
import {signals} from '../src/authoring/hover-signal.mjs'

const read=text=>readRequest(text).intent
const edit=(s,row)=>revise(s,row,readRequest)
const flight={motion:'routine',plan:'levitate'}
const spin={...flight,hand1:'right',spin1:'left2'}
const request='右膝を上げて左に2周しながら浮いて左手で挨拶'
test('hand, knee, turn and hold remain independent across consultation and scene edits',()=>{
 const left={...spin,signal1:'left'}
 assert.deepEqual(read(request),left)
 const right=edit('反対の手で',left).intent
 assert.deepEqual(right,{...spin,signal1:'right'})
 for(const text of ['手振りなし','手を振らない','手の動きはなし','上半身の動きを外して']){
  assert.deepEqual(edit(text,right).intent,spin,text)
 }
 assert.ok(edit('浮遊しないで',left).error)
 assert.ok(edit('手振りなしでジャンプもしないで',left).error)
 const pulse=edit('両手で放つ',spin).intent
 assert.deepEqual(pulse,{...spin,signal1:'pulse'})
 assert.ok(edit('反対の手で',pulse).error)
 assert.ok(edit('手振りなし',pulse).error)
 assert.deepEqual(edit('逆回りに',pulse).intent,{...pulse,spin1:'right2'})
 assert.deepEqual(edit('膝は左',pulse).intent,{...pulse,hand1:'left'})
 assert.deepEqual(edit('手振りに変更',pulse).intent,right)
 assert.deepEqual(edit('回転なし',left).intent,{...flight,signal1:'left',hand1:'right'})
 const two=arrange(left,['bow',0])
 assert.deepEqual(edit('2場面目の手振りなし',two).intent,arrange(spin,['bow',0]))
 assert.deepEqual(edit('最後は両手で',two).intent,arrange({...spin,signal1:'both'},['bow',0]))
 assert.deepEqual(arrange(two,[1]),left)
 assert.ok(edit('手振りなし',arrange(left,[0,'wave'])).error)
 assert.equal(routineFields(two).filter(r=>r.key.startsWith('signal')).length,1)
 assert.throws(()=>validateRoutine({motion:'routine',plan:'airkick',signal1:'pulse'}))
 assert.throws(()=>validateRoutine({...flight,signal1:'invalid'}))
})
test('the moving subject and the carried gesture survive the ending',()=>{
 const r=readRequest('空中で左手を振ってアピールしたら誰も見てくれなかった')
 assert.equal(r.intent.plan,'levitate-turn-sad')
 assert.equal(new Set(r.takes.map(t=>t.intent.plan)).size,3)
 for(const {intent} of r.takes){
  assert.equal(intent.signal1,'left')
  assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
  const another=edit('オチは拍手喝采',intent).intent
  assert.equal(another.plan,'levitate-wave-curtain')
  assert.equal(another.signal1,'left')
  assert.equal(edit('浮遊中の手振りなし',another).intent.hand2,'both')
 }
 const spent=read('ホバリングで必殺技を放ったらMPが尽きた')
 assert.equal(spent.plan,'levitate-sad-lie')
 assert.equal(spent.signal1,'pulse')
 const after=read('右手を振ってから宙に漂う')
 assert.deepEqual(after,{motion:'routine',plan:'wave-levitate',hand1:'right'})
 assert.deepEqual(read('浮いている間は手を振らないで'),flight)
 assert.deepEqual(read('浮遊中は何もしない。着地してから両手を振る'),{motion:'routine',plan:'levitate-wave',hand2:'both'})
 for(const s of ['漂ってきた看板を両手で押し返す','空中にある的に向かって両手から光線','空に向かって衝撃波を撃つ','上空を通る機体を見送って右手を振る']){
  const reply=readRequest(s)
  for(const t of [reply,...reply.takes??[]])assert.ok(!hasAerial(t.intent?.plan),s)
 }
})
test('the gesture model is active on implied actions and leaves explicit sides untouched',()=>{
 for(const [s,key,value] of [
  ['雲の上から旧友にやっほー','wave','right'],
  ['お祭りの山車みたいに浮かんで盛大な歓迎','both','both'],
  ['宙に漂う光の番人が結界を展開','pulse','pulse'],
  ['無重力なのに泳ごうとして空回り','flail','flail']
 ]){
  const options=rankSignal(s)
  assert.equal(options.find(x=>x.key!=='ground').key,key,s)
  const r=readRequest(s)
  assert.equal(r.intent.plan,'levitate',s)
  assert.equal(r.intent.signal1,value,s)
  assert.equal(new Set(r.takes.map(t=>t.intent.plan)).size,3)
  for(const {intent} of r.takes){
   const n=intent.plan.split('-').indexOf('levitate')+1
   assert.equal(intent['signal'+n],value,s)
  }
 }
})
test('the airborne subject can be the addressee, the performer or a prop',()=>{
 const examples=[
  ['浮かぶ友達が手を振ってくれたので左手で振り返す',{plan:'wave',hand1:'left'}],
  ['宙に浮いた友達に呼ばれて嬉しい',{plan:'cheer'}],
  ['知らない人がホバリングしながら私に手を振ってきたので固まる',{plan:'shock'}],
  ['上空からのビームにびっくり',{plan:'shock'}],
  ['自分も浮いて向こうの人に手を振る',{plan:'levitate',signal1:'right'}]
 ]
 for(const [s,want] of examples){
  const {intent}=readRequest(s)
  for(const [k,v] of Object.entries(want))assert.equal(intent?.[k],v,s)
 }
})
test('a bilateral greeting visibly raises both wrists in the saved file',async()=>{
 const {clip,failed}=perform(read('両手でやっほー'))
 assert.ok(!failed)
 const {frames}=await readAir(bakeVrma(clip))
 const both=frames.filter(({xyz})=>Math.min(xyz[2].y,xyz[3].y)-xyz[0].y>.15)
 assert.ok(both.length>=60)
 for(const side of [2,3]){
  const ys=frames.map(({xyz})=>xyz[side].y-xyz[0].y)
  assert.ok(Math.max(...ys)-Math.min(...ys)>.6)
 }
})
test('each exported gesture remains visible in the rotating body frame',async()=>{
 const distinct=new Set()
 const plain=makeRoutine(spin).idle.routine[0].air.segments
 for(const signal1 of Object.keys(signals)){
  const r={...spin,signal1}
  const {clip,failed}=perform(r)
  assert.ok(!failed)
  const air=clip.idle.routine[0].air
  assert.deepEqual(air.segments,plain)
  const bytes=bakeVrma(clip)
  const data=await readAir(bytes)
  checkAir(data,r)
  checkSignal(data.frames,signal1,air.segments[0])
  distinct.add(Buffer.from(bytes).toString('base64'))
 }
 assert.equal(distinct.size,5)
})

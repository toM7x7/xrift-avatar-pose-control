import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {makeRoutine,routineFields,validateRoutine} from '../src/authoring/routine.mjs'
import {hasCharacter} from '../src/authoring/character-actions.mjs'
import {characterMeasures,checkCharacter} from '../scripts/character-metrics.mjs'
import {characterExamples} from '../service/character-examples.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {readRequest} from '../service/request.mjs'
import {landingMoves,landingIntent} from '../scripts/landing-gallery.mjs'
import approved from '../scripts/character-approved.json' with {type:'json'}
import packet from '../service/character-model.json' with {type:'json'}
import {characterFeatures} from '../service/character-features.mjs'
import families from '../scripts/character-stories.json' with {type:'json'}

test('audition, change and share the five roles and their supporting scenes',()=>{
 const expected=['plop','knock','comfort','refuse','worry','flip-plop','levitate-plop','knock-bow','wild-worry','plop-proud']
 for(const [i,[,text]] of characterExamples.entries()){
  const {intent,takes}=readRequest(text)
  assert.equal(intent.plan,expected[i],text)
  assert.equal(new Set(takes.map(t=>t.intent.plan)).size,3)
  for(const row of takes){
   validateRoutine(row.intent)
   assert.equal(decodeDraft(encodeDraft(row.intent)),describe(row.intent))
   assert.ok(hasCharacter(row.intent.plan))
  }
 }
 const r=readRequest('右手で2回ノック→左から3回首を横に振る→ゆっくり土下座')
 assert.deepEqual(r.intent,{motion:'routine',plan:'knock-refuse-dogeza',hand1:'right',beats1:'2',look2:'left',beats2:'3',rate3:'slow'})
 assert.match(readRequest('左で扉をノック4回').error,/1〜3/)
 assert.match(readRequest('首を横に10回').error,/1〜3/)
 assert.match(readRequest('宙返り→尻もち→手を振る→ノック→首振り→おじぎ→手を振る').error,/6場面/)
})

test('protect the identity of the actor, negation and non-acting requests',()=>{
 for(const text of ['励まさないでください','ノックするな','首を振らないで','尻餅禁止','今日の天気を調べて',
  '尻もち寸前で踏みとどまる','逆の手で','右手を差し出して握手がしたい','自分は転んで手を貸してもらう',
  '目の前の人が頭を抱えてる。自分は喜ぶ','転んだのは相手、こっちは拍手','頭より高く両腕をあげる']){
  const r=readRequest(text)
  assert.ok(!hasCharacter(r.intent?.plan)&&!r.takes?.some(t=>hasCharacter(t.intent?.plan)),text)
 }
 assert.equal(readRequest('頭を抱える').intent.plan,'worry')
 assert.equal(readRequest('転んだ仲間を助け起こして').intent.plan,'comfort')
})

test('a knock can be answered or repeated with independent settings',()=>{
 const ask='右手でノックしたら返事がないのでもう一度左手で'
 assert.deepEqual(readRequest(ask).intent,{motion:'routine',plan:'knock-tilt-knock',hand1:'right',hand3:'left',beats3:'1'})
 assert.equal(readRequest('ノックしたら返事があってびっくり').intent.plan,'knock-shock')
 assert.equal(readRequest('ノックしたら反応がなくてしょんぼり').intent.plan,'knock-sad')
})

test('landing is part of the same movement, even in alternate proposals',()=>{
 for(const prompt of ['バク宙してから尻もち','ジャンプからのしりもち','前宙の着地でしりもち']){
  const {takes}=readRequest(prompt)
  assert.equal(takes.length,3)
  const launch=takes[0].intent.plan.split('-')[0]
  assert.deepEqual(takes.map(({intent})=>intent.plan),[launch+'-plop',launch+'-shock-plop',launch+'-tilt-plop'])
  for(const {intent} of takes){
   const steps=makeRoutine(intent).idle.routine
   assert.ok(steps.at(-1).arrival,intent.plan)
   assert.equal(steps.at(-1).row[0],'plop')
   if(steps.length===3)assert.equal(steps[1].fallTo,2)
  }
 }
 for(const k of landingMoves){
  const [a,b]=makeRoutine(landingIntent(k)).idle.routine
  assert.ok(b.arrival&&b.arrival.skip>0)
  assert.equal(b.start,a.length)
 }
 const keys=plan=>routineFields({motion:'routine',plan}).map(x=>x.key)
 assert.deepEqual(keys('worry'),['rate1','size1'])
 assert.ok(keys('knock-plop').includes('hand2'))
 assert.ok(!keys('plop').includes('beats1'))
})

test('approved characters and decoded poses agree on the observable gestures',async()=>{
 assert.equal(approved.length,15)
 assert.equal(new Set(approved.map(r=>r.digest)).size,15)
 const seen=new Set()
 for(const {intent,digest} of approved){
  const clip=makeRoutine(intent)
  const teacher=makeRoutine(intent)
  teacher.idle.routine[0].teacher=true
  assert.equal(createHash('sha256').update(bakeVrma(teacher)).digest('hex'),digest)
  if(seen.has(intent.plan))continue
  seen.add(intent.plan)
  const {frames}=await readAir(bakeVrma(clip),{gestures:true})
  const step=clip.idle.routine[0]
  checkCharacter(step,characterMeasures(frames,step))
 }
 assert.equal(seen.size,5)
})
test('even a quiet startled landing reads above a tilted head without hiding the face',async()=>{
 const heights={}
 for(const reaction of ['tilt','shock']){
  const intent=landingIntent('rebound',{rate1:'fast',size1:'soft',rate2:'slow',size2:'soft',hand2:'left'},reaction)
  const clip=makeRoutine(intent)
  const [,mid,end]=clip.idle.routine
  const {frames}=await readAir(bakeVrma(clip),{gestures:true})
  const {xyz}=frames[Math.round((mid.start+mid.peak*mid.length)*60)]
  heights[reaction]=(xyz[2].y+xyz[3].y)/2-xyz[1].y
  if(reaction==='shock'){
   const {skip,length}=end.arrival
   const start=end.start-skip
   const raised=frames.filter((_,i)=>i/60>=start+.09*length&&i/60<start+.23*length)
   assert.ok(raised.length>0)
   for(const {xyz} of raised)for(const hand of [2,3]){
    const wrist=xyz[hand].clone().sub(xyz[1])
    assert.ok(Math.abs(wrist.x)>=.141||Math.abs(wrist.y-.07)>=.122)
   }
  }
 }
 assert.ok(heights.shock-heights.tilt>=.14)
})
test('the character feature vector stays in sync with the packed model',()=>{
 assert.match(packet.checksum,/^[\da-f]{64}$/)
 const texts=families.flatMap(row=>row.slice(1))
 assert.equal(new Set(texts.map(s=>s.normalize('NFKC').trim().toLowerCase())).size,texts.length)
 assert.ok(texts.every(t=>characterFeatures(t).length===packet.detail.length))
})

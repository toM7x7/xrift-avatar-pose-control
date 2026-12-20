import test from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {suggestions,revise} from '../service/consultation.mjs'
import {musicGuide} from '../service/music-controls.mjs'
import {musicExamples} from '../service/stage-examples.mjs'
import {makeRoutine,validateRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {checkMusic,musicMeasures} from '../scripts/music-metrics.mjs'
import {musicTakes} from '../scripts/music-gallery.mjs'

const play=s=>readRequest(s).intent
const edit=(s,r)=>revise(s,r,readRequest)?.intent
const first=r=>makeRoutine(r).idle.routine[0]
const instruments=r=>(r?.plan??'').split('-').filter(k=>['conduct','violin'].includes(k))

test('music, agency, negation and an instrument as an object',()=>{
 for(const [s,plan] of [
  ['バイオリンを弾く親友に私は拍手','clap'],
  ['指揮者に一礼','bow'],
  ['タクトを振りたくないのでお辞儀で済ます','bow'],
  ['バイオリンの音を途切れさせず弾いて','violin'],
  ['指揮者になって海を割るように最初の一拍','conduct'],
  ['森じゅうの虫の声を指揮する','conduct']
 ])assert.equal(play(s)?.plan,plan,s)
 for(const s of ['ヴァイオリンの値段を教えて','マエストロってどういう意味','チェロの弓を長く引く','タクトを握るのは禁止','指揮官として戦車隊に合図','フィドルのケースを片付ける']){
  const r=readRequest(s)
  for(const take of r.takes??[r])assert.deepEqual(instruments(take.intent),[],s)
 }
 assert.equal(play('せわしないフィドルの短い音が止まらない').role1,'quick')
 assert.equal(play('指先で雨粒を弾くようなバイオリン').role1,'pluck')
})

test('an audience, no applause and the player applauding are different endings',()=>{
 for(const [s,plan] of [
  ['バイオリンを弾いて自分で拍手','violin-clap-proud'],
  ['指揮を終えたが拍手がない','conduct-turn-sad'],
  ['バイオリンを弾き終えてから盛大な拍手を浴びる','violin-wave-curtain'],
  ['トレモロを聴かせたら友達がブラボーを連呼','violin-wave-curtain']
 ]){
  const {intent,takes}=readRequest(s)
  assert.equal(intent.plan,plan,s)
  assert.equal(new Set(takes.map(t=>t.intent.plan)).size,3)
  for(const t of takes){
   validateRoutine(t.intent)
   assert.deepEqual(instruments(t.intent),[plan.split('-')[0]])
   assert.equal(t.intent.role1,intent.role1)
   assert.equal(t.intent.plan.includes('clap'),plan.includes('clap'))
  }
 }
 const a=play('三拍子のバイオリン、拍手が返ってこない')
 const b=edit('オチは拍手喝采',a)
 assert.equal(b.plan,'violin-wave-curtain')
 assert.equal(b.meter1,'3')
 assert.deepEqual(edit('オチは誰も見ていなかった',b),a)
})

test('proposed edits change the intended scene and stay valid',()=>{
 for(const [,text] of musicExamples){
  const {intent,takes}=readRequest(text)
  assert.ok(instruments(intent).length,text)
  for(const t of takes??[{intent}]){
   const before=structuredClone(t.intent)
   const opts=suggestions(t.intent)
   assert.equal(opts.length,3)
   for(const s of opts){
    const after=edit(s,t.intent)
    assert.deepEqual(before,t.intent)
    assert.notDeepEqual(after,before)
    assert.deepEqual(instruments(after),instruments(before))
    validateRoutine(after)
   }
  }
 }
 const pair=play('バイオリンで弓を長く引く→ピチカート')
 assert.deepEqual(edit('2場面目をトレモロに',pair),{motion:'routine',plan:'violin-violin',role2:'quick'})
 for(const r of [{plan:'conduct',role1:'quick'},{plan:'violin',meter1:'5'},{plan:'violin',beats1:'4'},{plan:'wave',meter1:'3'}]){
  assert.throws(()=>validateRoutine({motion:'routine',...r}))
 }
})

test('triple metre in two bars matches all six steps and pickup of a waltz',()=>{
 for(const [rate1,frames] of [[null,40],['fast',32],['slow',48]]){
  const timing={motion:'routine',...(rate1&&{rate1})}
  for(const plan of ['conduct','violin']){
   const r={...timing,plan,meter1:'3',beats1:'2'}
   const phrase=first(r)
   assert.equal(Math.round(phrase.music.step*60),frames)
   assert.ok(musicGuide(r).includes((3600/frames)+' BPM'))
   assert.ok(musicGuide(r).includes('ワルツ1回'))
   for(const role1 of ['lead','follow']){
    const dancer=first({...timing,plan:'dance',role1})
    assert.ok(Math.abs(dancer.length-phrase.length)<1e-7)
    assert.ok(Math.abs(dancer.waltz.step-phrase.music.step)<1e-7)
   }
  }
 }
})

test('music survives actual VRMA baking including a snap near the final beat',async()=>{
 for(const n of [0,8,13,20,24,29]){
  const c=makeRoutine(musicTakes[n])
  const {frames}=await readAir(bakeVrma(c),{gestures:true,music:true})
  const s=c.idle.routine[0]
  checkMusic(s,musicMeasures(frames,s))
 }
})

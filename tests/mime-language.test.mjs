import assert from 'node:assert/strict'
import test from 'node:test'
import {readRequest} from '../service/request.mjs'
import {revise,explainTake,suggestions} from '../service/consultation.mjs'
import {mimeExamples} from '../service/mime-examples.mjs'
import {rankMime} from '../service/mime-language.mjs'
import {validateRoutine,routineFields} from '../src/authoring/routine.mjs'
import {hasMime} from '../src/authoring/mime.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'
import examples from '../scripts/mime-stories.json' with {type:'json'}
import jade from '../scripts/air-jade.json' with {type:'json'}
import coral from '../scripts/air-coral.json' with {type:'json'}
import linen from '../scripts/air-linen.json' with {type:'json'}
import flax from '../scripts/air-flax.json' with {type:'json'}
import amber from '../scripts/air-amber.json' with {type:'json'}
import model from '../service/mime-model.json' with {type:'json'}

const input=text=>readRequest(text).intent
const edit=(text,r)=>revise(text,r,readRequest)
const rows=[...jade,...coral,...amber,...linen,...flax]

test('the shipped mime scorer is coupled to the training vocabulary, not a table of evaluation sentences',()=>{
 const training=new Set(examples.flatMap(([, ...items])=>items))
 assert.equal(training.size,920)
 assert.equal(model.labels.length,5)
 assert.deepEqual(new Set(model.labels),new Set(['brace','dodge','flutter','wall','ground']))
 let admitted=0,correct=0
 for(const [,s,plan] of rows){
  assert.ok(!training.has(s))
  const scores=rankMime(s)
  assert.ok(scores.every(r=>Number.isFinite(r.score)))
  if(plan.startsWith('!')||plan.includes('-'))continue
  const first=scores.find(r=>r.key!=='ground')
  if(plan===first.key){
   correct++
   if(first.score>=.19&&scores.find(r=>r.key==='ground').score-model.margin*first.score<=model.threshold)admitted++
  }
 }
 assert.ok(correct>=105&&admitted>=80,JSON.stringify({correct,admitted}))
})

test('recurring stage requests keep their first interpretation, settings and ending choices',()=>{
 for(const [,s,plan,fields] of rows){
  const {intent,takes=[]}=readRequest(s)
  if(plan==='!mime'){
   for(const take of [intent,...takes.map(t=>t.intent)])assert.ok(!hasMime(take?.plan),s)
   continue
  }
  assert.equal(intent?.plan,plan,s)
  for(const [k,v] of Object.entries(fields??{}))assert.equal(intent[k],v,s+' '+k)
  assert.deepEqual(takes[0].intent,intent)
  assert.equal(new Set(takes.map(t=>t.intent.plan)).size,takes.length,s)
  for(const take of takes){
   validateRoutine(take.intent)
   assert.equal(decodeDraft(encodeDraft(take.intent)),describe(take.intent))
  }
 }
})

test('the editor preserves changes and can add, move and replace a named action',()=>{
 let r=input('右へ回避してから左手でガード')
 for(const q of ['回避は左へ','ガードは右手で','回避を深く','最後に壁押しを追加','壁押しは3回','最初の前に手振りを追加']){
  const result=edit(q,r)
  assert.ok(result.intent,q)
  r=result.intent
 }
 assert.deepEqual(r,{motion:'routine',plan:'wave-dodge-brace-wall',size2:'strong',look2:'left',hand3:'right',beats4:'3'})
 assert.equal(edit('3場面目を羽ばたく真似に変更',r).intent.plan,'wave-dodge-flutter-wall')
 assert.deepEqual(edit('回避だけ外して',r).intent,{motion:'routine',plan:'wave-brace-wall',hand2:'right',beats3:'3'})
 const end=input('左手で防御からの波動拳')
 const empty=edit('オチは誰も見ていなかった',end).intent
 assert.equal(empty.plan,'brace-release-turn-sad')
 const acclaimed=edit('オチは拍手喝采',empty).intent
 assert.equal(acclaimed.plan,'brace-release-wave-curtain')
 assert.equal(acclaimed.hand1,'left')
 assert.throws(()=>validateRoutine({...r,beats4:'4'}))
 assert.ok(edit('4回に',input('飛べない鳥')).error)
 assert.ok(readRequest('壁押しを8回').error)
})

test('a separate grounded gesture retains the end beat in all takes',()=>{
 const r=readRequest('素早く左手を上に防御、続いて右に回避')
 assert.ok(r.takes.length>=2)
 for(const {intent} of r.takes){
  const ids=intent.plan.split('-')
  assert.equal(ids.at(-1),'dodge')
  assert.equal(intent['look'+ids.length],'right')
  const n=ids.indexOf('brace')+1
  assert.equal(intent['hand'+n],'left')
  assert.equal(intent['rate'+n],'fast')
 }
 const last=readRequest('ダンスしてから見えない壁を押す')
 assert.ok(last.takes.length>=2)
 for(const {intent} of last.takes)assert.equal(intent.plan.split('-').at(-1),'wall')
})

test('each example is a usable request and every single-action suggestion changes a visible control',()=>{
 assert.equal(mimeExamples.length,10)
 for(const [,s] of mimeExamples){
  const r=input(s)
  assert.ok(hasMime(r?.plan),s)
  if(r.plan.includes('-'))continue
  assert.ok(explainTake(r))
  assert.equal(suggestions(r).length,3)
  const keys=routineFields(r).map(f=>f.key)
  for(const suggestion of suggestions(r)){
   const next=edit(suggestion,r)?.intent
   assert.equal(next?.plan,r.plan,suggestion)
   assert.ok(keys.some(key=>next[key]!==r[key]),s+' '+suggestion)
  }
 }
})

test('a specified closed fist stays outside the open-hand guard',()=>{
 const {intent,takes=[]}=readRequest('片方だけ握ったこぶしを胸に構えるキメポーズ')
 for(const r of [intent,...takes.map(t=>t.intent)])assert.ok(!hasMime(r?.plan))
})

test('the actor can release the attack, receive it or thank the person who blocked it',()=>{
 assert.deepEqual(input('左手をかざして相手に電撃を飛ばす'),{motion:'routine',plan:'release',hand1:'left'})
 assert.equal(input('敵が電撃を放つのをガードする')?.plan,'brace')
 assert.equal(input('敵のビームを浮きながら防ぐ')?.signal1,'shieldLeft')
 assert.equal(input('ガードしてくれた友人に向けて大げさにお辞儀')?.motion,'bow')
 assert.equal(input('親友がガードしてくれたので手を振ってお礼をする')?.motion,'wave')
})

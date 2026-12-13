import test from 'node:test'
import assert from 'node:assert/strict'
import {interpretScene} from '../service/scene-suggestion.mjs'
import {learnedNames} from '../src/authoring/dynamic-intent.mjs'
import {checkComposedIntent} from '../src/authoring/composed-intent.mjs'
import {adjustmentFields} from '../service/controls.mjs'
import {describe,interpret} from '../service/draft.mjs'

test('short scenes use the requested pace only when the corresponding take is available',()=>{
 for(const [text,motion,pace] of [
  ['おはよう','R09'],['元気におはよう！','R09','fast'],['眠そうに おはようございます','R09','slow'],
  ['こんにちはを元気に','R01','fast'],['元気に、こんにちは','R01','fast'],['のんびりじゃあね','R06','slow'],['ありがとう','R21'],
  ['久しぶり','R08'],['おやすみなさい','R10'],['申し訳ありません','R24'],['がんばれー','R29'],
  ['やったー','R31'],['びっくりした','R33'],['がっかり','R34'],['楽しみすぎる','R40'],
  ['乾杯','R48'],['電池が切れた','R56'],['右手が勝手に動く','A41'],['人違いだった','A51'],
  ['プリンみたいにぷるぷる','A44']
 ]){
  const result=interpretScene(text)
  if(motion!=='bow'&&!Object.hasOwn(learnedNames,motion)){
   assert.equal(result,undefined,text)
   continue
  }
  assert.deepEqual(result.intent,{motion,...(pace&&{pace})},text)
  assert.equal(result.source,'suggestion')
  assert.ok(result.mood)
  assert.deepEqual(interpret(describe(result.intent)),result.intent,text)
 }
})

test('metaphors expose editable style, tempo and amplitude with a readable interpretation',()=>{
 for(const [text,style] of [['クラゲみたいにゆらゆら','wave'],['羽根のようにふわふわと動いて','wave'],
  ['バネのように弾む','groove'],['メトロノーム','groove'],['ゼンマイ人形みたいにカクカク','robot'],
  ['竜巻のように踊って','circle'],['花火みたいなポーズ','circle']]){
  const {intent,mood,source}=interpretScene(text)
  assert.equal(source,'suggestion')
  assert.ok(mood.length>8)
  assert.equal(intent.style,style)
  checkComposedIntent(intent)
  assert.deepEqual(interpret(describe(intent)),intent)
  assert.ok(adjustmentFields(intent).some(f=>f.key==='style'))
 }
 const from=text=>interpretScene(text).intent
 assert.ok(from('元気にクラゲ').bpm>from('ゆったりクラゲ').bpm)
 assert.equal(from('小さくクラゲみたいにゆっくり揺れて').bpm,75)
 assert.equal(from('小さくクラゲみたいにゆっくり揺れて').sway,36)
 assert.equal(from('激しくメトロノーム').sway,100)
 assert.ok(from('小さくバネ').dip<from('バネ').dip)
})

test('scene hints leave unrelated, negative, concrete or combined instructions alone',()=>{
 for(const text of ['','おまかせ','朝','喜びたくない','おはようは無し','おはようって言わないで',
  'こんにちはしてからお辞儀','右手でこんにちは','じゃあね→ダンス','激しくやった','クラゲみたいにジャンプ',
  'バネみたいに3回','逆立ちして乾杯','乾杯しません','おはようとおやすみ','速くクラゲみたいにゆっくり揺れて','ねむそうに元気におはよう',
  '波のようにしなやかに踊る','猫みたいなかわいいポーズ','朝の挨拶をやめて',' '.padEnd(81,'あ')]){
  assert.equal(interpretScene(text),undefined,text)
 }
})
import {readRequest} from '../service/request.mjs'
import {suggestScene} from '../service/master-suggestion.mjs'

test('whole free-text requests get a scene or editable parameters, without suppressing negation',()=>{
 for(const [text,motion,pace] of [
  ['おはよう','R09'],['おはようございます！','R09'],['眠そうにおはよう','R09','slow'],
  ['元気におはよう','R09','fast'],['寝起きの挨拶','R09'],['久しぶり','R08'],
  ['右手の反乱','A41'],['電池が切れた','R56'],['人違いだった','A51'],
  ['クラゲみたいにゆらゆら','compose'],['花火みたいなポーズ','compose']
 ]){
  const draft=readRequest(text)
  assert.equal(draft.intent?.motion,motion,text)
  assert.equal(draft.intent.pace,pace,text)
  assert.ok(draft.mood,text)
 }
 for(const text of ['おはようじゃなくて','おはようはやめて','おはようしないで','おはようから二回転','おはようを禁止']){
  assert.notEqual(readRequest(text).intent?.motion,'R09',text)
 }
 assert.notEqual(readRequest('おはよう',undefined,{lookup:()=> 'reject'}).intent?.motion,'R09')
 assert.equal(suggestScene('起きたよ')?.intent.motion,'R09')
 assert.equal(suggestScene('勝手に動く右手')?.intent.motion,'A41')
})

test('rechecked conversational phrasing and short metaphors',()=>{
 const examples=[
  ["おはようございまーす","R09"],
  ["お早うございます☀","R09"],
  ["朝のご挨拶！","R09"],
  ["おはよっ","R09"],
  ["ねむそうにおはよ〜","R09"],
  ["今日も元気に朝のあいさつ","R09"],
  ["しばらくぶり！","R08"],
  ["久しぶりに会えた！","R08"],
  ["思わず人違いで照れる","A51"],
  ["電池が切れたみたいな感じ","R56"],
  ["もうへとへと","R56"],
  ["ちょっと勝手に動く右手","A41"],
  ["そろそろ寝ますね","R10"],
  ["ひさしぶりのご挨拶","R08"],
  ["うれしい！","R31"],
  ["ピンと背筋を伸ばして一礼","bow"],
  ["控えめに海藻みたいに揺れる","compose"],
  ["つむじ風みたいに動いて","compose"],
  ["ゴムまりみたいに弾む","compose"],
  ["からくり人形のように踊る","compose"],
  ["羽根みたいにふわふわと揺れて","compose"],
  ["打ち上げ花火のようなポーズ","compose"],
  ["片足だけ熱いみたいな感じ","R70"],
  ["右手が暴れる","A41"]
 ]
 for(const [text,id] of examples)assert.equal(readRequest(text).intent?.motion,id,text)
 for(const text of ['おはようしないで','今日は挨拶なし','今日も右手が暴れるのは禁止','思わず人違いで照れてから逆立ち'])
  assert.equal(interpretScene(text),undefined,text)
})

test('morning and parting requests accept short conversational prefixes and endings',()=>{
 for(const [s,motion,pace] of [['今日は眠いけどおはよう','R09','slow'],['朝から元気におはようございます','R09','fast'],['さようなら、またね','R06'],['もうヘトヘト…','R56'],['友達を見つけて手を振りかけたら人違い','A51']]){
  const r=readRequest(s)
  assert.equal(r.intent?.motion,motion,s)
  assert.equal(r.intent.pace,pace,s)
 }
})

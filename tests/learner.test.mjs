import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {examples} from '../service/examples.mjs'
import {createLearner,normalizeExample} from '../service/learner.mjs'

test('Japanese TF-IDF suggests an intent for new wording with bounded similarity',()=>{
 const rows=Object.values(examples).flat().map(normalizeExample)
 assert.equal(new Set(rows.filter(Boolean)).size,rows.length)
 const model=createLearner()
 const prompts={
  standing:'背筋を伸ばして立っていたい',crouch:'腰を落としてじっとしていたい',
  walk:'こっそり中腰で移動したい',bounce:'膝を曲げ伸ばししたい'
 }
 for(const [motion,text] of Object.entries(prompts)){
  assert.ok(!Object.values(examples).flat().includes(text))
  const result=model.predict(text)
  assert.equal(result.motion,motion)
  assert.ok(result.score>0&&result.score<1)
 }
})

test('a new example generalizes and can be corrected, opted out or removed',()=>{
 const sample={text:'隠密ごっこ',motion:'walk'}
 const clean=createLearner(),trained=createLearner([sample])
 assert.equal(clean.predict(sample.text).motion,'reject')
 assert.equal(trained.predict('隠密 ごっこ！').score,1)
 assert.equal(trained.predict('隠密ごっこしたい').motion,'walk')
 for(const motion of ['crouch','reject']){
  const edited=createLearner([sample,{...sample,motion}])
  assert.equal(edited.predict(sample.text).motion,motion)
 }
 assert.equal(clean.predict('隠密ごっこしたい').motion,'reject')
 assert.equal(createLearner([null,{}, {text:'隠密ごっこ',motion:'constructor'}]).predict(sample.text).motion,'reject')
})

test('obvious unsupported, negated, conflicting and out-of-range prompts cannot be taught',()=>{
 const blocked=[
  'しゃがみはやめないで','屈伸をしないわけではない','しゃがみたくなくはない',
  '腰を落として待つのは嫌','立ち待機じゃなくてしゃがみ','立ち待機としゃがみ待機','屈伸した後に直立',
  '立ってから拍手','しゃがんで立って歩く','しゃがんでジャンプ','しゃがんでｼﾞｬﾝﾌﾟ',
  '１００ 回 屈伸','〇回屈伸','九回屈伸','屈伸１回と２回','−１回屈伸','１．５回屈伸',
  '','   ',null,42,'a'.repeat(81)
 ]
 const model=createLearner(blocked.map(text=>({text,motion:'bounce'})))
 for(const text of blocked){
  assert.equal(normalizeExample(text),'',String(text))
  assert.deepEqual(model.predict(text),{motion:'reject',score:0},String(text))
 }
 for(const text of ['はじめまして','うさぎのお散歩','カメラを引いて','魚のポーズ']){
  assert.equal(model.predict(text).motion,'reject',text)
 }
})

test('replay the Colab development set without executing Python or importing dependencies',t=>{
 const book=JSON.parse(readFileSync(new URL('../docs/plans/ttm-colab-pilot.ipynb',import.meta.url),'utf8'))
 const rows=book.cells.find(c=>c.id==='rows').source.slice(1,-1).map(line=>JSON.parse(line.trim().replace(/,$/,'')))
 const model=createLearner(),training=new Set(Object.values(examples).flat().map(normalizeExample).filter(Boolean))
 for(const part of ['free','unknown','trap']){
  const subset=rows.filter(([group])=>group===part)
  let right=0,wrong=0,skipped=0
  for(const [,gold,text] of subset){
   assert.ok(!training.has(normalizeExample(text)),text)
   const result=model.predict(text)
   if(result.motion===gold)right++
   else if(result.motion==='reject')skipped++
   else wrong++
  }
  t.diagnostic(part+' correct '+right+'/'+subset.length+', wrong suggestions '+wrong+', skipped supported '+skipped)
  assert.equal(wrong,0)
  assert.ok(right>=(part==='free'?20:8))
 }
})

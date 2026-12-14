import test from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'

function beats(text){
 const {intent,error}=readRequest(text)
 assert.ok(intent?.plan,error??text)
 return intent.plan.split('-').map(step=>step.split('.'))
}

test('only the reacting character is performed',()=>{
 const tired=beats('同僚が大喜び。私は疲れ果てた')
 assert.ok(tired.at(-1).includes('collapse'))
 assert.ok(!tired.flat().includes('cheer'))
 const shy=beats('お客さんが大喜びしているのを見てこっちは赤面')
 assert.ok(shy.at(-1).includes('scratch'))
 assert.ok(!shy.flat().includes('cheer'))
})

test('a comparison can contain an unrelated literal movement',()=>{
 const scene=beats('水中をゆっくりと歩くみたいに、ゆらゆら漂って')
 assert.ok(scene.at(-1).includes('sway'))
 assert.ok(!scene.flat().includes('approach'))
 assert.equal(readRequest('まるで魚が泳いでいるように手を振って').intent.motion,'wave')
})

test('keep the setup and payoff around punctuation and asides',()=>{
 for(const text of ['大はしゃぎしたあとでどん底に落ち込む','「やった！」って喜んだ。で、よく見たら何もなくてしょんぼり']){
  const scene=beats(text)
  assert.ok(scene[0].includes('cheer'))
  assert.ok(scene.at(-1).includes('sad'))
 }
 const ending=beats('最初はしょんぼりしたあとで、ヒーローみたいに堂々として')
 assert.ok(ending[0].includes('sad'))
 assert.ok(ending.at(-1).includes('proud'))
})

test('a question about an action must not execute it',()=>{
 for(const text of ['会釈の仕方を教えて','ハイタッチの英語は？','踊っている人の人数を数えて']){
  const result=readRequest(text)
  assert.ok(result.error,text)
  assert.ok(!result.intent,text)
 }
 assert.equal(readRequest('その場で手を振って').source,'direct')
})

test('preserve the matched greeting master with a model-ready alternate',()=>{
 const draft=readRequest('おはようっていったと思ったら知らない人だった')
 assert.equal(draft.intent.motion,'A51')
 assert.equal(draft.takes[1].intent.plan,'wave-scratch.turn')
})

test('a reference to a missing ability or a reported explanation is not an instruction',()=>{
 assert.match(readRequest('顔を上げる気力もない').intent.plan,/sad/)
 assert.ok(readRequest('説明を聞いても何が何だか分からない').intent.plan.includes('tilt'))
 assert.equal(readRequest('腕を上げるコツを説明して').intent,undefined)
})

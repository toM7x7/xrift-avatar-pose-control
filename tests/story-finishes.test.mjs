import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {revise} from '../service/consultation.mjs'
import {decodeDraft,encodeDraft,describe} from '../service/draft.mjs'
import {validateRoutine} from '../src/authoring/routine.mjs'
import scenes from '../scripts/air-finish.json' with {type:'json'}

test('a cause and an explicit final pose produce three approaches and one finish',()=>{
 const endings=scenes.filter(([group])=>group==='結末')
 assert.equal(endings.length,12)
 for(const [,text,plan,expected={}] of endings){
  const {intent,takes}=readRequest(text)
  assert.equal(intent.plan,plan,text)
  assert.equal(takes?.length,3,text)
  assert.equal(new Set(takes.map(t=>t.intent.plan)).size,3,text)
  const [setup,,end]=plan.split('-')
  for(const {intent:row} of takes){
   assert.equal(validateRoutine(row).length,3,text)
   const moves=row.plan.split('-')
   assert.equal(moves[0],setup,text)
   assert.equal(moves[2],end,text)
   for(const [key,value] of Object.entries(expected))assert.equal(row[key],value,text+' '+key)
   for(const [key,value] of Object.entries(intent))if(key.endsWith('1')||key.endsWith('3'))assert.equal(row[key],value,text+' '+key)
   assert.equal(decodeDraft(encodeDraft(row)),describe(row))
  }
 }
})

test('an adverb, an explicit edit and another person are different from an ending',()=>{
 assert.equal(readRequest('後ろ宙のあとにぐったり寝転がる').intent.plan,'flip-lie')
 const first=readRequest('浮きながら衝撃波を撃ったら充電が切れて寝転んだ')
 const edit=revise('オチは大歓声が起こったのでお辞儀',first.takes[1].intent,readRequest)
 assert.equal(edit.intent.plan,'levitate-wave-bow')
 assert.ok(edit.takes.every(t=>t.intent.signal1==='pulse'&&t.intent.plan.endsWith('-bow')))
 const result=readRequest('マジシャンが浮かんでいる。私は感心して拍手')
 assert.equal(result.intent.plan,'clap')
})

test('phonetic directions bind to limb, spin and hand even when editing',()=>{
 const text='宙でみぎに一周、ひだりの手で挨拶'
 const left=readRequest(text).intent
 assert.deepEqual(left,{motion:'routine',plan:'levitate',spin1:'right1',signal1:'left'})
 assert.deepEqual(revise('みぎてで',left,readRequest).intent,{...left,signal1:'right'})
 assert.equal(readRequest('みぎあしで飛び蹴り').intent.hand1,'right')
 assert.equal(readRequest('ひだりてでごあいさつ').intent.side,'left')
 assert.deepEqual(readRequest('両手でやっほー').intent,{motion:'routine',plan:'wave',hand1:'both'})
 assert.deepEqual(readRequest('友達に両手で軽く挨拶').intent,{motion:'routine',plan:'wave',hand1:'both',size1:'soft'})
})

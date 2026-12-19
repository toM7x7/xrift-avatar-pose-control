import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readRequest} from '../service/request.mjs'
import {eventLinks,likelyEvents} from '../service/scene-links.mjs'
import {motionText} from '../service/air-context.mjs'
import {hasAerial} from '../service/air-directives.mjs'
import {validateRoutine} from '../src/authoring/routine.mjs'
import {decodeDraft,describe,encodeDraft} from '../service/draft.mjs'
import opal from '../scripts/air-opal.json' with {type:'json'}
import garnet from '../scripts/air-garnet.json' with {type:'json'}
import quartz from '../scripts/air-quartz.json' with {type:'json'}
import topaz from '../scripts/air-topaz.json' with {type:'json'}

function compare([,text,expected,controls={}]) {
 const {intent,takes=[]}=readRequest(text)
 assert.equal(intent?.plan,expected,text)
 for(const [key,value] of Object.entries(controls))assert.equal(intent[key]??null,value,text)
 for(const row of [intent,...takes.map(t=>t.intent)]){
  validateRoutine(row)
  assert.equal(decodeDraft(encodeDraft(row)),describe(row))
 }
 return takes.map(t=>t.intent)
}

test('a learned gap can reveal a consequence even without a comma',()=>{
 for(const i of [32,34,35,36,37]){
  const s=motionText(quartz[i][1])
  const cuts=[...likelyEvents(s)]
  assert.ok(cuts.length>0&&cuts.length<=4,s)
  for(const pair of cuts)assert.equal(pair.join(''),s)
  assert.equal(new Set(compare(quartz[i]).map(r=>r.plan)).size,3)
 }
})

test('a sight gag can be reported in reverse, or followed by a separate pose',()=>{
 for(const i of [26,28,29,31])compare(quartz[i])
 for(const i of [4,6,7,10,12,22])compare(topaz[i])
 assert.deepEqual(compare(quartz[29]).map(t=>t.plan),['boost-sad-lie','boost-stagger-lie','boost-tilt-lie'])
 assert.ok(compare(topaz[6]).every(r=>r.look1==='left'&&r.plan.endsWith('-lie')))
})

test('do not sacrifice the entrance, gesture, side, count or farewell for a punch line',()=>{
 for(const i of [10,17,23,24,38,47])compare(quartz[i])
 for(const i of [27,45,46,47])compare(topaz[i])
})

test('an onlooker, a cancellation and a question must not initiate flight',()=>{
 for(const [,s] of [...quartz,...topaz,...garnet,...opal].filter(r=>r[2]==='!')){
  const {intent,takes=[]}=readRequest(s)
  for(const r of [intent,...takes.map(t=>t.intent)])assert.ok(!hasAerial(r?.plan),s)
 }
 assert.equal(readRequest(topaz[54][1]).intent.motion,'standing')
 assert.equal(readRequest(topaz[60][1]).intent.motion,'crouch')
 assert.ok(readRequest(topaz[55][1]).intent?.plan)
 assert.equal(readRequest(topaz[63][1]).intent,undefined)
})

test('cut scoring is bounded, deterministic and never splits an emoji',()=>{
 const s='ホバリング中に🙂見られて照れた'
 const gaps=eventLinks(s)
 assert.ok(gaps.length>0)
 assert.deepEqual(gaps,eventLinks(s))
 for(const row of gaps){
  assert.ok(Number.isFinite(row.score))
  assert.notEqual(row.i,s.indexOf('🙂')+1)
 }
 assert.deepEqual(eventLinks(s.repeat(10)),[])
 assert.deepEqual(eventLinks('跳ぶ'),[])
})

test('retain who performs an action, what is held in the air and what follows',()=>{
 for(const i of [10,16,28,39,42,43,47])compare(garnet[i])
 for(const i of [0,6,11,14,20,21,23,33,39,40,43,44,45])compare(opal[i])
 assert.equal(readRequest(garnet[49][1]).intent.plan,'clap')
 assert.equal(readRequest(garnet[56][1]).intent.motion,'standing')
 assert.equal(readRequest(opal[62][1]).intent.plan,'clap')
})

test('an unfinished gesture or a character description is not a second event',()=>{
 assert.equal(readRequest('飛び上がって一回転し終えたら頭をかいてごまかす').intent.plan,'airspin-scratch')
 assert.equal(readRequest('空中で両手をぐっと突き出し魔力を放つ').intent.plan,'levitate')
 assert.equal(readRequest('ホバリングに慣れてない酔っぱらい').intent.plan,'levitate')
})

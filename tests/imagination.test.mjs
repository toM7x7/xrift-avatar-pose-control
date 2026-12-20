import test from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {resolveBeat} from '../service/imagination.mjs'
import {tokenize,rankActing} from '../service/acting-model.mjs'
import {library} from '../service/acting-references.mjs'
import {revise} from '../service/consultation.mjs'
import {parseScore} from '../planner/score.mjs'
import {validateRoutine} from '../src/authoring/routine.mjs'
import {describe,decodeDraft,encodeDraft} from '../service/draft.mjs'

test('projected classifier matches Colab tokenization and score',()=>{
 assert.deepEqual(tokenize('得意満面'),[32462,4037,1528,320])
 assert.deepEqual(tokenize('テンション爆上がり'),[32462,22665,6267,6020])
 assert.deepEqual(tokenize('カレーライス'),[32462,8644,8971])
 assert.deepEqual(tokenize('うれしいけど悔しい'),[32462,31099,254,11131,14270,3920])
 const [best]=rankActing('得意満面')
 assert.equal(best.key,'pride')
 assert.ok(Math.abs(best.score-1.1142)<.001)
 for(const [s,key,expected] of [['カレーライス','reject',.8263],['テンション爆上がり','party',1.0462],['うれしいけど悔しい','joy',.4678]]){
  const [top]=rankActing(s)
  assert.equal(top.key,key)
  assert.ok(Math.abs(top.score-expected)<.001)
 }
 for(const s of ['😀', 'あっ☀️', '無人駅のホームでほほ笑む']){
  assert.ok(rankActing(s).every(v=>Number.isFinite(v.score)))
 }
})

test('each acting reference compiles and survives the public draft format',()=>{
 for(const [, ...scores] of Object.values(library))for(const score of scores){
  const intent=parseScore(score)
  validateRoutine(intent)
  assert.equal(decodeDraft(encodeDraft(intent)),describe(intent),score)
 }
 for(const {key} of rankActing('映画'))if(key!=='reject')assert.ok(library[key],key)
})

test('a vague request has distinct playable readings, with an editable ending',()=>{
 const text='なんかムカつく感じの喜び方を作って'
 const {intent,takes}=readRequest(text)
 assert.equal(intent.plan,'cheer.proud-turn-wave.proud.sway')
 assert.deepEqual(takes.map(t=>t.label),['自然に','控えめに','コミカルに'])
 assert.equal(new Set(takes.map(t=>t.intent.plan)).size,3)
 for(const t of takes){
  validateRoutine(t.intent)
  assert.ok(t.note)
  assert.ok(!decodeURIComponent(encodeDraft(t.intent)).includes(text))
 }
 const previous={...intent,rate1:'slow',size1:'strong'}
 const next=revise('最後は照れ隠しに',previous,resolveBeat).intent
 assert.equal(next.plan,'cheer.proud-turn-scratch.turn')
 assert.equal(next.rate1,'slow')
 assert.equal(next.size1,'strong')
 assert.equal(next.beats3,undefined)
 assert.equal(revise('最後に逆立ちを追加',next,resolveBeat).intent.plan,next.plan+'-invert')
 assert.equal(revise('最後に片手倒立を追加',next,resolveBeat).intent,undefined)
 assert.equal(revise('もっと切なげに',{motion:'routine',plan:'wave',hand1:'left'},resolveBeat).intent.plan,'wave.sad')
})

test('payoff follows setup, and the actor reacts to an audience',()=>{
 const a=readRequest('やる気が湧いてくるけど、すぐ電池切れ').intent
 assert.match(a.plan,/^proud-(sad|collapse)$/)
 const b=readRequest('電池切れ、そのあと気合が湧いてくる').intent
 assert.match(b.plan,/^(sad|collapse)-proud$/)
 const audience=readRequest('得意げに登場、観客は全員寝ていた').intent
 assert.ok(audience.plan.endsWith('sad'))
 assert.ok(!audience.plan.includes('lie'))
})

test('proposals do not erase opt-outs, direct instructions or unsupported details',()=>{
 const blocked={lookup:()=> 'reject'}
 assert.ok(!readRequest('高鳴る期待のポーズ',undefined,blocked).intent)
 for(const s of ['三点倒立','明日の天気を調べて','うれしいの英語訳を教えて','手を振ってから手をついて宙返り','かわいいジャンプはしないで','嬉しそうに片足でジャンプ']){
  assert.ok(!readRequest(s).intent,s)
 }
 assert.equal(readRequest('ジャンプ').intent.beats1,'1')
 assert.equal(readRequest('親友が元気？って手を振りながら来た').intent.plan,'approach')
 assert.equal(readRequest('波動拳').intent.plan,'release')
})

test('literal directions override semantic guesses, including counts and speed',()=>{
 assert.deepEqual(readRequest('ゆっくりうなずく').intent,{motion:'routine',plan:'nod',rate1:'slow'})
 assert.deepEqual(readRequest('首をちょこんとかしげて').intent,{motion:'routine',plan:'tilt',size1:'soft'})
 assert.deepEqual(readRequest('両腕を広げてから、その場で一回跳んで').intent,{motion:'routine',plan:'open-jump',beats2:'1'})
 assert.deepEqual(readRequest('左手を振ってから2回ジャンプ').intent,{motion:'routine',plan:'wave-jump',hand1:'left',beats2:'2'})
 assert.equal(readRequest('「お辞儀」の読み方をひらがなで教えて').intent,undefined)
})

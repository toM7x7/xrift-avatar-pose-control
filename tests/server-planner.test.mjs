import {mistakenGreeting} from '../planner/greeting.mjs'
import {readRequest} from '../service/request.mjs'
import {constrainPlan} from '../service/constrain-plan.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {compileScore,parseScore,reserve} from '../planner/score.mjs'
import {hints} from '../planner/hints.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'
import {adjustmentFields} from '../service/controls.mjs'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'

test('greeting with a reversal selects the same comic scene locally and on the server',()=>{
 for(const text of ['おはようっていったと思ったら知らない人だった','「おはよう」って言ったら、全然知らない人だった！','こんにちはと挨拶したら人違いでした','友達だと思って手を振ったら別人だった']){
  assert.ok(mistakenGreeting(text),text)
  assert.deepEqual(readRequest(text).intent,compileScore('A51'),text)
 }
 for(const text of ['おはよう','知らない人に挨拶する','手を振らなかったら人違いだった','手を振ったら人違いだったので土下座'])assert.equal(mistakenGreeting(text),false)
 for(const pace of ['slow',null,'fast']){
  const result=reviewLoop(makeMotion({motion:'A51',...(pace&&{pace})}))
  assert.equal(result.failed,false)
 }
})
test('normalize wrappers without admitting arbitrary prose or invalid settings',()=>{
 for(const raw of ['Wave → SHOCK；scratch tilt','```text\nwave;shock;scratch tilt\n```','wave\nshock\nscratch tilt。'])assert.deepEqual(compileScore(raw),parseScore('wave;shock;scratch tilt'))
 for(const raw of ['wave → unknown','R09;shock','wave\n説明','bow 9'])assert.throws(()=>compileScore(raw))
})
test('only the requested parts expose edits, including a left-handed two-beat greeting',()=>{
 const intent=parseScore('wave left dip 2;bow slow')
 assert.deepEqual(intent,{motion:'routine',plan:'wave.dip-bow',hand1:'left',beats1:'2',rate2:'slow'})
 assert.deepEqual(adjustmentFields(intent).map(x=>x.key),['rate1','size1','hand1','beats1','rate2','size2'])
 assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
 assert.equal(compileScore('proud open strong;turn tilt').plan,'open.proud-turn-tilt')
 for(const invalid of ['','none','constructor','fly','wave left right','bow dance','scratch both','wave;dance;tilt;bow','<script>','turn slow fast','dip 9','wave;','wave;;bow']){
  assert.throws(()=>compileScore(invalid),invalid)
 }
})
test('server plans are checked in the same three bodies as local plans',()=>{
 for(const score of ['open proud strong;turn;tilt','shock;sad','cheer dance fast;scratch tilt soft','wave dip;bow','tilt','R09','A71','dogeza']){
  const intent=compileScore(score)
  assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
  assert.equal(reviewLoop(makeMotion(intent)).failed,false,score)
 }
})
test('preserve explicit simultaneity and arm directions in a planned sequence',()=>{
 const combo=constrainPlan('左手を振りながら二回屈伸して、最後にゆっくりお辞儀',parseScore('wave left;dip 2;bow slow'))
 assert.deepEqual(combo,parseScore('wave left dip 2;bow slow'))
 const dance=constrainPlan('両腕を上げて踊って、最後は一礼',parseScore('open shock;dance;bow'))
 assert.equal(dance.plan,'open.shock-cheer.dance-bow')
 assert.equal(constrainPlan('左にそっぽを向く',parseScore('turn')).look1,'left')
 assert.equal(constrainPlan('両手を上げて踊らないで',parseScore('dance')).plan,'dance')
})
test('shared admission limit counts failures too and resets at UTC midnight',()=>{
 let q=reserve(null,0)
 assert.equal(reserve(q,3499),null)
 for(let i=1;i<25;i++)q=reserve(q,i*3500)
 assert.equal(q.count,25)
 assert.equal(reserve(q,86399999),null)
 assert.equal(reserve(q,86400000).count,1)
})
test('Colab cues on short phrases abstain on ambiguous or negated text',()=>{
 for(const [text,label] of Object.entries({"急に小躍りしちゃう":"dance","思わず踊りだす":"dance","クラスで一番になって鼻高々":"proud","メダルを見せて得意げに":"proud","不機嫌そうにそっぽ向く":"turn","負けたのでうなだれる":"sad","お化け屋敷でびっくりした":"shock","お客さんを前に深く一礼する":"bow","左手を振るよ":"wave","リズミカルに屈伸してみせる":"dip","合格だ、バンザイ！":"cheer","照れ笑いを浮かべて":"scratch","知らない町で迷子になった":"reject","何もしないで":"reject","いつもありがとう":"reject","驚かないで":"reject"})){
  assert.deepEqual(hints(text),label==='reject'?[]:[label],text)
 }
})

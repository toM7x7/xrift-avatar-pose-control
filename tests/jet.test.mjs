import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {makeRoutine,validateRoutine,routineFields} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {isJet,jetMoves} from '../src/authoring/jet.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {jetMeasures,checkJet,glides} from '../scripts/jet-metrics.mjs'
import {jetOptions,jetTakes} from '../scripts/jet-gallery.mjs'
import {readRequest} from '../service/request.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'
import {revise} from '../service/consultation.mjs'
import {jetFeatures} from '../service/jet-features.mjs'
import model from '../service/jet-model.json' with {type:'json'}
import approved from '../scripts/jet-approved.json' with {type:'json'}
import families from '../scripts/jet-stories.json' with {type:'json'}
const change=(base,text)=>{
 const result=revise(text,base,readRequest)
 assert.ok(result?.intent,result?.error??text)
 validateRoutine(result.intent)
 assert.equal(decodeDraft(encodeDraft(result.intent)),describe(result.intent))
 return result.intent
}
test('an airplane rolls around the flight axis, separate from the leading hand',()=>{
 let fly=readRequest('左の拳を伸ばして右にロールしながら水平飛行')
 assert.equal(fly.takes.length,3)
 for(const {intent} of fly.takes){
  const i=intent.plan.split('-').indexOf('glide')+1
  assert.ok(i)
  assert.equal(intent['hand'+i],'left')
  assert.equal(intent['spin'+i],'right1')
 }
 let r=change(fly.intent,'反対の拳で')
 assert.equal(r.spin1,'right1')
 assert.equal(r.hand1,'right')
 r=change(r,'逆回りに')
 assert.equal(r.spin1,'left1')
 assert.equal(r.hand1,'right')
 assert.deepEqual(change(r,'ロールを外す'),{motion:'routine',plan:'glide',hand1:'right'})
 assert.equal(readRequest('回転しないで水平飛行').intent?.spin1,undefined)
 const chain=readRequest('拍手してから水平飛行、最後にお辞儀').intent
 assert.equal(chain.plan,'clap-glide-bow')
 const edited=change(chain,'2場面目の左へロール')
 assert.deepEqual(edited,{...chain,spin2:'left1'})
 assert.deepEqual(change(edited,'2場面目のロールを外す'),chain)
})
test('a failed stroke, a soft landing, and a refusal are different endings',()=>{
 const r=readRequest('宇宙で二回泳いでも進まない')
 assert.equal(r.takes.length,3)
 assert.deepEqual(r.intent,{motion:'routine',plan:'airswim',beats1:'2',recoil1:'shrug'})
 const t=change(r.intent,'3回にして')
 assert.equal(t.beats1,'3')
 assert.equal(t.recoil1,'shrug')
 const clean=change(t,'そのまま降りる')
 assert.equal(clean.recoil1,undefined)
 assert.equal(clean.beats1,'3')
 assert.equal(change(clean,'肩をすくめる').recoil1,'shrug')
 assert.deepEqual(readRequest('無重力で平泳ぎ、オチはいらない').intent,{motion:'routine',plan:'airswim'})
 assert.equal(readRequest('一瞬浮いてから右にふっ飛ばされる').intent.plan,'airdash')
 assert.equal(readRequest('宇宙で泳いだのに進まないから最後に照れ隠し').intent.plan,'airswim-scratch')
 const {intent,takes}=readRequest('左へ空中ダッシュしてから尻もち')
 assert.equal(intent.look1,'left')
 assert.deepEqual(takes.map(r=>r.intent.plan),['airdash-plop','airdash-shock-plop','airdash-tilt-plop'])
 for(const {intent:r} of takes){
  assert.equal(r.look1,'left')
  assert.ok(makeRoutine(r).idle.routine.at(-1).arrival)
 }
})
test('opposite dodges and the shrug keep the requested landing in every take',()=>{
 for(const [text,plan] of [
  ['空中を右へダッシュ、左へダッシュ、最後に尻もち','airdash-airdash-plop'],
  ['宇宙で二回泳いで肩をすくめてから尻もち','airswim-plop']
 ]){
  const {intent,takes}=readRequest(text)
  assert.equal(intent.plan,plan)
  assert.equal(takes.length,3)
  for(const {intent:i} of takes){
   assert.equal(i.plan.replace(/-(?:shock|tilt)-/,'-'),plan)
   if(plan.startsWith('airdash'))assert.deepEqual([i.look1,i.look2],['right','left'])
   else assert.deepEqual([i.beats1,i.recoil1],['2','shrug'])
   assert.ok(makeRoutine(i).idle.routine.at(-1).arrival)
  }
 }
})
test('leg, punch, onlooker, rejected action and direction are preserved',()=>{
 for(const text of ['空中ダッシュしないで','平泳ぎをやめて','友達の滑空を見て拍手','宇宙遊泳の意味を教えて',
  '滑空じゃなくてお辞儀','水泳部の先輩とあいさつ','ロールパンが空を飛んできたので両手でキャッチ']){
  const r=readRequest(text)
  for(const v of [r,...r.takes??[]])assert.ok(!v.intent?.plan?.split('-').some(isJet),text)
 }
 for(const [text,id]of [['空中ダッシュしてくる相手にバイバイ','wave'],['滑空じゃなくてお辞儀','bow'],
  ['空を飛んでいる友達に向かって手を振る','wave'],['左に２回転ジャンプのあと一礼','airspin-bow'],
  ['ロケット花火になって空へ上がる感じ','star'],['壁キックから隣の足場へ横ジャンプ','airdash']]){
  const r=readRequest(text)
  assert.equal(r.intent?.plan??r.intent?.motion,id,text)
 }
 assert.match(readRequest('空中で平泳ぎ4かき').error,/1〜3/)
 assert.match(readRequest('右腕で飛んで左にロール2回').error,/1周/)
 assert.match(readRequest('左右に空中ダッシュ').error,/方向/)
 assert.deepEqual(routineFields({motion:'routine',plan:'glide'}).map(f=>f.key),
  ['rate1','size1','hand1','spin1','landing1'])
})
test('approved flight examples and controls stay in sync with both training packets',()=>{
 assert.deepEqual(jetTakes,approved.map(row=>row.intent))
 assert.equal(new Set(approved.map(row=>row.digest)).size,18)
 for(const {intent,digest}of approved){
  const clip=makeRoutine(intent)
  clip.idle.routine[0].teacher=true
  assert.equal(createHash('sha256').update(bakeVrma(clip)).digest('hex'),digest)
 }
 assert.deepEqual(jetMoves.map(plan=>[...jetOptions({motion:'routine',plan})].length),[36,108,108])
 assert.match(model.checksum,/^[\da-f]{64}$/)
 const texts=families.flatMap(row=>row.slice(1)).map(t=>t.normalize('NFKC').trim().toLowerCase())
 assert.equal(new Set(texts).size,texts.length)
 assert.ok(texts.every(t=>jetFeatures(t).length===model.detail.length))
})
test('the VRMA preserves two opposite rolls and a counted stroke in the same take',async()=>{
 const clip=makeRoutine({motion:'routine',plan:'glide-airdash-glide-airswim',
  spin1:'left1',hand1:'right',look2:'left',spin3:'right1',hand3:'left',beats4:'2',recoil4:'shrug'})
 const stages=clip.idle.routine
 const {frames,traits}=await readAir(bakeVrma(clip),{gestures:true,glides:glides(stages)})
 assert.ok(traits.seam<1e-6)
 for(const step of stages)checkJet(step,jetMeasures(frames,step))
})
test('approach and exit differ, controls survive a subject or an ending',()=>{
 const cases=[
  ['左から来た弾を空中で右へかわす','airdash',{look1:'right'}],
  ['右手を振ってから左拳を伸ばして水平飛行、着地したら照れ隠し',
    'wave-glide-scratch',{hand1:'right',hand2:'left'}],
  ['ジャンプ中に空と地面を上下逆にして前から一周する','flip',{}],
  ['空中で泳いだのに一歩も動かないので肩を落とす','airswim-sad',{recoil1:'shrug'}],
  ['ひだりの拳で風を切り裂くように飛びたい','glide',{hand1:'left'}]
 ]
 for(const [s,plan,patch] of cases){
  const {intent}=readRequest(s)
  assert.equal(intent?.plan,plan,s)
  for(const [key,value] of Object.entries(patch))assert.equal(intent[key],value,s)
 }
 for(const s of ['泳げないのにプールに誘われ断る','空を泳いだ夢から目を覚まして驚く']){
  const r=readRequest(s)
  assert.ok(r.intent&&!r.intent.plan?.split('-').some(isJet))
 }
})

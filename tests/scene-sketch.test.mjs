import test from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {sketchIfUnresolved} from '../service/scene-sketch.mjs'
import {describe,encodeDraft,decodeDraft} from '../service/draft.mjs'
import {validateRoutine} from '../src/authoring/routine.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {canAnimate} from '../src/authoring/sprong.mjs'

test('a limit on a single jump offers a real landing without changing the request',()=>{
 for(const text of ['空中で三回転','空中で左に３回転']){
  const r=readRequest(text)
  assert.equal(r.intent,undefined)
  assert.match(r.error,/着地/)
  const {intent:i}=r.choices[0]
  assert.equal(i.plan,'airspin-airspin')
  assert.equal(i.turns1,'2')
  assert.equal(i.turns2,'1')
  assert.equal(i.look1,i.look2)
  assert.equal(i.look1,text.includes('左')?'left':'right')
 }
})

test('a noun can be a prop or a sound. The user decides; do not count kanji as kana',()=>{
 const spoken=readRequest('もふころりん')
 assert.equal(spoken.intent,undefined)
 assert.deepEqual(spoken.choices[0].intent,{motion:'routine',plan:'clap-clap',beats1:'3',beats2:'3'})
 const tiny=sketchIfUnresolved('みゅぎゅっ',{error:'まだ動きに変換'})
 assert.equal(tiny.choices[0].intent.beats1,'3')
 const silent=readRequest('月')
 assert(silent.choices?.length&&silent.choices.every(c=>!c.intent.plan.includes('clap')))
 assert(!readRequest('もふころりん',null,{lookup:()=> 'reject'}).choices?.length)
 const old={error:'まだ動きに変換できません'}
 for(const no of ['ジャンプしないで','やめて','何か適当に','もういいから','左手だけ','動きを作る方法を教えて','いらない','友達が跳ね上がった','そのままで','右に三回転','2回ジャンプはせずに','腕を振らない'])
  assert.equal(sketchIfUnresolved(no,old),old,no)
})

test('a device in a story, factual questions, and past actions have different roles',()=>{
 for(const s of ['文章を訳して','翻訳機の使い方を教えて','翻訳アプリを英語にして','翻訳してくれませんか','この文、日本語に訳してください'])assert.ok(!readRequest(s).intent,s)
 const a=readRequest('翻訳機が本音を訳してしまった。照れて顔を隠した。')
 assert.equal(a.intent?.role1,'shy')
 assert.equal(readRequest('そっと首を伸ばす').intent?.role1,'peek')
 assert.equal(readRequest('引っ越し手伝ってくれてまじで助かった！').intent?.plan,'bow')
 assert.equal(readRequest('ロケット花火になって空へ上がる感じ').intent?.plan,'star')
})

test('every option for a vague word and every split motion round-trips and bakes',()=>{
 const tested=new Set()
 for(const text of ['月','もふころりん','空中で左に三回転','空中で三回転','手拍子を打ちながら走る','そっと首を伸ばす']){
  const r=readRequest(text)
  const options=r.choices??r.takes??[r]
  assert(options.length,text)
  for(const {intent} of options){
   assert(intent,text)
   if(tested.has(JSON.stringify(intent)))continue
   tested.add(JSON.stringify(intent))
   validateRoutine(intent)
   assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
   const motion=perform(intent,{seed:canAnimate(intent)?-1:0})
   assert.deepEqual(motion.issues??[],[],text)
   assert(bakeVrma(motion.clip).byteLength>4096)
  }
 }
 assert(tested.size>=10)
})

test('a reported event has one actor and can keep a change of mood before the last action',()=>{
 const never={error:'まだ動きに変換できません。'}
 assert.equal(sketchIfUnresolved('初めて誰の助けなしでも成功した。嬉しくて笑った。',never).intent?.role1,'joy')
 assert.equal(sketchIfUnresolved('やっと一人で走れた。喜んでいるけどジャンプなしで',never),never)
 const solo=sketchIfUnresolved('友達が到着した。二人で歓声をあげて跳ね回った。',never)
 assert.equal(solo.intent.plan,'nuance-jump')
 assert.equal(solo.intent.role1,'joy')
 assert.match(solo.note,/一人/)
 const ending=sketchIfUnresolved('選考に落ちたと泣いていた。合格だと知り、万歳して踊った。',never)
 assert.match(ending.intent.plan,/nuance-dance$/)
 const spin=sketchIfUnresolved('念願の金賞をもらって、笑いながらくるくる回った。',never)
 assert.equal(spin.intent,undefined)
 assert.equal(spin.choices[0].intent.plan,'nuance-airspin')
 const move=sketchIfUnresolved('逃げるのはもうやめる。震えながらも一歩踏み出した。',never)
 assert.equal(move.intent?.role1,'resolve')
 for(const line of ['友達が勢いよく跳ね上がった。','跳ねないで、走り回った。','ジャンプをやめて。もういい。','さっきのスクワット、今度はパスで','その演技はやらないでね。','この場面の意味を教えて。','あの子が照れて、顔を隠した。','顔を左に向けて、次に右','左右の足で交互に押して。前に向かってね','踊りたくない、両手を上げた。']){
  assert.equal(sketchIfUnresolved(line,never),never,line)
 }
 for(const {intent} of [solo,ending,...spin.choices,move]){
  validateRoutine(intent)
  const result=perform(intent,{seed:canAnimate(intent)?-1:0})
  assert.deepEqual(result.issues,[])
  assert(bakeVrma(result.clip).length>4096)
 }
})

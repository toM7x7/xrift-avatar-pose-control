import test from 'node:test'
import assert from 'node:assert/strict'
import {revise} from '../service/consultation.mjs'
import {describe,encodeDraft,decodeDraft} from '../service/draft.mjs'
import {actions,makeRoutine,routineFields,validateRoutine} from '../src/authoring/routine.mjs'

const current=Object.freeze({motion:'routine',plan:'approach-jump-release',
 hand1:'left',role1:'reply',beats2:'2',landing2:'softEnd',swing2:'left',
 hold3:'long',hand3:'left',recoil3:'big',size3:'soft'})
const edit=(text,source=current,resolve)=>{
 const result=revise(text,source,resolve)
 assert.ok(result?.intent,text+' '+result?.error)
 const {intent}=result
 if(intent.plan!==source.plan)assert.ok(result.editing)
 assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
 assert.equal(makeRoutine(intent).idle.routine.length,intent.plan.split('-').length)
 return intent
}

test('inserting, replacing and removing beats keeps unrelated edits attached to their scenes',()=>{
 const withStart=edit('最初に驚きを追加')
 assert.deepEqual(withStart,{motion:'routine',plan:'shock-approach-jump-release',rate1:'fast',
  hand2:'left',role2:'reply',beats3:'2',landing3:'softEnd',swing3:'left',
  hold4:'long',hand4:'left',recoil4:'big',size4:'soft'})
 assert.deepEqual(edit('冒頭を省いて',withStart),current)
 const withMiddle=edit('2場面目の後に会釈を入れて')
 assert.equal(withMiddle.plan,'approach-jump-bow-release')
 assert.deepEqual(edit('三つ目を外して',withMiddle),current)
 assert.equal(edit('ジャンプの後に驚きを追加').plan,'approach-jump-shock-release')
 const withEnd=edit('左手でバイバイを最後に追加して')
 assert.equal(withEnd.hand4,'left')
 assert.deepEqual(edit('最後を削除',withEnd),current)
 const changed=edit('最後は照れ隠しに')
 assert.deepEqual(changed,{motion:'routine',plan:'approach-jump-scratch.turn',
  hand1:'left',role1:'reply',beats2:'2',landing2:'softEnd',swing2:'left',size3:'soft'})
 assert.equal(edit('最初を激しいダンスに変更').plan,'wild-jump-release')
 assert.equal(edit('最後に土下座を追加').plan,'approach-jump-release-dogeza')
})

test('inserting then removing a beat restores all control values at both extremes',()=>{
 const plans=[...Object.keys(actions),'wave.sad','open.dip','scratch.turn','sway.tilt.wave','cheer.jump','reach.nod.dance']
 for(const plan of plans)for(const idx of [null,0,-1,...(plan==='pulse'?['air','ground']:[])]){
  const source={motion:'routine',plan}
  // An earlier selection may hide later controls. Walk the same
  // dependent menu as the editor. Cover both ends of air controls
  // in addition to the last mood (no jump) and the grounded variant.
  if(idx!==null)for(const {key} of routineFields(source)){
   const field=routineFields(source).find(f=>f.key===key)
   if(!field)continue
   const first=idx==='air'&&/^(?:role|signal)/.test(key)||idx==='ground'&&key==='role1'
   const value=field.options.at(first?0:idx==='air'||idx==='ground'?-1:idx).value
   if(value!==null)source[key]=value
  }
  validateRoutine(source)
  Object.freeze(source)
  for(const [insert,remove] of [
   ['最初に驚きを追加','最初を削除'],['最後に土下座を追加','最後を削除'],['最初の後に会釈を追加','2場面目を削除']
  ]){
   const added=revise(insert,source)
   assert.ok(added?.intent,plan+' '+insert)
   assert.deepEqual(revise(remove,added.intent).intent,source)
  }
 }
})

test('explicit edits are scoped and preserve unmentioned control values',()=>{
 const noGuess=()=>{throw Error('do not guess a different scene')}
 for(const [text,patch] of [
  ['最後だけゆっくりにして',{rate3:'slow'}],
  ['第2シーンで高く跳んで',{size2:'strong'}],
  ['最初はそのまま、最後だけ大きく',{size3:'strong'}],
  ['真ん中だけ控えめに',{size2:'soft'}],
  ['ジャンプだけ3回にして',{beats2:'3'}],
  ['最後の溜めを短く',{hold3:'short'}],
  ['最初は右手に変更',{hand1:'right'}],
  ['最後の間を長く',{rate3:'slow'}],
  ['もっとキビキビ',{rate1:'fast',rate2:'fast',rate3:'fast'}]
 ])assert.deepEqual(edit(text,current,noGuess),{...current,...patch},text)
 assert.match(revise('最後の間を長く',current).note,/速さ/)
 assert.ok(makeRoutine(edit('最後の余韻を伸ばして')).idle.duration>makeRoutine(current).idle.duration)
})

test('only one validated abstract scene may be inserted by an optional model',()=>{
 const seen=[]
 const resolve=s=>{seen.push(s);return {intent:{motion:'routine',plan:'tilt.dip',beats1:'1'}}}
 const answer=edit('最初に不安な予感を追加',current,resolve)
 assert.equal(answer.plan,'tilt.dip-approach-jump-release')
 assert.equal(answer.beats1,'1')
 assert.equal(edit('オチを不安な予感に変更',current,resolve).plan,'approach-jump-tilt.dip')
 assert.deepEqual(seen,['不安な予感','不安な予感'])
 for(const value of [undefined,{motion:'wave'},current,{motion:'routine',plan:'tilt',hand1:'both'},
  {motion:'routine',plan:'unknown'},{motion:'routine',plan:'tilt',size2:'soft'}]){
  const reply=revise('最後に不安な予感を追加',current,()=>value)
  assert.ok(reply.error)
  assert.equal(reply.intent,undefined)
 }
})

test('style may be layered and a named layer removed without discarding simultaneous gestures',()=>{
 const source=Object.freeze({motion:'routine',plan:'wave.dip-sad',hand1:'left',beats1:'3',rate1:'fast'})
 const stronger=edit('もっと得意げに',source)
 assert.deepEqual(stronger,{...source,plan:'wave.dip.proud-sad'})
 assert.deepEqual(edit('手振りだけを外して',stronger),{motion:'routine',plan:'dip.proud-sad',beats1:'3',rate1:'fast'})
 assert.ok(revise('最後だけ得意げに',source).error)
})

test('mood edits add only compatible layers and respect existing controls',()=>{
 const source=Object.freeze({motion:'routine',plan:'wave-bow',hand1:'left',rate1:'fast'})
 const resolve=s=>s==='切なげ'?{motion:'routine',plan:'sad',rate1:'slow'}:undefined
 assert.deepEqual(edit('もっと切なげに',source,resolve),{...source,plan:'wave.sad-bow'})
 assert.deepEqual(edit('最初だけ切なげに',source,resolve),{...source,plan:'wave.sad-bow'})
 assert.deepEqual(edit('最初だけもう少し切なげな感じに',source,resolve),{...source,plan:'wave.sad-bow'})
 assert.match(revise('最後だけもっと切なげに',source,resolve).error,/2場面目を切なげに変更/)
 assert.ok(revise('もっと未知の質感に',source,resolve).error)
 assert.ok(revise('もっと切なげに',current,resolve).error)
})

test('failed changes neither apply a partial patch nor offer an implicit replacement',()=>{
 for(const [text,plan] of [
  ['4場面目だけゆっくり'],['０場面目を削除'],['最初と最後をもっと大きく'],['飛び跳ねないで'],
  ['ゆっくり5回にして'],['もっとゆっくり1.5秒にして'],['最後に片手だけで拍手を追加'],['最後にジャンプしてから土下座を追加'],
  ['真ん中を削除','wave-bow'],['手振りを外して','wave-wave'],['最後の動きを削除','wave'],
  ['最後に会釈を追加','wave-shock-sad'],['最後にジャンプを追加','jump-wave-bow-jump-dogeza-tilt'],
  ['最初を削除','jump-wave-bow-nod-tilt'],['最後を削除して','wave']
 ]){
  const reply=revise(text,plan?{motion:'routine',plan}:current)
  assert.ok(reply?.error,text)
  assert.equal(reply.intent,undefined,text)
 }
})

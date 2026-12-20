import assert from 'node:assert/strict'
import test from 'node:test'
import {readRequest} from '../service/request.mjs'
import {revise,suggestions} from '../service/consultation.mjs'
import {adjustmentFields} from '../service/controls.mjs'
import {stringGuide,reviseStrings} from '../service/strings-controls.mjs'
import {stringExamples} from '../service/stage-examples.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'
import {makeRoutine,routineText,validateRoutine} from '../src/authoring/routine.mjs'
import {stringAt} from '../src/authoring/strings-poses.mjs'
import {take,stringTakes} from '../scripts/strings-gallery.mjs'
import {stringScenes} from '../scripts/strings-scenes.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {checkStrings,stringMeasures,stringSlice} from '../scripts/strings-metrics.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'

function play(text,expected){
 const reply=readRequest(text)
 assert.ok(reply.intent,text+' '+reply.error)
 validateRoutine(reply.intent)
 for(const [name,want] of Object.entries(expected))assert.equal(reply.intent[name]??null,want,text+' '+name)
 return reply
}

test('the photographer, string puller and floating puppet have separate roles',()=>{
 play('写真を撮るしぐさ',{plan:'shutter'})
 play('左手でしゃがんで写真を3枚撮る',{plan:'shutter',look1:'low',hand1:'left',beats1:'3'})
 play('人形を操る側で、二回糸を引く',{plan:'puller',beats1:'2'})
 play('床を離れずに操り人形みたいに踊る',{plan:'limp'})
 play('左手首を糸で吊られて空中で右へ一回転',{plan:'puppet',hand1:'left',spin1:'right1'})
 play('人形を操っていたら逆に自分が操られて宙吊りに',{plan:'tangle'})
 play('宙吊りの操り人形、糸が切れて崩れ落ちる',{plan:'puppet-collapse'})
 play('宇宙船でゆっくり無重力を漂う',{plan:'drifter',rate1:'slow'})
 play('UFOに吸い上げられて足をバタバタ',{plan:'beamup'})
 for(const [,text] of stringExamples){
  const reply=readRequest(text)
  assert.equal(reply.takes.length,3,text)
  const names=reply.takes.map(({intent})=>intent.plan)
  assert.equal(names[0],reply.intent.plan,text)
  assert.equal(new Set(names).size,3,text)
  if(reply.intent.plan.endsWith('-collapse'))assert.ok(names.every(name=>name.endsWith('-collapse')))
 }
 const reel=play('UFOを見上げて写真を撮ったら光に吸い上げられた',{plan:'shutter-beamup',look1:'up'})
 assert.ok(reel.takes.every(r=>r.intent.plan.startsWith('shutter-beamup')))
})

test('read the action addressed to a camera before selecting the photographer',()=>{
 for(const [text,want] of [['写真を撮られるので手を振る','wave'],['撮影する仲間に向かってお辞儀','bow'],
  ['カメラマンに向かって手を振る','wave'],['カメラを構える人に向かってお辞儀','bow'],
  ['撮影中の友人を背後から撮る','shutter'],['そこにいるカメラマンが大きくジャンプ','jump']]){
  const {intent}=readRequest(text)
  assert.equal(intent?.plan??intent?.motion,want,text)
 }
})

test('do not borrow the photographer, special effects or the subject of a question',()=>{
 for(const text of ['写真を撮られるので手を振る','撮影する仲間に向かってお辞儀','UFOの撮り方を教えて','操り人形の作り方','写真の編集方法を検索','毛糸を巻く方法を教えて','無重力の定義を説明して','ジャンプしている選手を友人が撮影した','空中で回転するカメラの設定']){
  const reply=readRequest(text)
  for(const row of [reply,...reply.takes??[]])assert.doesNotMatch(row.intent?.plan??'',/puller|limp|tangle|puppet|shutter|drifter|beamup/,text)
 }
})

test('every take has a unique description, a reversible link and three working edits',()=>{
 const examples=[...stringTakes,...stringScenes]
 assert.equal(examples.length,86)
 assert.equal(new Set(examples.map(routineText)).size,86)
 for(const src of [...examples,take('wave-shutter-beamup-bow-puppet-collapse'),take('wave-puppet-bow-shutter-drifter-tangle')]){
  assert.match(stringGuide(src),/小道具/)
  assert.equal(decodeDraft(encodeDraft(src)),describe(src))
  const options=suggestions(src)
  assert.equal(options.length,3)
  const revised=new Set()
  for(const text of options){
   const reply=revise(text,src)
   assert.ok(reply?.intent,JSON.stringify(src)+' '+text+' '+reply?.error)
   validateRoutine(reply.intent)
   assert.notDeepEqual(reply.intent,src,text)
   const label=routineText(reply.intent)
   assert.notEqual(label,routineText(src),text)
   revised.add(label)
  }
  assert.equal(revised.size,3,routineText(src))
 }
})

test('keep the other scenes and compatible left hand through a role change or a fall',()=>{
 const base=take('jump-puller-shutter',{beats1:'2',hand2:'left',beats2:'2',look3:'up',hand3:'left'})
 const {intent:role}=revise('2場面目を逆に操られる役に',base)
 assert.deepEqual(role,take('jump-tangle-shutter',{beats1:'2',hand2:'left',look3:'up',hand3:'left'}))
 const {intent:fall}=revise('二場面目を糸を切って崩れる',role)
 assert.deepEqual(fall,take('jump-tangle-collapse-shutter',{beats1:'2',hand2:'left',look4:'up',hand4:'left'}))
 const {intent:spin}=revise('2場面目を左へ一回転',fall)
 assert.deepEqual(spin,{...fall,spin2:'left1'})
 assert.deepEqual(revise('2場面目を回転なし',spin).intent,fall)
 assert.deepEqual(revise('最後を3枚連写',spin).intent,{...spin,beats4:'3'})
 assert.ok(reviseStrings('1場面目を糸を切って崩れる',take('puppet-bow-wave-drifter-beamup-shutter')).error)
 assert.ok(reviseStrings('左へ一回転',take('puppet-drifter')).error)
})

test('the timeline repeats the click, only the floating act can extend or turn',()=>{
 const part=(id,opts)=>makeRoutine(take(id,opts)).idle.routine[0]
 const keys=id=>adjustmentFields(take(id)).map(f=>f.key).sort()
 assert.deepEqual(keys('shutter'),['beats1','hand1','look1','rate1'])
 assert.deepEqual(keys('limp'),['beats1','hand1','rate1'])
 assert.deepEqual(keys('puppet'),['hand1','hold1','rate1','size1','spin1'])
 const one=part('shutter'),three=part('shutter',{beats1:'3'})
 assert.ok(Math.abs(three.length-one.length-2*one.strings.cycle)<1e-7)
 const short=part('drifter',{hold1:'short'}).strings,long=part('drifter',{hold1:'long'}).strings
 assert.ok(long.cycle>short.cycle*1.8&&long.start===short.start)
 for(const [id,key,val] of [['shutter','spin1','left1'],['limp','hold1','long'],['puppet','beats1','2'],['tangle','look1','low'],['beamup','spin1','left2']]){
  assert.throws(()=>validateRoutine(take(id,{[key]:val})))
 }
 const keys9=['shutter','up','low','limp','puller','drifter','beamup','puppet','tangle']
 assert.equal(new Set(keys9.map(id=>JSON.stringify(stringAt(id,.517)))).size,9)
})

test('verify the learned motion after exporting the actual tracks',async()=>{
 for(const r of [take('shutter-beamup',{look1:'up',hand1:'left',beats1:'2',spin2:'left1'}),
  take('puller-limp',{hand1:'left',beats2:'2'}),take('tangle-collapse'),take('puppet-drifter',{spin1:'right1',hold2:'short'})]){
  const motion=makeRoutine(r)
  const {frames,traits}=await readAir(bakeVrma(motion),{gestures:true,music:true,balance:true})
  const steps=motion.idle.routine
  for(const [i,s] of steps.entries())if(s.strings){
   checkStrings(stringSlice(frames,traits,s,steps[i+1]),s,stringMeasures(frames,s))
  }
 }
})

test('preserve who gives the instruction and who gets caught',()=>{
 play('私が操るのではなく床で操られる側の人形',{plan:'limp'})
 play('糸が切れたので操っていた自分が落ちる',{plan:'tangle-collapse'})
 play('写真部の人がカメラを持ち上げたら伏せる',{plan:'dodge'})
 play('宇宙飛行士が空気を両手でかいて泳ぐ',{plan:'airswim'})
 play('浮力に任せてぷかぷかゆれる休憩中の宇宙飛行士',{plan:'drifter'})
})

test('a word ending, a camera subject and a negated landing are not separate actions',()=>{
 play('目の前のちびを糸でコントロールしたい',{plan:'puller',spin1:null})
 play('花を写すカメラマンがしゃがむ',{plan:'shutter',look1:'low'})
 play('ダンクをしている友達の写真を撮るふり',{plan:'shutter'})
 play('自分の糸で浮いた人形使い、切れて崩れる',{plan:'tangle-collapse'})
 play('宙吊りの人形、糸が切れずに落ちない',{plan:'puppet'})
 play('宙ぶらりんで足元に地面が欲しくてたまらない',{plan:'levitate',signal1:'flail'})
})

test('a lifted arm, a cloud ride and clockwork keep their own controls',()=>{
 for(const text of ['からくり人形のように踊る','ゼンマイ人形みたいにカクカク','人形のようなロボットダンス']){
  const r=readRequest(text)
  assert.equal(r.intent.motion,'compose',text)
  assert.equal(r.intent.style,'robot',text)
 }
 assert.equal(readRequest('大きな球をよいしょっと両腕で頭上に上げるポーズ').intent.motion,'hoist')
 assert.equal(readRequest('雲に乗ってるつもりで膝を軽く曲げてふらつかないように構えて').intent.motion,'ride')
 assert.equal(readRequest('右手が勝手に動く').intent.motion,'A41')
 play('手下に命じたのと同じように自分の足まで浮いていく',{plan:'tangle'})
})

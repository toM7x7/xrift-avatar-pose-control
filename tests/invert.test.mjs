import test from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {adjustmentFields,applyChanges} from '../service/controls.mjs'
import {suggestions,revise} from '../service/consultation.mjs'
import {resolveBeat} from '../service/imagination.mjs'
import {invertExamples} from '../service/stage-examples.mjs'
import {validateRoutine,makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {balanceAt} from '../src/authoring/balance-poses.mjs'
import {invertAt} from '../src/authoring/invert-poses.mjs'
import {invertTakes} from '../scripts/invert-gallery.mjs'
import {gravityTakes} from '../scripts/gravity-gallery.mjs'
import {flightTakes} from '../scripts/invert-flight.mjs'
import {invertScenes} from '../scripts/invert-scenes.mjs'

const trick=(plan,settings={})=>({motion:'routine',plan,...settings})
function match(text,expected){
 const reply=readRequest(text)
 assert.ok(reply.intent,text+' '+reply.error)
 validateRoutine(reply.intent)
 for(const [key,value] of Object.entries(expected))assert.equal(reply.intent[key]??null,value,text+' '+key)
 return reply
}

test('choose the handstand from support, shape and direction, with exact edit controls',()=>{
 match('ゆっくり倒立したあと、しばらくキープして戻る',{plan:'invert',role1:null,hold1:'long',rate1:'slow'})
 match('逆立ちで右の脚を背中のほうに開いて',{plan:'invert',role1:'split',look1:'left'})
 match('倒立のまま両脚を左右に大きく開く',{plan:'invert',role1:'straddle',size1:'strong'})
 match('ハンドスタンド、左膝を先にペダルを3回こぐ',{plan:'invert',role1:'pedal',beats1:'3',look1:'left',spin1:null})
 match('逆さで高く浮遊して右に二周',{plan:'invert',role1:'float',spin1:'right2',size1:'strong'})
 match('逆立ちのまま浮いてもう一度両手をつく',{plan:'invert',role1:'float'})
 match('倒立で床が消えて焦りながら空を蹴って着地',{plan:'gravity',role1:null})
 match('逆立ちから浮いて驚いて固まって足で着地',{plan:'gravity',role1:'freeze'})
 match('両手で立ってから浮かんで優雅に舞い降りる',{plan:'gravity',role1:'sail'})
})

test('do not assign an object, a cancelled action or another actor to the performing avatar',()=>{
 for(const t of ['天井にコウモリがぶら下がっていた','自転車を逆さにしてペダルをこぐ','逆さになった時計を直す','写真の上下を逆さにしたい','友人が倒立してた','髪が逆立ちそうな気配']){
  assert.doesNotMatch(readRequest(t).intent?.plan??'',/gravity|invert/,t)
 }
 for(const t of ['ハンドスタンドを日本語で何ていうの','これ倒立で合ってる？','片手倒立','逆立ちして手で歩く','倒立のまま拍手','逆立ちでペダルを4回こぐ','逆立ちで浮いて3周ひねる']){
  assert.ok(!readRequest(t).intent,t)
 }
 match('友人の倒立を見てびっくり',{plan:'shock'})
 match('さかだちはやめて、左手をふって',{plan:'wave',hand1:'left'})
 match('逆立ちを披露した選手に拍手',{plan:'clap'})
 assert.ok(!readRequest('倒立の練習中に無重力になった',undefined,{lookup:()=>'reject'}).intent)
})

test('keep requested beats and details in any proposed interpretation',()=>{
 const d=match('左手を振ってから逆立ちでペダルを三回、最後は会釈してね',
  {plan:'wave-invert-bow',hand1:'left',role2:'pedal',beats2:'3'})
 assert.equal(d.selected,0)
 assert.equal(new Set(d.takes.map(t=>t.intent.plan)).size,3)
 for(const {intent:r} of d.takes){
  validateRoutine(r)
  const ids=r.plan.split('-')
  assert.equal(ids[0],'wave')
  assert.equal(ids.at(-1),'bow')
  assert.equal(r.hand1,'left')
  assert.equal(r['role'+(ids.indexOf('invert')+1)],'pedal')
  assert.equal(r['beats'+(ids.indexOf('invert')+1)],'3')
 }
 match('倒立のあとジャンプして万歳',{plan:'invert-jump-cheer'})
 match('逆立ちしてから照れて頭をかく',{plan:'invert-scratch'})
 match('倒立を披露したら会場に大歓声',{plan:'invert-wave-curtain'})
 match('逆立ちを見せたのに客席は空っぽだった',{plan:'invert-turn-sad'})
 match('回転はなしで逆立ちして宙に浮く',{plan:'invert',role1:'float',spin1:null})
})

test('dynamic controls drop settings that no longer belong to a shape',()=>{
 const initial=trick('wave-invert-bow',{hand1:'left',role2:'pedal',size2:'strong',beats2:'3',look2:'left'})
 const hover=applyChanges(initial,{role2:'float'})
 assert.deepEqual(hover,trick('wave-invert-bow',{hand1:'left',role2:'float'}))
 const spin=applyChanges(hover,{spin2:'left2',hold2:'long',rate2:'fast'})
 const next=applyChanges(spin,{role2:'split'})
 assert.deepEqual(next,trick('wave-invert-bow',{hand1:'left',role2:'split',hold2:'long',rate2:'fast'}))
 assert.equal(initial.beats2,'3')
 assert.throws(()=>validateRoutine({...next,spin2:'left2'}))
 assert.throws(()=>validateRoutine(trick('invert',{role1:'pedal',hold1:'long'})))
 assert.throws(()=>validateRoutine(trick('gravity',{role1:'split'})))
})

test('conversation retains the complete acting context, confirms scene index and clears spin',()=>{
 const change=(r,t)=>revise(t,r,resolveBeat)
 const source=trick('bow-invert',{role2:'pedal',look2:'left',beats2:'3'})
 assert.equal(change(source,'2場面目を1回こぐ').intent.beats2,'1')
 const r=change(source,'2場面目を高く浮いて左へ二回転').intent
 assert.deepEqual(r,trick('bow-invert',{role2:'float',spin2:'left2',size2:'strong'}))
 assert.equal(change(r,'2場面目を回転なし').intent.spin2,undefined)
 const final=change(r,'最後に一礼を追加').intent
 assert.equal(final.plan,'bow-invert-bow')
 assert.equal(final.spin2,'left2')
 const pair=trick('invert-invert',{role1:'split',role2:'straddle'})
 assert.ok(!change(pair,'逆立ちを短く').intent)
 assert.equal(change(pair,'最後だけ長めにキープ').intent.hold2,'long')
 const scene=trick('gravity',{role1:'sail',spin1:'right1'})
 const shy=change(scene,'オチは誰も見ていなかった').intent
 assert.deepEqual([shy.plan,shy.role1,shy.spin1],['gravity-turn-sad','sail','right1'])
})

test('all published presets, suggestions and menu choices remain executable',()=>{
 const choices=invertExamples.map(([,s])=>readRequest(s).intent)
 for(const r of [...invertTakes,...gravityTakes,...invertScenes,...flightTakes,...choices]){
  assert.match(r.plan,/gravity|invert/)
  assert.ok(routineText(r).length)
  validateRoutine(r)
  for(const question of suggestions(r)){
   const edit=revise(question,r,resolveBeat)
   assert.ok(edit?.intent,r.plan+' '+question)
   assert.notDeepEqual(edit.intent,r,r.plan+' '+question)
   validateRoutine(edit.intent)
  }
  for(const {key,options} of adjustmentFields(r)){
   for(const {value} of options)validateRoutine(applyChanges(r,{[key]:value}))
  }
 }
})

test('transfer the landing to balance while knees are still bent',()=>{
 for(const intent of invertScenes){
  const steps=makeRoutine(intent).idle.routine
  for(const [i,s] of steps.entries()){
   assert.ok(s.length>0&&s.peak>0&&s.peak<1||s.peak==null&&s.length>0)
   if(i)assert.ok(Math.abs(s.start-steps[i-1].start-steps[i-1].length)<1e-8)
   if(!s.gravity)continue
   const successor=steps[i+1]
   if(!successor?.balance){assert.equal(s.gravity.save,undefined);continue}
   assert.equal(s.gravity.save,successor.length)
   assert.equal(successor.balance.arrival.cut,s.length)
   assert.equal(Math.round((s.length-s.gravity.take-s.gravity.duration)*60),18)
   assert.notEqual(successor.balance.arrival.original.gravity,s.gravity)
  }
 }
})

test('keep local limb action separate from a change of support',()=>{
 match('浮遊中、脚を交互に動かす逆立ちのままホバリング',{plan:'invert',role1:'float',signal1:'pedal'})
 match('倒立して足だけ空中を走り回りたい',{plan:'invert',role1:'pedal',spin1:null})
 match('横から見たらＶになるハンドスタンド',{plan:'invert',role1:'split'})
 match('腕が脚の代わりになって地球を支える',{plan:'invert',role1:null})
 match('足元は床のまま、鉄の天井に膝を吸われるジャンプ',{plan:'tuck'})
 match('逆立ちが途中で真上へ発射されてしばらく思考停止、両足で着地',{plan:'gravity',role1:'freeze'})
 match('先輩の倒立が決まったら私は手を二回たたく',{plan:'clap',beats1:'2'})
})

test('leg gestures remain independent from inversion altitude and spin',()=>{
 const r=match('逆立ちして高く浮き、右に1周しながら左膝から3回こぐ',{plan:'invert',role1:'float',spin1:'right1',signal1:'pedal',size1:'strong',look1:'left',beats1:'3'}).intent
 match('倒立で浮いて左足を前に開き、右へ2回転',{spin1:'right2',signal1:'split',look1:'left'})
 match('逆立ちのまま左右に開脚して低く浮遊',{role1:'float',size1:'soft',signal1:'straddle'})
 const change=(r,t)=>revise(t,r,resolveBeat).intent
 const other=change(r,'反対の膝から')
 assert.equal(other.spin1,'right1')
 assert.notEqual(other.look1,'left')
 const wide=change(r,'左右に開脚')
 assert.deepEqual(wide,trick('invert',{role1:'float',signal1:'straddle',size1:'strong',spin1:'right1'}))
 const short=change(wide,'回転なし')
 assert.equal(short.signal1,'straddle')
 assert.equal(short.size1,'strong')
 assert.equal(short.spin1,undefined)
 assert.equal(change(short,'両手を床につけたまま左右に開脚').role1,'straddle')
 const lead=change(trick('bow-invert',{role2:'float'}),'最後だけ浮いたまま左脚から2回こいで右に1周')
 assert.deepEqual([lead.signal2,lead.beats2,lead.look2,lead.spin2],['pedal','2','left','right1'])
 assert.deepEqual(change(lead,'最後をまっすぐ'),trick('bow-invert'))
})

test('quantized endpoints hold on both sides of a shared frame',()=>{
 const {idle}=makeRoutine(trick('jump-wave-invert-balance',{beats1:'1'}))
 const [, ,h,b]=idle.routine
 for(const [step,at,key] of [[h,invertAt,'rise'],[b,balanceAt,b.balance.key]]){
  for(const phase of [0,1]){
   const exact=Math.round((step.start+step.length*phase)*60)/60
   for(const time of [exact-2*Number.EPSILON,exact,exact+2*Number.EPSILON,exact+1e-14,exact-1e-14]){
    const values=at(key,(time-step.start)/step.length)
    assert.ok(values.every(x=>x===0),'not neutral on frame '+exact*60)
   }
  }
 }
})

test('decide who performs before choosing a direction',()=>{
 match('曲芸師が見せてくれた倒立に私は拍手を返す',{plan:'clap'})
 match('倒立のポーズはキャンセル、バイバイしよう',{plan:'wave'})
 match('宙づりのまま手の平を合わせて鳴らす',{plan:'floatbeat'})
 for(const t of ['ハンドスタンドの由来を聞きたいだけ','どこのメーカーの倒立台を買うのがいい？'])assert.ok(readRequest(t).error,t)
 for(const t of ['逆立ちをする弟が危ないので手を貸す','逆立ちマークがついた旗を眺めて敬礼','逆立ちするほど静電気がすごい髪を手で直す']){
  assert.doesNotMatch(readRequest(t)?.intent?.plan??'',/invert|gravity/,t)
 }
})

test('preserve the named support at touchdown and the plane of motion of the feet',()=>{
 match('逆立ちして腕も浮いて両手で降りる',{plan:'invert',role1:'float'})
 match('足と手が入れ替わっても直立のままの演技',{plan:'invert',role1:null})
 match('倒立したら足だけ忙しく空中を駆け回る',{plan:'invert',role1:'pedal',spin1:null})
 match('逆立ちの縦割りを無重力で維持したい',{plan:'invert',role1:'float',signal1:'split'})
 match('宙に逆さのままホバー、両脚を側面の壁に向けて',{plan:'invert',role1:'float',signal1:'straddle'})
 match('逆立ち中に両腕が地面を離れても翼があれば優雅に帰れる',{plan:'gravity',role1:'sail'})
})

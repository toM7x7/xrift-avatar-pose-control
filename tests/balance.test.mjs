import {editedScene} from '../service/controls.mjs'
import {glides} from '../scripts/jet-metrics.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {suggestions,revise} from '../service/consultation.mjs'
import {balanceGuide} from '../service/balance-controls.mjs'
import {balanceExamples} from '../service/stage-examples.mjs'
import {makeRoutine,validateRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {checkAkimbo,checkBalance,balanceMeasures} from '../scripts/balance-metrics.mjs'
import {balanceScenes,balanceFinales} from '../scripts/balance-scenes.mjs'
import {balanceTakes} from '../scripts/balance-gallery.mjs'

const play=s=>readRequest(s).intent
const edit=(s,r)=>revise(s,r,readRequest)?.intent

test('landing side, spin direction, denial and observer are independent',()=>{
 const spin=play('空中で右に2回転。着地で左へよろけて踏ん張る')
 assert.equal(spin.plan,'airspin-balance')
 assert.equal(spin.turns1,'2')
 assert.equal(spin.look1,'right')
 assert.equal(spin.look2,'left')
 assert.match(balanceGuide(spin),/空中の向き/)
 for(const s of ['先輩がおっとっとと言ったので心配そうにのぞきこむ','転倒しかけた相手に手を貸して','立て直しに失敗して尻もち','その場でフルブレーキはやめて','急停止する車を見送った','空中でブレーキをかけて浮いたまま手を振る','ぎりぎりで踏みとどまる方法を教えて']){
  const r=readRequest(s)
  for(const v of r.takes??[r])assert.ok(!v.intent?.plan?.split('-').includes('balance'),s)
 }
 const natural=play('こけそうになって右にふらつく。腕の回転はなしで')
 assert.equal(natural.plan,'balance')
 assert.equal(natural.role1,undefined)
})

test('all three acting choices preserve the launch and the closing bow',()=>{
 const r=readRequest('ジャンプ→漫画みたいに腕をぐるぐる回して踏ん張る→一礼')
 assert.deepEqual(r.takes.map(t=>t.intent.plan),['jump-balance-bow','jump-balance-proud-bow','jump-balance-turn-bow'])
 for(const {intent} of r.takes){
  assert.equal(intent.beats1,'1')
  assert.equal(intent.role2,'wheel')
  assert.ok(makeRoutine(intent).idle.routine[1].balance.arrival)
 }
 const only=readRequest('おっとっとだけ')
 assert.equal(only.takes.length,1)
})

test('turning a landing request into an edit never changes the earlier spin',()=>{
 const r=play('空中で右に2回転。着地で左へよろけて踏ん張る')
 const x=edit('2場面目を腕をぐるぐる回して',r)
 assert.deepEqual(x,{...r,role2:'wheel'})
 const y=edit('着地後に反対側に傾けて',x)
 assert.deepEqual(y,{...x,look2:'right'})
 const z=edit('立て直しを小さくゆっくり',y)
 assert.deepEqual(z,{...y,size2:'soft',rate2:'slow'})
 const two=play('右手を振る→ジャンプ→転びそうで踏みとどまってからお辞儀')
 assert.equal(two.plan,'wave-jump-balance-bow')
 assert.deepEqual(edit('3場面目を急ブレーキに',two),{...two,role3:'brake'})
 for(const [,text] of balanceExamples){
  const {takes,intent}=readRequest(text)
  assert.equal(new Set(takes.map(r=>r.intent.plan)).size,3,text)
  const j=intent.plan.split('-').indexOf('balance')+1
  assert.ok(j)
  const choices=suggestions(intent)
  assert.equal(choices.length,3)
  for(const prompt of choices){
   const changed=edit(prompt,intent)
   assert.ok(changed,prompt)
   assert.notDeepEqual(changed,intent)
   const rest=r=>Object.fromEntries(Object.entries(r).filter(([k])=>!k.endsWith(String(j))))
   assert.deepEqual(rest(changed),rest(intent))
   validateRoutine(changed)
  }
 }
})

test('only the last contact hands the hips and arms over to recovery',async()=>{
 const c=makeRoutine({motion:'routine',plan:'rebound-balance-curtain',beats1:'3',role2:'wheel',look2:'left'})
 const [jump,save,end]=c.idle.routine
 const last=jump.air.segments.at(-1)
 assert.equal(jump.air.segments.length,3)
 assert.ok(save.start-last.end>=.054&&save.start-last.end<.071)
 assert.equal(save.start,save.balance.arrival.cut)
 assert.equal(end.start,save.start+save.length)
 const {frames}=await readAir(bakeVrma(c),{gestures:true,balance:true,glides:glides(c.idle.routine)})
 checkBalance(save,balanceMeasures(frames,save))
})

test('recovery in the saved VRMA restores stance without a new jump',async()=>{
 for(const i of [0,5,7,9,11,16,18,20,22,25]){
  const c=makeRoutine(balanceTakes[i])
  const {frames,traits}=await readAir(bakeVrma(c),{gestures:true,balance:true,glides:glides(c.idle.routine)})
  const step=c.idle.routine.at(-1)
  checkBalance(step,balanceMeasures(frames,step))
  assert.ok(traits.seam<1e-6&&traits.maxStep<24)
 }
})

test('edits to one beat focus that scene even when restoring a default',()=>{
 const r={motion:'routine',plan:'airspin-balance-bow',turns1:'2',look2:'left'}
 const changed={...r,role2:'wheel',size2:'strong'}
 assert.equal(editedScene(r,changed),1)
 assert.equal(editedScene(changed,r),1)
 assert.equal(editedScene(r,{...r,turns1:'1'}),0)
 assert.equal(editedScene(r,{...changed,rate1:'slow'}),undefined)
 assert.equal(editedScene(r,{...changed,plan:'airspin-balance'}),undefined)
 assert.equal(editedScene(r,r),undefined)
 assert.equal(editedScene(undefined,r),undefined)
})

test('the person who claps, a hoped-for reaction and a real audience are distinct',()=>{
 const preview=balanceFinales()
 assert.equal(preview.length,18)
 assert.equal(balanceScenes().length,21)
 assert.equal(play('拍手を期待して空中ダッシュしたのに会場に人がいない').plan,'airdash-turn-sad')
 assert.equal(play('滑空、地上でよろけたが耐えたので自分で自分に拍手').plan,'glide-balance-clap-proud')
 assert.equal(play('空中で右に回って着地で左によろけて踏ん張る。見られていた').plan,'airspin-balance-scratch-turn')
 const first=play('空中で左へ2回転、右に傾いたけど踏みとどまった')
 const praise=edit('オチは拍手喝采',first)
 const empty=edit('オチは誰も見ていなかった',praise)
 const finale=edit('最後だけ左手で頭をかく',empty)
 const self=edit('オチを自分で拍手に',empty)
 assert.deepEqual([first,praise,empty,finale,self].map(r=>r.plan),['airspin-balance','airspin-balance-wave-curtain','airspin-balance-turn-sad','airspin-balance-turn-scratch','airspin-balance-clap'])
 for(const r of [first,praise,empty,finale,self]){
  assert.deepEqual([r.look1,r.turns1,r.look2],['left','2','right'])
 }
 assert.equal(finale.hand4,'left')
 assert.equal(finale.look3,empty.look3)
 assert.equal(finale.size4,undefined)
})

test('the first relief pose, crowd responses and direct requests retain elbow clearance',async()=>{
 const main=play('ゆっくり腰に両手を寄せて偉そうに胸を張って')
 assert.deepEqual(main,{motion:'routine',plan:'proud',role1:'akimbo',rate1:'slow'})
 assert.throws(()=>validateRoutine({motion:'routine',plan:'cheer',role1:'akimbo'}))
 assert.equal(play('手を腰に当てて得意げにする、空中回避してから地団駄').plan,'proud-airdash-stomp')
 const poses=balanceScenes().concat(balanceFinales()).filter(t=>Object.values(t.intent).includes('akimbo'))
 assert.ok(poses.length>=9)
 for(const r of [main,...poses.map(t=>t.intent)]){
  const c=makeRoutine(r)
  const {frames}=await readAir(bakeVrma(c),{gestures:true,balance:true,glides:glides(c.idle.routine)})
  checkAkimbo(frames,c.idle.routine.find(s=>s.role==='akimbo'))
 }
})

test('the subject, explicit fall, deep bow and questions each override an almost-fall',()=>{
 assert.equal(play('滑りそうな競技者を見て思い切り手を叩く').plan,'clap')
 assert.equal(play('着地で踏みとどまった選手を見て二回拍手').beats1,'2')
 assert.equal(play('よろける芝居は入れずに回転ジャンプだけ').plan,'airspin')
 assert.equal(play('着地はしっかり、ふらつかないで胸を張って').plan,'proud')
 assert.equal(play('後方宙返りでよろけかけたけど踏みとどまって最後は深々と礼').plan,'flip-balance-curtain')
 const catchPot=play('ぐらつく花瓶を両手で支える')
 assert.equal(catchPot.plan,'reach')
 assert.equal(catchPot.hand1,'both')
 assert.equal(play('空に浮かぶ雲の上に乗って腕を広げてバランスを取る')?.motion,'ride')
 assert.equal(play('急ブレーキは何キロから必要ですか？'),undefined)
 assert.equal(play('空中キックをしたら拍手された').plan,'airkick-wave-curtain')
 assert.ok(!play('転びそうになったまま本当に転倒してから寝転がる')?.plan?.includes('balance'))
})

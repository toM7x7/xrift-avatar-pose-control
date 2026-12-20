import {airCases,hoverCases} from '../scripts/aerial-gallery.mjs'
import {clapCases} from '../scripts/clap-gallery.mjs'
import {reactionMoves} from '../src/authoring/reactions.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {revise,suggestions} from '../service/consultation.mjs'
import {resolveBeat} from '../service/imagination.mjs'
import {directAir} from '../service/air-director.mjs'
import {hasAerial} from '../service/air-directives.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'
import {routineFields,validateRoutine} from '../src/authoring/routine.mjs'
import {endings,playEnding} from '../service/air-endings.mjs'
import {canAnimate} from '../src/authoring/sprong.mjs'

const routine=(plan,patch={})=>({motion:'routine',plan,...patch})
const read=(text,expected)=>{
 const result=readRequest(text)
 assert.deepEqual(result.intent,expected,text)
 roundTrip(result.intent)
 return result
}
function roundTrip(intent){
 validateRoutine(intent)
 assert.equal(decodeDraft(encodeDraft(intent)),describe(intent))
}
const change=(intent,text)=>revise(text,intent,resolveBeat)?.intent

test('count, direction, limb, length and landing are independent and survive individual edits',()=>{
 const start=routine('levitate',{hand1:'right',hold1:'long',spin1:'left2'})
 read('右膝で左に二周しながら長めに浮遊',start)
 const rev=change(start,'逆回りに')
 assert.deepEqual(rev,{...start,spin1:'right2'})
 assert.deepEqual(change(rev,'回転なし'),routine('levitate',{hand1:'right',hold1:'long'}))
 assert.deepEqual(change(rev,'反対の膝で'),{...rev,hand1:'left'})
 assert.ok(routineFields(start).some(f=>f.key==='spin1'&&f.options.length===5))
 assert.throws(()=>validateRoutine({...start,landing1:'soft'}))
 assert.throws(()=>validateRoutine({...start,spin1:'left3'}))
 const jump=routine('boost',{hand1:'left'})
 read('左手を上げて二段ジャンプ',jump)
 assert.deepEqual(change(jump,'反対の手で'),{...jump,hand1:'right'})
 read('三回バウンド',routine('rebound',{beats1:'3'}))
 read('空中で右に720度回転',routine('airspin',{turns1:'2',look1:'right'}))
 read('手を振ってから宙返り',routine('wave-flip',{flip2:'front'}))
})

test('a change never renumbers an adjacent flip or transfers its controls to the next scene',()=>{
 const start=routine('wave-flip',{flip2:'front'})
 const turn=change(start,'最後をバックフリップに変更')
 assert.deepEqual(turn,{...start,flip2:'back'})
 const left=change(turn,'最初を左手で')
 assert.deepEqual(left,{...turn,hand1:'left'})
 const three=change(left,'最初に二段ジャンプを追加')
 assert.deepEqual(three,routine('boost-wave-flip',{hand2:'left',flip3:'back'}))
 assert.deepEqual(change(three,'最初を削除'),left)
 const high=change(three,'3場面目をもっと高く')
 assert.deepEqual(high,{...three,size3:'strong'})
 roundTrip(high)
 assert.equal(change(three,'最後は5回転に'),undefined)
 assert.equal(change(three,'4場面目を低く'),undefined)
})

test('no airborne interpretation for objects, spectators, disallowed directions and excess rotations',()=>{
 for(const text of ['空中で三回転','三段ジャンプ','前宙はしない','地面に手をついて宙返り','浮遊の意味を教えて',
   '右手だけをくるくる回す','飛ばないでスピン','バク転','床の上で前転','1.5回転ジャンプ','空中で右に二周半']){
  assert.ok(!hasAerial(readRequest(text).intent?.plan),text)
 }
 read('仲間の前宙を見てびっくり',routine('shock'))
 assert.equal(directAir('二段ジャンプしながら手を振る')?.intent,undefined)
})

test('a metaphor can be proposed as several takes, with a short direct technique kept short',()=>{
 for(const text of ['無人の駅で僕のとこだけ引力がお休みの日','ゴムまりになった気分でぽんぽん弾む']){
  const r=readRequest(text)
  assert.equal(r.source,'suggestion',text)
  assert.deepEqual(r.takes[0].intent,r.intent)
  assert.equal(new Set(r.takes.map(t=>t.intent.plan)).size,3)
  for(const t of r.takes)roundTrip(t.intent)
 }
 assert.equal(readRequest('前宙').source,'direct')
 assert.equal(readRequest('前宙').takes,undefined)
})

test('the three original reactions can also be used alone and edited',()=>{
 for(const [text,plan,opt] of [['左によろける','stagger',{look1:'left'}],['左手で頭を押さえて','bonk',{hand1:'left'}],['舞台で深々と一礼','curtain',{size1:'strong'}]]){
  const {intent}=read(text,routine(plan,opt))
  assert.ok(!canAnimate(intent))
  for(const reply of suggestions(intent)){
   const updated=change(intent,reply)
   assert.equal(updated?.plan,plan,reply)
   assert.notDeepEqual(updated,intent)
   roundTrip(updated)
  }
 }
})

test('story takes preserve explicit instructions even with reindexed hand and rotation settings',()=>{
 const start=routine('wave-levitate',{hand1:'both',hand2:'right',spin2:'left2',hold2:'long'})
 assert.equal(Object.keys(endings).length,10)
 for(const name of Object.keys(endings)){
  const r=playEnding(start,name)
  assert.equal(r.takes.length,3)
  assert.deepEqual(r.takes[0].intent,r.intent)
  assert.equal(new Set(r.takes.map(x=>x.intent.plan)).size,3)
  for(const t of r.takes){
   roundTrip(t.intent)
   assert.ok(t.intent.plan.startsWith(start.plan+'-'))
   for(const [key,v] of Object.entries(start))if(key!=='plan')assert.equal(t.intent[key],v)
  }
  const last=playEnding(routine('wave-boost-bow-boost-tuck'),name)
  assert.equal(last.takes.length,3)
  for(const {intent} of last.takes){
   assert.ok(intent.plan.startsWith('wave-boost-bow-boost-tuck-'))
   assert.equal(validateRoutine(intent).length,6)
   roundTrip(intent)
  }
  assert.equal(playEnding(routine('wave-boost-bow-boost-tuck-wave'),name),undefined)
 }
})

test('quick consultation changes a control across all tested settings makes a visible change',()=>{
 const variations=[...airCases(),...hoverCases(),...clapCases()]
 for(const plan of reactionMoves.filter(id=>id!=='clap')){
  for(const mirror of plan==='curtain'?[false]:[false,true])
   for(const size1 of ['strong',undefined,'soft'])for(const rate1 of [undefined,'fast','slow']){
    variations.push(routine(plan,{...(size1&&{size1}),...(rate1&&{rate1}),...(mirror?{[plan==='stagger'?'look1':'hand1']:'left'}:{})}))
   }
 }
 // Three new moves × two landing profiles × nine size/rate pairs.
 assert.equal(variations.length,729)
 for(const initial of variations)for(const reply of suggestions(initial)){
  const changed=change(initial,reply)
  assert.equal(changed?.plan,initial.plan,reply)
  assert.ok(routineFields(initial).some(({key,defaultValue})=>
   (initial[key]??defaultValue)!==(changed[key]??defaultValue)),reply)
  roundTrip(changed)
 }
})

test('a phrase about a lift, the actor or the audience need not be an extra action',()=>{
 read('しゃがんでから思い切り両膝を抱えて跳ぶ',routine('tuck'))
 read('しゃがむ→空中キック→寝転がる',routine('dip-airkick-lie'))
 read('同僚は浮遊。ぼくは右手を振って一礼した',routine('wave-bow',{hand1:'right'}))
 read('大の字で跳んだ後、指先を合わせて2度拍手して締める',routine('star-clap',{meet2:'tips',beats2:'2'}))
 read('スーパーボールみたいにポヨン！ポヨン！ポヨン！',routine('rebound',{beats1:'3'}))
 read('前に宙返りしてふわっと着地',routine('flip',{flip1:'front',landing1:'soft'}))
 read('視界に浮いてるメニューを右の人差し指で指す',routine('reach',{hand1:'right'}))
})
test('fall on impact and residual rotation after landing have different causes',()=>{
 read('空中で二回転をキメた！世界はまだ回ってる',routine('airspin-stagger-collapse',{turns1:'2',size2:'strong'}))
 read('大の字で跳んだ！着地で足をすべらせた',routine('star-collapse'))
 read('くるくる飛んだあと目が回って足がもつれる',routine('airspin-stagger-collapse',{size2:'strong'}))
 read('後ろ宙返りで着地に失敗、つるっと滑ったけど立て直した',routine('flip-balance',{flip1:'back'}))
})

test('body side is independent of direction and a count can be spoken as beats or sounds',()=>{
 read('短めの浮遊、膝は左で右回りに1周しよう',routine('levitate',{hand1:'left',spin1:'right1',hold1:'short'}))
 read('着地はやさしく、前宙に挑戦させて',routine('flip',{flip1:'front',landing1:'soft'}))
 read('ゆっくり屈伸して、二段ジャンプしてから、指先で三拍だけ拍手',routine('dip-boost-clap',{rate1:'slow',meet3:'tips',beats3:'3'}))
 read('遠くまで届くようにぱちぱちぱちと拍手',routine('clap',{beats1:'3',size1:'strong'}))
 read('居眠りしていた子を起こさないよう指先だけで拍手を1回',routine('clap',{meet1:'tips',beats1:'1',size1:'soft'}))
 read('飛んでくるドローンに僕も手を振り返して軽く一礼',routine('wave-bow',{size2:'soft'}))
 read('ジャンプで着地を失敗しないように気をつける',routine('jump',{beats1:'1'}))
})
test('an acoustic cue in the room can mean no audience reaction',()=>{
 const empty=readRequest('後ろ宙をやり遂げたのに客席から聞こえるのは空調の音だけ')
 assert.equal(empty.intent.plan,'flip-turn-sad')
 assert.equal(empty.intent.flip1,'back')
 assert.equal(new Set(empty.takes.map(t=>t.intent.plan)).size,3)
 const applause=readRequest('前宙のあと、聞こえてきたのは客席の拍手だけ')
 assert.equal(applause.intent.plan,'flip-wave-curtain')
 assert.equal(readRequest('二段ジャンプをしたら手を叩いていたのは僕ひとり').intent.plan,'boost-clap-proud')
})

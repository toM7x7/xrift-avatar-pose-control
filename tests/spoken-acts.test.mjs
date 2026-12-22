import test from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {spokenActs} from '../service/spoken-acts.mjs'
import {follow} from '../service/keep-written.mjs'
import {everydayFeelings} from '../service/everyday-feeling.mjs'
import {moments} from '../service/meaning.mjs'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {validateRoutine} from '../src/authoring/routine.mjs'

const tags=s=>spokenActs(s).steps.map(t=>t.tag)
const plan=s=>readRequest(s).intent?.plan
const best=s=>everydayFeelings(s)[0]?.key

test('written movements come out in order and belong to the actor',()=>{
 assert.deepEqual(tags('友だちに手をふってからジャンプして、おじぎ'),['greet','jump','bow'])
 assert.deepEqual(tags('友達がジャンプしたのを見て拍手'),['clap'])
 assert.deepEqual(tags('曲芸師が見せてくれた倒立に私は拍手を返す'),['clap'])
 assert.deepEqual(tags('空を走る星を見る'),[])
 assert.deepEqual(tags('ジャンプする前に拍手'),[])
 assert.deepEqual(tags('僕がジャンプしたら拍手ください'),['jump'])
})
test('a likeness, a sign on a flag and a cancelled movement are not performed',()=>{
 for(const s of ['逆立ちマークがついた旗','縄跳びをパスして','ジャンプに失敗した気分'])assert.deepEqual(tags(s),[],s)
 assert.ok(!plan('縄跳びをやめて会釈')?.includes('skip'))
 assert.ok(!plan('急に踊り出さないでね'))
})
test('settings stay with the movement they were said about',()=>{
 const [wave,jump]=spokenActs('左手を振って、高くジャンプ').steps.map(s=>s.rows[0])
 assert.equal(wave.hand1,'left')
 assert.equal(jump.size1,'strong')
 assert.equal(jump.hand1,undefined)
 // "Raise a hand high" says nothing about flying higher.
 assert.equal(readRequest('空中で右手を高くしてバリアを張る').intent.size1,undefined)
})
test('a long count is spread over scenes, and one that cannot fit is offered, never shortened quietly',()=>{
 assert.deepEqual(readRequest('5回ジャンプして').intent,{motion:'routine',plan:'jump-jump',beats1:'3',beats2:'2'})
 const r=readRequest('スクワット10回おねがいします')
 assert.ok(!r.intent)
 assert.match(r.error,/9回まで/)
 assert.equal(r.choices.length,1)
 validateRoutine(r.choices[0].intent)
})
test('everyday events lead to a reaction, and the earlier guess stays selectable',()=>{
 assert.equal(best('会議に遅刻しそう、やばい'),'worry')
 assert.equal(best('冷蔵庫のケーキを勝手に食べられた'),'angry')
 assert.equal(best('泣いてる友達に、大丈夫だよって'),'encourage')
 assert.equal(best('感謝祭のクラッカー'),undefined)
 assert.equal(best('テーブルから落ちた'),undefined)
 const r=readRequest('財布をなくして困ってる')
 assert.equal(r.source,'suggestion')
 assert.equal(r.intent.plan,'worry')
})
test('a turn of events keeps both halves',()=>{
 assert.match(plan('優勝したと思いきや全部夢だった'),/^cheer.*-(?:sad|shock)/)
 assert.match(plan('大きく手をふったら、まさかの人ちがいだった'),/^wave-scratch/)
})
test('asking for files or for a lesson does not start a performance',()=>{
 for(const s of ['作ったやつパソコンに保存して','電磁石のしくみを小学生にもわかるように教えて','さっきのデータ、デスクトップに保存しといて'])
  assert.ok(!readRequest(s).intent,s)
})
test('order is checked against meaning, not names',()=>{
 const list=moments({motion:'routine',plan:'dip-jump'})
 assert.deepEqual(follow([{tag:'jump'}],list),[1])
 assert.equal(follow([{tag:'jump'},{tag:'squat'}],list),null)
})
test('every newly joined performance can actually be built',()=>{
 for(const s of ['ノックしてから左手を振って','ジャンプして宙返りして、ヒーロー着地','よけてからバリアを張ってビームを撃つ','5回ジャンプして','大きく手をふったら、まさかの人ちがいだった']){
  const {intent}=readRequest(s)
  assert.ok(intent,s)
  assert.ok(makeMotion(intent).idle,s)
 }
})

test('ordinary verb endings and spellings name the same movement',()=>{
 for(const [text,want] of [['カーテンコールで深々とお辞儀して客席に手をふる','bow-wave'],['レシーブしてからのアタック','receive-spike'],['空をビューンと飛んで、下の人に手をふる','glide-wave'],
  ['ドアをたたいても返事がないので、首をかしげる','knock-tilt'],['シュート外して膝から崩れ落ちる','shot-collapse']])assert.equal(plan(text),want,text)
})
test('kanji and long numbers are read whole, and too many repetitions are offered, not cut short',()=>{
 assert.deepEqual(readRequest('縄跳びを二十回').intent,{motion:'routine',plan:'skip-skip-skip',beats1:'8',beats2:'8',beats3:'4'})
 for(const text of ['縄跳びを三十回','縄跳びを100回']){const r=readRequest(text);assert.equal(r.intent,undefined);assert.match(r.error,/24回まで/);assert.equal(r.choices.length,1)}
 assert.equal(readRequest('ひくいジャンプを3連続で').intent.beats1,'3')
})
test('grammar tells who gained and who suffered',()=>{
 for(const [text,want] of [['知らない人が、落としたさいふを走って届けてくれた','bow'],['姉がケーキを焼いてくれた','pulse'],['引っ越し手伝ってくれてまじで助かった！','bow'],['あんだけ練習したのに補欠やった','sad'],['夕飯の献立が決まらないまま、スーパーで30分たった','tilt'],
  ['新聞ならもう取ってますので、けっこうです','refuse'],['誰も遊んでくれない','sad'],['出番まであと3分、手のふるえ止まらん','worry']])assert.equal(plan(text),want,text)
 assert.equal(readRequest('手を振ってくれませんか').intent.motion,'wave')
})
test('the movement made just before does not change how a new line is read',()=>{
 for(const current of [undefined,{motion:'cheer'},{motion:'routine',plan:'dance'},{motion:'routine',plan:'bow-wave'}])
  assert.deepEqual(readRequest('時間を巻き戻す',current).intent,{motion:'routine',plan:'lag',role1:'retry'})
 assert.deepEqual(readRequest('腕を広げて',{motion:'cheer'}).intent,{motion:'cheer',width:'wide'})
})
test('feet on the ground is a condition, not a movement to leave out',()=>{
 for(const text of ['足を床から離さないで、おどってほしい','とばなくていいから地面に足つけてダンスして'])assert.equal(plan(text),'dance',text)
})
test('what a thing does, what will not be done and what somebody else does are not the part to play',()=>{
 for(const [text,not] of [['紙ひこうきが空に飛んでいくのを窓から見送る',/glide/],['踊る気なんて全然ない',/dance/],['着地でぐらつかずスッと直立する',/stagger/],['僕がジャンプするから応援でみんなクラップお願い',/clap/],['コーチがカンカンに怒ってるので、ひたすら頭を下げる',/stomp/]])assert.doesNotMatch(plan(text)??'',not,text)
 assert.equal(readRequest('この前作ったやつってどこで見れる？').intent,undefined)
})

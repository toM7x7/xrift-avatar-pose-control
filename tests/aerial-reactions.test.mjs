import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {revise} from '../service/consultation.mjs'
import {resolveBeat} from '../service/imagination.mjs'
import {hasAerial} from '../service/air-directives.mjs'
import {routineText,validateRoutine,routineFields,makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from '../scripts/aerial-metrics.mjs'
import {reactionIntent} from '../service/reaction-language.mjs'
import {suggestResponse,rankResponse} from '../service/reaction-candidate.mjs'
import {clapTakes,checkClap} from '../scripts/clap-gallery.mjs'

function expect(text,plan,fields={},current){
 const draft=current?revise(text,current,resolveBeat):readRequest(text)
 assert.equal(draft?.intent?.plan,plan,text)
 validateRoutine(draft.intent)
 for(const [k,v] of Object.entries(fields))assert.equal(draft.intent[k],v,text+' '+k)
 return draft.intent
}

test('kick foot, clap contact location, repetitions and order have independent fields',()=>{
 const kick=expect('左足で高めの空中キック','airkick',{hand1:'left',size1:'strong'})
 assert.ok(routineFields(kick).some(f=>f.key==='hand1'&&f.label==='蹴る足'))
 expect('反対の足で','airkick',{hand1:'right',size1:'strong'},kick)
 expect('最後に拍手を追加','airkick-clap',{hand1:'left',size1:'strong'},kick)
 const combination=expect('左手で挨拶してから右足で飛び蹴り','wave-airkick',{hand1:'left',hand2:'right'})
 const added=expect('オチは自分で三回拍手','wave-airkick-clap',{hand1:'left',hand2:'right',beats3:'3'},combination)
 const tips=expect('最後は指先で','wave-airkick-clap',{hand1:'left',hand2:'right',beats3:'3',meet3:'tips'},added)
 const audience=expect('オチは拍手喝采','wave-airkick-wave-curtain',{hand1:'left',hand2:'right'},tips)
 assert.equal(audience.meet3,undefined)
 assert.equal(audience.beats3,undefined)
 expect('オチは自画自賛','wave-airkick-clap-proud',{hand1:'left',hand2:'right',meet3:'tips'},audience)
})

test('applause by a spectator, the actor and self-praise are distinct',()=>{
 for(const after of ['お客さんから拍手','盛大な拍手','拍手喝采','客席から拍手','拍手された']){
  expect('飛び蹴りしたら'+after,'airkick-wave-curtain')
 }
 expect('空中キックを披露したら友達から拍手','airkick-wave-curtain')
 expect('空中キックのあと友人に3回拍手','airkick-clap',{beats2:'3'})
 expect('左の空中キックのあと観客席に拍手','airkick-clap',{hand1:'left'})
 expect('飛び蹴りしたらお客さんから拍手が返ってこなかった','airkick-turn-sad')
 expect('空中キックを見守りながら僕は拍手','clap')
 expect('後方宙返りしてから自分で拍手','flip-clap',{flip1:'back'})
 expect('前宙のあと指先で拍手','flip-clap',{flip1:'front',meet2:'tips'})
 const story=readRequest('左足で空中キックを決めて自画自賛')
 assert.deepEqual(story.takes.map(t=>t.intent.plan),['airkick-clap-proud','airkick-nod-clap','airkick-scratch-clap'])
 for(const take of story.takes)assert.equal(take.intent.hand1,'left')
})

test('the preview distinguishes a takeoff cue from changing airborne speed',()=>{
 const turn=expect('ゆっくり高く左に二回転ジャンプ','airspin',{size1:'strong',look1:'left',turns1:'2',rate1:'slow'})
 assert.equal(routineText(turn),'空中で左に2回転（高め・踏み切りはゆっくり）')
 const clap=expect('手のひらで二回拍手','clap',{meet1:'palm',beats1:'2'})
 assert.match(routineText(clap),/手のひらで2回/)
})

test('everyday bows keep their depth and pace controls outside routines',()=>{
 assert.deepEqual(readRequest('深々と一礼').intent,{motion:'bow',depth:'low'})
 assert.deepEqual(readRequest('深くお辞儀').intent,{motion:'bow',depth:'low'})
 assert.deepEqual(readRequest('ゆっくり深くお辞儀する').intent,{motion:'bow',depth:'low',pace:'slow'})
 expect('舞台で深々と一礼','curtain',{size1:'strong'})
 expect('タックジャンプしてから深く一礼','tuck-curtain',{size2:'strong'})
})

test('particles and adverbs leave contact count, hand and direction intact',()=>{
 expect('右の手で頭を押さえる仕草','bonk',{hand1:'right'})
 expect('よろっと左にふらつく','stagger',{look1:'left'})
 expect('両手をパチパチたたいて','clap')
 expect('拍手を2回','clap',{beats1:'2'})
 expect('ゆったり手を三度たたく','clap',{beats1:'3',rate1:'slow'})
 expect('指の先を合わせてゆったりと拍手を2回','clap',{beats1:'2',rate1:'slow',meet1:'tips'})
 expect('長い袖がぶつからないようにパチパチ','clap',{meet1:'tips'})
 expect('ジャンプして三回の手拍子、そしてまたジャンプ','jump-clap-jump',{beats1:'1',beats2:'3',beats3:'1'})
 expect('空中で回し蹴り','spinkick')
 for(const t of ['自分では拍手しない','片手だけで拍手','腕をプロペラみたいに回す','左足だけで空中キック','誰かの宙返りを見守る','空中キックの代わりに地団駄']){
  const id=readRequest(t).intent?.plan
  assert.ok(id!=='clap'&&!hasAerial(id),t)
 }
})

test('a separate learned response can act on context beyond literal commands',()=>{
 for(const [text,key,values] of [
  ['着ぐるみで視界が歪んで左右にフラつく','stagger',{}],
  ['ロフトの天板で頭を打ったので左手を添える','bonk',{hand1:'left'}],
  ['独唱が終わりステージの中央で礼をする','curtain',{}],
  ['大正解の相手に拍手で祝福を送って','clap',{}]
 ]){
  assert.equal(reactionIntent(text),undefined)
  const ranked=rankResponse(text)
  assert.deepEqual(ranked.map(r=>r.key).sort(),['bonk','clap','curtain','ground','stagger'])
  assert.ok(ranked.every(r=>Number.isFinite(r.score)))
  assert.equal(suggestResponse(text)?.intent.plan,key)
  expect(text,key,values)
 }
 for(const text of ['指を鳴らす','軽い会釈','相手から拍手をされた','汗を拭くために額に手を当てる','右手を上げてから手を振る','拍手をしてもらう','クラクラしないで','ジャンプ']){
  assert.equal(suggestResponse(text),undefined,text)
 }
 expect('ジャンプ','jump',{beats1:'1'})
})

test('a round of applause can have a recipient or be the cue to answer',()=>{
 expect('ほめてくれた仲間へ手のひらで拍手を返したい','clap',{meet1:'palm'})
 expect('後輩へ控えめに2回拍手してあげる','clap',{size1:'soft',beats1:'2'})
 expect('がんばった後輩に両手で拍手を贈る','clap')
 expect('仲間の飛び蹴りに手拍子を返す','clap')
 expect('拍手されたあと、僕もゆっくりと手を二回たたく','clap',{rate1:'slow',beats1:'2'})
 expect('友人に拍手されたので気取った表情で胸を張る','proud')
 expect('選手から拍手をもらいペコリ','bow')
 expect('相手の拍手を聞きながら手を振ってみる','wave')
 for(const text of ['仲間に拍手してもらう','友人に拍手を送られた','選手に拍手を求める','仲間に片手で拍手を返す','仲間に拍手を返さない']){
  assert.notEqual(readRequest(text).intent?.plan,'clap',text)
 }
})

test('actual clap VRMAs have signed wrist clearance, open between impacts and keep the feet still',async()=>{
 for(const intent of clapTakes){
  const {hits,drift}=checkClap(await readAir(bakeVrma(makeRoutine(intent))),intent)
  assert.equal(hits.length,Number(intent.beats1))
  assert.ok(drift<1e-5)
 }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {parseMotion} from '../src/authoring/motion-intent.mjs'
import {exerciseNames} from '../src/authoring/dynamic-intent.mjs'
import {describe,interpret,encodeDraft,decodeDraft} from '../service/draft.mjs'
import {adjustmentFields,applyChanges} from '../service/controls.mjs'
import {readRequest,prioritize} from '../service/request.mjs'

test('exercise requests keep an explicit direction or object instead of guessing generic swaying',()=>{
 for(const [text,intent] of [
  ['ゆっくり背伸び',{motion:'stretch',pace:'slow'}],
  ['ラジオ体操の伸びの運動をしてください',{motion:'stretch'}],
  ['その場で大きく全身を伸ばしてほしい',{motion:'stretch',intensity:'strong'}],
  ['両腕を振りながら膝を曲げ伸ばし',{motion:'swing'}],
  ['ゆっくり軽くひざの曲げ伸ばしをしながら腕を振る',{motion:'swing',pace:'slow',intensity:'soft'}],
  ['左右に脇腹を伸ばす',{motion:'sidebend'}],
  ['体を左右にゆっくり倒してください',{motion:'sidebend',pace:'slow'}],
  ['軽く体側を伸ばして',{motion:'sidebend',intensity:'soft'}],
  ['大きく前屈',{motion:'fold',intensity:'strong'}],
  ['ゆったり深く上体を前へ曲げて',{motion:'fold',intensity:'strong',pace:'slow'}],
  ['両手で大きな玉を頭の上に持ち上げる',{motion:'hoist'}],
  ['大きいボールを両手でゆっくり頭上に掲げて',{motion:'hoist',pace:'slow'}],
  ['かめははめ',{motion:'push'}],
  ['かめはめ波のポーズ',{motion:'push'}],
  ['速く連弾',{motion:'alternate',pace:'fast'}],
  ['ゆっくり筋斗雲に乗る',{motion:'ride',pace:'slow'}]
 ]){
  assert.deepEqual(parseMotion(text),intent,text)
  assert.deepEqual(readRequest(text),{intent,source:'direct'},text)
 }
})

test('learned exercise paraphrases give editable drafts and preserve independent arm requests',()=>{
 for(const [text,motion] of [
  ['朝起きたときみたいに両手をぐーっと上に伸ばしてみて','stretch'],
  ['体操のときみたいに腕をぶんぶん振って膝も一緒に曲げたり伸ばしたりしてよ','swing'],
  ['上体を左右に倒して側屈して','sidebend'],
  ['立ったまま前屈して','fold'],
  ['運動会のでっかいボールを両手でよいしょって頭の上まで持ち上げて','hoist']
 ]){
  const r=readRequest(text)
  assert.equal(r.intent?.motion,motion,text)
  assert.equal(r.source,'suggestion',text)
  assert.deepEqual(interpret(describe(r.intent)),r.intent)
 }
 assert.ok(readRequest('膝を伸ばしたまま足の先に手が届くくらい前にかがんでみて').error)
 assert.equal(readRequest('右手を上にピンと伸ばして、横揺れはゼロで縦にノってほしい').intent.motion,'compose')
})

test('exercise evaluation distinguishes starting positions, paraphrases and multiple actions',()=>{
 const cases=[
  ['両手を頭上に上げ、腕を真上に伸ばす体操をしてください。','stretch'],
  ['朝起きたときみたいに、両腕を天井に向かってぐーっと伸ばしたいな。','stretch'],
  ['両腕を振る動きに合わせて、膝の曲げ伸ばしを行ってください。','swing'],
  ['腕をぶんぶん振りつつ、ひざを曲げたり伸ばしたりするやつお願い！','swing'],
  ['上半身を横に傾けて脇腹を伸ばす運動をします。','sidebend'],
  ['わきの下から腰のあたりまで伸びるように、体を横にぐいっと倒してみて。','sidebend'],
  ['立った姿勢から上体を前方へ倒す前屈運動をしてください。','fold'],
  ['立ったまま、つま先に手が届くくらい前に体を折り曲げてみてくれる？','fold'],
  ['大きなボールを両腕で抱え上げる動作をお願いします。','hoist'],
  ['運動会の大玉を両腕で下からよいしょって持ち上げる感じにして！','hoist']
 ]
 let matched=0
 for(const [text,expected] of cases){
  const result=readRequest(text)
  if(result.error)continue
  assert.equal(result.intent.motion,expected,text)
  matched++
 }
 assert.ok(matched>=9,'exercise paraphrases matched '+matched+'/'+cases.length)
 for(const text of [
  '今回は腕を上に伸ばす体操はやらないでね。',
  '大きなボールを右足で思いっきり蹴り飛ばして！',
  '子どもの頃は前屈で床に手のひらがついたんだよね。',
  '脇腹を伸ばすために横に体を倒してから、両腕で大きい球を持ち上げて。'
 ])assert.ok(readRequest(text).error,text)
})

test('item suggestions separate alternating hands from both hands and balance from flight',()=>{
 for(const [text,expected] of [
  ['腰の横から両手をぐっと前に押し出してみて',{motion:'push'}],
  ['両手をためて力強く前へ突き出す感じにして',{motion:'push',intensity:'strong'}],
  ['両手を腰に引いてから前へ突き出して',{motion:'push'}],
  ['左右の腕を交互に速く前へ出すようなポーズ',{motion:'alternate',pace:'fast'}],
  ['左手と右手を交互に前へ押し出す感じでお願い',{motion:'alternate'}],
  ['雲の上でゆっくりバランスを取る姿勢にして',{motion:'ride',pace:'slow'}],
  ['筋斗雲の上で両腕を横に広げてバランスをとってみて',{motion:'ride'}]
 ]){
  const draft=readRequest(text)
  assert.deepEqual(draft.intent,expected,text)
  assert.deepEqual(interpret(describe(draft.intent)),expected)
 }
 for(const text of [
  '雲に乗って空を飛んでほしい','雲に乗る速度を速くして','ピアノで連弾してみて',
  '連弾はしないで','左手だけで連弾','両手を交互に前へ出してから前屈',
  '両手を前へ押し出したあとで大玉を掲げて','かめはめ波のエフェクトを表示'
 ])assert.ok(readRequest(text).error,text)
})

test('only alternating gestures provide a first hand, with a stable default and editable links',()=>{
 const left={motion:'alternate',side:'left'}
 const right={motion:'alternate',side:'right'}
 assert.deepEqual(interpret('右手から連弾'),right)
 assert.equal(adjustmentFields({motion:'alternate'}).find(f=>f.key==='side').defaultValue,'left')
 assert.deepEqual(interpret('反対の手',{motion:'alternate'}),right)
 assert.deepEqual(interpret('反対の手',right),left)
 assert.deepEqual(interpret(decodeDraft(encodeDraft(right))),right)
 assert.throws(()=>applyChanges({motion:'push'},{side:'right'}))
 assert.ok(readRequest('右手から連弾して続けて前屈').error)
 assert.ok(readRequest('寝起きに背伸びしないで').error)
 assert.ok(readRequest('筋斗雲には乗らないようにして').error)
})

test('72 exercise combinations round-trip through controls, links and worker text',()=>{
 let checked=0
 for(const [motion,label] of Object.entries(exerciseNames)){
  const base={motion}
  assert.deepEqual(interpret(label),base)
  const fields=adjustmentFields(base)
  assert.deepEqual(fields.map(f=>f.key),motion==='alternate'?['intensity','pace','side']:['intensity','pace'])
  for(const {value:intensity} of fields[0].options)for(const {value:pace} of fields[1].options){
   const intent=applyChanges(base,{intensity,pace})
   assert.deepEqual(parseMotion(describe(intent)),intent)
   assert.deepEqual(interpret(decodeDraft(encodeDraft(intent))),intent)
   checked++
  }
  assert.throws(()=>applyChanges(base,{arms:'open'}))
  assert.throws(()=>decodeDraft('#v=1&motion='+motion+'&depth=high'))
 }
 assert.equal(checked,72)
 const slow=interpret('ゆっくり側屈')
 assert.deepEqual(interpret('もっと深く',slow),{...slow,intensity:'strong'})
 assert.deepEqual(prioritize(slow,'ゆっくり深く側屈').filter(f=>f.mentioned).map(f=>f.key),['pace','intensity'])
})

test('negative, partial, one-handed or conflicting exercise requests cannot trigger an unrelated motion',()=>{
 for(const text of [
  '左右に脇腹を伸ばさないで','側屈してから前屈','背伸びしながら左右に踊る','左右に揺れながら前屈して',
  'ゆっくり素早く背伸び','大きく浅く前屈','3回腕振り体操','右手で大玉を掲げて','左手でボールを持ち上げて',
  '大玉を持ったままダンス','大玉を掲げないで','かわいい体操はやめて','腕を広げて前屈'
 ]){
  assert.throws(()=>parseMotion(text),text)
  assert.ok(readRequest(text).error,text)
 }
})

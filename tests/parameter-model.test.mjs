import test from 'node:test'
import assert from 'node:assert/strict'
import {predictParameters,suggestParameters} from '../service/parameter-model.mjs'

// Toy logits test the decoder independently from the trained file.
const head=(classes,bias,weights={})=>({classes,bias,weights})
const model={version:1,heads:{
 motion:head(['bounce','crouch','standing','walk','reject'],[0,0,0,0,2],{
  屈伸:[4,0,0,0,0],しゃが:[0,4,0,0,0],立:[0,0,4,0,0],忍び:[0,0,0,4,0]
 }),
 pace:head(['-','fast','slow'],[1,0,0],{'急':[0,3,0],'ゆっく':[0,0,3]}),
 depth:head(['-','low','high'],[1,0,0],{'浅':[0,0,2]}),
 arms:head(['-','open'],[1,0],{'開':[0,2]}),
 lift:head(['-','low','high'],[1,0,0],{'高く':[0,0,2]}),
 breath:head(['-','subtle','full'],[1,0,0],{'小さく':[0,3,0]}),
 rhythm:head(['-','even','accent'],[1,0,0],{'均等':[0,2,0]})
}}

test('binary n-grams follow NFKC, punctuation, code point and tie semantics',()=>{
 const sample={version:1,heads:{
  motion:head(['standing','walk','reject'],[0,0,4],{'a':[1,0,0],'a🙂':[2,0,0],'a🙂b':[2,0,0]}),
  arms:head(['-','open'],[1,1])
 }}
 assert.deepEqual(predictParameters(sample,'ａ　🙂、。ｂ!'),{motion:'standing'})
 assert.deepEqual(predictParameters(sample,'aaaaa'),{motion:'reject'})
 assert.deepEqual(predictParameters(sample,'abc'),{motion:'reject'})
 assert.deepEqual(predictParameters(model,'ゆっくり三回浅く屈伸'),{motion:'bounce',pace:'slow',depth:'high'})
})

test('supported modifiers and explicitly stated counts produce flat motion intents',()=>{
 assert.deepEqual(suggestParameters(model,'腕を開いて浅くゆっくり３回均等に屈伸！'),
  {motion:'bounce',arms:'open',depth:'high',pace:'slow',count:3,rhythm:'even'})
 assert.deepEqual(suggestParameters(model,'二度屈伸'),{motion:'bounce',count:2})
 assert.deepEqual(suggestParameters(model,'しゃがんで浅めに待つ'),{motion:'crouch',depth:'high'})
 assert.deepEqual(suggestParameters(model,'呼吸を小さくして立つ'),{motion:'standing',breath:'subtle'})
 assert.deepEqual(suggestParameters(model,'足を高く忍び足'),{motion:'walk',lift:'high'})
 assert.deepEqual(suggestParameters(model,'急いで屈伸'),{motion:'bounce',pace:'fast'})
 assert.deepEqual(suggestParameters(model,'屈伸'),{motion:'bounce'})
})

test('invalid, conflicting, unsupported or negated requests abstain before generation',()=>{
 for(const text of ['','未対応','屈伸はやめて','立ち待機としゃがみ待機','忍び足のあとにジャンプ',
  '九回屈伸','屈伸を１００回','０．５回屈伸','屈伸を−１回','屈伸を2回と3回','屈伸を2秒で',
  '速くゆっくり屈伸','1回均等に屈伸','足を高くして立つ','呼吸を小さくして屈伸',
  '速く立つ','深く忍び足','２回忍び足','腕を開いて片膝でしゃがんで','立ってから屈伸',
  '目線を上げて立って','忍び足で後退','片手を広げて屈伸','手を合わせてしゃがむ']){
  assert.equal(suggestParameters(model,text),null,text)
 }
 const biased={version:1,heads:{motion:head(['reject','standing','walk'],[0,0,5])}}
 assert.equal(suggestParameters(biased,'普通に歩きながらしゃべる'),null)
 assert.equal(suggestParameters(biased,'宇宙船のポーズ'),null)
 const conflict={version:1,heads:{...model.heads,pace:head(['-','fast','slow'],[0,6,0])}}
 assert.equal(suggestParameters(conflict,'ゆっくり屈伸'),null)
 assert.equal(suggestParameters({version:2},'屈伸'),null)
})

test('a question or a separate setting can qualify one action, but sequences and negative forms abstain',()=>{
 assert.deepEqual(suggestParameters(model,'そこに立ってくれる？'),{motion:'standing'})
 assert.deepEqual(suggestParameters(model,'忍び足。足を高くして！'),{motion:'walk',lift:'high'})
 assert.deepEqual(suggestParameters(model,'まず、屈伸を二回お願い'),{motion:'bounce',count:2})
 for(const text of ['立たずに屈伸','しゃがまず忍び足','屈伸はしないで？','腕を広げずに立つ',
  'しゃがんだあとに屈伸','しゃがむ。そのあと屈伸','立ち姿の後で屈伸','屈伸のあとで立つ',
  '立つ。足を上げて歩く','屈伸をしたら立って','立つ？それともしゃがむ？']){
  assert.equal(suggestParameters(model,text),null,text)
 }
})

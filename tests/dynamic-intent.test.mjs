import test from 'node:test'
import assert from 'node:assert/strict'
import {parseMotion,makeMotion} from '../src/authoring/motion-intent.mjs'
import {describe,interpret,encodeDraft,decodeDraft} from '../service/draft.mjs'
import {adjustmentFields,applyChanges} from '../service/controls.mjs'
import {prioritize,readRequest} from '../service/request.mjs'

test('dynamic Japanese instructions separate direction, amplitude and tempo',()=>{
 for(const [text,intent] of [
  ['踊ってください',{motion:'dance'}],
  ['激しい上下左右に',{motion:'dance',intensity:'strong'}],
  ['激しく上下左右に踊って',{motion:'dance',intensity:'strong'}],
  ['その場で、小さく速くダンスして',{motion:'dance',intensity:'soft',pace:'fast'}],
  ['腕を広げて速く上下に揺れて',{motion:'vertical',arms:'open',pace:'fast'}],
  ['ゆっくり大きく縦揺れ',{motion:'vertical',pace:'slow',intensity:'strong'}],
  ['腕を左右に広げて上下に体を動かして',{motion:'vertical',arms:'open'}],
  ['ゆっくり小さく左右に揺れて',{motion:'lateral',pace:'slow',intensity:'soft'}],
  ['体を左右に激しく揺らしてください。',{motion:'lateral',intensity:'strong'}],
  ['深くゆっくり土下座',{motion:'dogeza',depth:'low',pace:'slow'}],
  ['頭に余裕を持って深くゆっくり土下座',{motion:'dogeza',headroom:'extra',depth:'low',pace:'slow'}],
  ['頭が大きいので、土下座してください',{motion:'dogeza',headroom:'extra'}],
  ['大きい頭で土下座',{motion:'dogeza',headroom:'extra'}],
  ['浅めに素早く土下座して',{motion:'dogeza',depth:'high',pace:'fast'}]
 ]){
  assert.deepEqual(parseMotion(text),intent,text)
  assert.deepEqual(readRequest(text),{intent,source:'direct'},text)
 }
})

test('all 72 dynamic settings survive controls, links and worker text without loss',()=>{
 let checked=0
 for(const motion of ['dance','vertical','lateral','dogeza']){
  const fields=adjustmentFields({motion})
  assert.deepEqual(fields.map(f=>f.key),motion==='dogeza'?['depth','pace','headroom']:['intensity','pace','arms'])
  let cases=[{motion}]
  for(const {key,options} of fields)cases=cases.flatMap(base=>options.map(({value})=>applyChanges(base,{[key]:value})))
  for(const intent of cases){
   const text=decodeDraft(encodeDraft(intent))
   assert.deepEqual(parseMotion(text),intent,text)
   assert.deepEqual(interpret(text),intent,text)
   assert.equal(text,describe(intent))
   checked++
  }
 }
 assert.equal(checked,72)
})

test('follow-up adjustments preserve the other axes and bring mentioned controls forward',()=>{
 const draft=interpret('ゆっくり腕を広げて小さく踊って')
 const change=interpret('もっと激しく',draft)
 assert.deepEqual(change,{motion:'dance',pace:'slow',arms:'open',intensity:'strong'})
 assert.equal(draft.intensity,'soft')
 assert.deepEqual(interpret('振り幅を戻して',change),{motion:'dance',pace:'slow',arms:'open'})
 assert.deepEqual(interpret('もう少し速くして',change),{...change,pace:'fast'})
 assert.deepEqual(interpret('腕を戻して',change),{motion:'dance',pace:'slow',intensity:'strong'})
 const low=interpret('深くゆっくり土下座',change)
 const lifted=interpret('頭の余裕を増やして',low)
 assert.deepEqual(lifted,{...low,headroom:'extra'})
 assert.deepEqual(interpret('頭の余裕を戻して',lifted),low)
 assert.equal(prioritize(lifted,'頭に余裕をもって深く土下座')[0].key,'headroom')
 assert.deepEqual(interpret('もっと浅く',low),{motion:'dogeza',pace:'slow',depth:'high'})
 assert.deepEqual(prioritize(draft,'ゆっくり腕を広げて小さく踊って').map(f=>f.key),['pace','arms','intensity'])
 assert.deepEqual(prioritize(draft,'もっと激しく').filter(f=>f.mentioned).map(f=>f.key),['intensity'])
})

test('no unsupported field or conflicting setting passes directly to the renderer',()=>{
 for(const draft of [
  {motion:'dance',count:2},{motion:'vertical',intensity:'large'},
  {motion:'lateral',pace:'normal'},{motion:'dogeza',arms:'open'},
  {motion:'dogeza',intensity:'strong'},{motion:'dogeza',depth:null},
  {motion:'dance',headroom:'extra'},{motion:'dogeza',headroom:'more'}
 ]){
  assert.throws(()=>makeMotion(draft))
  assert.throws(()=>encodeDraft(draft))
 }
 for(const text of ['小さく激しく踊る','腕を広げて土下座','左右に揺れないで','ゆっくり素早く土下座','踊ってから土下座','3回左右に揺れて']){
  assert.throws(()=>parseMotion(text),text)
 }
 assert.throws(()=>decodeDraft('#v=1&motion=vertical&depth=low'))
 assert.throws(()=>applyChanges({motion:'dogeza'},{intensity:'strong'}))
})

test('composition keeps both arms, signed gaze, exact tempo and zero values across links',()=>{
 const original={motion:'compose',sway:70,dip:25,bpm:110,leftArm:'front',rightArm:'up',turn:1}
 const text='合成 左右70 上下25 テンポ110 左腕前 右腕上 顔左'
 assert.equal(describe(original),text)
 assert.deepEqual(readRequest(text),{intent:original,source:'direct'})
 const revised=interpret('左右０ 上下１００ テンポ１１３ 右腕横 顔右',original)
 assert.deepEqual(revised,{...original,sway:0,dip:100,bpm:113,rightArm:'open',turn:-1})
 assert.deepEqual(parseMotion(decodeDraft(encodeDraft(revised))),revised)
 assert.deepEqual(prioritize(original,'テンポ110 左腕前').slice(0,2).map(row=>row.key),['bpm','leftArm'])
 assert.deepEqual(applyChanges(revised,{rightArm:null,bpm:null}),{motion:'compose',sway:0,dip:100,leftArm:'front',turn:-1})
 assert.deepEqual(interpret('左右に激しく揺れて',original),{motion:'lateral',intensity:'strong'})
})

test('composition fields expose the exact accepted range and reject unsafe or incompatible settings',()=>{
 const base={motion:'compose'},fields=adjustmentFields(base)
 assert.deepEqual(fields.map(f=>f.key),['sway','dip','bpm','leftArm','rightArm','turn','style'])
 for(const {key,label,min,max,step,defaultValue,options} of fields){
  if(!options){
   assert.equal(step,1)
   for(const value of [min-1,max+1,min+.5,Infinity,NaN,String(min)]){
    assert.throws(()=>applyChanges(base,{[key]:value}))
   }
   for(const suffix of [String(max+1),min+'.1',min+' 0','-1','1e2','']){
    assert.throws(()=>parseMotion('合成 '+label+suffix))
   }
  }
  const values=options?options.map(o=>o.value):[min,defaultValue,max]
  for(const value of values){
   const draft=applyChanges(base,{[key]:value})
   assert.deepEqual(draft,{...base,[key]:value})
   assert.deepEqual(parseMotion(decodeDraft(encodeDraft(draft))),draft)
  }
 }
 for(const text of ['合成 左右20 左右50','合成 右腕右','合成 顔上','合成 テンポ74','合成 上下80 その後に踊る']){
  assert.ok(readRequest(text).error,text)
 }
 for(const url of ['#v=1&motion=compose&bpm=0x60','#v=1&motion=compose&sway=01','#v=1&motion=compose&turn=2']){
  assert.throws(()=>decodeDraft(url))
 }
 assert.throws(()=>makeMotion({...base,pace:'fast'}))
 assert.throws(()=>applyChanges({motion:'dance'},{bpm:115}))
})

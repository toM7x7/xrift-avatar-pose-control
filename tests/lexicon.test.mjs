import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {languageBundle,packLexicon} from '../scripts/pack-lexicon.mjs'
import {readDictionary,unpackLexicon} from '../service/lexicon.mjs'
import {packedScorer} from '../service/packed-scorer.mjs'

test('packed Japanese models recover vocabulary, magnitudes and coefficients without rounding',()=>{
 const {packed,dictionary}=languageBundle()
 const terms=readDictionary(dictionary)
 assert.ok(packed.has('imagination.json')&&packed.has('court-model.json')&&packed.has('pulse-model.json'))
 assert.equal(new Set(terms).size,terms.length)
 for(const [name,wire] of packed){
  const base=JSON.parse(readFileSync(new URL('../service/'+name,import.meta.url),'utf8'))
  const model=unpackLexicon(terms,wire)
  assert.ok(Object.getOwnPropertyDescriptor(model,'grams').get,name)
  assert.equal(JSON.stringify(model.grams)===JSON.stringify(base.grams),true,name+' vocabulary')
  assert.equal(Object.hasOwn(wire,'indices'),false,name)
  assert.equal(JSON.stringify(model.detail)===JSON.stringify(base.detail),true,name+' coefficients')
  const scale=Buffer.from(model.scale.buffer).toString('base64')
  assert.equal(scale===base.scale,true,name+' scale')
  // Compare the rest without dumping a multi-megabyte base64 string on failure.
  for(const key of Object.keys(base)){
   if(['grams','scale','detail'].includes(key))continue
   assert.ok(JSON.stringify(model[key])===JSON.stringify(base[key]),name+' '+key)
  }
  if(name==='imagination.json')continue
  const expected=packedScorer(base),actual=packedScorer(model)
  for(const s of ['🌔 に届くほど跳びたかった','やっぱり左手で。ダンク！','シーン…','  ','初めまして！　こ、ここは何処？'])assert.deepEqual(actual(s),expected(s),name)
 }
})

test('different emoji sharing a surrogate prefix, negative deltas and unaligned terms',()=>{
 const grams=['🪂🌏✨','あ','🪂🌏🌛','🪂','a','🪂🌏🌜','？','漢字','🪂🌏']
 const original={vocabSize:1,grams,bias:[0,1],detail:[[-.0000001,.1256791],[.21,-.7]],scale:Buffer.from(new Uint16Array([123,456,0,65535,17,12,999,202,386,1532]).buffer).toString('base64')}
 const {dictionary,packed}=packLexicon(new Map([['fixture',original]]))
 const m=unpackLexicon(readDictionary(JSON.parse(JSON.stringify(dictionary))),packed.get('fixture'))
 assert.deepEqual(m.grams,grams)
 assert.deepEqual(m.detail,original.detail)
 assert.equal(Buffer.from(m.scale.buffer).toString('base64'),original.scale)
})

test('two moment tables have vocabulary size, not n-gram size',()=>{
 const source={order:2,vocabSize:2,grams:['お'],bias:[0],weights:Buffer.alloc(7).toString('base64'),
  scale:Buffer.alloc(14).toString('base64')}
 const run=m=>packLexicon(new Map([['ordered',m]]))
 const {dictionary,packed}=run({...source})
 const m=unpackLexicon(readDictionary(dictionary),packed.get('ordered'))
 assert.equal(m.scale.length,7)
 assert.throws(()=>run({...source,scale:Buffer.alloc(6).toString('base64')}))
 assert.throws(()=>run({...source,weights:Buffer.alloc(5).toString('base64')}))
})

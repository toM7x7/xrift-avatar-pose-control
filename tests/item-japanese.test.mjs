// 2 sets used for development and a separate final set. All are now regression cases.
import test from 'node:test'
import assert from 'node:assert/strict'
import samples from './item-japanese.v1.json' with {type:'json'}
import {readRequest} from '../service/request.mjs'

for(const [group,minimum] of [['development',24],['revision',16],['final',13]]){
 test('Japanese item gestures: '+group,()=>{
  let hits=0,declined=0
  for(const [text,expected] of samples[group]){
   const {intent,error}=readRequest(text)
   if(expected===null){
    assert.ok(error&&!intent,text)
    declined++
   }else if(intent){
    assert.equal(intent.motion,expected,text)
    hits++
   }else assert.ok(error,text)
  }
  assert.ok(hits>=minimum,hits+' correct, '+declined+' unsupported')
 })
}
test('a spoken four-beat order selects the first hand',()=>{
 const r=readRequest('手のひらで正面の空気を右、左、右、左って続けて押してみて')
 assert.deepEqual(r.intent,{motion:'alternate',side:'right'})
})

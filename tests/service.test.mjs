import assert from 'node:assert/strict'
import {test} from 'node:test'
import {decodeDraft,describe,encodeDraft,interpret} from '../service/draft.mjs'
import {parseMotion} from '../src/authoring/motion-intent.mjs'

test('the service preserves all controls through the share link and the worker grammar',()=>{
 for(const motion of ['standing','walk','crouch','bounce']){
  for(const depth of ['','high','low']){
   if(depth&&['standing','walk'].includes(motion))continue
   for(const arms of ['','open']){
    const intent={motion,...(depth&&{depth}),...(arms&&{arms}),...(motion==='bounce'&&{count:3,pace:'slow'})}
    assert.deepEqual(parseMotion(decodeDraft(encodeDraft(intent))),intent)
   }
  }
 }
 assert.deepEqual(interpret('中腰で動かずにいる'),{motion:'crouch'})
 assert.equal(describe(interpret('しゃがんで戻る')),'1回屈伸')
})
test('short follow-ups preserve motion, pace and unaffected settings',()=>{
 const base=interpret('腕を広げてゆっくり2回屈伸')
 const changed=interpret('３回にして',interpret('もう少し浅く',base))
 assert.equal(describe(changed),'腕を広げて浅くゆっくり3回屈伸')
 assert.equal(base.count,2)
 assert.throws(()=>describe(interpret('100回にして',base)))
 assert.throws(()=>describe(interpret('速く',interpret('しゃがみ歩き'))))
})
test('invalid requests and malformed recipes cannot silently drop instructions',()=>{
 for(const value of ['しゃがみはやめて','100回屈伸','忍び足で立つ','屈伸しないで']){
  assert.throws(()=>describe(interpret(value)))
 }
 for(const hash of ['#v=1&motion=bounce&count=0','#v=1&motion=walk&motion=crouch',
  '#v=2&motion=crouch','#v=1&motion=standing&vrm=a','#v=1&motion=walk&pace=slow']){
  assert.throws(()=>decodeDraft(hash))
 }
})

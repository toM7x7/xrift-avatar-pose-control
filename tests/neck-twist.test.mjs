import test from 'node:test'
import assert from 'node:assert/strict'
import {neckTwist} from '../src/authoring/solve.mjs'
import {eulerYXZ} from '../src/authoring/math.mjs'

test('measure neck twist in the body frame through a forward roll',()=>{
 for(const pitch of [0,78,90,95,105,180,269,270,272,335]){
  const chest=eulerYXZ(74,pitch,36)
  for(const twist of [-179,-91,-73,0,13,89,121,179]){
   const head=chest.clone().multiply(eulerYXZ(twist,-24))
   const opposite=head.clone().set(-head.x,-head.y,-head.z,-head.w)
   for(const q of [head,opposite])assert.ok(Math.abs(neckTwist(chest,q)-twist)<1e-7)
  }
 }
})
test('opposite neck axis is unsafe even if the twist is undefined',()=>{
 assert.equal(neckTwist(eulerYXZ(),eulerYXZ(0,180)),180)
})

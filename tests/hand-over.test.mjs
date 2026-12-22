import test from 'node:test'
import assert from 'node:assert/strict'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'

// The ball and string movements place the hands directly. The fall and the save that follow them used to start from
// the ordinary landing arms, which turned an upper arm by more than 100 degrees in one frame.
for(const plan of ['dunk-plop','shot-tilt-plop','comet-shock-plop','spike-balance','shot-balance','drifter-balance','beamup-balance','puppet-balance'])
 test(plan+' hands over the arms without a snap',()=>{
  const {failed,out}=reviewLoop(makeMotion({motion:'routine',plan}))
  assert.equal(failed,false,JSON.stringify(Object.values(out.bodies).flatMap(b=>b.verdicts.filter(v=>v.status==='fail'))))
  for(const b of Object.values(out.bodies))assert.ok(b.maxSpeed.value<1400,`${b.maxSpeed.bone} ${b.maxSpeed.value}`)
 })

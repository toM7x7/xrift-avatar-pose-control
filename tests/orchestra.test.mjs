import test from 'node:test'
import assert from 'node:assert/strict'
import {otherReadings} from '../service/other-readings.mjs'
import {eligible,consultModels,localProvider} from '../service/local-votes.mjs'
import {readRequest} from '../service/request.mjs'
import {perform,blendChannels} from '../src/authoring/perform.mjs'
import {actions} from '../src/authoring/routine.mjs'
import {canAnimate,seeds} from '../src/authoring/sprong.mjs'

const text='なんかムカつく感じの喜び方を作って'
const draft={...readRequest(text),text}
const runVote=answers=>consultModels(draft,{kind:'dual',vote:()=>answers.shift()},()=>{},new AbortController().signal)

test('alternative readings keep the original, skip direct instructions and edits, and offer different actions',()=>{
 const first=structuredClone(draft)
 const pool=otherReadings(text,draft)
 assert.deepEqual(draft,first)
 assert.ok(pool.some(t=>t.intent.plan==='open.proud'))
 assert.ok(pool.length<=2)
 for(const t of pool){
  assert.equal(t.intent.motion,'routine')
  assert.ok(!draft.takes.some(a=>a.intent.plan===t.intent.plan))
 }
 for(const t of ['ジャンプ','右手を振って','手を振らないで','土下座はしないで'])assert.deepEqual(otherReadings(t,readRequest(t)),[])
 assert.deepEqual(otherReadings(text,{...draft,editing:true}),[])
})
test('a local vote cannot be swayed just by a stable answer position',async()=>{
 assert.ok(eligible(draft))
 assert.ok(!eligible({...draft,editing:true}))
 assert.ok(!eligible({...draft,source:'direct'}))
 assert.ok(!eligible({...draft,text:'手をもっとゆっくり'}))
 assert.equal((await runVote([2,2,2,2])).selected,0)
 assert.equal((await runVote([2,0,1,2])).selected,2)
 assert.equal((await runVote([2,0,1,0])).selected,0)
 await assert.rejects(()=>runVote([5]),/不正/)
})

test('never instantiate a downloadable browser model or post from a public page',async()=>{
 let calls=0
 const scope={location:{origin:'https://tom7x7.github.io'},fetch:()=>calls++,
  LanguageModel:{availability:async()=> 'downloadable',create:()=>calls++}}
 assert.equal(await localProvider(scope),undefined)
 assert.equal(calls,0)
 let closed=0
 scope.LanguageModel={availability:async()=>'available',create:async()=>({
  prompt:async()=>'{"choice":1}',destroy(){closed++}
 })}
 const provider=await localProvider(scope)
 assert.equal(provider.kind,'browser')
 assert.equal(await provider.vote('director','a',new AbortController().signal),1)
 assert.equal(closed,1)
 assert.equal(calls,0)
})

test('all bundled tracks are finite; left, right and simultaneous motion use the correct channels',()=>{
 for(const id of Object.keys(actions))for(const seed of seeds){
  const data=blendChannels({row:[id]},seed)
  if(!canAnimate({motion:'routine',plan:id})){assert.equal(data,undefined);continue}
  assert.equal(data.flow.length,60)
  assert.ok(data.flow.every(row=>row.length===11&&row.every(Number.isFinite)))
 }
 const flow=(a,hand)=>blendChannels({row:a,hand},1).flow[26]
 const wave=flow(['wave'],'right')
 const both=flow(['wave','proud','sway'],'both')
 assert.deepEqual(flow(['wave'],'left').slice(5,8),wave.slice(8))
 assert.deepEqual(both.slice(5,8),both.slice(8))
 assert.deepEqual(both.slice(3,5),flow(['proud']).slice(3,5))
 assert.deepEqual(both.slice(0,3),flow(['sway']).slice(0,3))
})

test('the default selects a measured take and preserves manual settings and the original cut',()=>{
 const intent={motion:'routine',plan:'wave-scratch.turn',hand1:'left',look2:'left',size2:'soft'}
 const stages=[]
 const auto=perform(intent,{progress:n=>stages.push(n)})
 assert.ok(stages.length>10&&stages.every((n,i)=>i===0||n>stages[i-1]))
 assert.equal(auto.arrangement.checked,3)
 assert.ok(seeds.includes(auto.arrangement.seed))
 assert.equal(auto.arrangement.joins,1)
 assert.deepEqual(auto.intent,intent)
 assert.equal(auto.bodies.length,3)
 assert.deepEqual(auto.issues,[])
 assert.deepEqual(perform(intent,{seed:auto.arrangement.seed}).clip,auto.clip)
 assert.equal(perform(intent,{seed:0}).clip.idle.routine[1].transitionIn,undefined)
})

test('reported constraints are scenarios, direct body commands and questions keep their scope',()=>{
 assert.ok(readRequest('もう疲れて立っていられない').intent.plan.includes('collapse'))
 assert.equal(readRequest('プレゼントを左手で受け取る').intent.hand1,'left')
 assert.equal(readRequest('手を振るってどう読むの？').intent,undefined)
 assert.equal(readRequest('土下座はしないで').intent,undefined)
 assert.equal(readRequest('じだんだを踏んでほしい').intent.plan,'stomp')
 assert.equal(readRequest('小首をかしげてから両手でバンザイ').intent.plan,'tilt-cheer')
 assert.equal(readRequest('お辞儀ってどんな意味？').intent,undefined)
 assert.equal(readRequest('前に片方の手をすっと伸ばして').intent.plan,'reach')
})

// On-screen edits must change the written motion as well as the title.
// Keep the head tap, launch hand, final pose and landing independent.
import assert from 'node:assert/strict'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {contactScene,checkBump} from './bump-metrics.mjs'
import {readAir} from './aerial-metrics.mjs'

export async function reviewContactUI({page,q,press,click,shot,generate,match,consult,hash,download}){
 const controls=async label=>{
  await q('generation').waitFor({state:'hidden'})
  const box=page.locator('[data-key="impact1"]')
  assert.equal(await box.count(),1)
  await box.scrollIntoViewIfNeeded()
  assert.ok((await box.innerText()).includes(label))
  const sizes=await box.locator('button').evaluateAll(list=>list.map(b=>{
   const r=b.getBoundingClientRect()
   return [r.width,r.height,b.scrollWidth-b.clientWidth,r.right-innerWidth]
  }))
  assert.ok(sizes.every(([w,h,overflow,out])=>w>=32&&h>=32&&overflow<=2&&out<1),JSON.stringify(sizes))
 }
 const choose=async name=>click(page.locator('[data-key="impact1"] button').filter({hasText:name}))
 async function save(){
  const {v,...r}=hash()
  const {frames}=await readAir(await download('save'))
  const steps=makeRoutine(r).idle.routine
  checkBump(contactScene(frames,steps,0))
 }
 await generate('右膝を上げて浮遊中におでこをぶつけて左手で押さえる',{plan:'levitate-shock-bonk',hand1:'right',hand3:'left',impact1:'linked'})
 await controls('ぶつかるタイミング')
 await save()
 await choose('着地後')
 await match({plan:'levitate-shock-bonk',impact1:null,hand1:'right',hand3:'left'})
 await consult('空中で頭をぶつける',{impact1:'linked',hand3:'left'})
 await consult('右手で頭を押さえる',{impact1:'linked',hand3:'right'})
 await press('undo')
 await match({impact1:'linked',hand3:'left'})
 await consult('頭を下げてよける',{plan:'levitate',hand1:'right',hand3:null,impact1:'avoid'})
 await controls('空中の障害物')
 await save()
 await shot('duck')
 await choose('右手で押さえる')
 await match({plan:'levitate',hand1:'right',impact1:'right'})
 await consult('空中の障害物を外して',{plan:'levitate',hand1:'right',impact1:null})
 await generate('空中で二回転して頭を下げて看板をくぐる',{plan:'airspin',turns1:'2',impact1:'avoid'})
 await save()
 assert.equal(await q('takes button').count(),3)
 await q('takes').scrollIntoViewIfNeeded()
 await shot('miss')
 await click(q('takes button').nth(1))
 await match({plan:'airspin-tilt-proud',turns1:'2',impact1:'avoid'})
 await click(q('takes button').nth(2))
 await match({plan:'airspin-shock-sad',turns1:'2',impact1:'avoid'})
 await save()
 await generate('左手を突き上げて二段ジャンプしたら天井を頭でゴツン',{plan:'boost-shock-bonk',impact1:'linked',hand1:'left'})
 await consult('右手で頭を押さえる',{plan:'boost-shock-bonk',hand1:'left',hand3:'right'})
 await consult('オチは拍手喝采',{plan:'boost-wave-curtain',hand1:'left',impact1:null,hand3:null})
}

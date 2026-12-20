import {pulseFocus} from '../src/authoring/pulse-mark.mjs'
import {pulseMeasures,checkPulse} from './pulse-metrics.mjs'
import assert from 'node:assert/strict'
import {pulseExamples} from '../service/stage-examples.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {readAir} from './aerial-metrics.mjs'

// Exercise the request, visible controls, alternatives, edits and the
// actual VRMA saved by the page. Recheck all physical events in each file.
export async function reviewPulseUI({page,q,press,click,shot,generate,match,consult,hash,download,localAvatar,timeout}){
 const choose=async(key,label,text)=>{
  await q('generation').waitFor({state:'hidden'})
  const box=page.locator('[data-key="'+key+'"]')
  assert.equal(await box.count(),1)
  await box.scrollIntoViewIfNeeded()
  assert.ok((await box.innerText()).includes(label))
  assert.deepEqual(await box.locator('button').evaluateAll(list=>list.filter(b=>{
   const {width,height}=b.getBoundingClientRect()
   return width<42||height<42
  }).map(b=>b.textContent)),[],'small touch target '+key)
  const button=box.locator('button').filter({hasText:text})
  const {width,height}=await button.boundingBox()
  assert.ok(width>=32&&height>=32)
  await click(button)
 }
 async function save(){
  await q('generation').waitFor({state:'hidden'})
  await q('save:enabled').waitFor()
  const {v,...intent}=hash()
  const stages=makeRoutine(intent).idle.routine
  assert.equal(await q('hint').textContent(),routineText(intent),'summary must follow the displayed take')
  const split=await page.locator('#options .ball-control').evaluateAll(rows=>rows.flatMap(el=>{
   const label=el.firstChild
   const range=document.createRange()
   range.selectNodeContents(label)
   const lines=new Set([...range.getClientRects()].map(b=>Math.round(b.y)))
   return lines.size>1?[label.textContent]:[]
  }))
  assert.deepEqual(split,[],'wrap the controls before breaking a short label')
  const fields=await page.locator('#options').evaluate(el=>{
   let scene
   return [...el.children].flatMap(row=>{
    if(row.matches('.step-title'))scene=Number(row.dataset.scene)
    return row.dataset.key?[[scene,row.dataset.key]]:[]
   })
  })
  assert.equal(await page.locator('#options .step-title').count(),stages.length)
  for(const [index,key] of fields){
   assert.equal(index,Number(key.match(/\d+$/)[0]),'misplaced control '+key)
  }
  const {frames,traits}=await readAir(await download('save'),{gestures:true,balance:true,music:true})
  assert.deepEqual(hash(),{v,...intent})
  assert.ok(traits.seam<1e-6&&traits.maxStep<1400/60+.001)
  assert.ok(stages.some(s=>s.pulse))
  for(const s of stages)if(s.pulse)checkPulse({traits},s,pulseMeasures(frames,s))
  assert.match(await q('review-tip').textContent(),/ます|です/)
  saves++
 }
 let saves=0
 async function peak(tag){
  await q('generation').waitFor({state:'hidden'})
  await press('peak')
  assert.equal(await q('play').getAttribute('aria-label'),'再生')
  const {v,...intent}=hash(),first=makeRoutine(intent).idle.routine[0]
  if(first.pulse&&await q('peak').textContent()==='見せ場で停止'){
   const actual=Number(await q('current').innerText())
   assert.ok(Math.abs(actual-pulseFocus(first))<.006,tag+' at '+actual)
  }
  await q('options').scrollIntoViewIfNeeded()
  await shot('pulse-'+tag)
 }
 if(!await q('more-samples').evaluate(el=>el.open))await press('more-samples summary')
 await q('sample-filter').selectOption('featured')
 const list=page.locator('#samples button:visible')
 const picks=await list.allTextContents()
 for(const [label,,featured] of pulseExamples)assert.equal(picks.includes(label),!!featured)
 await q('sample-filter').selectOption('pulse')
 assert.deepEqual(await list.allTextContents(),pulseExamples.map(([label])=>label))
 await q('sample-filter').scrollIntoViewIfNeeded()
 await shot('pulse-samples')
 const sample=title=>pulseExamples.find(([label])=>label===title)[1]
 const field=key=>page.locator('#options [data-key="'+key+'"]')
 const angle=async a=>assert.equal(await page.locator('#views button[aria-pressed="true"]').getAttribute('data-angle'),String(a))
 await click(list.filter({hasText:/^早とちり$/}))
 await match({plan:'pulse',role1:'hasty'})
 await angle(35)
 await peak('early')
 await save()
 await choose('hand1','高く上げる手',/^左$/)
 await match({plan:'pulse',role1:'hasty',hand1:'left'})
 await angle(-35)
 await choose('spin1','回転','左1周')
 await match({plan:'pulse',spin1:'left1'})
 await choose('size1','跳ぶ高さ','高く')
 await match({plan:'pulse',hand1:'left',size1:'strong',spin1:'left1'})
 await save()
 await choose('signal1','足の動き','地面につける')
 const stay={plan:'pulse',role1:'hasty',hand1:'left',signal1:'stay',spin1:null,size1:null}
 await match(stay)
 assert.equal(await field('spin1').count(),0)
 assert.doesNotMatch(await field('role1').innerText(),/跳んで/)
 await peak('stay')
 await save()
 await choose('role1','気持ちの流れ','力が抜ける')
 await match({plan:'pulse',role1:'wilt',hand1:null,signal1:null})
 assert.equal(await page.locator('#options .setting').count(),3)
 await save()
 await press('undo')
 await match(stay)
 await consult('跳んで左に一回転',{plan:'pulse',role1:'hasty',signal1:null,hand1:'left',spin1:'left1'})
 await save()
 await consult('もう一度喜ぶ形に',{plan:'pulse',role1:'swing',spin1:'left1'})
 await peak('comeback')
 await save()
 await generate(sample('浮き沈み'),{plan:'pulse',role1:'swing',spin1:null})
 assert.equal(await q('takes button').count(),3)
 for(const i of [1,2,0]){
  await click(q('takes button').nth(i))
  await match({plan:i===2?'pulse-collapse':'pulse',role1:i===1?'dip':'swing'})
  await save()
 }
 await generate(sample('空中でピタッ'),{plan:'lag',role1:'paused'})
 await peak('freeze')
 await save()
 await choose('role1','止まり方','手が先に動く')
 await match({plan:'lag',role1:null})
 await choose('landing1','着地したら','手を振る')
 await match({plan:'lag',landing1:'glitch'})
 await consult('間を長く',{plan:'lag',hold1:'long'})
 await save()
 await peak('thaw')
 await consult('巻き戻して',{plan:'lag',role1:'retry',hold1:'long',landing1:'glitch'})
 await choose('spin1','回転','右1周')
 await match({plan:'lag',role1:'retry',spin1:'right1'})
 await peak('reverse')
 await save()
 await generate(sample('動き出したら'),{plan:'lag-dogeza',role1:'paused'})
 await save()
 await generate('地団駄→負けたと思ったら勝ってた→激しいダンス',{plan:'stomp-pulse-wild',role2:'rescue'})
 await consult('2場面目を跳ばずに',{plan:'stomp-pulse-wild',signal2:'stay',role2:'rescue'})
 await peak('stomp')
 await save()
 await generate(sample('手だけ動く'),{plan:'lag',hand1:'left',role1:null})
 await angle(-35)
 await save()
 if(localAvatar){
  const base=await download('save')
  await q('file').setInputFiles(localAvatar)
  await q('reset:enabled').waitFor({timeout})
  await q('save:enabled').waitFor({timeout})
  await angle(-35)
  if(/female004/i.test(localAvatar)){
   // The humanoid in the photo set needs no correction on this beat.
   assert.ok(await q('body-fit').isHidden())
   assert.ok(await q('fit-badge').isHidden())
   assert.ok(base.equals(await download('save')))
   await peak('avatar')
   await save()
  }else{
   await q('body-fit').waitFor({timeout})
   await q('fit-flip').setChecked(true)
   assert.ok(await q('fit-badge').isVisible())
   await peak('avatar')
   const fitted=await download('save')
   await q('fit-flip').setChecked(false)
   const standard=await download('save')
   assert.ok(base.equals(standard))
   assert.ok(!standard.equals(fitted))
   await save()
   await q('fit-flip').setChecked(true)
   assert.ok(fitted.equals(await download('save')))
  }
  await press('reset')
 }
 await click(page.locator('#views [data-angle="90"]'))
 await angle(90)
 await generate(sample('大逆転'),{plan:'pulse',role1:'rescue'})
 await angle(90)
 await generate('ジャンプ',{plan:'jump'})
 assert.equal(await field('role1').count(),0)
 assert.doesNotMatch(await q('review-tip').textContent(),/拳を空へ|肩の力|気持ちの流れ/)
 return saves
}

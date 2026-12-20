import {strideMeasures,checkStride} from './stride-metrics.mjs'
import assert from 'node:assert/strict'
import {strideExamples} from '../service/stage-examples.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {readAir} from './aerial-metrics.mjs'

// Exercise the request, visible controls, alternatives, edits and the
// actual VRMA saved by the page. Recheck all physical events in each file.
export async function reviewStrideUI({page,q,press,click,shot,generate,match,consult,hash,download,localAvatar,timeout}){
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
  assert.ok(stages.some(s=>s.strides))
  for(const s of stages)if(s.strides)checkStride({traits},s,strideMeasures(frames,s))
  assert.match(await q('review-tip').textContent(),/縄は表示|その場で演じる動き/)
  saves++
 }
 let saves=0
 async function peak(tag){
  await q('generation').waitFor({state:'hidden'})
  await press('peak')
  assert.equal(await q('play').getAttribute('aria-label'),'再生')
  await q('options').scrollIntoViewIfNeeded()
  await shot('stride-'+tag)
 }
 if(!await q('more-samples').evaluate(el=>el.open))await press('more-samples summary')
 await q('sample-filter').selectOption('featured')
 const list=page.locator('#samples button:visible')
 const picks=await list.allTextContents()
 for(const [label,,featured] of strideExamples)assert.equal(picks.includes(label),!!featured)
 await q('sample-filter').selectOption('stride')
 assert.deepEqual(await list.allTextContents(),strideExamples.map(([label])=>label))
 await q('sample-filter').scrollIntoViewIfNeeded()
 await shot('stride-samples')
 await click(list.filter({hasText:/^二重跳び$/}))
 await match({plan:'skip',role1:'double',beats1:'3'})
 assert.equal(await page.locator('[data-key="hand1"]').count(),0)
 await peak('double')
 await save()
 await choose('beats1','跳ぶ回数','5回')
 await match({plan:'skip',role1:'double',beats1:'5'})
 await consult('交差跳びにして',{plan:'skip',role1:'cross',beats1:'5'})
 await choose('hand1','上に重ねる腕',/^左$/)
 await match({plan:'skip',role1:'cross',hand1:'left'})
 await peak('cross')
 await save()
 await choose('landing1','最後','足に引っかかる')
 await match({plan:'skip',landing1:'snag',hand1:'left'})
 await choose('hand1','上に重ねる腕',/^右$/)
 await match({plan:'skip',landing1:'snag',hand1:'right',foot1:'left'})
 await save()
 await press('undo')
 await match({plan:'skip',landing1:'snag',hand1:'left'})
 await choose('foot1','引っかかる足',/^右$/)
 await match({plan:'skip',landing1:'snag',hand1:'left',foot1:'right'})
 await peak('trip')
 await save()
 await consult('失敗なし',{plan:'skip',hand1:'left',foot1:null,landing1:null,role1:'cross'})
 assert.equal(await page.locator('[data-key="foot1"]').count(),0)
 await press('undo')
 await match({plan:'skip',hand1:'left',foot1:'right',landing1:'snag'})
 await save()
 await consult('かけ足跳びで6回にして',{plan:'skip',hand1:'left',foot1:'right',role1:'step',beats1:'6'})
 await consult('左足にひっかかる',{plan:'skip',hand1:'left',foot1:'left',landing1:'snag',role1:'step'})
 await consult('右足に引っかかる',{plan:'skip',hand1:'left',foot1:'right',landing1:'snag',role1:'step'})
 await peak('feet')
 await save()
 const sample=label=>strideExamples.find(row=>row[0]===label)[1]
 await generate(sample('技をつなぐ'),{plan:'skip-skip-bow',beats1:'2',beats2:'2',role2:'double'})
 await consult('2場面目を4回に',{plan:'skip-skip-bow',beats1:'2',beats2:'4',role2:'double'})
 await save()
 await peak('series')
 await generate(sample('道はどこ？'),{plan:'skyrun',landing1:'panic'})
 assert.equal(await q('takes button').count(),3)
 await save()
 await peak('panic')
 for(const i of [1,2,0]){
  await click(q('takes button').nth(i))
  await match({plan:['skyrun','skyrun-turn-scratch','skyrun-collapse'][i],landing1:'panic'})
  if(i)await save()
 }
 await choose('spin1','走りながら回転','左1周')
 await match({plan:'skyrun',landing1:'panic',spin1:'left1'})
 await choose('beats1','空中の歩数','7歩')
 await match({plan:'skyrun',beats1:'7',spin1:'left1'})
 await consult('反対側から踏み出して',{plan:'skyrun',hand1:'left',spin1:'left1',beats1:'7'})
 await save()
 await peak('turn')
 await consult('普通に着地',{plan:'skyrun',landing1:null,spin1:'left1',beats1:'7'})
 await consult('回転なし',{plan:'skyrun',spin1:null,hand1:'left',beats1:'7'})
 await consult('月面みたいに大股で',{plan:'skyrun',role1:'moon',hand1:'left',beats1:'7'})
 await save()
 await peak('moon')
 await generate(sample('回転して決める'),{plan:'skyrun-proud',spin1:'right1'})
 await save()
 await generate(sample('二つの世界'),{plan:'skip-skyrun',role1:'double',spin2:'left1'})
 await consult('1場面目を高く',{plan:'skip-skyrun',role1:'double',size1:'strong',spin2:'left1'})
 await consult('2場面目を6歩に',{plan:'skip-skyrun',size1:'strong',beats2:'6',spin2:'left1'})
 await save()
 await peak('both')
 await generate(sample('手を交差'),{plan:'skip',role1:'cross',hand1:'left',beats1:'4'})
 await save()
 if(localAvatar){
  await q('file').setInputFiles(localAvatar)
  await q('reset:enabled').waitFor({timeout})
  await q('body-fit').waitFor({timeout})
  await q('fit-flip').setChecked(true)
  assert.match(await q('fit-name').textContent(),/腕の軌道/)
  assert.ok(await q('fit-badge').isVisible())
  await peak('avatar')
  const fitted=await download('save')
  await q('fit-flip').setChecked(false)
  assert.ok(!await q('fit-badge').isVisible())
  const standard=await download('save')
  assert.ok(!standard.equals(fitted))
  await save()
  await q('fit-flip').setChecked(true)
  assert.ok(fitted.equals(await download('save')))
  await press('reset')
 }
 await generate('ジャンプ',{plan:'jump'})
 assert.equal(await page.locator('[data-key="spin1"]').count(),0)
 assert.doesNotMatch(await q('review-tip').textContent(),/縄は表示|宙を駆け|大股で弾/)
 return saves
}

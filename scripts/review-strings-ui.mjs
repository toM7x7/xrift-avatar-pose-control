import {stringMeasures,checkStrings,stringSlice} from './strings-metrics.mjs'
import assert from 'node:assert/strict'
import {stringExamples} from '../service/stage-examples.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {readAir} from './aerial-metrics.mjs'

// Exercise the request, visible controls, alternatives, edits and the
// actual VRMA saved by the page. Recheck all physical events in each file.
export async function reviewStringsUI({page,q,press,click,shot,generate,match,consult,hash,download,localAvatar,timeout}){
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
  assert.ok(stages.some(s=>s.strings))
  for(const [i,s] of stages.entries())if(s.strings){
   checkStrings(stringSlice(frames,traits,s,stages[i+1]),s,stringMeasures(frames,s))
  }
  assert.match(await q('review-tip').textContent(),/小道具/)
  saves++
 }
 let saves=0
 async function peak(tag){
  await q('generation').waitFor({state:'hidden'})
  await press('peak')
  assert.equal(await q('play').getAttribute('aria-label'),'再生')
  await q('options').scrollIntoViewIfNeeded()
  await shot('strings-'+tag)
 }
 if(!await q('more-samples').evaluate(el=>el.open))await press('more-samples summary')
 await q('sample-filter').selectOption('featured')
 const list=page.locator('#samples button:visible')
 const picks=await list.allTextContents()
 for(const [label,,featured] of stringExamples)assert.equal(picks.includes(label),!!featured)
 await q('sample-filter').selectOption('strings')
 assert.deepEqual(await list.allTextContents(),stringExamples.map(([label])=>label))
 await q('sample-filter').scrollIntoViewIfNeeded()
 await shot('strings-samples')
 await click(list.filter({hasText:/^はい、チーズ！$/}))
 await match({plan:'shutter'})
 await peak('photo')
 await save()
 await choose('hand1','シャッターを切る手','左手')
 await match({plan:'shutter',hand1:'left'})
 await choose('look1','カメラの構え','低い構え')
 await match({plan:'shutter',look1:'low'})
 await choose('beats1','写真の枚数','3枚')
 await match({plan:'shutter',hand1:'left',look1:'low',beats1:'3'})
 await peak('low')
 await save()
 await consult('反対の手で',{plan:'shutter',hand1:null,look1:'low',beats1:'3'})
 await consult('上を向いて撮る',{plan:'shutter',look1:'up',beats1:'3'})
 await save()
 await press('undo')
 await match({plan:'shutter',look1:'low',beats1:'3'})
 const sample=label=>stringExamples.find(row=>row[0]===label)[1]
 await generate(sample('撮る側がさらわれた'),{plan:'shutter-beamup',look1:'up'})
 assert.equal(await q('takes button').count(),3)
 await peak('choices')
 await save()
 for(const i of [1,2,0]){
  await click(q('takes button').nth(i))
  await match({plan:['shutter-beamup','shutter-beamup-collapse','shutter-beamup-turn-proud'][i],look1:'up'})
  if(i)await save()
 }
 await consult('2場面目を左へ一回転',{plan:'shutter-beamup',look1:'up',spin2:'left1'})
 await consult('1場面目を3枚連写',{plan:'shutter-beamup',look1:'up',beats1:'3',spin2:'left1'})
 await choose('hold2','滞空時間','長く')
 await match({plan:'shutter-beamup',hold2:'long',beats1:'3',spin2:'left1'})
 await peak('two')
 await save()
 await generate(sample('糸を引く人'),{plan:'puller',beats1:'2'})
 await choose('hand1','先に上げる手','左手')
 await match({plan:'puller',hand1:'left',beats1:'2'})
 await save()
 await peak('operator')
 await consult('逆に操られる役に',{plan:'tangle',hand1:'left',beats1:null})
 await save()
 await peak('reverse')
 await consult('糸を切って崩れる',{plan:'tangle-collapse',hand1:'left'})
 await save()
 await peak('fall')
 await generate(sample('人形のステップ'),{plan:'limp'})
 assert.equal(await page.locator('[data-key="spin1"]').count(),0)
 await choose('beats1','くり返し','3回')
 await match({plan:'limp',beats1:'3'})
 await save()
 await consult('糸で宙に吊って',{plan:'puppet',beats1:null})
 await choose('spin1','空中の回転','左1周')
 await match({plan:'puppet',spin1:'left1'})
 await peak('puppet')
 await save()
 await generate(sample('無重力で一休み'),{plan:'drifter',rate1:'slow'})
 await choose('size1','浮かぶ高さ','高く')
 await match({plan:'drifter',rate1:'slow',size1:'strong'})
 await save()
 await peak('drift')
 await generate(sample('空にさらわれる'),{plan:'beamup'})
 await consult('長く浮いて',{plan:'beamup',hold1:'long'})
 await save()
 await peak('beam')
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
 assert.doesNotMatch(await q('review-tip').textContent(),/小道具/)
 return saves
}

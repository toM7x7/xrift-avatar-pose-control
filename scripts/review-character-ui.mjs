// For each kind of interaction, change a control in the browser, export
// the selected take, then check what the resulting animation does.
import assert from 'node:assert/strict'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {characterMoves} from '../src/authoring/character-actions.mjs'
import {readAir} from './aerial-metrics.mjs'
import {characterMeasures,checkCharacter} from './character-metrics.mjs'

export async function reviewCharacterUI({page,q,press,click,shot,generate,match,consult,hash,download}){
 const choose=async(key,label,text)=>{
  await q('generation').waitFor({state:'hidden'})
  const box=page.locator('[data-key="'+key+'"]')
  assert.equal(await box.count(),1)
  await box.scrollIntoViewIfNeeded()
  assert.ok((await box.innerText()).includes(label))
  const button=box.locator('button').filter({hasText:text})
  const {width,height}=await button.boundingBox()
  assert.ok(width>=32&&height>=32)
  await click(button)
 }
 async function save(){
  const {v,...intent}=hash()
  const {frames}=await readAir(await download('save'),{gestures:true})
  const stages=makeRoutine(intent).idle.routine.filter(s=>characterMoves.includes(s.row[0]))
  assert.ok(stages.length)
  for(const step of stages)checkCharacter(step,characterMeasures(frames,step))
 }
 await generate('扉を左手で三回ノックしてから一礼',{plan:'knock-bow',hand1:'left',beats1:'3'})
 await choose('beats1','ノックの回数','1回')
 await match({plan:'knock-bow',hand1:'left',beats1:'1'})
 await consult('ノックを右手で',{plan:'knock-bow',hand1:'right',beats1:'1'})
 await save()
 await press('undo')
 await match({plan:'knock-bow',hand1:'left',beats1:'1'})
 await q('options').scrollIntoViewIfNeeded()
 await shot('knock')
 await generate('首を横に振ってお断り',{plan:'refuse'})
 await choose('look1','最初に向く側','左へ')
 await match({plan:'refuse',look1:'left'})
 await consult('3回にして',{plan:'refuse',look1:'left',beats1:'3'})
 await save()
 await generate('尻もちをついた親友に救いの手を差し伸べる',{plan:'comfort'})
 await choose('hand1','差し伸べる手','左手')
 await match({plan:'comfort',hand1:'left'})
 await save()
 await generate('セーブを忘れて頭を抱える',{plan:'worry'})
 await choose('size1','うずくまる深さ','大きく')
 await match({plan:'worry',size1:'strong'})
 await save()
 await generate('左へ空中二回転してから尻もち',{plan:'airspin-plop',turns1:'2',look1:'left'})
 await choose('hand2','座って上げる手','左手')
 await match({plan:'airspin-plop',hand2:'left',turns1:'2',look1:'left'})
 await save()
 await generate('扉をノック',{plan:'knock'})
 assert.equal(await q('takes button').count(),3)
 await q('takes').scrollIntoViewIfNeeded()
 await shot('listening')
 await click(q('takes button').nth(1))
 await match({plan:'tilt-knock-shock'})
 await save()
 await click(q('takes button').nth(2))
 await match({plan:'proud-knock-bow'})
 await save()
}

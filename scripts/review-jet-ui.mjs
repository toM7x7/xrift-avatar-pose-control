// Exercise the URL, visible controls, and motion decoded from the saved file.
import assert from 'node:assert/strict'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {isJet} from '../src/authoring/jet.mjs'
import {readAir} from './aerial-metrics.mjs'
import {glides,jetMeasures,checkJet} from './jet-metrics.mjs'

export async function reviewJetUI({page,q,press,click,shot,generate,match,consult,hash,download}){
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
  const stages=makeRoutine(intent).idle.routine
  const {frames}=await readAir(await download('save'),{gestures:true,glides:glides(stages)})
  const flights=stages.filter(s=>isJet(s.row[0]))
  assert.ok(flights.length)
  for(const stage of flights)checkJet(stage,jetMeasures(frames,stage))
 }
 const glide={plan:'glide'}
 await generate('左の拳を伸ばして右にロールしながら水平飛行',{...glide,hand1:'left',spin1:'right1'})
 await choose('spin1','飛行中のロール','左1周')
 await match({...glide,hand1:'left',spin1:'left1'})
 await consult('反対の拳で',{...glide,hand1:'right',spin1:'left1'})
 await save()
 await consult('逆回りに',{...glide,hand1:'right',spin1:'right1'})
 await consult('ロールを外す',{...glide,hand1:'right',spin1:null})
 await save()
 await press('undo')
 await match({...glide,hand1:'right',spin1:'right1'})
 await q('generation').waitFor({state:'hidden'})
 await press('peak')
 await q('options').scrollIntoViewIfNeeded()
 await shot('roll')
 await choose('hand1','突き出す拳','左手')
 await match({...glide,hand1:'left',spin1:'right1'})
 await save()
 const swim={plan:'airswim'}
 await generate('宇宙で二回泳いでも進まない',{...swim,beats1:'2',recoil1:'shrug'})
 await q('generation').waitFor({state:'hidden'})
 await press('peak')
 await q('options').scrollIntoViewIfNeeded()
 await shot('swim')
 await choose('beats1','かく回数','3回')
 await match({...swim,beats1:'3',recoil1:'shrug'})
 await consult('そのまま降りる',{...swim,beats1:'3',recoil1:null})
 await save()
 await choose('recoil1','泳いだあと','肩をすくめる')
 await match({...swim,beats1:'3',recoil1:'shrug'})
 await consult('1回泳ぐ',{...swim,beats1:'1',recoil1:'shrug'})
 await save()
 const dash={plan:'airdash'}
 await generate('左へ空中ダッシュ',{...dash,look1:'left'})
 await choose('look1','飛び出す方向','右へ')
 await match({...dash,look1:'right'})
 await consult('反対側へ',{...dash,look1:'left'})
 await save()
 await generate('空中ダッシュしてから尻もち',{plan:'airdash-plop'})
 assert.equal(await q('takes button').count(),3)
 await q('generation').waitFor({state:'hidden'})
 await press('peak')
 await q('takes').scrollIntoViewIfNeeded()
 await shot('airdash')
 for(const [i,plan] of ['airdash-shock-plop','airdash-tilt-plop'].entries()){
  await click(q('takes button').nth(i+1))
  await match({plan})
  await save()
 }
 await generate('拍手してから水平飛行、最後にお辞儀',{plan:'clap-glide-bow'})
 await consult('2場面目の左へロール',{plan:'clap-glide-bow',spin2:'left1'})
 await save()
}

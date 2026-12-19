import {checkLandingClap} from './landing-metrics.mjs'
// Exercise the URL, visible controls, and motion decoded from the saved file.
import assert from 'node:assert/strict'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {onStage} from '../src/authoring/sky-basis.mjs'
import {readAir} from './aerial-metrics.mjs'
import {checkSky,skyMeasures} from './sky-metrics.mjs'

export async function reviewSkyUI({page,q,press,click,shot,generate,match,consult,hash,download}){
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
  const {frames}=await readAir(await download('save'),{gestures:true})
  const events=stages.filter(s=>onStage(s.row[0]))
  assert.ok(events.length)
  for(const e of events)checkSky(e,skyMeasures(frames,e))
 }
 const peak=async tag=>{
  await q('generation').waitFor({state:'hidden'})
  await press('peak')
  await q('options').scrollIntoViewIfNeeded()
  await shot(tag)
 }
 const clap={plan:'skybeat'}
 await generate('跳びながら胸の前で2回拍手',{...clap,meet1:'chest',beats1:'2'})
 await choose('beats1','拍手の回数','3回')
 await match({...clap,meet1:'chest',beats1:'3'})
 await peak('jump-clap')
 await save()
 await consult('頭の上で',{...clap,meet1:'above',beats1:'3'})
 await save()
 await press('undo')
 await match({...clap,meet1:'chest',beats1:'3'})
 const hover={plan:'floatbeat',hand1:'left',spin1:'right1',meet1:'above'}
 await generate('左膝を上げて右に回りながら宙に浮いて頭上で拍手',hover)
 await peak('hover-clap')
 await choose('meet1','手を合わせる高さ','胸の前')
 await match({...hover,meet1:'chest'})
 await consult('回転を外す',{...hover,meet1:'chest',spin1:null})
 await save()
 await consult('左に一周',{...hover,meet1:'chest',spin1:'left1'})
 await consult('3回に',{...hover,meet1:'chest',spin1:'left1',beats1:'3'})
 await save()
 const kick={plan:'spinkick',hand1:'right',look1:'left'}
 await generate('左に回転しつつ右足で飛び蹴り',kick)
 await peak('turn-kick')
 await choose('hand1','蹴る足','左足')
 await match({...kick,hand1:'left'})
 await consult('逆回りに',{...kick,hand1:'left',look1:'right'})
 await save()
 await generate('空中回し蹴りからの尻もち',{plan:'spinkick-plop'})
 assert.equal(await q('takes button').count(),3)
 for(const [i,plan] of ['spinkick-shock-plop','spinkick-tilt-plop'].entries()){
  await click(q('takes button').nth(i+1))
  await match({plan})
  await save()
 }
 await generate('宇宙で浮いて拍手したのに音が出ない',{plan:'floatbeat-tilt-worry'})
 assert.equal(await q('takes button').count(),3)
 await q('generation').waitFor({state:'hidden'})
 await q('takes').scrollIntoViewIfNeeded()
 await shot('silent')
 await save()
 await generate('一礼→ジャンプ拍手→空中回し蹴り',{plan:'bow-skybeat-spinkick'})
 await consult('2場面目を胸の前で',{plan:'bow-skybeat-spinkick',meet2:'chest'})
 await consult('回し蹴りを左足で',{plan:'bow-skybeat-spinkick',meet2:'chest',hand3:'left'})
 await save()

 await generate('飛び上がって着地した瞬間に手拍子',{plan:'jump-clap',sync2:'touch'})
 await peak('touch')
 const landingOptions=page.locator('[data-key="landing1"] button')
 assert.equal(await landingOptions.count(),3)
 await choose('beats1','回数','2回')
 await match({beats1:'2',sync2:'touch'})
 assert.equal(await landingOptions.count(),5)
 await choose('beats1','回数','1回')
 await match({beats1:'1',sync2:'touch'})
 assert.equal(await landingOptions.count(),3)
 const sync=page.locator('[data-key="sync2"]')
 await sync.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
 await shot('touch-setting')
 async function landing(){
  const {v,...r}=hash()
  const data=await readAir(await download('save'))
  checkLandingClap(data,...makeRoutine(r).idle.routine.slice(-2))
 }
 await landing()
 await choose('sync2','拍手のタイミング','間を取る')
 await match({plan:'jump-clap',sync2:null})
 const {frames,traits}=await readAir(await download('save'))
 const last=traits.intervals.at(-1)[1]
 const next=frames.findIndex(f=>f.xyz[2].distanceTo(f.xyz[3])<.14)
 assert.ok(next>last+30)
 await consult('着地と一緒に拍手',{plan:'jump-clap',sync2:'touch'})
 await consult('拍手を3回に',{plan:'jump-clap',sync2:'touch',beats2:'3'})
 await consult('最初に会釈を追加',{plan:'bow-jump-clap',sync3:'touch',beats3:'3'})
 await landing()
 await choose('meet3','手の合わせ方','指先')
 await match({plan:'bow-jump-clap',sync3:'touch',meet3:'tips'})
 await landing()
 await press('undo')
 await match({plan:'bow-jump-clap',sync3:'touch',meet3:null})
 await generate('空を飛んでる選手を拍手でたたえる',{plan:'clap'})
 await generate('敵の空中旋風脚をガードして',{plan:'brace'})
 await choose('hand1','高く構える手','左手')
 await match({plan:'brace',hand1:'left'})
 await generate('スピンキックを避けてから拍手で挑発',{plan:'dodge-clap'})
 await choose('look1','よける方向','左へ')
 await match({plan:'dodge-clap',look1:'left'})
 await peak('evade')
}

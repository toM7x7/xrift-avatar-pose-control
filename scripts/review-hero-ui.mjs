import assert from 'node:assert/strict'
import {stageExamples} from '../service/stage-examples.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {readAir} from './aerial-metrics.mjs'
import {waltzMeasures,checkWaltz} from './waltz-metrics.mjs'
import {heroMeasures,checkHero} from './hero-metrics.mjs'

// Exercise the request, visible controls, alternatives, edits and the
// actual VRMA saved by the page. Recheck all physical events in each file.
export async function reviewHeroUI({page,q,press,click,shot,generate,match,consult,hash,download}){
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
  await q('generation').waitFor({state:'hidden'})
  await q('save:enabled').waitFor()
  const {v,...intent}=hash()
  const stages=makeRoutine(intent).idle.routine
  assert.equal(await q('hint').textContent(),routineText(intent),'summary must follow the displayed take')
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
  const {frames}=await readAir(await download('save'),{gestures:true})
  assert.deepEqual(hash(),{v,...intent})
  const events=stages.filter(s=>s.hero)
  const dancers=stages.filter(s=>s.waltz)
  assert.ok(events.length||dancers.length)
  if(dancers.length)assert.match(await q('review-tip').textContent(),/1人分.*同時/)
  for(const e of dancers)checkWaltz(e,waltzMeasures(frames,e))
  for(const e of events)checkHero(e,heroMeasures(frames,e))
 }
 const peak=async tag=>{
  await q('generation').waitFor({state:'hidden'})
  await press('peak')
  await q('options').scrollIntoViewIfNeeded()
  await shot(tag)
 }
 if(!await q('more-samples').evaluate(el=>el.open))await press('more-samples summary')
 await q('sample-filter').selectOption('featured')
 const list=page.locator('#samples button:visible')
 const picks=await list.allTextContents()
 for(const [name,,pick] of stageExamples)assert.equal(picks.includes(name),Boolean(pick))
 await q('sample-filter').selectOption('stage')
 assert.deepEqual(await list.allTextContents(),stageExamples.map(([label])=>label))
 await q('sample-filter').scrollIntoViewIfNeeded()
 await shot('stage-samples')
 await click(list.filter({hasText:'一曲いかが'}))
 await match({plan:'kneel-dance',role2:'lead'})
 assert.equal(await page.locator('#samples [data-group="stage"][aria-pressed=true]').textContent(),'一曲いかが')
 await save()
 const start={plan:'hero',hand1:'left',spin1:'right1'}
 await generate('右に一周して左ひざでヒーロー着地',start)
 await peak('land')
 await save()
 await choose('size1','ジャンプの高さ','高く')
 await choose('role1','着地したら','痛くて手を振る')
 const joke={...start,size1:'strong',role1:'sting'}
 await match(joke)
 await peak('sting')
 await save()
 await consult('反対の手で',{...joke,hand1:null})
 await consult('掌からビーム',{...joke,hand1:null,role1:'burst'})
 await consult('回転を外す',{...joke,hand1:null,role1:'burst',spin1:null})
 await save()
 await press('undo')
 const pulse={...joke,hand1:null,role1:'burst'}
 await match(pulse)
 await choose('spin1','空中で回転','左1周')
 await choose('hand1','床につく手','左手')
 await choose('rate1','踏み切りと着地','ゆっくり')
 await match({...pulse,spin1:'left1',hand1:'left',rate1:'slow'})
 await peak('pulse')
 await save()

 const offer={plan:'kneel',hand1:'left'}
 await generate('ひざまずき左手を差し伸べます',offer)
 await peak('offer')
 assert.equal(await page.locator('[data-key="spin1"]').count(),0)
 await choose('hold1','ひざまずく長さ','長く')
 await choose('role1','片膝をついて','胸に拳を寄せて礼')
 await match({...offer,hold1:'long',role1:'vow'})
 await peak('vow')
 await save()
 await consult('手を差し出して',{...offer,hold1:'long',role1:null})
 await consult('短めに',{...offer,hold1:'short',role1:null})
 await choose('hand1','使う手','右手')
 await match({plan:'kneel',hold1:'short',hand1:'right',role1:null})
 await save()

 await generate('ヒーロー着地したら思いのほか床が硬かった',{plan:'hero',role1:'sting'})
 assert.equal(await q('takes button').count(),3)
 for(const [i,plan] of ['proud-hero-scratch','dip-hero-sad'].entries()){
  await click(q('takes button').nth(i+1))
  await match({plan,role2:'sting'})
  await save()
 }
 await generate('手を振ってから片膝をついて忠誠を誓う',{plan:'wave-kneel',role2:'vow'})
 await q('options .step-title[data-scene="2"]').scrollIntoViewIfNeeded()
 await shot('order')
 await consult('2場面目を左手で長く',{plan:'wave-kneel',role2:'vow',hand2:'left',hold2:'long'})
 await save()
 await generate('片膝の着地でビームを放って最後にお辞儀',{plan:'hero-bow',role1:'burst'})
 await consult('着地だけ左に回転',{plan:'hero-bow',role1:'burst',spin1:'left1'})
 await save()
 await generate('プロポーズが成功して両手を上げて喜ぶ',{plan:'kneel-cheer'})
 await save()

 const ballroom={plan:'dance',role1:'lead'}
 await generate('ワルツ',ballroom)
 await save()
 assert.equal(await q('takes button').count(),3)
 await choose('role1','踊り方','後退から')
 await match({...ballroom,role1:'follow'})
 await choose('size1','歩幅','小さく')
 await choose('beats1','6歩の繰り返し','2回')
 await match({...ballroom,role1:'follow',size1:'soft',beats1:'2'})
 await peak('ballroom')
 await save()
 await consult('前進から',{...ballroom,size1:'soft',beats1:'2'})
 await consult('歩幅を広げて',{...ballroom,size1:'strong',beats1:'2'})
 await consult('18歩に',{...ballroom,size1:'strong',beats1:'3'})
 await save()
 await press('undo')
 await match({...ballroom,size1:'strong',beats1:'2'})
 await choose('role1','踊り方','リズムダンス')
 await match({plan:'dance',role1:null,size1:'strong',beats1:'2'})
 assert.doesNotMatch(await q('review-tip').textContent(),/1人分/)
 await choose('role1','踊り方','前進から')
 await save()

 const combo={plan:'kneel-dance',role2:'lead'}
 await generate('片膝でお誘い→ワルツ',combo)
 await q('options .step-title[data-scene="2"]').scrollIntoViewIfNeeded()
 await shot('duet')
 await save()
 await consult('ワルツを後退から',{...combo,role2:'follow'})
 await consult('2場面目を12歩に',{...combo,role2:'follow',beats2:'2'})
 await consult('片膝は左手で',{...combo,role2:'follow',beats2:'2',hand1:'left'})
 await save()
}

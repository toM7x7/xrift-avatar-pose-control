// NUANCE_ONLY=1 node scripts/review-aerial-ui.mjs [public-base-url]
// The live path uses the bundled robot, no local avatar and no private prompt.
import assert from 'node:assert/strict'
import {nuanceExamples} from '../service/stage-examples.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from './aerial-metrics.mjs'
import {readRequest} from '../service/request.mjs'
export async function reviewNuanceUI({page,q,press,click,shot,generate,match,consult,hash,download,timeout}){
 let saved=0
 const spec=()=>{const {v,...intent}=hash();return intent}
 const ready=()=>q('generation').waitFor({state:'hidden',timeout})
 const active=j=>page.locator('#beat-buttons button[data-index="'+j+'"]')
 const check=async j=>{
  await ready()
  const panel=page.locator('#options .setting.nuance-control[data-key="role'+j+'"]')
  assert.ok(await panel.isVisible())
  const contrast=await panel.locator('[aria-pressed=true]').evaluate(el=>{
   const l=rgb=>{
    const values=rgb.match(/[0-9]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4)
    return .2126*values[0]+.7152*values[1]+.0722*values[2]
   }
   const c=getComputedStyle(el)
   const [a,b]=[l(c.color),l(c.backgroundColor)].sort((x,y)=>x-y)
   return (b+.05)/(a+.05)
  })
  assert(contrast>=4.5,'selected reaction text has low contrast: '+contrast)
  assert.equal(await panel.locator('button').count(),8)
  assert.deepEqual(await page.locator('#beat-buttons button:visible,#options .nuance-control button:visible').evaluateAll(nodes=>
   nodes.filter(n=>{const b=n.getBoundingClientRect()
    return b.width<42||b.height<42||n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1
   }).map(n=>n.textContent)),[],'clipped controls or small touch target')
 }
 const choose=async (k,label)=>{
  const button=page.locator('#options [data-key="'+k+'"]').getByRole('button',{name:label,exact:true})
  await button.scrollIntoViewIfNeeded()
  await click(button)
 }
 const snapshot=async (tag,id)=>{
  await q(id).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  await shot('nuance-'+tag)
 }
 async function save(){
  const r=spec()
  // An alternative can be a Sprong gesture. Compare the same arrangement
   // that a reload of this link would use, including its stored seed.
   const seed=await page.evaluate(()=>history.state?.seed??0)
   const {clip}=perform(r,{seed})
  const bytes=await download('save')
  const {frames}=await readAir(bytes)
  assert(Math.abs(frames.length-60*clip.idle.duration)<=2)
  // The web UI and offline exporter agree for every stored channel.
  const expected=Buffer.from(bakeVrma(clip)),end=expected.readUInt32LE(12)+20
  assert.equal(expected.length,bytes.length)
  assert.deepEqual(JSON.parse(bytes.toString('utf8',20,end)),JSON.parse(expected.toString('utf8',20,end)))
  let delta=0
  for(let j=end+8;j<bytes.length;j+=4)delta=Math.max(delta,Math.abs(bytes.readFloatLE(j)-expected.readFloatLE(j)))
  assert(delta<1e-6,'export delta '+delta)
  saved++
  return bytes
 }
 await generate('背後で風船が割れた',{plan:'nuance',role1:'recoil'})
 await check(1)
 assert.ok(await q('beat-strip').isHidden())
 assert.match(await q('review-tip').innerText(),/後ろ/)
 await snapshot('reaction','options')
 const original=await save()
 await choose('signal1','その場で')
 await match({plan:'nuance',role1:'recoil',signal1:'stay'})
 assert.doesNotMatch(await q('review-tip').innerText(),/後ろ/)
 await consult('左側で',{hand1:'left',signal1:'stay'})
 await check(1)
 await choose('role1','ほっと息をつく')
 await match({role1:'relief',hand1:'left',signal1:'stay'})
 assert.match(await q('options').innerText(),/胸元に/)
 assert(!(await save()).equals(original))
 await press('undo')
 await match({role1:'recoil',hand1:'left',signal1:'stay'})
 await generate('そっと覗いてからびっくり',{plan:'nuance-nuance',role1:'peek',size1:'soft',role2:'recoil'})
 await check(1)
 assert.equal(await page.locator('#options .setting:visible').count(),6)
 await click(active(2))
 await check(2)
 assert.equal(await active(2).getAttribute('aria-pressed'),'true')
 assert.equal(await q('play').getAttribute('aria-label'),'再生')
 const first=spec()
 await snapshot('two','beat-strip')
 await consult('余韻を長く',{...first,hold2:'long'})
 assert.deepEqual(spec(),{...first,hold2:'long'})
 await consult('最初は左側で',{hand1:'left',hold2:'long'})
 assert.equal(await active(1).getAttribute('aria-pressed'),'true')
 await click(active(0))
 assert.equal(await page.locator('#options .setting:visible').count(),12)
 await press('play')
 assert.equal(await q('play').getAttribute('aria-label'),'一時停止')
 await press('play')
 assert.equal(await q('play').getAttribute('aria-label'),'再生')
 await save()
 assert.equal((await download('photo')).toString('hex',0,8),'89504e470d0a1a0a')
 await q('more-samples').locator('summary').first().click()
 await q('sample-filter').selectOption('nuance')
 const samples=page.locator('#samples [data-group="nuance"]:visible')
 assert.equal(await samples.count(),nuanceExamples.length)
 await snapshot('examples','sample-filter')
 const next=nuanceExamples.find(([key])=>key==='立ち直る')[1]
 await click(samples.filter({hasText:'立ち直る'}))
 await match({plan:'nuance-nuance',role1:'loss',role2:'resolve'})
 assert.equal(await q('prompt').inputValue(),next)
 await save()
 await generate('あれは何だろう',{plan:'nuance',role1:'peek'})
 await ready()
 assert(await q('takes').locator('button').count()>1)
 const alt=readRequest('あれは何だろう').takes[1].intent
 await click(q('takes').locator('button').nth(1))
 await match(alt)
 await save()
 await generate('フレンドに気づいて駆け寄ってハイタッチ',{plan:'jog-highfive',beats1:'4'})
 await ready()
 assert.match(await q('review-tip').innerText(),/その場/)
 assert.equal(await page.locator('#options .setting:visible').count(),4)
 await consult('6歩にして',{beats1:'6'})
 await click(active(2))
 assert.equal(await active(2).getAttribute('aria-pressed'),'true')
 assert.match(await q('review-tip').innerText(),/手の高さ/)
 await consult('左手で',{beats1:'6',hand2:'left'})
 await choose('size2','肩の高さ')
 await match({beats1:'6',hand2:'left',size2:'soft'})
 await snapshot('meet','beat-strip')
 await save()
 await generate('瞬間移動のポーズ',{plan:'warp'})
 assert.match(await q('review-tip').innerText(),/場所の移動/)
 await consult('長めに',{hold1:'long'})
 await save()
 const chooseSketch=async (text,label,want)=>{
  await q('prompt').fill(text)
  await q('generate:enabled').waitFor()
  await press('generate')
  const b=q('alternatives').getByRole('button',{name:label})
  await b.waitFor({timeout})
  assert(await b.evaluate(x=>x.scrollWidth<=x.clientWidth+1&&x.getBoundingClientRect().width<=innerWidth&&x.getBoundingClientRect().height>=42))
  await click(b)
  await match(want)
  await save()
 }
 await chooseSketch('もふころりん',/6拍/,{plan:'clap-clap',beats1:'3',beats2:'3'})
 await chooseSketch('空中で左に三回転',/着地/,{plan:'airspin-airspin',turns1:'2',look1:'left',turns2:'1',look2:'left'})
 await generate('ずっと練習したのに、最後で失敗してしまった',{plan:'sad'})
 await ready()
 await click(q('other-readings').locator('summary'))
 await click(q('readings').getByRole('button',{name:/気持ちで演じる/}))
 await match({plan:'nuance',role1:'loss'})
 await check(1)
 await save()
 await generate('おはよう',{motion:'R09'})
 assert.ok(await q('beat-strip').isHidden())
 assert.ok(await page.locator('#options .setting.nuance-control').count()===0)
 await generate('ジャンプ',{plan:'jump'})
 await generate('波動拳',{plan:'release'})
 await generate('親友が元気？って手を振りながら来た',{plan:'approach'})
 await generate('おはようっていったと思ったら知らない人だった',{motion:'A51'})
 return saved
}

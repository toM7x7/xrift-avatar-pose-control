import {reviewNuanceUI} from './review-nuance-ui.mjs'
import {reviewPulseUI} from './review-pulse-ui.mjs'
import {reviewStrideUI} from './review-stride-ui.mjs'
import {reviewStringsUI} from './review-strings-ui.mjs'
import {reviewCourtUI} from './review-court-ui.mjs'
import {reviewInvertUI} from './review-invert-ui.mjs'
import {reviewBalanceUI} from './review-balance-ui.mjs'
import {reviewMusicUI} from './review-music-ui.mjs'
// Build the web app first. A private test avatar is allowed only against
// the loopback preview. Live tests use the supplied robot and self-written text.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {airExamples,endingExamples} from '../service/air-examples.mjs'
import {characterExamples} from '../service/character-examples.mjs'
import {reviewHeroUI} from './review-hero-ui.mjs'
import {reviewSkyUI} from './review-sky-ui.mjs'
import {reviewJetUI} from './review-jet-ui.mjs'
import {reviewCharacterUI} from './review-character-ui.mjs'
import {reviewContactUI} from './review-contact-ui.mjs'
import {reviewMimeUI} from './review-mime-ui.mjs'
import {preview} from 'vite'
import {checkClap} from './clap-gallery.mjs'
import {readAir,checkAir,checkSignal} from './aerial-metrics.mjs'
import {readRequest} from '../service/request.mjs'
import {routineFields,makeRoutine} from '../src/authoring/routine.mjs'

const server=process.argv[2]?null:await preview({configFile:false,build:{outDir:'artifacts/motion-note'},preview:{host:'127.0.0.1',port:0}})
const url=process.argv[2]??server.resolvedUrls.local[0]
const origin=new URL(url).origin
const dir='artifacts/air/ui-'+(server?'local':'live')
mkdirSync(dir,{recursive:true})
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--ignore-gpu-blocklist','--enable-gpu']})
 for(const width of (process.env.AIR_WIDTHS?.split(',').map(Number)??[390,1360])){
  const mobile=width<800
  const page=await browser.newPage({viewport:{width,height:840},isMobile:mobile,hasTouch:mobile,acceptDownloads:true,serviceWorkers:'block'})
  const context=page.context()
  const errors=[],screens=[],requests=[],reads=[],timeout=90000
  page.setDefaultTimeout(35000)
  const q=id=>page.locator('#'+id)
  const click=b=>mobile?b.tap():b.click()
  const press=id=>click(q(id))
  const shot=async tag=>{
   await page.screenshot({path:dir+'/'+width+'-'+tag+'.png',animations:'disabled'})
   screens.push(tag)
  }
  const hash=()=>Object.fromEntries(new URLSearchParams(new URL(page.url()).hash.slice(1)))
  const match=async want=>{
   await page.waitForFunction(values=>{
    const now=new URLSearchParams(location.hash.slice(1))
    return Object.entries(values).every(([k,v])=>now.get(k)===v)&&!document.getElementById('save').disabled
   },want,{timeout}).catch(async e=>{
    console.error({want,current:hash(),feedback:await q('feedback').textContent(),errors})
    throw e
   })
   // A new hash is not required for clearing one control. Wait for the
   // busy state to finish before touching a following lookup.
   await q('save:enabled').waitFor({timeout})
   assert.ok(!await q('feedback').isVisible(),await q('feedback').textContent())
   assert.deepEqual(errors,[])
   const {v,...intent}=hash()
   assert.equal(v,'1')
   if(intent.motion==='routine'){
    const keys=await page.locator('#options .setting').evaluateAll(list=>list.map(n=>n.dataset.key))
    assert.deepEqual(keys.sort(),routineFields(intent).map(f=>f.key).sort())
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow')
   const overflow=await page.locator('#options button:visible,#consult button:visible,#takes button:visible,#starter button:visible,#views button:visible').evaluateAll(
    buttons=>buttons.filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent))
   assert.deepEqual(overflow,[])
   reads.push(intent.plan??intent.motion)
  }
  const generate=async(text,want)=>{
   await q('prompt').fill(text)
   await q('generate:enabled').waitFor()
   await press('generate')
   await match(want)
  }
  const consult=async(text,want)=>{
   await q('follow').fill(text)
   await press('consult button[type=submit]')
   await match(want)
  }
  const download=async id=>{
   const [file]=await Promise.all([page.waitForEvent('download',{timeout}),press(id)])
   const path=dir+'/'+width+'-'+file.suggestedFilename()
   await file.saveAs(path)
   return readFileSync(path)
  }
  page.on('pageerror',e=>errors.push(e.message))
  page.on('websocket',()=>errors.push('WebSocket'))
  await context.route('**/*',route=>{
   const r=route.request(),u=new URL(r.url())
   if(!/^https?:$/.test(u.protocol))return route.continue()
   requests.push(u.pathname)
   if(u.origin!==origin||r.method()!=='GET'||/\/plan$|\.(gguf|wasm)$/.test(u.pathname)){
    errors.push(r.method()+' '+u.origin+u.pathname)
    return route.abort()
   }
   return route.continue()
  })
  try{
   await page.goto(url,{waitUntil:'domcontentloaded',timeout})
   await q('save:enabled').waitFor({timeout})
   await page.evaluate(()=>{
    const node=document.querySelector('[role="progressbar"]')
    window.gauge=[]
    new MutationObserver(()=>window.gauge.push(+node.getAttribute('aria-valuenow')))
     .observe(node,{attributes:true,attributeFilter:['aria-valuenow']})
   })
   if(mobile){
    const box=await q('generate').boundingBox()
    assert.ok(box.y+box.height<=page.viewportSize().height,'first generation control is off-screen')
   }
   await shot('start')
   if(process.env.NUANCE_ONLY==='1'){
    const saves=await reviewNuanceUI({page,q,press,click,shot,generate,match,consult,hash,download,localAvatar:server&&process.env.AIR_VRM,timeout})
    assert.deepEqual(errors,[])
    const progress=await page.evaluate(()=>[...new Set(window.gauge)])
    assert.ok(progress.some(n=>n>5&&n<96)&&progress.some(n=>n>=96),JSON.stringify(progress))
    console.log(width,'nuance ok',reads.length,'verified saves',saves,'pictures',screens.length,'resources',new Set(requests).size)
    continue
   }
   if(process.env.PULSE_ONLY==='1'){
    const saves=await reviewPulseUI({page,q,press,click,shot,generate,match,consult,hash,download,localAvatar:server&&process.env.AIR_VRM,timeout})
    assert.deepEqual(errors,[])
    const progress=await page.evaluate(()=>[...new Set(window.gauge)])
    assert.ok(progress.some(n=>n>5&&n<96)&&progress.some(n=>n>=96),JSON.stringify(progress))
    console.log(width,'pulse ok',reads.length,'verified saves',saves,'pictures',screens.length,'resources',new Set(requests).size)
    continue
   }
   if(process.env.STRIDE_ONLY==='1'){
    const saves=await reviewStrideUI({page,q,press,click,shot,generate,match,consult,hash,download,localAvatar:server&&process.env.AIR_VRM,timeout})
    assert.deepEqual(errors,[])
    const progress=await page.evaluate(()=>[...new Set(window.gauge)])
    assert.ok(progress.some(n=>n>5&&n<96)&&progress.some(n=>n>=96),JSON.stringify(progress))
    console.log(width,'stride ok',reads.length,'verified saves',saves,'pictures',screens.length,'resources',new Set(requests).size)
    continue
   }
   if(process.env.STRINGS_ONLY==='1'){
    const saves=await reviewStringsUI({page,q,press,click,shot,generate,match,consult,hash,download,localAvatar:server&&process.env.AIR_VRM,timeout})
    assert.deepEqual(errors,[])
    const progress=await page.evaluate(()=>[...new Set(window.gauge)])
    assert.ok(progress.some(n=>n>5&&n<96)&&progress.some(n=>n>=96),JSON.stringify(progress))
    console.log(width,'strings ok',reads.length,'verified saves',saves,'pictures',screens.length,'resources',new Set(requests).size)
    continue
   }
   if(process.env.COURT_ONLY==='1'){
    const saves=await reviewCourtUI({page,q,press,click,shot,generate,match,consult,hash,download,localAvatar:server&&process.env.AIR_VRM,timeout})
    assert.deepEqual(errors,[])
    const progress=await page.evaluate(()=>[...new Set(window.gauge)])
    assert.ok(progress.some(n=>n>5&&n<96)&&progress.some(n=>n>=96),JSON.stringify(progress))
    console.log(width,'court ok',reads.length,'verified saves',saves,'pictures',screens.length,'resources',new Set(requests).size)
    continue
   }
   if(process.env.INVERT_ONLY==='1'){
    const saves=await reviewInvertUI({page,q,press,click,shot,generate,match,consult,hash,download,localAvatar:server&&process.env.AIR_VRM,timeout})
    assert.deepEqual(errors,[])
    const progress=await page.evaluate(()=>[...new Set(window.gauge)])
    assert.ok(progress.some(n=>n>5&&n<96)&&progress.some(n=>n>=96),JSON.stringify(progress))
    console.log(width,'inversions ok',reads.length,'verified saves',saves,'pictures',screens.length,'resources',new Set(requests).size)
    continue
   }
   if(!['MUSIC','HERO','SKY','JET','MIME','CONTACT','CHARACTER'].some(tag=>process.env[tag+'_ONLY']==='1')){
    await reviewBalanceUI({page,q,press,click,shot,generate,match,consult,hash,download,localAvatar:server&&process.env.AIR_VRM,timeout})
    if(process.env.BALANCE_ONLY==='1'){
     console.log(width,'balance ok',reads.length,screens)
     continue
    }
   }
   if(!['HERO','SKY','JET','MIME','CONTACT','CHARACTER'].some(tag=>process.env[tag+'_ONLY']==='1')){
    await reviewMusicUI({page,q,press,click,shot,generate,match,consult,hash,download,localAvatar:server&&process.env.AIR_VRM,timeout})
    if(process.env.MUSIC_ONLY==='1'){
     console.log(width,'music ok',reads.length,screens)
     continue
    }
   }
   if(!['SKY','JET','MIME','CONTACT','CHARACTER'].some(tag=>process.env[tag+'_ONLY']==='1')){
    await reviewHeroUI({page,q,press,click,shot,generate,match,consult,hash,download})
    if(process.env.HERO_ONLY==='1'){
     console.log(width,'hero ok',reads.length,screens)
     continue
    }
   }
   if(!['JET','MIME','CONTACT','CHARACTER'].some(tag=>process.env[tag+'_ONLY']==='1')){
    await reviewSkyUI({page,q,press,click,shot,generate,match,consult,hash,download})
    if(process.env.SKY_ONLY==='1'){
     console.log(width,'air action ok',reads.length,screens)
     continue
    }
   }
   if(!['MIME','CONTACT','CHARACTER'].some(tag=>process.env[tag+'_ONLY']==='1')){
    await reviewJetUI({page,q,press,click,shot,generate,match,consult,hash,download})
    if(process.env.JET_ONLY==='1'){
     console.log(width,'flight ok',reads.length,screens)
     continue
    }
   }
   if(process.env.MIME_ONLY!=='1'&&process.env.CONTACT_ONLY!=='1'){
    await reviewCharacterUI({page,q,press,click,shot,generate,match,consult,hash,download})
    if(process.env.CHARACTER_ONLY==='1'){
     console.log(width,'character ok',reads.length,screens)
     continue
    }
   }
   if(process.env.MIME_ONLY!=='1'){
    await reviewContactUI({page,q,press,click,shot,generate,match,consult,hash,download})
    if(process.env.CONTACT_ONLY==='1'){
     console.log(width,'contact ok',reads.length,screens)
     continue
    }
   }
   await reviewMimeUI({page,q,press,click,shot,generate,match,consult,hash,download,localAvatar:server&&process.env.AIR_VRM,timeout})
   if(process.env.MIME_ONLY==='1'){
    console.log(width,'mime ok',reads.length,screens)
    continue
   }
   await generate('空中で左に一回転',{plan:'airspin',turns1:'1',look1:'left'})
   await press('peak')
   assert.equal(await q('play').getAttribute('aria-label'),'再生')
   await press('views [data-angle="90"]')
   await shot('peak')
   await consult('二回転に',{turns1:'2',look1:'left'})
   const {v,...intent}=hash()
   const binary=await download('save')
   checkAir(await readAir(binary),intent)
   const address=page.url()
   await press('undo')
   await match({turns1:'1',look1:'left'})
   await click(page.locator('[data-key="landing1"] button').filter({hasText:'柔らかく'}))
   await match({turns1:'1',landing1:'soft'})
   await q('generation').waitFor({state:'hidden'})
   await shot('controls')
   await page.goto(address)
   await match({turns1:'2',look1:'left'})
   await press('play')
   await q('seek').focus()
   await page.keyboard.press('ArrowLeft')
   await press('peak')
   const png=await download('photo')
   assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a')
   if(server&&process.env.AIR_VRM){
    await q('file').setInputFiles(process.env.AIR_VRM)
    await q('reset').waitFor({timeout})
    await q('spring-mode').waitFor()
    await press('peak')
    assert.equal(await q('steady').isChecked(),true)
    await q('generation').waitFor({state:'hidden'})
    await shot('vrm')
    await press('steady')
    assert.equal(await q('steady').isChecked(),false)
    await press('steady')
    assert.deepEqual(await download('save'),binary,'secondary motion changed exported file')
    await press('reset')
    assert.equal(await q('spring-mode').isVisible(),false)
   }
   const phrase='無人の駅で僕のとこだけ引力がお休みの日'
   await generate(phrase,{plan:'levitate'})
   const takes=readRequest(phrase).takes
   assert.equal(await q('takes button').count(),3)
   await q('generation').waitFor({state:'hidden'})
   await shot('variants')
   await click(q('takes button').nth(1))
   await match({plan:takes[1].intent.plan})
   await press('undo')
   await match({plan:'levitate'})
   await consult('長めに',{plan:'levitate',hold1:'long'})
   await generate('右膝で左に二周しながら長めに浮遊',{plan:'levitate',hand1:'right',spin1:'left2',hold1:'long'})
   await consult('逆回りに',{plan:'levitate',hand1:'right',spin1:'right2',hold1:'long'})
   const {v:ignore,...hover}=hash()
   checkAir(await readAir(await download('save')),hover)
   await page.locator('[data-key="spin1"]').scrollIntoViewIfNeeded()
   await q('generation').waitFor({state:'hidden'})
   await shot('hover')
   await consult('回転なし',{plan:'levitate',hand1:'right',hold1:'long'})
   assert.equal(hash().spin1,undefined)
   await generate('おはよう→二段ジャンプ→土下座',{plan:'wave-boost-dogeza'})
   await consult('真ん中は左手で',{plan:'wave-boost-dogeza',hand2:'left'})
   await consult('最後を前宙に変更',{plan:'wave-boost-flip',hand2:'left',flip3:'front'})
   await consult('3場面目を後ろ向きに',{plan:'wave-boost-flip',hand2:'left',flip3:'back'})
   await q('generation').waitFor({state:'hidden'})
   await shot('three')
   await generate('ジャンプ',{plan:'jump',beats1:'1'})
   await generate('おはよう',{motion:'R09'})
   await generate('三回バウンド',{plan:'rebound',beats1:'3'})
   await generate('空中で二回転した後、腰を抜かす',{plan:'airspin-collapse',turns1:'2'})
   await generate('着ぐるみで視界が歪んで左右にフラつく',{plan:'stagger'})
   await generate('ロフトの天板で頭を打ったので左手を添える',{plan:'bonk',hand1:'left'})
   await generate('独唱が終わりステージの中央で礼をする',{plan:'curtain'})
   await generate('大正解の相手に拍手で祝福を送って',{plan:'clap'})
   await generate('左によろける',{plan:'stagger',look1:'left'})
   await consult('反対から',{plan:'stagger',look1:'right'})
   await generate('左手で頭を押さえて',{plan:'bonk',hand1:'left'})
   await consult('反対の手で',{plan:'bonk',hand1:'right'})
   await generate('深くお辞儀',{motion:'bow',depth:'low'})
   await generate('舞台で深々と一礼',{plan:'curtain',size1:'strong'})
   await consult('浅く',{plan:'curtain',size1:'soft'})
   const stunt='二段ジャンプしたら天井に頭をぶつけた'
   await generate(stunt,{plan:'boost-shock-bonk',impact1:'linked'})
   assert.equal(await q('takes button').count(),3)
   await q('generation').waitFor({state:'hidden'})
   await q('proposals').scrollIntoViewIfNeeded()
   await shot('punchline')
   await click(q('takes button').nth(1))
   await match({plan:'boost-shock-collapse'})
   await press('undo')
   await match({plan:'boost-shock-bonk'})
   await consult('最後を左手で',{plan:'boost-shock-bonk',hand3:'left'})
   await generate('手を振ってから空中で左に二回転したら目が回った',{plan:'wave-airspin-stagger-collapse',turns2:'2',look2:'left'})
   await consult('2場面目をもっと高く',{size2:'strong',turns2:'2',look2:'left'})
   await consult('回転はそのままで、オチは拍手喝采',{plan:'wave-airspin-wave-curtain',size2:'strong',turns2:'2',look2:'left'})
   assert.equal(await q('takes button').count(),3)
   const story=await readAir(await download('save'))
   assert.ok(Math.abs(story.traits.yaw-720)<.1&&story.traits.seam<1e-6)
   await q('generation').waitFor({state:'hidden'})
   await q('takes').scrollIntoViewIfNeeded()
   await shot('new-ending')
   await press('undo')
   await match({plan:'wave-airspin-stagger-collapse',size2:'strong',turns2:'2',look2:'left'})
   await generate('左足で空中キック',{plan:'airkick',hand1:'left'})
   await consult('反対の足で',{plan:'airkick',hand1:'right'})
   const {v:kickVersion,...kick}=hash()
   checkAir(await readAir(await download('save')),kick)
   await press('peak')
   await q('generation').waitFor({state:'hidden'})
   await shot('kick')
   await generate('二回拍手',{plan:'clap',beats1:'2'})
   await consult('長袖向けに',{plan:'clap',beats1:'2',meet1:'tips'})
   await consult('3回に',{plan:'clap',beats1:'3',meet1:'tips'})
   const {v:handsVersion,...hands}=hash()
   checkClap(await readAir(await download('save')),hands)
   await q('generation').waitFor({state:'hidden'})
   await page.locator('[data-key="meet1"]').scrollIntoViewIfNeeded()
   await shot('clap')
   await generate('左足で空中キックを決めて自画自賛',{plan:'airkick-clap-proud',hand1:'left',beats2:'2',meet2:'tips'})
   assert.equal(await q('takes button').count(),3)
   await q('generation').waitFor({state:'hidden'})
   await q('proposals').scrollIntoViewIfNeeded()
   await shot('self')
   await consult('オチは拍手喝采',{plan:'airkick-wave-curtain',hand1:'left'})
   assert.equal(hash().meet2,undefined)
   await consult('オチは自分で拍手',{plan:'airkick-clap',hand1:'left'})
   await consult('最後は指先で',{plan:'airkick-clap',hand1:'left',meet2:'tips'})
   const examples=async(group,title)=>{
    const rows={air:airExamples,ending:endingExamples,character:characterExamples}[group]
    if(!await q('more-samples').evaluate(el=>el.open))await press('more-samples summary')
    await q('sample-filter').selectOption(group)
    const visible=page.locator('#samples button:visible')
    assert.deepEqual(await visible.allTextContents(),rows.map(([name])=>name))
    await q('sample-filter').scrollIntoViewIfNeeded()
    await shot(group+'-samples')
    await click(visible.filter({hasText:title}))
   }
   await examples('character','おそるおそる')
   await match({plan:'knock-bow',hand1:'left',beats1:'2'})
   await examples('ending','間一髪')
   await match({plan:'boost',impact1:'avoid'})
   await examples('ending','着地後に直撃')
   await match({plan:'boost-shock-bonk',impact1:null})
   await examples('ending','自画自賛')
   await match({plan:'airkick-clap-proud',meet2:'tips'})
   await examples('air','空でひとひねり')
   await match({plan:'glide',hand1:'left',spin1:'right1'})
   await examples('air','進んでない！')
   await match({plan:'airswim',beats1:'2',recoil1:'shrug'})
   await examples('air','勢い余って尻もち')
   await match({plan:'airdash-plop',look1:'left'})
   await examples('air','浮遊しながら回る')
   await match({plan:'levitate',hand1:'left',spin1:'right2'})
   if(!await q('body-tools').evaluate(el=>el.open))await press('body-tools summary')
   await q('body-tools').scrollIntoViewIfNeeded()
   await shot('palette')
   await click(page.locator('#body-editor button').filter({hasText:'拍手する'}))
   await match({plan:'levitate-clap',hand1:'left',spin1:'right2'})
   await click(page.locator('[data-key="meet2"] button').filter({hasText:'指先'}))
   await match({plan:'levitate-clap',hand1:'left',spin1:'right2',meet2:'tips'})
   await click(page.locator('#options .step-title button').filter({hasText:'前へ'}).first())
   await match({plan:'clap-levitate',meet1:'tips',hand2:'left',spin2:'right2'})
   const moved=await readAir(await download('save'))
   assert.ok(Math.abs(moved.traits.yaw+720)<.1&&moved.traits.seam<1e-6,'rotation after reordering '+moved.traits.yaw)
   await press('undo')
   await match({plan:'levitate-clap',hand1:'left',spin1:'right2',meet2:'tips'})
   // The side of each arm, the knee, and rotation have independent state.
   const motion={plan:'levitate',hand1:'right',spin1:'left2'}
   await generate('右膝を上げて左に2周しながら浮いて左手で挨拶',{...motion,signal1:'left'})
   const original=page.url()
   const verifyGesture=async signal=>{
    const {v,...intent}=hash()
    assert.equal(intent.signal1,signal)
    const data=await readAir(await download('save'))
    checkAir(data,intent)
    const first=makeRoutine(intent).idle.routine[0]
    checkSignal(data.frames,signal,first.air.segments[0])
    await press('peak')
    const marker=first.length*first.peak
    await page.waitForFunction(t=>Math.abs(Number(document.getElementById('current').textContent)-t)<.012,marker,{timeout})
    assert.equal(await q('play').getAttribute('aria-label'),'再生')
   }
   await verifyGesture('left')
   await q('generation').waitFor({state:'hidden'})
   const group=page.locator('[data-key="signal1"]')
   await group.scrollIntoViewIfNeeded()
   assert.equal(await group.locator('button').count(),9)
   await shot('signal')
   await consult('反対の手で',{...motion,signal1:'right'})
   await consult('手振りなし',{...motion,signal1:null})
   await consult('両手で放つ',{...motion,signal1:'pulse'})
   await verifyGesture('pulse')
   await consult('右手でバリア',{...motion,signal1:'shieldRight'})
   await verifyGesture('shieldRight')
   await consult('反対の手で',{...motion,signal1:'shieldLeft'})
   await verifyGesture('shieldLeft')
   await q('generation').waitFor({state:'hidden'})
   await group.scrollIntoViewIfNeeded()
   await shot('shield')
   await consult('シールドを解除',{...motion,signal1:null})
   await consult('羽ばたきに変更',{...motion,signal1:'flap'})
   await verifyGesture('flap')
   await q('generation').waitFor({state:'hidden'})
   await group.scrollIntoViewIfNeeded()
   await shot('wings')
   await click(group.locator('button').filter({hasText:'右手で防御'}))
   await match({...motion,signal1:'shieldRight'})
   await click(group.locator('button').filter({hasText:'慌てる'}))
   await match({...motion,signal1:'flail'})
   await verifyGesture('flail')
   await click(group.locator('button').filter({hasText:'両手を振る'}))
   await match({...motion,signal1:'both'})
   await verifyGesture('both')
   await click(group.locator('button').filter({hasText:'なし'}))
   await match({...motion,signal1:null})
   await press('undo')
   await match({...motion,signal1:'both'})
   await page.goto(original)
   await match({...motion,signal1:'left'})
   await generate('空中で左手を振ったら誰も見てくれなかった',{plan:'levitate-turn-sad',signal1:'left'})
   assert.equal(await q('takes button').count(),3)
   await consult('オチは拍手喝采',{plan:'levitate-wave-curtain',signal1:'left'})
   await consult('最初は両手で',{plan:'levitate-wave-curtain',signal1:'both'})
   await consult('浮遊中の手振りなし',{plan:'levitate-wave-curtain',signal1:null})
   await generate('両手でやっほー',{plan:'wave',hand1:'both'})
   await generate('浮きながら衝撃波を撃ったら充電が切れて寝転んだ',{plan:'levitate-sad-lie',signal1:'pulse'})
   assert.equal(await q('takes button').count(),3)
   await click(q('takes button').nth(1))
   await match({plan:'levitate-stagger-lie',signal1:'pulse'})
   await click(q('takes button').nth(2))
   await match({plan:'levitate-tilt-lie',signal1:'pulse'})
   await q('takes').scrollIntoViewIfNeeded()
   await shot('finish')
   await consult('オチは大歓声が起こったのでお辞儀',{plan:'levitate-wave-bow',signal1:'pulse'})
   await generate('二段ジャンプをやり切ったところで動力停止、寝転ぶ',{plan:'boost-sad-lie'})
   assert.equal(await q('takes button').count(),3)
   await click(q('takes button').nth(1))
   await match({plan:'boost-stagger-lie'})
   await click(q('takes button').nth(2))
   await match({plan:'boost-tilt-lie'})
   await q('takes').scrollIntoViewIfNeeded()
   await shot('linked')
   await generate('推しと視線がかち合って照れたのは、前宙を決めた直後',{plan:'flip-scratch-turn',flip1:'front'})
   await generate('空中で羽ばたいているのはペットの鳥、私はここで待ってる',{motion:'standing'})
   await generate('宙を舞うヒーローがシールドで光線を防いだら大喝采',{plan:'levitate-wave-curtain',signal1:'shieldLeft'})
   await consult('反対の手で',{plan:'levitate-wave-curtain',signal1:'shieldRight'})
   await generate('ロケット花火になって空へ上がる感じ',{plan:'star'})
   await click(q('takes button').nth(2))
   await match({plan:'boost'})
   const progress=await page.evaluate(()=>[...new Set(window.gauge)])
   assert.ok(progress.some(n=>n>5&&n<96)&&progress.some(n=>n>=96),JSON.stringify(progress))
   console.log(width,'ok',reads.join(' / '),'bytes',binary.length,'photo',png.length,'progress',progress,'resources',new Set(requests).size)
  }catch(e){
   console.error(width,reads,hash(),errors.slice(-4),screens)
   console.error('state',await q('status').innerText(),await q('feedback').textContent(),await q('name').textContent())
   await shot('problem')
   throw e
  }finally{await context.close()}
 }
}finally{
 await browser?.close()
 await server?.close()
}

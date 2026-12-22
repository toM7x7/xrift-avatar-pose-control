// Usage: node scripts/review-motion-ui.mjs [--url http://127.0.0.1:5231/service/] [--only walk] [--vrm path ...]
// Run against the local Motion Note editor. All screenshots and downloads stay git-ignored.
import {chromium} from 'playwright'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,join,basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {parseArgs} from 'node:util'
const {values}=parseArgs({options:{
 url:{type:'string',default:'http://127.0.0.1:5231/service/'},
 gesturesOnly:{type:'boolean',default:false},
 only:{type:'string'},
 vrm:{type:'string',multiple:true,default:[]},
 sheetOnly:{type:'boolean',default:false},
 photosOnly:{type:'boolean',default:false}
}})
assert.ok(!values.sheetOnly||(!values.photosOnly&&!values.vrm.length),'--sheetOnly reuses a complete set of local photos')
assert.ok(!values.photosOnly||values.vrm.length,'Choose an approved local avatar with --vrm')
assert.ok(!values.gesturesOnly||(!values.vrm.length&&!values.sheetOnly),'--gesturesOnly checks the three gestures without photos')
const url=new URL(values.url)
assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname)&&url.protocol==='http:'&&!url.username&&!url.password)
const cases=[
 ['dance','腕を広げて激しく速くダンス','intensity pace arms',{arms:'open',intensity:'strong',pace:'fast'}],
 ['vertical','ゆっくり大きく上下に揺れる','intensity pace arms',{intensity:'strong',pace:'slow'}],
 ['lateral','小さく左右に揺れる','intensity pace arms',{intensity:'soft'}],
 ['dogeza','頭に余裕をもって深くゆっくり土下座','depth pace headroom',{depth:'low',pace:'slow',headroom:'extra'}],
 ['stretch','ゆっくり背伸び','intensity pace',{pace:'slow'}],
 ['swing','速く両腕を振りながら膝を曲げ伸ばし','intensity pace',{pace:'fast'}],
 ['sidebend','軽く左右に脇腹を伸ばす','intensity pace',{intensity:'soft'}],
 ['fold','大きく前屈','intensity pace',{intensity:'strong'}],
 ['hoist','両手で大きな玉を頭の上に持ち上げる','intensity pace',{}],
 ['push','ゆっくりかめははめ','intensity pace',{pace:'slow'}],
 ['alternate','速く右手から連弾','intensity pace side',{pace:'fast',side:'right'}],
 ['ride','軽く筋斗雲に乗って','intensity pace',{intensity:'soft'}],
 ['compose','右手を上げたまま、ゆっくり左右に揺れる','sway dip bpm leftArm rightArm turn style',{rightArm:'up'}],
 ['wave','左手をゆっくり振って','side pace',{side:'left',pace:'slow'}],
 ['bow','深くゆっくりお辞儀','depth pace',{depth:'low',pace:'slow'}],
 ['present','左手で高めに案内','side height',{side:'left',height:'high'}],
 ['welcome','大きく両腕を広げて迎える','width',{width:'wide'}],
 ['cheer','広めにバンザイ','width',{width:'wide'}],
 ['standing','呼吸を小さくして立ち待機','breath arms',{breath:'subtle'}],
 ['crouch','浅くしゃがみ待機','depth breath arms',{depth:'high'}],
 ['walk','足を高くして忍び足','lift arms',{lift:'high'}],
 ['bounce','腕を横に広げて、のんびり浅めに3回スクワット','count depth pace arms rhythm',{arms:'open',depth:'high',pace:'slow',count:'3'}]
]
const out=resolve('local-assets','motion-ui')
mkdirSync(out,{recursive:true})
const exe=join(process.env.LOCALAPPDATA??'','ms-playwright','chromium-1243','chrome-win64','chrome.exe')
const browser=await chromium.launch({executablePath:existsSync(exe)?exe:undefined,args:['--ignore-gpu-blocklist','--enable-gpu','--mute-audio']})
const desktop={width:1440,height:960}
const exercisePeaks={stretch:.375,swing:.25,sidebend:.25,fold:.3125,hoist:.5,push:.62,alternate:.125,ride:.25}
const views=[['right',-90],['three',-35],['front',0],['left',35],['side',90]]
const page=await browser.newPage({viewport:desktop,acceptDownloads:true})
const errors=[],checks=[]
page.on('pageerror',e=>errors.push(e.message))
await page.route('**/*',route=>{
 const u=new URL(route.request().url())
 return (u.origin===url.origin||['blob:','data:'].includes(u.protocol))?route.continue():route.abort()
})
const $=q=>page.locator(q)
const snap=file=>page.screenshot({path:join(out,file+'.png'),fullPage:true})
const ready=()=>$('#save:enabled').waitFor({timeout:18000})
const state=()=>new URLSearchParams(new URL(page.url()).hash.slice(1))
async function save(button,path){
 const [dl]=await Promise.all([page.waitForEvent('download',{timeout:6000}),$(button).click()])
 await dl.saveAs(join(out,path))
 const data=readFileSync(join(out,path))
 if(button==='#photo'){
  assert.equal(data.subarray(1,4).toString(),'PNG')
  assert.ok(data.length>6000&&data.readUInt32BE(16)>200)
 }else assert.equal(data.subarray(0,4).toString(),'glTF')
}
async function select(id){
 const more=$('#more-samples:not([open]) > summary')
 if(await more.count())await more.click()
 if(await $('#sample-filter').count())await $('#sample-filter').selectOption('base')
 await $('#samples [data-motion="'+id+'"]').click()
 await ready()
 assert.equal(state().get('motion'),id)
 assert.equal(await $('#samples button[aria-pressed=true]').getAttribute('data-motion'),id)
}
async function peak(){
 await $('#peak').click()
 assert.equal(await $('#play').getAttribute('aria-label'),'再生')
 const t=Number(await $('#seek').inputValue())
 assert.ok(t>0&&t<Number(await $('#seek').getAttribute('max')))
 return t
}
async function verifyFields(fields){
 const actual=await $('#options .setting').evaluateAll(rows=>rows.map(r=>r.dataset.key))
 assert.deepEqual(actual.sort(),fields.split(' ').sort())
 const ranges=await $('#options input[type=range]').evaluateAll(sliders=>sliders.map(s=>s.closest('.setting').dataset.key))
 assert.deepEqual(ranges.sort(),actual.includes('bpm')?['bpm','dip','sway']:[])
 for(const key of actual.filter(k=>!ranges.includes(k))){
  assert.equal(await $('#options [data-key="'+key+'"] button[aria-pressed=true]').count(),1,key)
 }
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth||
  [...document.querySelectorAll('#options button,#samples button,#views button')].some(e=>e.scrollWidth>e.clientWidth+1)),false)
}
async function adjustComposition(){
 const before=state()
 assert.ok(Number(before.get('sway'))>0)
 const bpm=Number(before.get('bpm'))
 assert.ok(bpm>=75&&bpm<105)
 for(const key of ['sway','dip','bpm']){
  const slider=$('#options [data-key="'+key+'"] input[type=range]')
  const current=Number(await slider.inputValue())
  const delta=current===Number(await slider.getAttribute('max'))?-1:1
  await slider.press(delta<0?'ArrowLeft':'ArrowRight')
  await page.waitForFunction(([k,v])=>new URLSearchParams(location.hash.slice(1)).get(k)===String(v),[key,current+delta],{timeout:18000})
  await ready()
  assert.equal(Number(await slider.inputValue()),current+delta)
  assert.equal(state().get('rightArm'),'up')
  assert.equal(await $('#play').getAttribute('aria-label'),'再生')
 }
}
async function sheet(){
 const dest=join(out,'review.html')
 writeFileSync(dest,readFileSync(new URL('./motion-sheet.html',import.meta.url)))
 const local=await browser.newPage({viewport:{width:1440,height:1000}})
 local.on('pageerror',e=>errors.push(e.message))
 await local.route('**/*',route=>route.request().url().startsWith(pathToFileURL(out).href+'/')?route.continue():route.abort())
 await local.goto(pathToFileURL(dest).href)
 for(const [view] of views){
  await local.locator('[data-angle="'+view+'"]').click()
  const images=await local.locator('img').evaluateAll(async imgs=>{
   await Promise.all(imgs.map(i=>i.decode()))
   return imgs.map(i=>i.getAttribute('src'))
  })
  assert.equal(new Set(images).size,cases.length*3)
  for(const [id] of cases)for(const n of [1,2,3])assert.ok(images.includes('A0'+n+'-'+id+'-'+view+'.png'))
  for(const [group,prefix] of [['wave','photos'],['dance','new'],['stretch','exercise'],['push','gesture']]){
   await local.locator('section').evaluateAll((sections,id)=>{
    for(const s of sections)s.hidden=s.dataset.group!==id
   },group)
   const section=local.locator('section:visible')
   assert.equal(await section.locator('img').count(),group==='push'?9:15)
   const height=await section.evaluate(e=>Math.ceil(e.getBoundingClientRect().bottom+12))
   await local.screenshot({path:join(out,prefix+'-'+view+'.png'),clip:{x:0,y:0,width:1440,height}})
  }
  await local.locator('section').evaluateAll(sections=>{for(const s of sections)s.hidden=false})
  await local.screenshot({path:join(out,'all-'+view+'.png'),fullPage:true})
 }
 await local.setViewportSize({width:390,height:844})
 assert.ok(await local.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await local.close()
 console.log(cases.length*3*views.length,'photos verified')
}
try{
 if(!values.sheetOnly){
 await page.goto(url.href)
 await ready()
 if(!values.photosOnly){
  for(const viewport of [desktop,{width:390,height:844}]){
   await page.setViewportSize(viewport)
   for(const [motion,prompt,fields,expected] of cases){
    if(values.gesturesOnly&&!['push','alternate','ride'].includes(motion))continue
    if(values.only&&values.only!==motion)continue
    await select(motion)
    await verifyFields(fields)
    await $('#prompt').fill(prompt)
    assert.ok(await $('#generate').isEnabled(),prompt)
    assert.ok(await $('#save').isDisabled()&&await $('#photo').isDisabled())
    await verifyFields(fields)
    await $('#generate').click()
    await ready()
    assert.equal(state().get('motion'),motion)
    for(const [k,v] of Object.entries(expected))assert.equal(state().get(k),v,prompt+' '+k)
    if(expected.side==='left')assert.match(await $('#review-tip').textContent(),/左手.*左前.*左横/)
    const t=await peak()
    if(Object.hasOwn(exercisePeaks,motion)){
     assert.ok(Math.abs(t-Number(await $('#seek').getAttribute('max'))*exercisePeaks[motion])<.002,motion+' peak')
     if(motion==='hoist')assert.match(await $('#review-tip').textContent(),/玉は表示されません/)
    }
    await page.evaluate(()=>window.scrollTo(0,0))
    await snap(viewport.width+'-'+motion)
    if(viewport.width===390){
     await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
     assert.ok(await page.evaluate(()=>{
      const box=q=>document.querySelector(q).getBoundingClientRect()
      const preview=box('.stage'),fields=box('#options')
      return preview.top>=0&&preview.bottom<=fields.top&&fields.bottom<=window.innerHeight
     }),motion+' preview and adjustments must be visible together')
     if(['bounce','wave','compose','dance','dogeza'].includes(motion))await page.screenshot({path:join(out,'editing-'+motion+'.png')})
    }
    if(viewport===desktop)await save('#save',motion+'.vrma')
    if(Object.hasOwn(exercisePeaks,motion)){
     const target=expected.intensity==='strong'?'soft':'strong'
     const intensity=$('#options [data-key=intensity] button')
     await intensity.nth(target==='soft'?0:2).click()
     await ready()
     assert.equal(state().get('intensity'),target)
     assert.equal(state().get('pace'),expected.pace??null)
     assert.equal(await $('#play').getAttribute('aria-label'),'再生')
     assert.ok(Math.abs(Number(await $('#seek').inputValue())-t)<.002,motion+' seek after editing')
    }
    if(motion==='compose')await adjustComposition()
    if(motion==='alternate'){
     await $('#options [data-key=side] button').first().click()
     await ready()
     assert.equal(state().get('side'),'left')
     assert.equal(state().get('pace'),expected.pace)
     assert.equal(state().get('intensity'),'strong')
    }
    checks.push({motion,width:viewport.width,t})
    console.log('ok',motion,viewport.width,t)
   }
   if(values.gesturesOnly||values.only)continue
   await $('#options [data-key=count] button').first().click()
   await ready()
   assert.equal(await $('[data-key=rhythm]').count(),0)
   await $('#undo').click()
   await ready()
   assert.equal(state().get('count'),'3')
   for(const bad of ['しゃがまず普通に歩く','屈伸を10回','お辞儀してから宙返り']){
    await $('#prompt').fill(bad)
    assert.ok(await $('#generate').isEnabled()&&await $('#photo').isDisabled()&&await $('#save').isDisabled(),bad)
    await $('#generate').click()
    assert.ok(await $('#feedback').isVisible()&&await $('#save').isDisabled(),bad)
    assert.equal(await $('#prompt').inputValue(),bad)
    assert.ok(await $('#explanation').textContent(),bad)
   }
   await $('#undo').click()
   await ready()
   assert.ok(await $('#feedback').isHidden())
   await $('#prompt').fill('ジャンプしながら右手を上げる')
   await $('#generate').click()
   await ready()
   assert.equal(state().get('plan'),'jump')
   assert.equal(state().get('swing1'),'right')
   assert.equal(await $('#prompt').inputValue(),'ジャンプしながら右手を上げる')
   await $('#prompt').fill('ライブで会場を盛り上げる感じ')
   await $('#generate').click()
   await ready()
   assert.equal(state().get('motion'),'compose')
   assert.match(await $('#hint').textContent(),/雰囲気/)
   // A keyboard may wait for focus to leave the field before committing.
   await $('#prompt').focus()
   await $('#prompt').evaluate(el=>{
    el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}))
    el.value='右手を上げる'
    el.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}))
   })
   assert.ok(await $('#generate').isEnabled()&&await $('#save').isDisabled())
   await $('#generate').click()
   await $('#prompt').dispatchEvent('compositionend')
   await ready()
   assert.equal(state().get('rightArm'),'up')
   assert.equal(await $('#prompt').inputValue(),'右手を上げる')
  }
  await page.setViewportSize(desktop)
  await select('wave')
  await $('#options [data-key=side] button').last().click()
  await ready();assert.equal(state().get('side'),'left')
  await peak()
  await $('#options [data-key=pace] button').first().click()
  await ready()
  assert.equal(await $('#play').getAttribute('aria-label'),'再生')
  assert.equal(await $('#current').textContent(),'0.30')
  assert.equal(state().get('pace'),'slow')
  await page.reload();await ready()
  assert.equal(state().get('side'),'left')
  await peak();await save('#photo','standard.png')
 }
 await page.setViewportSize(desktop)
 for(const [i,path] of values.vrm.entries()){
  const prefix='A0'+(i+1)
  await $('#file').setInputFiles(resolve(path))
  await page.waitForFunction(name=>document.querySelector('#avatar').textContent===name,basename(path),{timeout:60000})
  for(const [motion] of cases){
   await select(motion)
   const t=await peak()
   for(const [view,angle] of views){
    await $('#views [data-angle="'+angle+'"]').click()
    assert.equal(await $('#views [aria-pressed=true]').getAttribute('data-angle'),String(angle))
    await save('#photo',prefix+'-'+motion+'-'+view+'.png')
   }
   checks.push({avatar:prefix,motion,t,settings:Object.fromEntries(state())})
   console.log('photo',prefix,motion,t)
  }
  await $('#reset').click()
 }
 }
 if(values.sheetOnly||values.vrm.length===3)await sheet()
 assert.deepEqual(errors,[])
} catch(e){
 if(!values.sheetOnly){
  console.error('State:',await $('#status').textContent(),await $('#hint').textContent(),errors)
  await snap('failure')
 }
 throw e
}finally{
 if(!values.sheetOnly)writeFileSync(join(out,values.photosOnly?'photos.json':values.gesturesOnly?'gestures.json':'ui.json'),JSON.stringify({checks,errors},null,2))
 await browser.close()
}

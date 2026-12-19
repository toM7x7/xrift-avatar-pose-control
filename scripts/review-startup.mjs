// Hold the large JS module while testing the first tap on a cold mobile visit.
// Only self-authored prompts, no personal avatar, local or Pages build.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {preview} from 'vite'
import {chromium} from 'playwright'
const live=process.argv[2]
const server=live?null:await preview({configFile:false,publicDir:false,build:{outDir:'artifacts/motion-note'},preview:{host:'127.0.0.1',port:0}})
const url=live??server.resolvedUrls.local[0],origin=new URL(url).origin
const folder='artifacts/air/start-'+(live?'live':'local')
mkdirSync(folder,{recursive:true})
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-gpu','--ignore-gpu-blocklist']})
 for(const flow of ['tap','edit','quick','fail']){
  const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  // Chromium's normal screenshot waits for document.fonts.ready. The
  // network gate deliberately keeps the document in the loading state.
  const cdp=await page.context().newCDPSession(page)
  const capture=async name=>{
   const shot=await cdp.send('Page.captureScreenshot',{format:'png'})
   writeFileSync(folder+'/'+name+'.png',Buffer.from(shot.data,'base64'))
  }
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const q=id=>page.locator('#'+id)
  const phrase='右足で空中キック'
  const {promise:gate,resolve:unlock}=Promise.withResolvers()
  let held=false
  try{
   await page.context().route('**/*',async route=>{
    const req=route.request(),loc=new URL(req.url())
    if(!/^https?:$/.test(loc.protocol))return route.continue()
    if(req.method()!=='GET'||loc.origin!==origin){errors.push('external request');return route.abort()}
    if(/\/assets\/index-[\w-]+\.js$/.test(loc.pathname)){
     held=true
     await gate
     if(flow==='fail'&&!loc.searchParams.has('retry'))return route.abort('failed')
    }
    return route.continue()
   })
   await page.addInitScript(()=>{
    window.renders=[]
    window.Worker=class extends Worker{
     constructor(...args){super(...args);this.addEventListener('message',({data})=>{
      if(data?.bytes||data?.error)window.renders.push(data.intent?.plan??'error')
     })}
    }
   })
   await page.goto(url,{waitUntil:'commit'})
   await q('prompt').waitFor()
   await q('starter').waitFor()
   if(flow==='quick')await page.locator('#starter [data-text="ジャンプ"]').tap()
   else{
    await q('prompt').fill(phrase)
    const enabled=await q('generate').isEnabled()
    console.log(flow,{held,enabled,button:await q('create-label').textContent()})
    if(!enabled)await capture('before')
    assert.ok(enabled,'Typed before initialization and could not submit')
    await q('generate').tap()
   }
   assert.ok(held)
   assert.match(await q('create-label').textContent(),/準備|読み込/)
   await capture(flow)
   if(flow==='edit'){
    await q('prompt').fill('前宙')
    assert.ok(await q('generate').isEnabled())
   }
   unlock()
   await page.waitForLoadState('load')
   if(flow==='fail'){
    await q('create-label').filter({hasText:'再読み込み'}).waitFor()
    assert.equal(await q('prompt').inputValue(),phrase)
    assert.ok(await q('generate').isEnabled())
    await page.screenshot({path:folder+'/failed.png'})
    await q('generate').tap()
   }
   if(flow==='edit'){
    assert.equal(await q('prompt').inputValue(),'前宙')
    assert.deepEqual(await page.evaluate(()=>window.renders),[])
    await q('generate').tap()
   }
   await q('save:enabled').waitFor({timeout:90000})
   const plan=flow==='quick'?'jump':flow==='edit'?'flip':'airkick'
   assert.deepEqual(await page.evaluate(()=>window.renders),[plan])
   assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('plan'),plan)
   assert.equal(await q('prompt').inputValue(),flow==='quick'?'ジャンプ':flow==='edit'?'前宙':phrase)
   assert.deepEqual(errors,[])
   console.log('passed',flow)
  }finally{unlock();await page.close()}
 }
}finally{await browser?.close();await server?.close()}

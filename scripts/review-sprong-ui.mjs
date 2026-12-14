// npm run build:service, then node scripts/review-sprong-ui.mjs [published URL]
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {preview} from 'vite'

const server=process.argv[2]?null:await preview({configFile:false,build:{outDir:'artifacts/motion-note'},preview:{host:'127.0.0.1',port:0}})
const url=process.argv[2]??server.resolvedUrls.local[0]
const origin=new URL(url).origin
const dir='artifacts/sprong-ui'
mkdirSync(dir,{recursive:true})
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 for(const width of [390,1360]){
  const mobile=width===390
  const page=await browser.newPage({viewport:{width,height:840},hasTouch:mobile,isMobile:mobile})
  const context=page.context()
  const q=id=>page.locator('#'+id)
  const press=b=>mobile?b.tap():b.click()
  const seed=n=>q('sprong [data-seed="'+n+'"]')
  const state=()=>Object.fromEntries(new URLSearchParams(new URL(page.url()).hash.slice(1)))
  const errors=[],downloads=[],responses=[]
  const timeout=120000
  page.on('pageerror',e=>errors.push(e.message))
  page.on('websocket',socket=>errors.push('websocket '+new URL(socket.url()).origin))
  // BrowserContext includes network requests made from the generation worker.
  context.on('request',request=>{
   const u=new URL(request.url())
   if(!/^https?:$/.test(u.protocol))return
   if(u.origin!==origin||request.method()!=='GET'||u.pathname.endsWith('/plan'))
    errors.push(request.method()+' '+u.origin+u.pathname)
   if(/\.(gguf|wasm)$/.test(u.pathname))downloads.push(u.pathname)
  })
  context.on('response',response=>{
   const path=new URL(response.url()).pathname
   if(response.ok()&&/\.(gguf|wasm)$/.test(path))responses.push(path)
  })
  async function layout(){
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow')
   assert.ok(await page.locator('#sprong button:visible,#consult button:visible').evaluateAll(
    buttons=>buttons.every(b=>b.scrollWidth<=b.clientWidth+1)),'button content overflows')
   assert.deepEqual(errors,[])
  }
  async function selected(n){
   await q('sprong [data-seed="'+n+'"][aria-pressed=true]').waitFor({timeout})
   await q('save:enabled').waitFor({timeout})
   for(const i of [0,1,7,42]){
    assert.ok(await seed(i).isVisible())
    assert.equal(await seed(i).getAttribute('aria-pressed'),String(i===n))
   }
   await layout()
  }
  async function changed(button,plan,n){
   await press(button)
   await page.waitForFunction(expected=>new URLSearchParams(location.hash.slice(1)).get('plan')===expected,plan,{timeout})
   await selected(n)
   assert.equal(state().motion,'routine')
   assert.equal(await q('feedback').isVisible(),false)
  }
  async function capture(label){
   await press(q('peak'))
   await q('sprong').scrollIntoViewIfNeeded()
   await page.screenshot({path:dir+'/'+width+'-'+label+'.png',animations:'disabled'})
  }
  async function exportMotion(){
   const [file]=await Promise.all([page.waitForEvent('download'),press(q('save'))])
   assert.match(file.suggestedFilename(),/\.vrma$/i)
   const bytes=readFileSync(await file.path())
   assert.equal(bytes.toString('ascii',0,4),'glTF')
   assert.equal(bytes.readUInt32LE(8),bytes.length)
   const end=20+bytes.readUInt32LE(12)
   const gltf=JSON.parse(bytes.toString('utf8',20,end))
   assert.ok(gltf.extensions.VRMC_vrm_animation&&gltf.animations[0].channels.length)
   assert.equal(bytes.readUInt32LE(end+4),0x004E4942)
   const bin=bytes.subarray(end+8)
   assert.equal(bin.length,bytes.readUInt32LE(end))
   return {bin,bytes}
  }
  try{
   await page.goto(url)
   await q('save:enabled').waitFor({timeout})
   const plan='cheer.proud-turn-wave.proud.sway'
   await q('prompt').fill('なんかムカつく感じの喜び方を作って')
   await changed(q('generate'),plan,0)
   const initial=state(),basic=await exportMotion()
   assert.deepEqual(downloads,[],'model fetched before opt-in')
   await capture('basic')

   // Fail only the model download, leaving the prior VRMA available.
   const model=/\/sprong\/model\.gguf(?:\?.*)?$/
   let blocked=0
   await context.route(model,async route=>{
    blocked++
    await route.fulfill({status:503,body:'Model unavailable during test'})
   })
   const request=context.waitForEvent('request',{predicate:r=>model.test(r.url()),timeout})
   await press(seed(1))
   await request
   await page.waitForFunction(()=>{
    const message=['sprong','feedback','status'].map(id=>document.getElementById(id)?.innerText??'').join(' ')
    return document.querySelector('#save:enabled')&&/失敗|取得でき|読み込め|中断|オフライン|再試行|使えません|見送り|できません|通信エラー/.test(message)
   },null,{timeout})
   await selected(0)
   assert.ok(blocked>0)
   assert.deepEqual(state(),initial)
   assert.ok((await exportMotion()).bytes.equals(basic.bytes),'network failure changed the previous save')
   await capture('offline')
   await context.unroute(model)

   await press(seed(1))
   await selected(1)
   assert.ok(responses.some(p=>p.endsWith('/sprong/model.gguf')))
   assert.ok(responses.some(p=>p.endsWith('/sprong/runtime.wasm')))
   const a=await exportMotion()
   assert.ok(!a.bin.equals(basic.bin),'arrangement A did not change the animation samples')
   await capture('A')
   await press(seed(7))
   await selected(7)
   const beforeEdit=state(),b=await exportMotion()
   assert.ok(!b.bin.equals(a.bin)&&!b.bin.equals(basic.bin),'arrangement B must be distinct')
   await capture('B')

   await q('follow').fill('最後は照れ隠しに')
   await changed(q('consult button[type=submit]'),'cheer.proud-turn-scratch.turn',7)
   for(const [key,value] of Object.entries(beforeEdit))if(/[12]$/.test(key))assert.equal(state()[key],value)
   assert.ok(!(await exportMotion()).bin.equals(b.bin),'the edit was not baked')
   await capture('consult')
   await changed(q('undo'),plan,7)
   assert.deepEqual(state(),beforeEdit)
   assert.ok((await exportMotion()).bytes.equals(b.bytes),'undo changed the active arrangement')
   await page.reload()
   await selected(7)
   assert.deepEqual(state(),beforeEdit)
   assert.ok((await exportMotion()).bytes.equals(b.bytes),'reload changed the active arrangement')
   await press(seed(0))
   await selected(0)
   assert.ok((await exportMotion()).bytes.equals(basic.bytes),'basic take was not restored')
   await layout()
   await q('prompt').fill('おはようっていったと思ったら知らない人だった')
   await press(q('generate'))
   await q('save:enabled').waitFor({timeout})
   const edit=q('takes').getByRole('button',{name:'場面ごとに編集'})
   await changed(edit,'wave-scratch.turn',0)
   await press(seed(42))
   await selected(42)
   await exportMotion()
   await capture('mistaken-greeting')
   console.log(width,'passed','blocked',blocked,'bytes',basic.bytes.length,a.bytes.length,b.bytes.length,'asset requests',downloads.length)
  }catch(e){
   console.error('failed',width,state(),await q('status').textContent(),await q('feedback').textContent(),errors,downloads)
   await page.screenshot({path:dir+'/'+width+'-failure.png'})
   throw e
  }finally{await page.close()}
 }
}finally{
 await browser?.close()
 await server?.close()
}

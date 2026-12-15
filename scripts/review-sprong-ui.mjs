// npm run build:service, then node scripts/review-sprong-ui.mjs [published URL]
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {preview} from 'vite'

const server=process.argv[2]?null:await preview({configFile:false,build:{outDir:'artifacts/motion-note'},preview:{host:'127.0.0.1',port:0}})
const url=process.argv[2]??server.resolvedUrls.local[0]
const origin=new URL(url).origin
const dir='artifacts/sprong-ui/'+(server?'local':'live')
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
  const errors=[],downloads=[]
  const timeout=120000
  const screenshot=label=>page.screenshot({path:dir+'/'+width+'-'+label+'.png',animations:'disabled'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('websocket',socket=>errors.push('websocket '+new URL(socket.url()).origin))
  context.on('request',request=>{
   const u=new URL(request.url())
   if(!/^https?:$/.test(u.protocol))return
   if(u.origin!==origin||request.method()!=='GET'||u.pathname.endsWith('/plan'))
    errors.push(request.method()+' '+u.origin+u.pathname)
   if(/\/sprong\/|\.(gguf|wasm)$/i.test(u.pathname))downloads.push(u.pathname)
  })

  async function layout(){
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow')
   assert.ok(await page.locator('#sprong button:visible,#consult button:visible').evaluateAll(
    buttons=>buttons.every(b=>b.scrollWidth<=b.clientWidth+1)),'button content overflows')
   assert.deepEqual(errors,[])
   assert.deepEqual(downloads,[],'unexpected model request, including worker requests')
  }
  async function selected(n){
   await q('save:enabled').waitFor({timeout})
   assert.equal(await q('feedback').isVisible(),false)
   assert.equal(await seed(n).getAttribute('aria-pressed'),'true',await q('status').textContent())
   assert.equal(await q('sprong [aria-pressed=true]').count(),1)
   assert.equal(await q('sprong [data-seed]').count(),5)
   await layout()
  }
  async function expand(){
   const summary=q('sprong summary')
   if(!await seed(0).isVisible())await press(summary)
   await seed(0).waitFor()
   await layout()
  }
  async function changed(button,plan,n){
   await press(button)
   await page.waitForFunction(expected=>new URLSearchParams(location.hash.slice(1)).get('plan')===expected,plan,{timeout})
   await selected(n)
   assert.equal(state().motion,'routine')
  }
  async function capture(label){
   await press(q('peak'))
   await q('sprong').scrollIntoViewIfNeeded()
   await screenshot(label)
  }
  // Read only the actual visible progressbar. Changes may be faster than animation frames.
  async function observe(){
   await q('generation').evaluate(panel=>{
    const meter=panel.querySelector('[role=progressbar]')
    const stages=[]
    panel.observer?.disconnect()
    panel.stages=stages
    panel.observer=new MutationObserver(()=>{
     const value=Number(meter.getAttribute('aria-valuenow'))
     const message=panel.querySelector('[role=status]').innerText
     const label=panel.querySelector('output').innerText
     const {left,right,top,bottom}=panel.getBoundingClientRect()
     const visible=!panel.hidden&&left>=0&&right<=innerWidth&&top>=0&&bottom<=innerHeight&&bottom>top
     stages.push({value,message,label,visible})
    })
    panel.observer.observe(meter,{attributes:true,attributeFilter:['aria-valuenow']})
   })
  }
  const stages=()=>q('generation').evaluate(panel=>panel.stages)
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
   const text='なんかムカつく感じの喜び方を作って'
   await q('prompt').fill(text)
   await observe()
   await press(q('generate'))
   await q('generation:not([hidden]):not(.finished)').waitFor({timeout:5000})
   await screenshot('generating')
   await selected(-1)
   const progress=await stages()
   const values=progress.map(s=>s.value)
   console.log(width,'progress',values.join(','),progress.map(s=>s.message).join(' / '))
   assert.equal(state().plan,plan)
   assert.equal(values.at(-1),100)
   assert.equal(values.filter(v=>v===100).length,1)
   assert.ok(values[0]>0&&values[0]<20)
   assert.deepEqual(values,[...values].sort((a,b)=>a-b))
   assert.ok(new Set(values).size>=8,'missing progress milestones')
   assert.ok(progress.every(s=>s.visible&&s.label===s.value+'%'&&s.message),'hidden progress or inconsistent label')
   assert.ok(progress.some(s=>s.message.includes('VRMA')))
   for(const key of ['A','B','C'])assert.ok(progress.some(s=>s.message.includes(key)&&s.message.includes('3 / 3')))
   assert.equal(await seed(-1).isVisible(),false)
   const chosen=await q('take-summary').innerText()
   assert.match(chosen,/自動.*[ABC]$/)
   const auto=await exportMotion()
   await press(q('other-readings summary'))
   await q('readings button').first().waitFor()
   await q('readings').scrollIntoViewIfNeeded()
   await screenshot('readings')
   const option=q('readings [data-plan="open.proud"]')
   await changed(option,'open.proud',-1)
   assert.ok(!(await exportMotion()).bin.equals(auto.bin),'other reading did not change motion')
   await changed(q('undo'),plan,-1)
   assert.ok((await exportMotion()).bin.equals(auto.bin),'failed to restore first motion')
   if(await option.isVisible())await press(q('other-readings summary'))
   await capture('auto')
   await expand()
   const takes=new Map()
   for(const [id,label] of [[0,'basic'],[1,'A'],[7,'B'],[42,'C']]){
    await press(seed(id))
    await selected(id)
    const {bin}=await exportMotion()
    for(const [other,previous] of takes)assert.ok(!bin.equals(previous),label+' duplicates '+other)
    takes.set(label,bin)
    await capture(label)
   }
   assert.ok(auto.bin.equals(takes.get(chosen.at(-1))),'auto did not save the announced take')

   const beforeEdit=state()
   await q('follow').fill('最後は照れ隠しに')
   await changed(q('consult button[type=submit]'),'cheer.proud-turn-scratch.turn',42)
   for(const [key,value] of Object.entries(beforeEdit))if(/[12]$/.test(key))assert.equal(state()[key],value)
   assert.ok(!(await exportMotion()).bin.equals(takes.get('C')),'the edit was not baked')
   await capture('consult')
   await changed(q('undo'),plan,42)
   assert.deepEqual(state(),beforeEdit)
   assert.ok((await exportMotion()).bin.equals(takes.get('C')),'undo changed the active arrangement')
   await page.reload()
   await selected(42)
   assert.deepEqual(state(),beforeEdit)
   assert.ok((await exportMotion()).bin.equals(takes.get('C')),'reload changed the active arrangement')
   await expand()
   await press(seed(-1))
   await selected(-1)
   assert.ok((await exportMotion()).bin.equals(auto.bin),'reselecting auto changed the take')

   await q('prompt').fill('おはようっていったと思ったら知らない人だった')
   await press(q('generate'))
   await q('save:enabled').waitFor({timeout})
   const edit=q('takes').getByRole('button',{name:'場面ごとに編集'})
   await changed(edit,'wave-scratch.turn',-1)
   await exportMotion()
   await capture('mistaken-greeting')

   // A reversal has three distinct endings, each with its own playable export.
   await q('prompt').fill('自信満々に登場したら会場を間違えていた')
   await press(q('generate'))
   await q('save:enabled').waitFor({timeout})
   assert.equal(state().plan,'open.proud-shock-scratch.turn')
   const gesture=await exportMotion()
   await q('takes').scrollIntoViewIfNeeded()
   await screenshot('director')
   await changed(q('takes').getByRole('button',{name:'一礼する'}),'proud-turn-bow',-1)
   const apology=await exportMotion()
   await changed(q('takes').getByRole('button',{name:'押し通す'}),'proud-tilt-wave',-1)
   const bluff=await exportMotion()
   assert.ok(!gesture.bin.equals(apology.bin)&&!apology.bin.equals(bluff.bin)&&!gesture.bin.equals(bluff.bin))
   await changed(q('undo'),'proud-turn-bow',-1)
   assert.ok((await exportMotion()).bin.equals(apology.bin))
   await q('prompt').fill('空へ向かって噴き上がる間欠泉みたいに')
   await press(q('generate'))
   await q('save:enabled').waitFor({timeout})
   assert.equal(state().plan,'dip-jump')
   await q('takes').scrollIntoViewIfNeeded()
   await screenshot('metaphor')
   assert.ok((await exportMotion()).bytes.length>10000)
   console.log(width,'director 3 endings and geyser passed')
   // Submit a second request while the first is still running. Only one
   // completion may be shown, and its file must match an independent reload.
   await observe()
   await q('prompt').fill(text)
   await press(q('generate'))
   await q('generation:not([hidden]):not(.finished)').waitFor({timeout:5000})
   const last='豪快にジャンプ'
   await q('prompt').fill(last)
   await changed(q('generate'),'jump',-1)
   const swapped=await stages()
   assert.equal(swapped.filter(s=>s.value===5).length,2)
   assert.equal(swapped.filter(s=>s.value===100).length,1,'stale completion')
   assert.equal(await q('prompt').inputValue(),last)
   assert.equal(state().size1,'strong')
   assert.equal(await q('other-readings').isVisible(),false)
   const jump=await exportMotion()
   assert.ok(!jump.bin.equals(auto.bin))
   await page.reload()
   await selected(-1)
   assert.equal(state().plan,'jump')
   assert.ok((await exportMotion()).bin.equals(jump.bin),'stale animation saved')
   await layout()
   console.log(width,'passed',chosen,'VRMA',auto.bytes.length,'latest',jump.bytes.length,'asset requests',downloads.length)
  }catch(e){
   console.error('failed',width,state(),await q('status').textContent(),await q('feedback').textContent(),errors,downloads)
   await screenshot('failure')
   throw e
  }finally{await page.close()}
 }
}finally{
 await browser?.close()
 await server?.close()
}

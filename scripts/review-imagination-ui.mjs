// After npm run build:service, run without an argument or pass a published URL.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {preview} from 'vite'

const server=process.argv[2]?null:await preview({configFile:false,build:{outDir:'artifacts/motion-note'},preview:{host:'127.0.0.1',port:0}})
const url=process.argv[2]??server.resolvedUrls.local[0]
const dir='artifacts/imagination-ui'
mkdirSync(dir,{recursive:true})
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 for(const width of [390,1360]){
  const mobile=width===390
  const p=await browser.newPage({viewport:{width,height:840},hasTouch:mobile,isMobile:mobile})
  const q=id=>p.locator('#'+id),errors=[]
  const press=button=>mobile?button.tap():button.click()
  const state=()=>Object.fromEntries(new URLSearchParams(new URL(p.url()).hash.slice(1)))
  p.on('pageerror',e=>errors.push(e.message))
  p.on('websocket',ws=>errors.push('websocket '+new URL(ws.url()).origin))
  p.on('request',request=>{
   const target=new URL(request.url())
   if(/^https?:$/.test(target.protocol)&&(target.origin!==new URL(url).origin||request.method()!=='GET'||target.pathname.endsWith('/plan')))
    errors.push(request.method()+' '+target.origin+target.pathname)
  })
  const layout=async()=>{
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow at '+width)
   assert.ok(await p.locator('#takes button:visible, #consult button:visible').evaluateAll(buttons=>
    buttons.every(b=>b.scrollWidth<=b.clientWidth+1)),'a visible button overflows')
   assert.deepEqual(errors,[])
  }
  const ready=async()=>{
   await q('save:enabled').waitFor({timeout:60000})
   assert.equal(await q('feedback').isVisible(),false)
   await layout()
  }
  const capture=async(name,anchor)=>{
   await press(q('peak'))
   await q(anchor).scrollIntoViewIfNeeded()
   await p.screenshot({path:dir+'/'+width+'-'+name+'.png',animations:'disabled'})
  }
  // Save may still be enabled for the previous take when a new click starts.
  // Require a new recipe, including when only the speed of one scene changes.
  const change=async(label,button,plan)=>{
   const prior=new URL(p.url()).hash
   await press(button)
   await p.waitForFunction(old=>location.hash!==old||!!document.querySelector('#feedback:not([hidden])'),prior,{timeout:60000})
   await ready()
   const result=state()
   assert.equal(result.motion,'routine')
   assert.equal(result.plan,plan,label)
   console.log(width,label,result.plan)
   return result
  }
  const follow=async(text,plan)=>{
   await q('follow').fill(text)
   return change(text,q('consult button[type=submit]'),plan)
  }
  const selected=async index=>{
   const choices=q('takes button')
   await choices.first().waitFor()
   assert.equal(await choices.count(),3)
   for(let i=0;i<3;i++){
    assert.ok(await choices.nth(i).isVisible())
    assert.equal(await choices.nth(i).getAttribute('aria-pressed'),String(i===index))
   }
  }
  const save=async()=>{
   const [download]=await Promise.all([p.waitForEvent('download'),press(q('save'))])
   assert.match(download.suggestedFilename(),/\.vrma$/i)
   const bytes=readFileSync(await download.path())
   assert.equal(bytes.toString('ascii',0,4),'glTF')
   const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
   assert.ok(gltf.extensions.VRMC_vrm_animation)
   assert.ok(gltf.animations[0].channels.length)
   return bytes
  }
  try{
   await p.goto(url)
   await ready()
   const text='なんかムカつく感じの喜び方を作って'
   await q('prompt').fill(text)
   const draft=await change(text,q('generate'),'cheer.proud-turn-wave.proud.sway')
   await selected(0)
   await capture('suggestions','takes')
   await change('控えめに',q('takes button').filter({hasText:'控えめに'}),'turn-reach.proud')
   await selected(1)
   await capture('quiet','takes')
   assert.deepEqual(await change('元に戻す',q('undo'),draft.plan),draft)
   await selected(0)
   const shy=await follow('最後は照れ隠しに','cheer.proud-turn-scratch.turn')
   for(const [key,value] of Object.entries(draft))if(/[12]$/.test(key))assert.equal(shy[key],value,key)
   assert.equal(shy.beats3,undefined)
   await capture('replacement','consult')
   const cut=await follow('最後を削除','cheer.proud-turn')
   assert.ok(!Object.keys(cut).some(k=>k.endsWith('3')))
   const shocked=await follow('最初に驚きを追加','shock-cheer.proud-turn')
   assert.equal(shocked.rate3,cut.rate2)
   const final=await follow('最後の間を長く',shocked.plan)
   assert.deepEqual(final,{...shocked,rate3:'slow'})
   await capture('revised','consult')
   const saved=await save()
   await p.reload()
   await ready()
   assert.deepEqual(state(),final)
   await q('follow').fill('逆立ち')
   await press(q('consult button[type=submit]'))
   await q('feedback').waitFor()
   assert.ok((await q('feedback').innerText()).trim())
   assert.deepEqual(state(),final)
   assert.ok(await q('save').isEnabled())
   await capture('rejected','feedback')
   assert.ok((await save()).equals(saved),'reload or rejected edit changed the exported animation')
   await layout()
   console.log(width,'VRMA bytes',saved.length,'reload and rejection preserved the export')
  }catch(e){
   console.error('failed',width,state(),await q('status').textContent(),await q('feedback').textContent(),errors)
   await p.screenshot({path:dir+'/'+width+'-failure.png'})
   throw e
  }finally{await p.close()}
 }
}finally{
 await browser?.close()
 await server?.close()
}

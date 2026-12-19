// Run only against our loopback build and a permitted short-legged VRM 0.x.
// Confirm that the UI uses the measured, per-file trajectory and that no
// information about the local rig travels in the shareable recipe.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {Box3} from 'three'
import {createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {chromium} from 'playwright'
import {preview} from 'vite'
import {localRig} from './local-rig.mjs'
import {flipProfile,fitFlips} from '../service/flip-fit.mjs'

const {vrm,unpack}=await localRig()
const profile=flipProfile(vrm,new Box3().setFromObject(vrm.scene).max.y)
assert.ok(profile,'Requires a VRM with short legs')
const out='artifacts/air/fit-ui/'
mkdirSync(out,{recursive:true})
const server=await preview({configFile:false,publicDir:false,build:{outDir:'artifacts/motion-note'},preview:{host:'127.0.0.1',port:0}})
const url=server.resolvedUrls.local[0]
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--ignore-gpu-blocklist','--enable-gpu','--disable-background-networking']})
 for(const width of (process.env.AIR_WIDTHS?.split(',').map(Number)??[390,1280,320])){
  const touch=width<=760
  const page=await browser.newPage({viewport:{width,height:width===320?568:840},isMobile:touch,hasTouch:touch,serviceWorkers:'block',acceptDownloads:true})
  page.setDefaultTimeout(40000)
  const errors=[]
  const q=id=>page.locator('#'+id)
  const press=id=>touch?q(id).tap():q(id).click()
  await page.context().route('**/*',route=>{
   const r=route.request(),u=r.url()
   if(u.startsWith('blob:')||u.startsWith('data:')||u.startsWith(url)&&r.method()==='GET')return route.continue()
   errors.push('Unexpected request')
   return route.abort()
  })
  page.on('pageerror',e=>errors.push(e.message))
  page.on('websocket',()=>errors.push('WebSocket'))
  const state=async(active,available=true)=>{
   assert.equal(await q('body-fit').isVisible(),available)
   assert.equal(await q('fit-badge').isVisible(),active)
   if(available){
    assert.equal(await q('fit-flip').isChecked(),active)
    assert.match(await q('fit-info').textContent(),active?/保存するVRMA/:/標準版を再生/)
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   assert.ok(await q('save').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'save label overflow')
   assert.deepEqual(errors,[])
  }
  const file=async(id,name,isFit=false)=>{
   const [d]=await Promise.all([page.waitForEvent('download'),press(id)])
   const ext=id==='save'?'.vrma':'.png'
   assert.ok(d.suggestedFilename().endsWith(ext))
   assert.equal(d.suggestedFilename().endsWith('-fit.vrma'),isFit)
   const path=out+width+'-'+name+ext
   await d.saveAs(path)
   return readFileSync(path)
  }
  const shot=async name=>{
   await q('body-fit').evaluate(el=>el.scrollIntoView({block:'center'}))
   await page.screenshot({path:out+width+'-'+name+'.png',animations:'disabled'})
  }
  const ready=async plan=>{
   await page.waitForFunction(value=>{
    const p=new URLSearchParams(location.hash.slice(1))
    return p.get('plan')===value&&!document.getElementById('save').disabled
   },plan,{timeout:120000})
   await q('generation').waitFor({state:'hidden'})
  }
  const generate=async(text,plan)=>{
   await q('prompt').fill(text)
   await press('generate:enabled')
   await ready(plan)
  }
  const compare=async(raw,fit,n)=>{
   const {v,...intent}=Object.fromEntries(new URLSearchParams(new URL(page.url()).hash.slice(1)))
   assert.equal(v,'1')
   const play=async b=>createVRMAnimationClip((await unpack(b)).userData.vrmAnimations[0],vrm)
   const clip=await play(raw)
   const expected=fitFlips(vrm,profile,clip,intent,raw)
   assert.equal(expected.ranges.length,n)
   expected.apply(true)
   const actual=await play(fit)
   assert.equal(clip.tracks.length,actual.tracks.length)
   let worst=0
   for(const [i,t] of clip.tracks.entries()){
    const other=actual.tracks[i]
    assert.equal(t.name,other.name)
    assert.deepEqual(t.times,other.times)
    assert.equal(t.values.length,other.values.length)
    for(let j=0;j<t.values.length;j++)worst=Math.max(worst,Math.abs(t.values[j]-other.values[j]))
   }
   assert.ok(worst<1e-6,String(worst))
   console.log(width,intent.plan,'retargeted max error',worst)
  }
  try{
   await page.goto(url)
   await q('save:enabled').waitFor({timeout:120000})
   await generate('前宙','flip')
   const address=page.url()
   await state(false,false)
   const raw=await file('save','front')
   await q('file').setInputFiles(process.env.AIR_VRM)
   await q('reset').waitFor()
   await state(true)
   await press('peak')
   await press('views [data-angle="35"]')
   const at=await q('current').textContent()
   const fit=await file('save','front-fit',true)
   await compare(raw,fit,1)
   const first=await file('photo','on')
   await shot('enabled')
   await press('fit-flip')
   await state(false)
   await shot('disabled')
   assert.equal(await q('current').textContent(),at)
   assert.ok(raw.equals(await file('save','off')))
   assert.ok(!first.equals(await file('photo','off')),'same photograph')
   await press('fit-flip')
   await state(true)
   assert.equal(await q('current').textContent(),at)
   assert.ok(fit.equals(await file('save','on-again',true)))
   await file('photo','again')
   assert.equal(page.url(),address)
   await press('reset')
   await state(false,false)
   assert.ok(raw.equals(await file('save','reset')))
   await generate('前宙、拍手してから後方宙返り','flip-clap-flip')
   const both=await file('save','both')
   const link=page.url()
   await q('file').setInputFiles(process.env.AIR_VRM)
   await q('reset').waitFor()
   await state(true)
   await compare(both,await file('save','both-fit',true),2)
   assert.equal(page.url(),link)
   await generate('ジャンプ','jump')
   await state(false,false)
   const jump=await file('save','ordinary')
   await press('reset')
   assert.ok(jump.equals(await file('save','ordinary-reset')))
   assert.deepEqual(errors,[])
   console.log(width,'ok')
  }catch(e){
   await page.screenshot({path:out+width+'-fail.png'})
   console.log((await q('feedback').textContent()).slice(0,150))
   throw e
  }finally{
   await page.context().close()
  }
 }
}finally{
 await browser?.close()
 await server.close()
}

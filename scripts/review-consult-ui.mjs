// After npm run build:service, run without an argument or pass a published URL.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {preview} from 'vite'

const server=process.argv[2]?null:await preview({configFile:false,build:{outDir:'artifacts/motion-note'},preview:{host:'127.0.0.1',port:0}})
const url=process.argv[2]??server.resolvedUrls.local[0]
const dir='artifacts/consult-ui'
mkdirSync(dir,{recursive:true})
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 for(const width of [390,1360]){
  const p=await browser.newPage({viewport:{width,height:840},hasTouch:width===390,isMobile:width===390})
  const q=id=>p.locator('#'+id),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{
   const target=new URL(r.url())
   if(/^https?:$/.test(target.protocol)&&(target.origin!==new URL(url).origin||r.method()!=='GET'||target.pathname.endsWith('/plan')))errors.push(target.pathname)
  })
  const state=()=>Object.fromEntries(new URLSearchParams(p.url().split('#')[1]))
  const ready=async()=>{
   await q('save:enabled').waitFor({timeout:45000})
   assert.equal(await q('feedback').isVisible(),false)
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  const run=async(text,plan,props={},edit=false)=>{
   await q(edit?'follow':'prompt').fill(text)
   const button=q(edit?'consult button[type=submit]':'generate')
   if(width===390)await button.tap()
   else await button.click()
   await ready()
   console.log(width,text,state().plan)
   for(const [k,v] of Object.entries({plan,...props}))assert.equal(state()[k],v,text+' '+k)
  }
  const shot=async name=>{
   await q('peak').click()
   await q('consult').scrollIntoViewIfNeeded()
   await p.screenshot({path:dir+'/'+width+'-'+name+'.png'})
   const [d]=await Promise.all([p.waitForEvent('download'),q('save').click()])
   const b=readFileSync(await d.path())
   assert.equal(b.toString('ascii',0,4),'glTF')
   const gltf=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
   assert.ok(gltf.extensions.VRMC_vrm_animation)
   console.log(name,b.length)
  }
  try{
   await p.goto(url)
   await ready()
   await run('波動拳','release')
   await shot('windup')
   await run('もっと溜めて、撃ったあと自分も吹っ飛ぶ感じで','release',{hold1:'long',recoil1:'big'},true)
   await run('反対側から','release',{hold1:'long',hand1:'left',recoil1:'big'},true)
   await run('親友が元気？って手を振りながら来た','approach')
   await shot('friend')
   await run('左手にして','approach',{hand1:'left'},true)
   await run('迎える側にして','approach',{hand1:'left',role1:'reply'},true)
   await run('ジャンプ','jump',{beats1:'1'})
   await run('もっと高く','jump',{size1:'strong',beats1:'1'},true)
   await run('そのまま2回','jump',{size1:'strong',beats1:'2'},true)
   await shot('jump')
   assert.ok(await q('options').evaluate(el=>Array.from(el.querySelectorAll('button')).every(b=>b.scrollWidth<=b.clientWidth+1)))
   await q('changes button').filter({hasText:'着地を柔らかく'}).click()
   await ready()
   assert.equal(state().landing1,'soft')
   await q('undo').click()
   await ready()
   assert.equal(state().landing1,undefined)
   assert.equal(state().size1,'strong')
   const prior=state()
   await p.reload()
   await ready()
   assert.deepEqual(state(),prior)
   await run('ジャンプしてください','jump',{beats1:'1'})
   await run('会心の一発ギャグで会場がシーン','open.proud-shock-scratch.turn')
   await run('最後だけゆっくり','open.proud-shock-scratch.turn',{rate3:'slow',rate2:'fast'},true)
   await run('手を振りながら近づいて、それからジャンプしてから波動拳','approach-jump-release',{beats2:'1'})
   await run('最後だけ溜めを長くして','approach-jump-release',{beats2:'1',hold3:'long'},true)
   assert.deepEqual(errors,[])
  }catch(e){
   console.error('failed',state(),await q('status').textContent(),await q('feedback').textContent(),errors)
   await p.screenshot({path:dir+'/failure.png'})
   throw e
  }finally{await p.close()}
 }
}finally{
 await browser?.close()
 await server?.close()
}

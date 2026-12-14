// Run against the built app to avoid dev-server/HMR traffic.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {preview} from 'vite'

const server=process.argv[2]?null:await preview({
 configFile:false,build:{outDir:'artifacts/motion-note'},preview:{host:'127.0.0.1',port:0}
})
const url=process.argv[2]??server.resolvedUrls.local[0]
const dir='artifacts/director-ui'
mkdirSync(dir,{recursive:true})
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 for(const width of [390,1360]){
  const page=await browser.newPage({viewport:{width,height:840}})
  const errors=[],q=id=>page.locator('#'+id)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{
   const dst=new URL(r.url())
   if(/^https?:$/.test(dst.protocol)&&(dst.origin!==new URL(url).origin||r.method()!=='GET'||dst.pathname.endsWith('/plan')))
    errors.push(r.method()+' '+dst.origin+dst.pathname)
  })
  const ready=()=>q('save:enabled').waitFor({timeout:60000})
  async function submit(text){
   await q('prompt').fill(text)
   await q('generate').click()
   await ready()
  }
  async function save(){
   const [d]=await Promise.all([page.waitForEvent('download'),q('save').click()])
   const bytes=readFileSync(await d.path())
   assert.equal(bytes.toString('ascii',0,4),'glTF')
   return createHash('sha256').update(bytes).digest('hex')
  }
  await page.goto(url)
  await ready()
  assert.equal(await q('direct-ai').count(),0)
  await submit('ドヤ顔でステージに立ったらズボンの値札を見られた')
  const scenes=q('options .step-title')
  assert.match(await q('critique-text').textContent(),/落胆.*照れ隠し/)
  assert.match(await scenes.last().textContent(),/照れ隠し/)
  await q('compare-cut').scrollIntoViewIfNeeded()
  await page.screenshot({path:dir+'/'+width+'.png'})
  const revised=await save()
  await q('compare-cut').click()
  await ready()
  assert.match(await scenes.last().textContent(),/落胆/)
  assert.notEqual(await save(),revised)
  await q('compare-cut').click()
  await ready()
  assert.equal(await save(),revised)
  await q('options button').filter({hasText:'ゆっくり'}).first().click()
  await ready()
  assert.equal(await q('critique').isVisible(),false)
  await submit('会心の一発ギャグで会場がシーン')
  assert.equal(await scenes.count(),3)
  await submit('絶望のどん底からまさかの大逆転')
  assert.equal(await scenes.count(),2)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log(width,revised)
  await page.close()
 }
}finally{
 await browser?.close()
 await server?.close()
}

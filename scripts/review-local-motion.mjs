import {serve} from './serve-local-motion.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const out='artifacts/sprong-ui/dual/'
mkdirSync(out,{recursive:true})
const stop=await serve()
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 const page=await browser.newPage({viewport:{width:1360,height:840}})
 const events=[],requests=[],errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.context().on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url())})
 page.on('response',async r=>{if(r.url().endsWith('/local/vote'))events.push(await r.json())})
 await page.goto('http://127.0.0.1:5267/')
 const ready=()=>page.locator('#save:enabled').waitFor({timeout:70000})
 await ready()
 const start=Date.now()
 await page.fill('#prompt','なんかムカつく感じの喜び方を作って')
 await page.click('#generate')
 await page.locator('#generation').getByText(/Qwen/).waitFor({timeout:8000})
 await page.screenshot({path:out+'director.png'})
 await page.locator('#generation').getByText(/SmolLM2/).waitFor({timeout:25000})
 await page.screenshot({path:out+'critic.png'})
 await ready()
 const note=await page.locator('#jury-note').textContent()
 console.log('elapsed',Date.now()-start,'responses',events,note)
 assert.deepEqual(events.map(e=>e.model),['qwen2.5:0.5b','qwen2.5:0.5b','smollm2:135m','smollm2:135m'])
 assert.ok(note.includes('Qwen'))
 const [file]=await Promise.all([page.waitForEvent('download'),page.click('#save')])
 await file.saveAs(out+'motion.vrma')
 await page.locator('#jury-note').scrollIntoViewIfNeeded()
 await page.screenshot({path:out+'advice.png'})
 await page.fill('#prompt','ジャンプ')
 await page.click('#generate')
 await ready()
 assert.equal(events.length,4)
 assert.deepEqual(errors,[])
 assert.ok(requests.every(url=>url.startsWith('http://127.0.0.1:5267/')&&!/gguf|wasm/i.test(url)))
 console.log('OK',requests.length,'all loopback')
}finally{
 await browser?.close()
 await stop()
}

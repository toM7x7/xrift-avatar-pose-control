// Capture the idle comparison page (idle.html) for local VRMs: front / side / three-quarter at
// a few loop times, with arm angles and foot heights for both clips.
// Avatars are read from disk by the browser only; images and numbers go to local-assets/ (git-ignored).
// Usage: node scripts/idle-capture.mjs --vrm path [--vrm path ...] [--url http://127.0.0.1:5231/idle.html] [--times 0,2,4,6] [--views front,side,three]
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {join,resolve,basename} from 'node:path'

const args=process.argv.slice(2),opt=(n,f)=>{const i=args.indexOf('--'+n);return i<0?f:args[i+1]}
const vrms=[];for(let i=0;i<args.length;i++)if(args[i]==='--vrm')vrms.push(resolve(args[i+1]))
const url=opt('url','http://127.0.0.1:5231/idle.html'),times=opt('times','0,2,4,6').split(',').map(Number),views=opt('views','front,side,three').split(',')
const out=resolve(opt('out',join(import.meta.dirname,'..','local-assets','idle')));mkdirSync(out,{recursive:true})
const exe=join(process.env.LOCALAPPDATA??'','ms-playwright','chromium-1243','chrome-win64','chrome.exe')
const browser=await chromium.launch({executablePath:existsSync(exe)?exe:undefined,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu','--mute-audio']})
const page=await browser.newPage({viewport:{width:1400,height:900},deviceScaleFactor:1})
const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await page.goto(url);await page.waitForFunction(()=>window.__idle?.ready,null,{timeout:30000})
const missing=await page.evaluate(()=>window.__idle.info().slots.filter(s=>!s.loaded).map(s=>s.label))
if(missing.length){await browser.close();throw new Error('VRMA missing: '+missing.join(', '))}
const report={}
for(const [i,file] of vrms.entries()){
 const label='A0'+(i+1)
 await page.setInputFiles('#vrm',file)
 await page.waitForFunction(name=>{const i=window.__idle.info();return i.vrm===name&&i.actors.length===i.slots.length&&i.slots.length>0},basename(file),{timeout:60000});await page.waitForTimeout(300)
 const entry=report[label]={file:basename(file).replace(/\.vrm$/i,'').slice(0,3)+'…',frames:[]}
 for(const t of times){
  await page.evaluate(t=>window.__idle.setTime(t),t)
  const info=await page.evaluate(()=>window.__idle.info())
  entry.frames.push({t,meta:info.actors[0].meta,arms:info.actors.map(a=>({label:a.label,...a.arms})),ground:info.actors.map(a=>a.ground)})
  for(const v of views){await page.evaluate(v=>{window.__idle.setView(v);window.__idle.setTime(window.__idle.info().time)},v);await page.locator('#view').screenshot({path:join(out,`${label}-${v}-t${t}.png`)})}
 }
 const f0=entry.frames[0]
 console.log(label,'meta',f0.meta,'arms',f0.arms.map(a=>`${a.label}: L ${a.left.abd.toFixed(1)}°/${a.left.elbow.toFixed(1)}° R ${a.right.abd.toFixed(1)}°/${a.right.elbow.toFixed(1)}°`).join(' | '))
 console.log('   ground t0',f0.ground.map(g=>`sole ${g.soleMm.toFixed(1)} mm feet ${g.footMm.map(x=>x.toFixed(1)).join('/')}`).join(' | '))
}
writeFileSync(join(out,'report.json'),JSON.stringify({url,times,views,report,errors},null,1))
if(errors.length)console.log('page errors:',errors.slice(0,5))
await browser.close()

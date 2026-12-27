// Reproduce the contact sheets against a local build. Requires a local VRM
// you have permission to photograph. Save only to ignored artifacts/.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium} from 'playwright'
import {build,preview} from 'vite'
import {referenceTakes,edgeTakes,hoverTakes,kickTakes,signalTakes,airShots} from './aerial-gallery.mjs'
import {clapTakes,clapShots} from './clap-gallery.mjs'
import {endingTakes,endShots} from './ending-gallery.mjs'

const [which,tag]=process.argv.slice(2)
assert.match(tag??'',/^[a-z0-9_-]+$/i)
assert.ok(process.env.AIR_VRM,'Point AIR_VRM at a permitted avatar')
// Reuse the same phase and camera presets across body types. Every
// reference here has been photographed and audited on the human model.
const character=['character','plop','knock','worry','refuse','comfort'].includes(which)
const jets=['jet-scenes','jet','airdash','glide','airswim'].includes(which)
const sky=['sky-scenes','sky','skybeat','floatbeat','spinkick'].includes(which)
const rows=which==='nuance-meet'?(await import('./encounter-gallery.mjs')).encounterShots():
 which==='nuance-links'?(await import('./nuance-gallery.mjs')).nuanceCuts():
 which==='nuance'||which==='nuance-edges'?
 (await import('./nuance-gallery.mjs')).nuanceShots(which==='nuance'?undefined:(await import('./nuance-gallery.mjs')).nuanceTakes.slice(8)):
 which==='pulse'?(await import('./pulse-gallery.mjs')).pulseShots():
 which==='pulse-scenes'?(await import('./pulse-scenes.mjs')).pulseSceneShots():
 which==='stride-scenes'?(await import('./stride-scenes.mjs')).strideSceneShots():
 which==='stride'?(await import('./stride-gallery.mjs')).strideShots():
 which==='kneel'?(await import('./kneel-gallery.mjs')).kneelShots():which==='string-scenes'?(await import('./strings-scenes.mjs')).stringSceneShots():which==='strings'?(await import('./strings-gallery.mjs')).stringShots():which==='court-scenes'?(await import('./court-scenes.mjs')).gameShots():which==='invert-flight'?(await import('./invert-flight.mjs')).flightShots():
 which==='comeback'?(await import('./comeback-gallery.mjs')).comebackShots():which==='court'?(await import('./court-gallery.mjs')).courtShots():
 which==='invert-scenes'?(await import('./invert-scenes.mjs')).invertSceneShots():
 which==='gravity'?(await import('./gravity-gallery.mjs')).gravityShots():
 which==='invert'?(await import('./invert-gallery.mjs')).invertShots():
 which==='balance-finales'?(await import('./balance-scenes.mjs')).balanceFinales():
 which==='balance'?(await import('./balance-gallery.mjs')).balanceShots():
 which==='balance-scenes'?(await import('./balance-scenes.mjs')).balanceScenes():
 which==='music-scenes'?(await import('./music-scenes.mjs')).musicScenes():
 which==='music'?(await import('./music-gallery.mjs')).musicShots():
 which==='waltz'?(await import('./waltz-gallery.mjs')).waltzShots():
 which==='hero-scenes'?(await import('./hero-scenes.mjs')).heroScenes():
 which==='hero'?(await import('./hero-gallery.mjs')).heroShots():
 which==='cast'?(await import('./cast-gallery.mjs')).castShots():
 which==='sky-scenes'?(await import('./sky-scenes.mjs')).skyScenes():sky?(await import('./sky-gallery.mjs')).skyShots(which==='sky'?null:which):which==='jet-scenes'?(await import('./jet-scenes.mjs')).jetScenes():
 jets?(await import('./jet-gallery.mjs')).jetShots(which==='jet'?null:which):which==='landings'?(await import('./landing-gallery.mjs')).landingShots():which==='fall'?(await import('./landing-gallery.mjs')).reactionLandings(process.argv.includes('--soft')):character?(await import('./character-gallery.mjs')).characterShots(which==='character'?null:which):
 which==='contact'?(await import('./contact-gallery.mjs')).contactShots():
 ['duck','bump'].includes(which)?(await import('./bump-gallery.mjs')).bumpShots(which==='duck'):which==='mime'?(await import('./mime-gallery.mjs')).mimeShots():which==='links'?(await import('./link-gallery.mjs')).linkShots():which==='finish'?(await import('./finish-gallery.mjs')).finishShots():which==='rig'?[
  ...[...referenceTakes,hoverTakes[1],kickTakes[0]].map(airShots),
  ...clapTakes.filter(r=>r.beats1==='2').map(clapShots)
 ]:which==='endings'?endingTakes.map(r=>endShots(r.intent)):
 ['reactions','clap'].includes(which)?JSON.parse(readFileSync('artifacts/air/'+which+'.json','utf8')):
 ({standard:referenceTakes,edges:edgeTakes,kick:kickTakes,hover:hoverTakes,signal:signalTakes})[which]?.map(airShots)
assert.ok(rows?.length,'Choose nuance, nuance-edges, nuance-links, nuance-meet, standard, edges, kick, hover, signal, endings, pulse, pulse-scenes, stride, stride-scenes, strings, string-scenes, kneel, finish, links, mime, duck, bump, contact, character, jet, jet-scenes, sky, sky-scenes, cast, hero, hero-scenes, music, music-scenes, court, comeback, court-scenes, gravity, invert, invert-scenes, invert-flight, balance, balance-scenes, landings, reactions, clap or rig')
const out=resolve('artifacts/director-photos',tag)
mkdirSync(out,{recursive:true})
// Teacher builds are local and must never overwrite the website or Pages.
const teacher=process.argv.includes('--teacher')
const burst=process.argv.includes('--burst')
const angles=process.argv.includes('--left-only')?[-35]:process.argv.includes('--both-sides')?[0,35,90,-35]:[0,35,90]
const outDir=teacher?'artifacts/air/rehearsal-'+tag:'artifacts/motion-note'
if(teacher)await build({root:'service',logLevel:'error',define:{__MOTION_NOTE_ONLY__:'undefined',__AIR_TEACHERS__:'true'},
 build:{outDir:resolve(outDir),emptyOutDir:true,reportCompressedSize:false,minify:false}})
const server=await preview({configFile:false,publicDir:false,build:{outDir},preview:{host:'127.0.0.1',port:0}})
let browser
const pad=n=>String(n+1).padStart(2,'0')
const manifest=[],errors=[]
try{
 const url=server.resolvedUrls.local[0]
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--ignore-gpu-blocklist','--enable-gpu','--disable-background-networking']})
 const page=await browser.newPage({viewport:{width:1200,height:808},deviceScaleFactor:which==='rig'?1:1.5,serviceWorkers:'block',acceptDownloads:true})
 const q=id=>page.locator('#'+id)
 await page.context().route('**/*',route=>{
  const req=route.request(),u=req.url()
  if(u.startsWith('blob:')||u.startsWith('data:')||u.startsWith(url)&&req.method()==='GET')return route.continue()
  errors.push('Unexpected request')
  return route.abort()
 })
 page.on('pageerror',e=>errors.push(e.message))
 page.on('websocket',()=>errors.push('WebSocket'))
 const ready=()=>q('save:enabled').waitFor({timeout:120000})
 // A large contact sheet uses the same buttons and download events.
 // Skip Playwright's pointer positioning, keeping a full render after
 // each angle change. Interactive smoke tests use the ordinary path.
 const tap=button=>burst?button.evaluate(el=>el.click()):button.click()
 const download=async(id,file)=>{
  const [d]=await Promise.all([page.waitForEvent('download'),tap(q(id))])
  await d.saveAs(out+'/'+file)
 }
 await page.addInitScript(()=>{
  window.renders=[]
  window.Worker=class extends Worker {
   constructor(...args){
    super(...args)
    this.addEventListener('message',({data})=>{
     if(data?.bytes||data?.error)window.renders.push({plan:data.intent?.plan,error:data.error})
    })
   }
  }
 })
 page.setDefaultNavigationTimeout(120000)
 await page.goto(url)
 await ready()
 await q('file').setInputFiles(resolve(process.env.AIR_VRM))
 await q('reset').waitFor()
 for(const [i,{intent,title,seconds,phases}] of rows.entries()){
  if(which.startsWith('pulse')&&(i+1<Number(process.env.PULSE_FROM||1)||i+1>(Number(process.env.PULSE_TO)||rows.length)))continue
  const id=pad(i)
  const n=await page.evaluate(()=>window.renders.length)
  await page.goto(url+'#'+new URLSearchParams({v:'1',...intent}))
  await page.waitForFunction(count=>window.renders.length>count,n,{timeout:120000})
  const job=await page.evaluate(()=>window.renders.at(-1))
  assert.equal(job.error,undefined)
  assert.equal(job.plan,intent.plan)
  await ready()
  assert.deepEqual(errors,[])
  await q('generation').waitFor({state:'hidden'})
  assert.ok(await q('reset').isVisible())
  // A stale build can otherwise silently capture the uncorrected pose.
  // The plop intentionally releases the feet. Never lock it to the floor.
  if(which==='music'&&process.argv.includes('--fit')){
   assert.equal(await q('body-fit').isVisible(),intent.plan==='violin','violin fitting unavailable')
   if(intent.plan==='violin')assert.match(await q('fit-name').textContent(),/弦と手/)
  }
  if(character&&process.argv.includes('--fit')){
   assert.equal(await q('body-fit').isVisible(),intent.plan!=='plop','rebuild the current editor before shooting')
  }
  if((character||jets||sky||which==='music-scenes'||which==='music'||which==='hero'||which==='hero-scenes'||['nuance','nuance-edges','nuance-links','nuance-meet','cast','contact','bump','mime','landings','fall','balance','balance-scenes','balance-finales','pulse','pulse-scenes','stride','stride-scenes','kneel','string-scenes','strings','court','comeback','court-scenes','invert','gravity','invert-scenes','invert-flight'].includes(which))&&await q('body-fit').isVisible()){
   const on=process.argv.includes('--fit')
   await q('fit-flip').setChecked(on)
   assert.equal(await q('fit-badge').isVisible(),on)
  }
  await download('save',id+'.vrma')
  const digest=createHash('sha256').update(readFileSync(out+'/'+id+'.vrma')).digest('hex')
  const times=seconds.map((time,n)=>({time,name:phases[n]}))
  for(const [j,{time}] of times.entries()){
   await q('seek').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input',{bubbles:true}))},time)
   assert.ok(Math.abs(Number(await q('current').textContent())-time)<.015)
   for(const angle of angles){
    const v=page.locator('[data-angle="'+angle+'"]')
    await tap(v)
    assert.equal(await v.getAttribute('aria-pressed'),'true')
    await page.evaluate(async count=>{for(let n=0;n<count;n++)await new Promise(requestAnimationFrame)},burst?2:4)
    await download('photo',id+'-'+pad(j)+'-'+angle+'.png')
   }
  }
  assert.deepEqual(errors,[])
  manifest.push({intent,title,times,digest})
  writeFileSync(out+'/manifest.json',JSON.stringify(manifest,null,2)+'\n')
  console.log(id,intent.plan,digest.slice(0,10))
 }
}finally{
 await browser?.close()
 await server.close()
}

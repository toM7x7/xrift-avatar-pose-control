// node scripts/photograph-masters.mjs <run> <vrma-dir> <local.vrm> ...
// Keep all avatar data in this local browser. Vite hook exists only in this process.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {existsSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {masters,makeMaster} from '../src/authoring/masters.mjs'
const [run,dir,...avatars]=process.argv.slice(2)
if(!/^[a-z0-9-]+$/.test(run)||!avatars.length)throw Error('Provide run name, VRMA directory and local VRMs')
const ids=Object.keys(masters).filter(id=>existsSync(join(dir,id+'.vrma')))
if(!ids.length)throw Error('No matching VRMA')
const dest=resolve('local-assets','master-'+run)
mkdirSync(dest,{recursive:true})
const hook=`
window.__sheet=async function(src,views,phases,low){
 playing=false
 const a=actors[0]
 a.mixer.stopAllAction();a.mixer.uncacheRoot(a.vrm.scene)
 await loadAnim(a.slot,src)
 const clip=createVRMAnimationClip(a.slot.anim,a.vrm)
 a.action=a.mixer.clipAction(clip).play()
 renderer.setPixelRatio(1);renderer.setSize(380,380);camera.aspect=1;camera.updateProjectionMatrix()
 const sheet=document.createElement('canvas')
 sheet.width=4*240;sheet.height=views.length*244+28
 const ctx=sheet.getContext('2d')
 ctx.fillStyle='#193748';ctx.fillRect(0,0,sheet.width,sheet.height)
 ctx.fillStyle='white';ctx.font='14px sans-serif'
 const stats=[]
 for(const [i,u] of phases.entries()){
  time=u*clip.duration;apply()
  ctx.fillText(a.slot.label+'   '+time.toFixed(2)+' s',i*240+16,20)
  stats.push({u,ground:ground(a),arms:armAngles(a)})
  for(const [j,v] of views.entries()){
   q.set('cy',String(low?.30:.56));q.set('dist',String(low?1.15:1.04))
   setView(v);renderer.render(scene,camera)
   ctx.drawImage(renderer.domElement,i*240,28+j*244,239,243)
  }
 }
 return {image:sheet.toDataURL('image/png').split(',')[1],stats}
}
`
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5298,hmr:false,watch:null},plugins:[{
 name:'contact-sheets',transform(code,id){if(id.endsWith('/demo/idle-viewer.mjs'))return code+hook}
}]})
await server.listen()
const url=server.resolvedUrls.local[0]
const exe=join(process.env.LOCALAPPDATA??'','ms-playwright','chromium-1243','chrome-win64','chrome.exe')
let browser
try{
 browser=await chromium.launch({executablePath:existsSync(exe)?exe:undefined,args:['--enable-gpu','--ignore-gpu-blocklist','--mute-audio']})
 const page=await browser.newPage()
 page.on('pageerror',e=>console.log('error',e.message))
 await page.route('**/*',r=>{
  const u=r.request().url()
  if(!u.startsWith(url))return r.abort()
  const id=ids.find(x=>u===url+'frames/'+x+'.vrma')
  if(id)return r.fulfill({body:readFileSync(join(dir,id+'.vrma')),contentType:'application/octet-stream'})
  return r.continue()
 })
 await page.goto(url+'idle.html?anims=/frames/'+ids[0]+'.vrma|VRMA')
 await page.waitForFunction(()=>window.__idle?.ready&&window.__sheet!==undefined)
 for(const [n,file] of avatars.entries()){
  await page.setInputFiles('#vrm',resolve(file))
  await page.waitForFunction(name=>window.__idle.info().vrm===name&&window.__idle.info().actors.length===1,file.split(/[\\/]/).at(-1),{timeout:80000})
  for(const id of ids){
   const phases=masters[id].slice(1)
   const result=await page.evaluate(async({id,phases,low})=>window.__sheet('/frames/'+id+'.vrma',['front','three','side'],phases,low),{id,phases,low:!!(makeMaster(id).idle.dogeza||makeMaster(id).idle.masterGround)})
   const p=join(dest,(n+1)+'-'+id)
   writeFileSync(p+'.png',Buffer.from(result.image,'base64'))
   writeFileSync(p+'.json',JSON.stringify(result.stats))
   console.log(n+1,id,result.stats.map(x=>Math.round(x.ground.soleMm)).join('/'))
  }
 }
}finally{await browser?.close();await server.close()}

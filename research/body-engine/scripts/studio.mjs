// Local-only page host for photos and films. Avatars are read from the lab's ignored vrm folder and never leave it.
import {createReadStream,existsSync} from 'node:fs'
import {basename,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {chromium} from 'playwright'
export const HERE=fileURLToPath(new URL('..',import.meta.url)),VRM=resolve(process.env.VRM_DIR??resolve(HERE,'../../../xrift-avatar-pose-control/vrm')),OUT=resolve(HERE,'../../artifacts/body-engine')
export async function open(page='shot.html',{width=1280,height=720,routes={}}={}){
 const server=await createServer({configFile:false,root:resolve(HERE,'viewer'),logLevel:'error',server:{host:'127.0.0.1',port:0,fs:{allow:[resolve(HERE,'../..')]},hmr:false,watch:null},optimizeDeps:{include:['three','@pixiv/three-vrm','three/addons/loaders/GLTFLoader.js']},cacheDir:resolve(OUT,'vite-cache'),
  plugins:[{name:'local',configureServer(s){s.middlewares.use((q,r,next)=>{const u=decodeURIComponent(q.url.split('?')[0])
   if(u.startsWith('/vrm/')){const f=resolve(VRM,basename(u));if(!existsSync(f)){r.statusCode=404;return r.end()}return createReadStream(f).pipe(r)}
   for(const k in routes)if(u===k)return routes[k](q,r)
   next()})}}]})
 await server.listen()
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--ignore-gpu-blocklist','--enable-gpu','--use-angle=d3d11','--mute-audio']}),p=await browser.newPage({viewport:{width,height}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(server.resolvedUrls.local[0]+page);await p.waitForFunction(()=>window.ready,null,{timeout:60000})
 return {page:p,errors,close:async()=>{await browser.close();await server.close()}}
}

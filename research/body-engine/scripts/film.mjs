// node scripts/film.mjs out.mp4 [scale] [fps] [scenes] — render the comparison film scene by scene, three at a time.
import {homedir} from 'node:os'
import {spawn} from 'node:child_process'
import {mkdirSync,rmSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {OUT,open} from './studio.mjs'
const [,,out='film.mp4',scale='1',fps='60',only]=process.argv,FF=process.env.FFMPEG??resolve(homedir(),'AppData/Roaming/Python/Python313/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe')
const dir=resolve(OUT,'film-parts');mkdirSync(dir,{recursive:true});const all=['walk','speeds','crouch','slip','sneak','waves','waves2','jump'],list=only?only.split(','):all,left=[...list],t0=Date.now()
const run=(a,stdin)=>{const p=spawn(FF,['-y','-loglevel','error',...a],{stdio:[stdin?'pipe':'ignore','inherit','inherit']});p.done=new Promise((ok,no)=>p.on('close',c=>c?no(new Error('ffmpeg '+c)):ok()));return p}
async function lane(){while(left.length){const name=left.shift();let enc;const s=await open('film.html',{width:960,height:540,routes:{'/frame':(q,r)=>{const b=[];q.on('data',d=>b.push(d));q.on('end',()=>{enc.stdin.write(Buffer.concat(b),()=>r.end('ok'))})}}})
 const time=await s.page.evaluate(([n,k])=>window.film.open(n,k),[name,+scale]),n=Math.round(time*fps);enc=run(['-f','image2pipe','-c:v','mjpeg','-framerate',fps,'-i','-','-c:v','libx264','-preset',process.env.PRESET??'medium','-crf',+scale>1?'17':'18','-pix_fmt','yuv420p','-color_range','tv',resolve(dir,name+'.mp4')],true)
 await s.page.evaluate(async([n,f])=>{for(let i=0;i<n;i++)await window.film.shoot(i,f)},[n,+fps]);enc.stdin.end();await enc.done;if(s.errors.length)console.log(name,'ERRORS',s.errors.slice(0,3));await s.close();console.log(name,n,'frames',((Date.now()-t0)/1000).toFixed(0)+'s')}}
await Promise.all([lane(),lane(),lane()])
if(!only){const l=resolve(dir,'list.txt');writeFileSync(l,all.map(n=>`file '${resolve(dir,n+'.mp4').replaceAll('\\','/')}'`).join('\n'));await run(['-f','concat','-safe','0','-i',l,'-c','copy','-movflags','+faststart',resolve(OUT,out)]).done;console.log(out,((Date.now()-t0)/1000).toFixed(0)+'s')}

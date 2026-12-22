// node scripts/look.mjs — open the viewer page like a visitor would, press things, and photograph it.
// args: out.jpg WxH 'js to run in the page' (repeatable)
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {OUT,open} from './studio.mjs'
mkdirSync(OUT,{recursive:true});const [,,...a]=process.argv,s=await open('index.html')
for(let i=0;i<a.length;i+=3){const [w,h]=a[i+1].split('x').map(Number);await s.page.setViewportSize({width:w,height:h});const r=await s.page.evaluate(c=>(0,eval)('(async()=>{'+c+'})()'),a[i+2]);await s.page.waitForTimeout(700);await s.page.screenshot({path:resolve(OUT,a[i]),type:'jpeg',quality:88});console.log(a[i],r??'')}
if(s.errors.length)console.log('ERRORS',s.errors.slice(0,6));await s.close()

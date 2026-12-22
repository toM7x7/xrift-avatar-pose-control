// node scripts/still.mjs prefix scene:t,t,t … — single film frames, for looking closely.
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {OUT,open} from './studio.mjs'
const [,,pre,...jobs]=process.argv;await Promise.all(jobs.map(async j=>{const [n,ts]=j.split(':'),s=await open('film.html',{width:960,height:540});await s.page.evaluate(a=>{window.film.open(a,1)},n);for(const t of ts.split(',')){const u=await s.page.evaluate(t=>{window.film.paint(t);return document.getElementById('o').toDataURL('image/jpeg',.9)},+t);writeFileSync(resolve(OUT,`${pre}-${n}-${t}.jpg`),Buffer.from(u.split(',')[1],'base64'))}if(s.errors.length)console.log(n,s.errors.slice(0,3));await s.close()}))

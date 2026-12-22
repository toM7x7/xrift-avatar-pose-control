// Score every published walking speed with the stored calibration. Speeds marked * were not used to fit.
import {readFileSync,writeFileSync} from 'node:fs'
import {standardBody} from '../../../src/body/body.mjs'
import {ADULT_LEG,planGait} from '../../../src/body/gait.mjs'
import {JOINTS,comRange,compare,legAngles} from '../../../src/body/measure.mjs'
const load=f=>JSON.parse(readFileSync(new URL('../data/'+f,import.meta.url)))
const ref=load('gait-reference.json').walk,cal=load('calibration.json'),b=standardBody(),show=process.argv.includes('--curves'),out=[]
console.log('speed  T    duty | rms SD  hip/knee/ankle deg      within 2SD | com x,y,z cm')
for(const r of ref){const g=planGait(b,{speed:r.speed*Math.sqrt(b.leg/ADULT_LEG),set:cal.set,bare:true}),a=legAngles(g),c=compare(a,r,cal.zero),cm=['x','y','z'].map(k=>+(comRange(g,k)*100).toFixed(1))
 out.push({speed:r.speed,fitted:cal.speeds.includes(r.speed),T:g.T,duty:g.duty,rmsSd:c.rmsSd,joints:Object.fromEntries(JOINTS.map(j=>[j,c[j]])),com:cm,angles:a})
 console.log(String(r.speed).padEnd(5)+(cal.speeds.includes(r.speed)?' ':'*'),g.T.toFixed(2),g.duty.toFixed(3),'|',c.rmsSd.toFixed(2),JOINTS.map(j=>c[j].rmsDeg.toFixed(1)).join('/'),'  ',JOINTS.map(j=>(c[j].within2sd*100).toFixed(0)+'%').join(' '),'|',cm.join(' '))
 if(show&&[.8,1.2,1.6].includes(r.speed))for(const j of JOINTS){const l=v=>Array.from({length:21},(_,i)=>v(i*5).toFixed(0).padStart(4)).join('');console.log(' ',j.padEnd(6),'ours',l(i=>a[j][i]+cal.zero[j]));console.log(' ',' '.repeat(6),'ref ',l(i=>r[j].m[i]))}}
writeFileSync(new URL('../data/score.json',import.meta.url),JSON.stringify(out,(k,v)=>typeof v==='number'?+v.toFixed(3):v))

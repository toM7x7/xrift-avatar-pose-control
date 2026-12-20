import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from './aerial-metrics.mjs'
import {gravity} from './gravity-gallery.mjs'
import {glides} from './jet-metrics.mjs'
import {gravityMeasures,checkGravity} from './gravity-metrics.mjs'

import {balanceMeasures,checkBalance} from './balance-metrics.mjs'

// Cover every speed, side, role and power of the save under all three
// releases. Rotate the incoming turn, height and speed across trials.
const list=(key,values)=>values.map(v=>v?{[key]:v}:{})
const roles=[null,'wheel','brake'],power=[null,'strong','soft'],rate=[null,'fast','slow']
const quick=process.argv.includes('--quick'),rows=[]
for(const [g,acting] of [null,'sail','freeze'].entries()){
 for(const right of list('look2',[null,'left'])){
  for(const [b,brake] of list('role2',roles).entries()){
   for(const [i,size] of list('size2',power).entries())for(const [j,tempo] of list('rate2',rate).entries()){
    if(quick&&(g!==0||right.look2||i!==1))continue
    const turn=[null,'left1','right2','left2','right1'][(g+2*b+i+3*j)%5]
    const first=gravity(acting,power[(b+i+j)%3],rate[(g+i+2*j)%3],turn)
    rows.push({...first,plan:'gravity-balance',...right,...brake,...size,...tempo})
   }
  }
 }
}
const part=process.argv.find(t=>t.startsWith('--part='))?.slice(7)??'1/1'
const [index,count]=part.split('/').map(Number)
assert.ok(Number.isInteger(count)&&Number.isInteger(index)&&count>=1&&count<=32&&index>=1&&index<=count)
const data=[]
const root='artifacts/air/gravity-balance'+(quick?'-quick':'')
mkdirSync(root,{recursive:true})
for(const [i,intent] of rows.entries()){
 if(i%count!==index-1)continue
 const clip=makeRoutine(intent)
 const [g,b]=clip.idle.routine
 const bytes=bakeVrma(clip)
 const {frames,traits}=await readAir(bytes,{gestures:true,balance:true,music:true,glides:glides(clip.idle.routine)})
 const gm=gravityMeasures(frames,g)
 const bm=balanceMeasures(frames,b)
 const strike=Math.round((g.gravity.take+g.gravity.duration)*60)
 const hit=frames[strike]
 const enter=frames.slice(strike+17,strike+27)
 const n=b.balance.side
 const brace=frames.slice(strike+16,strike+Math.round(60*(.30+b.length*.23)))
 const lean=n*(enter.at(-1).xyz[1].x-hit.xyz[1].x)
 const below=Math.min(...brace.map(f=>hit.xyz[0].y-f.xyz[0].y))
 const checks=Object.values(reviewLoop(clip).out.bodies)
 const issues=checks.flatMap(x=>x.verdicts.filter(v=>['warn','fail'].includes(v.status)))
 try{
  assert.ok(g.gravity.save&&b.balance.arrival&&strike+18===Math.round(b.start*60),'missing transfer')
  assert.ok(traits.seam<1e-6&&traits.maxStep<1400/60+.001,'seam or speed')
  checkGravity(g,gm)
  checkBalance(b,bm)
  assert.ok(lean>.001&&below>.015,'upright gap')
 }catch(e){issues.push(e.message)}
 const speed=Math.max(...checks.map(x=>x.maxSpeed.value))
 const row={intent,issues,digest:createHash('sha256').update(bytes).digest('hex'),frames:frames.length,speed,lean,below,gm,bm}
 data.push(row)
 if(issues.length)console.log('REVIEW',JSON.stringify(intent),JSON.stringify(issues[0]))
}
writeFileSync(root+'/audit-'+index+'-of-'+count+'.json',JSON.stringify(data,null,2)+'\n')
console.log({tested:data.length,failed:data.filter(r=>r.issues.length).length,frames:data.reduce((s,v)=>s+v.frames,0),peak:Math.max(...data.map(r=>r.speed))})
assert.ok(data.every(r=>!r.issues.length))

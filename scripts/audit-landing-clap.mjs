import {checkLandingClap} from './landing-metrics.mjs'
// Quantify the sign and size of the jump-to-clap delay on the decoded
// motion. Test slow/fast rates independently and vary contact shape.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from './aerial-metrics.mjs'
const pace=[null,'fast','slow'],power=[null,'soft','strong']
const landings=['normal','soft','softEnd','stumble','stumbleEnd']
const cases=[]
for(let h=0;h<3;h++)for(let a=0;a<3;a++)for(let b=0;b<3;b++)
 for(let n=0;n<3;n++)for(let p=0;p<3;p++)for(const meet2 of ['palm','tips']){
  const jumps=(h+a+b+n+2*p)%3+1
  const landing1=landings[(2*h+a+2*b+n+p)%5]
  const swing1=['both','left','right','down'][(a+h+2*b+n+p)%4]
  const r={motion:'routine',plan:'jump-clap',sync2:'touch',beats1:String(jumps),
   beats2:String(n+1),size1:power[h],size2:power[p],rate1:pace[a],rate2:pace[b],landing1,meet2,swing1}
  cases.push(Object.fromEntries(Object.entries(r).filter(([,v])=>v)))
 }
const [part,total]=(process.argv[2]??'1/1').split('/').map(Number)
assert.ok(Number.isInteger(part)&&Number.isInteger(total)&&part>=1&&part<=total&&total<=32)
mkdirSync('artifacts/air',{recursive:true})
const logs=[]
for(const [i,r] of cases.entries()){
 if(i%total!==part-1)continue
 try{
  const c=makeRoutine(r)
  const bodies=Object.values(reviewLoop(c).out.bodies)
  for(const b of bodies)for(const v of b.verdicts)assert.ok(!['warn','fail'].includes(v.status),JSON.stringify(v))
  const speed=Math.max(...bodies.map(b=>b.maxSpeed.value))
  const slide=Math.max(...bodies.map(b=>b.maxSlide))
  const {frames,traits}=await readAir(bakeVrma(c))
  const {gap,delay}=checkLandingClap({frames,traits},...c.idle.routine)
  logs.push({intent:r,frames:frames.length,gap,delay,speed,slide})
 }catch(e){
  console.log('REVIEW',i,e.message,JSON.stringify(r))
  logs.push({intent:r,error:e.message})
 }
}
writeFileSync('artifacts/air/landing-clap-'+part+'-'+total+'.json',JSON.stringify(logs))
console.log({checked:logs.length,errors:logs.filter(x=>x.error).length})
assert.ok(logs.every(x=>!x.error))

import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {readAir} from './aerial-metrics.mjs'
import {clapCases,clapTakes,clapShots,checkClap} from './clap-gallery.mjs'

const root='artifacts/air/clap'
mkdirSync(root,{recursive:true})
const data=[],clips=[]
for(const intent of process.argv.includes('--quick')?clapTakes:clapCases()){
 const built=makeRoutine(intent)
 const {out:{bodies}}=reviewLoop(built)
 const metrics=Object.values(bodies)
 const issues=metrics.flatMap(b=>b.verdicts.filter(v=>v.status==='warn'||v.status==='fail'))
 const bytes=bakeVrma(built)
 const digest=createHash('sha256').update(bytes).digest('hex')
 const motion=await readAir(bytes)
 let result
 try{result=checkClap(motion,intent)}catch(e){issues.push(e.message)}
 const row={intent,digest,issues,...result,duration:built.idle.duration,
  speed:Math.max(...metrics.map(b=>b.maxSpeed.value)),step:motion.traits.maxStep,seam:motion.traits.seam,
  reach:Math.max(...metrics.flatMap(b=>b.verdicts.filter(v=>v.metric==='handReachErrorMm').map(v=>v.value)))}
 data.push(row)
 const index=clapTakes.findIndex(c=>JSON.stringify(c)===JSON.stringify(intent))
 if(index>=0){
  const file=String(index+1).padStart(2,'0')+'-clap.vrma'
  clips.push({...row,file})
  if(!issues.length)writeFileSync(root+'/'+file,bytes)
 }
 if(issues.length)console.error(intent,issues[0])
}
const bad=data.filter(r=>r.issues.length)
const save=(name,rows)=>writeFileSync(root+name,JSON.stringify(rows,null,2)+'\n')
save('-qa.json',data)
save('/metrics.json',clips)
save('.json',clapTakes.map(clapShots))
console.log({cases:data.length,failed:bad.length,photos:clips.length,
 ...Object.fromEntries(['speed','step','drift','seam','reach'].map(k=>[k,Math.max(...data.map(d=>d[k]))]))})
if(bad.length)process.exitCode=1

import {mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {airCases,referenceTakes,edgeTakes,hoverCases,hoverTakes,kickTakes} from './aerial-gallery.mjs'
import {readAir,checkAir} from './aerial-metrics.mjs'

// Audit the actual product, or --teacher before approving any motion fit.
const args=process.argv.slice(2)
const teacher=args.includes('--teacher')
const hover=args.includes('--hover'),kicks=args.includes('--kick')
const out='artifacts/air/'+(teacher?'teacher':'fitted')+(hover?'-hover':kicks?'-kick':'')+(args.includes('--all')?'-all':'')
mkdirSync(out,{recursive:true})
const data=[]
const cases=args.includes('--all')?[...(hover?hoverCases():airCases())].filter(r=>!kicks||r.plan==='airkick'):kicks?kickTakes:hover?hoverTakes:[...referenceTakes,...edgeTakes]
for(const [i,intent] of cases.entries()){
 const clip=makeRoutine(intent)
 clip.idle.routine[0].teacher=teacher
 const {out:{bodies}}=reviewLoop(clip)
 const metrics=Object.values(bodies)
 const issues=metrics.flatMap(b=>b.verdicts.filter(v=>['warn','fail'].includes(v.status)))
 const bytes=bakeVrma(clip)
 const digest=createHash('sha256').update(bytes).digest('hex')
 const motion=await readAir(bytes)
 try{checkAir(motion,intent)}catch(e){issues.push(e.message)}
 const file=String(i+1).padStart(2,'0')+'-'+intent.plan+'.vrma'
 const row={intent,file,digest,issues,duration:clip.idle.duration,
   slide:Math.max(...metrics.map(b=>b.maxSlide)),speed:Math.max(...metrics.map(b=>b.maxSpeed.value)),
   floor:Math.max(...metrics.map(b=>b.floor.sceneFloorPenetrationMm)),...motion.traits}
 data.push(row)
 if(issues.length)console.error(intent,issues[0])
 else if(!args.includes('--all'))writeFileSync(out+'/'+file,bytes)
 if((i+1)%15===0)console.log(i+1,'/',cases.length)
}
writeFileSync(out+'/metrics.json',JSON.stringify(data,null,2)+'\n')
const failed=data.filter(r=>r.issues.length).length
console.log({cases:data.length,failed,...Object.fromEntries(['slide','speed','floor','seam','maxStep'].map(k=>[k,Math.max(...data.map(d=>d[k]))]))})
if(failed)process.exitCode=1

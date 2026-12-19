import {mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {airCases,referenceTakes,edgeTakes,hoverCases,hoverTakes,kickTakes,signalTakes,signalCases} from './aerial-gallery.mjs'
import {readAir,checkAir,checkSignal} from './aerial-metrics.mjs'

// Audit the actual product, or --teacher before approving any motion fit.
const args=process.argv.slice(2)
const teacher=args.includes('--teacher')
const hover=args.includes('--hover'),kicks=args.includes('--kick')
const signals=args.includes('--signal')
const all=args.includes('--all')
const [part,total]=(args.find(s=>s.startsWith('--part='))?.slice(7)??'1/1').split('/').map(Number)
if(!Number.isInteger(part)||!Number.isInteger(total)||part<1||part>total||total>1&&!all)throw Error('Use --all --part=N/M')
const out='artifacts/air/'+(teacher?'teacher':'fitted')+(signals?'-signal':hover?'-hover':kicks?'-kick':'')+(all?'-all':'')
mkdirSync(out,{recursive:true})
const data=[]
const selection=all?[...(signals?signalCases():hover?hoverCases():airCases())].filter(r=>!kicks||r.plan==='airkick'):
 signals?signalTakes:kicks?kickTakes:hover?hoverTakes:[...referenceTakes,...edgeTakes]
const cases=selection.filter((_,i)=>i%total===part-1)
for(const [i,intent] of cases.entries()){
 const clip=makeRoutine(intent)
 clip.idle.routine[0].teacher=teacher
 const {out:{bodies}}=reviewLoop(clip)
 const metrics=Object.values(bodies)
 const issues=metrics.flatMap(b=>b.verdicts.filter(v=>['warn','fail'].includes(v.status)))
 const bytes=bakeVrma(clip)
 const digest=createHash('sha256').update(bytes).digest('hex')
 const motion=await readAir(bytes)
 let gesture
 try{
  checkAir(motion,intent)
  if(signals)gesture=checkSignal(motion.frames,intent.signal1,clip.idle.routine[0].air.segments[0])
 }catch(e){issues.push(e.message)}
 const file=String(i*total+part).padStart(2,'0')+'-'+intent.plan+'.vrma'
 const row={intent,file,digest,issues,gesture,duration:clip.idle.duration,
   slide:Math.max(...metrics.map(b=>b.maxSlide)),speed:Math.max(...metrics.map(b=>b.maxSpeed.value)),
   floor:Math.max(...metrics.map(b=>b.floor.sceneFloorPenetrationMm)),...motion.traits}
 data.push(row)
 if(issues.length)console.error(intent,issues[0])
 else if(!all)writeFileSync(out+'/'+file,bytes)
 if((i+1)%15===0)console.log(i+1,'/',cases.length)
}
writeFileSync(out+'/metrics'+(total>1?'-'+part+'-of-'+total:'')+'.json',JSON.stringify(data,null,2)+'\n')
const failed=data.filter(r=>r.issues.length).length
console.log({cases:data.length,failed,...Object.fromEntries(['slide','speed','floor','seam','maxStep'].map(k=>[k,Math.max(...data.map(d=>d[k]))]))})
if(failed)process.exitCode=1

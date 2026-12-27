// node scripts/audit-nuance.mjs [--quick|--full] [--part=1/4] [--tag=...] [--hz=240]
import {observeStance} from './observe-stance.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMAnimationLoaderPlugin} from '@pixiv/three-vrm-animation'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {transfer} from '../src/authoring/nuance.mjs'
import {robot} from '../service/robot.mjs'
import {firstNuances,nuanceTakes} from './nuance-gallery.mjs'
import {probeNuance} from './nuance-metrics.mjs'

const arg=(k,d)=>process.argv.find(s=>s.startsWith('--'+k+'='))?.split('=')[1]??d
const [shard,parts]=arg('part','1/1').split('/').map(Number)
const full=process.argv.includes('--full'),quick=process.argv.includes('--quick')
const tag=arg('tag',full?'full':quick?'quick':'gallery'),hz=+arg('hz',full?60:240)
assert(/^[\w-]+$/.test(tag))
assert([60,120,240].includes(hz))
assert(Number.isInteger(shard)&&Number.isInteger(parts)&&1<=shard&&shard<=parts&&parts<=32)
const out='artifacts/nuance/'+tag
mkdirSync(out,{recursive:true})
const loader=new GLTFLoader().register(p=>new VRMAnimationLoaderPlugin(p))
const actor=robot()
const all=[]
if(full)for(const row of firstNuances){
 for(const signal1 of ['stay','forward','back'])for(const rate1 of [null,'fast','slow'])
 for(const size1 of [null,'soft','strong'])for(const hold1 of [null,'short','long'])
 for(const hand1 of [null,'left']){
  all.push({...row,signal1,...rate1&&{rate1},...size1&&{size1},...hold1&&{hold1},...hand1&&{hand1}})
 }
}else all.push(...(quick?firstNuances:nuanceTakes))

const data=[]
for(const [j,intent] of all.entries()){
 if(j%parts!==shard-1)continue
 if(arg('roles')&&!arg('roles').split(',').includes(intent.role1))continue
 if(arg('signals')&&!arg('signals').split(',').includes(intent.signal1))continue
 const clip=makeRoutine(intent),step=clip.idle.routine[0],n=step.nuance
 const single=[],loadAtLift=[],diagnostic=observeStance(n)
 if(process.argv.includes('--baseline'))n.uncorrected=true
 let previous=0
 const report=reviewLoop(clip,null,(t,rig,result)=>{
  diagnostic.record(t,rig,result)
  const {lift}=transfer(n,t)
  if(lift>.005)single.push(result.comMarginMm)
  if(lift>.0005&&previous<=.0005){
   loadAtLift.push(-n.d*result.com[0]*1000/result.bodyUnit)
  }
  previous=lift
 })
 const bodies=Object.values(report.out.bodies)
 const issues=bodies.flatMap(b=>b.verdicts.filter(v=>['warn','fail'].includes(v.status)))
 const bytes=bakeVrma(clip)
 const digest=createHash('sha256').update(bytes).digest('hex')
 const a=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).userData.vrmAnimations[0]
 const m=probeNuance(actor,a,step,hz)
 const worst=k=>Math.max(...bodies.map(b=>b.verdicts.find(v=>v.metric===k).value))
 const row={intent,seconds:step.length,digest,m,stance:diagnostic.finish(),loadAtLift:loadAtLift.map(Math.round),
  single:single.length?+Math.min(...single).toFixed(1):null,
  double:+Math.min(...bodies.map(b=>b.verdicts.find(v=>v.metric==='comMarginMm').value)).toFixed(1),
  ankle:+worst('ankleDorsiflexionDeg').toFixed(2),shoulder:+worst('internalRotationDeg').toFixed(2),
  speed:Math.ceil(Math.max(...bodies.map(b=>b.maxSpeed.value))),slide:Math.max(...bodies.map(b=>b.maxSlide)),issues}
 const check=(cond,msg)=>{if(!cond)issues.push(msg)}
 check(m.seamDeg<.001,'rotation seam')
 check(m.bothHands>=130&&m.handHead>=100,'wrist clearance')
 check(m.footLow>=-1&&m.contactDrift<=1&&m.contactHeight<=1,'contact')
 check(m.headTravel>40&&m.wristTravel>100,'quiet pose')
 check(Number.isFinite(m.speed)&&m.speed<1100,'rapid turn')
 if(n.stride){
  check(single.length&&row.single>=0,'outside single support')
  check(row.loadAtLift.length===2&&row.loadAtLift.every(v=>v>100),'weight shift before lift')
  check(m.lifts.every(v=>v>=40)&&m.footSpan>=100,'step')
 }else check(!single.length&&m.footSpan<=1,'feet must stay')
 data.push(row)
 if(issues.length&&data.filter(x=>x.issues.length).length<=4)console.log('REVIEW',intent,issues[0])
 if(!full&&!issues.length)writeFileSync(out+'/'+String(j+1).padStart(2,'0')+'.vrma',bytes)
}
const failures=data.filter(r=>r.issues.length).length
writeFileSync(out+'/audit-'+shard+'-'+parts+'.json',JSON.stringify(data,null,2)+'\n')
console.log('cases',data.length,'failures',failures,'fps',hz,'peak',Math.max(...data.map(r=>r.speed)),'single',Math.min(...data.map(r=>r.single??Infinity)))
assert.equal(failures,0)

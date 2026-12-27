// Adjacent reactions. Check decoded tracks at the cut as well as the
// analytic timeline. Disable the overlap for a paired baseline.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMAnimationLoaderPlugin} from '@pixiv/three-vrm-animation'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {firstNuances} from './nuance-gallery.mjs'
import {probeNuance} from './nuance-metrics.mjs'
import {robot} from '../service/robot.mjs'
const loader=new GLTFLoader().register(p=>new VRMAnimationLoaderPlugin(p))
const arg=(k,d)=>process.argv.find(s=>s.startsWith('--'+k+'='))?.split('=')[1]??d
const [shard,parts]=arg('part','1/1').split('/').map(Number)
const tag=arg('tag','links')
const hz=+arg('hz',60)
const actor=robot()
const unlinked=process.argv.includes('--separate')
const edges=process.argv.includes('--edges')
assert(/^[\w-]+$/.test(tag)&&[60,120,240].includes(hz))
assert(Number.isInteger(shard)&&Number.isInteger(parts)&&1<=shard&&shard<=parts&&parts<=32)
const all=firstNuances.flatMap(({role1})=>firstNuances.map(({role1:role2})=>({
 motion:'routine',plan:'nuance-nuance',role1,role2,...edges&&{
  hold1:'short',hold2:'short',rate1:'fast',rate2:'fast',size1:'strong',size2:'strong',
  hand2:'left',signal1:'forward',signal2:'back'
 }
})))
const out='artifacts/nuance/'+tag
mkdirSync(out,{recursive:true})
const records=[]
for(const [i,intent] of all.entries()){
 if(i%parts!==shard-1)continue
 const clip=makeRoutine(intent)
 const [a,b]=clip.idle.routine
 if(unlinked){
  for(const [j,s] of [a,b].entries()){
   const orig=makeRoutine({motion:'routine',plan:'nuance',...Object.fromEntries(Object.entries(intent)
    .filter(([k])=>k.endsWith(String(j+1))).map(([k,v])=>[k.slice(0,-1)+1,v]))}).idle.routine[0]
   Object.assign(s,orig)
  }
  b.start=a.length
  clip.idle.duration=Math.round((a.length+b.length)*60)/60
 }else assert(a.nuance.leaving&&b.nuance.arriving)
 const report=reviewLoop(clip)
 const bodies=Object.values(report.out.bodies)
 const issues=bodies.flatMap(b=>b.verdicts.filter(v=>['warn','fail'].includes(v.status)))
 const bytes=bakeVrma(clip)
 const anim=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).userData.vrmAnimations[0]
 const [pre,post]=[a,b].map(step=>probeNuance(actor,anim,step,hz,{trace:true}))
 const e=pre.samples.at(-1)
 const start=pre.samples[0]
 const last=post.samples.at(-1)
 const diff=(f,g,part)=>f.q[part].angleTo(g.q[part])*180/Math.PI
 const through=Math.max(...['head','chest','leftUpperArm','rightUpperArm'].map(k=>diff(pre.samples.at(-2),post.samples[1],k)*hz/2))
 const seam=Math.max(...Object.keys(start.q).map(k=>diff(start,last,k)))
 const hands=Math.min(pre.bothHands,post.bothHands)
 const wrist=Math.min(pre.handHead,post.handHead)
 const minFoot=Math.min(pre.footLow,post.footLow)
 const drift=Math.max(pre.contactDrift,post.contactDrift)
 const speed=Math.max(pre.speed,post.speed)
 const retained=Math.max(...Object.keys(start.q).map(k=>diff(start,e,k)))
 const cutPeak=Math.max(...pre.samples.slice(-Math.round(.17*hz)).map(f=>f.speed),...post.samples.slice(1,Math.floor(.17*hz)).map(f=>f.speed))
 const check=(cond,msg)=>{if(!cond)issues.push(msg)}
 check(seam<.001,'rotation seam')
 check(hands>=130&&wrist>=100,'clearance')
 check(drift<=1&&minFoot>=-1,'contact')
 check(speed<1100,'angular speed')
 if(!unlinked)check(retained>1&&through>1,'neutral pause')
 const row={intent,retained,through,cutPeak,seam,hands,wrist,minFoot,drift,speed,issues}
 records.push(row)
 if(issues.length&&records.filter(r=>r.issues.length).length<4)console.log(intent.role1,intent.role2,issues[0],+through.toFixed(2),+retained.toFixed(2))
}
writeFileSync(out+'/cuts-'+shard+'-'+parts+'.json',JSON.stringify(records,null,2)+'\n')
const failures=records.filter(r=>r.issues.length).length
console.log(tag,shard,records.length,'failed',failures,'speed',Math.max(...records.map(x=>x.speed)),
 'cut',Math.ceil(Math.max(...records.map(x=>x.cutPeak))),'drift',Math.max(...records.map(x=>x.drift)))
if(failures)process.exitCode=1

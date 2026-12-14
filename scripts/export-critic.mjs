import {createHash} from 'node:crypto'
import fs from 'node:fs'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {observeRoutine} from '../src/authoring/observe-routine.mjs'
import {storyPlan} from '../planner/story.mjs'
const examples=[["楽しみにしていたのに売り切れ","hope notice down"],
["初デートで緊張、花を差し出す、断られてがっかり","nervous offer down"],
["不合格だと思ったら合格","down triumph"],
["ノリノリで踊ってたら、先生に見られてた","dance notice shy"],
["得意げに説明してたら、全部逆だったので平謝り","pride notice apology"],
["待ち合わせで手を振ったら、まさかの人違い","greet notice shy"],
["お化けにびっくりしたけど、正体はうちの猫でほっとした","shock relief"],
["お礼に一礼したら褒められて照れ笑い","thanks shy"],
["悔しくて地団駄を踏んでたら、リズムに乗って踊り出した","angry dance"],
["もうダメだと膝から崩れたけど、逆転勝利で飛び上がる","floor jump"],
["失敗して落ち込んでたら、仲間に励まされて元気が出た","down recover"],
["勝利から落胆","triumph notice down",{motion:"routine",size1:"strong",rate2:"fast",size2:"soft",rate3:"slow",plan:"cheer.proud-shock-sad"}],
["どん底から復活","floor triumph",{motion:"routine",size2:"strong",plan:"collapse-cheer.proud"}]]
const output=[]
for(const [i,[text,targets,reviewed]] of examples.entries()){
 const intent=reviewed??storyPlan(text).intent
 for(const mode of ['original','slow','fast']){
  const edit={...intent}
  if(mode!=='original')intent.plan.split('-').forEach((_,i)=>edit['rate'+(i+1)]=mode)
  const clip=makeMotion(edit),monitor=observeRoutine(clip.idle.routine)
  const {out,failed}=reviewLoop(clip,null,monitor.observe)
  const bodies=Object.values(out.bodies),features=monitor.features()
  if(failed||bodies.some(b=>b.verdicts.some(v=>!['pass','n/a'].includes(v.status)))||features.some(x=>x.length!==216||!x.every(Number.isFinite)))throw Error(text+' '+mode)
  const metrics={speed:Math.max(...bodies.map(b=>b.maxSpeed.value)),slide:Math.max(...bodies.map(b=>b.maxSlide))}
  console.log(i,mode,metrics.speed.toFixed(2),metrics.slide.toFixed(3))
  features.forEach((x,j)=>output.push({i,mode,label:targets.split(' ')[j],x}))
 }
}
fs.writeFileSync('artifacts/critic-candidates.json',JSON.stringify(output))
const subset=ids=>JSON.stringify(output.filter(r=>ids.includes(r.i)).map(({mode,label,x})=>({mode,label,x})))
const previous=[0,2,4,5,8,9]
const payload=subset(previous)
// Re-audit photos and metrics before admitting any updated reference trajectory.
if(createHash('sha256').update(payload).digest('hex')!=='c99dc6631426f25543f89347abaf52c6f3bc7cb4cbbb5912f9e154a220bf48b6')throw Error('教材が変わりました。再監査が必要です')
const expanded=subset([...previous,11,12])
if(createHash('sha256').update(expanded).digest('hex')!=='5b216751ae0bceb326deafe76436af32d342a9a4bd1545a5d46d82194ebd3c9e')throw Error('追加教材の再監査が必要です')
fs.writeFileSync('artifacts/critic-approved.json',expanded)

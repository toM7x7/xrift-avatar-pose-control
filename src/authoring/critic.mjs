import model from './actor-critic.json' with {type:'json'}
import {observeRoutine} from './observe-routine.mjs'
import {makeMotion} from './motion-intent.mjs'
import {reviewLoop} from './review-loop.mjs'
import {validateRoutine} from './routine.mjs'

// Ridge responses measure similarity to approved performances, not probabilities.
export function readPerformance(x){
 const norm=Math.max(1,Math.hypot(...x))
 if(x.length!==model.weights[0].length||!Number.isFinite(norm))throw Error('骨格の測定値を確認してください')
 return Object.fromEntries(model.labels.map((key,i)=>[key,
  model.weights[i].reduce((s,w,j)=>s+w*x[j],0)/(model.scale*norm)]))
}
function inspect(intent,observe){
 const clip=makeMotion(intent)
 const meter=observe?observeRoutine(clip.idle.routine):null
 const {out,failed}=reviewLoop(clip,null,meter?.observe)
 const bodies=Object.values(out.bodies)
 const issues=[...new Set(bodies.flatMap(b=>b.verdicts.filter(v=>['fail','warn'].includes(v.status)).map(v=>v.metric)))]
 return {intent,clip,failed,issues,bodies,responses:meter?.features().map(readPerformance)}
}
const controls=['size','rate','hand','look','beats','role','hold','recoil','landing','swing']
function changeScene(intent,target,i,j){
 const rows=intent.plan.split('-')
 rows[i]=target.plan.split('-')[j]
 const next={...intent,plan:rows.join('-')}
 for(const key of controls){
  const dest=key+(i+1),value=target[key+(j+1)]
  if(value==null)delete next[dest]
  else next[dest]=value
 }
 validateRoutine(next)
 return next
}
const labels={angry:'悔しさ',apology:'平謝り',dance:'ダンス',down:'落胆',floor:'脱力',greet:'挨拶',hope:'期待',jump:'跳躍',notice:'気づき',pride:'自信',shy:'照れ隠し',triumph:'歓喜'}
const equivalents={shy:['scratch','turn'],triumph:['cheer','jump'],down:['sad','collapse'],dance:['dance','wild'],greet:['wave'],apology:['dogeza','bow'],angry:['stomp']}

export function directAndReview(intent,brief){
 if(!brief||intent.motion!=='routine')return inspect(intent,false)
 const first=inspect(intent,true)
 const rows=validateRoutine(intent),targets=validateRoutine(brief.intent)
 const checks=[]
 // Compare the ending first. Extra beats improvised by the director stay in place.
 for(const [i,j] of [[rows.length-1,targets.length-1],[0,0]]){
  const role=brief.roles[j],response=first.responses[i]
  if(!Object.hasOwn(response,role))continue
  const value=response[role]
  const compatible=rows[i].some(a=>equivalents[role]?.includes(a))
  checks.push({i,j,role,value,compatible})
 }
 const critic=first.critic={checked:checks.length,changed:false}
 if(brief.locked||first.failed||!checks.length||rows.length<2)return first
 const issue=checks.find(({value,compatible,i,j})=>value<.42&&!compatible&&!(i===0&&brief.keepOpening)&&
  !rows[i].some(a=>['jump','stomp','wild','collapse','lie','dogeza','approach','release','bow','wave','dance','reach'].includes(a))&&
  !targets[j].some(a=>['collapse','lie','dogeza'].includes(a)))
 if(!issue)return first
 const {i,j,role,value}=issue
 const revised=changeScene(intent,brief.intent,i,j)
 if(revised.plan===intent.plan)return first
 const after=inspect(revised,true)
 const score=after.responses[i][role]
 const runnerUp=Math.max(...Object.entries(after.responses[i]).filter(([id])=>id!==role).map(([,v])=>v))
 if(after.failed||after.issues.length||score<.5||score-runnerUp<.2||score-value<.25||
  checks.some(c=>c.i!==i&&after.responses[c.i][c.role]<c.value-.05))return first
 const [nearest,strength]=Object.entries(first.responses[i]).sort((a,b)=>b[1]-a[1])[0]
 after.critic={...critic,changed:true,original:intent,index:i,title:brief.titles[j],reading:strength>.6?labels[nearest]:null,
  before:Number(value.toFixed(3)),after:Number(score.toFixed(3))}
 return after
}

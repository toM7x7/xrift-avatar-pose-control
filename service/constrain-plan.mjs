import {explicitBody} from './explicit-body.mjs'
import {readRoutine} from './routine-language.mjs'
import {validateRoutine} from '../src/authoring/routine.mjs'

// Preserve explicit constraints when the planner has chosen the same
// gestures but serialised simultaneous layers or dropped a raised arm.
export function constrainPlan(text,intent){
 const direct=explicitBody(text)
 if(direct)return direct
 if(intent.motion!=='routine')return intent
 validateRoutine(intent)
 const exact=readRoutine(text)?.intent
 const parts=plan=>plan.split(/[.-]/).sort().join(',')
 if(exact&&parts(exact.plan)===parts(intent.plan)&&/ながら|つつ/.test(text))return exact
 const next={...intent}
 if(!/ない|せず|禁止|ずに|やめ|不要/.test(text)){
  const rows=validateRoutine(intent)
  if(/両(?:手|腕)を(?:高く)?(?:上げ|あげ)(?:て|ながら)(?:踊|ダンス)/.test(text)){
   const dance=rows.find(row=>row.includes('dance'))
   if(dance&&!dance.some(k=>['wave','scratch','open','reach','cheer'].includes(k)))dance.unshift('cheer')
  }
  const side=text.match(/(左|右)(?:に|へ)(?:そっぽ|顔を背け)/)?.[1]
  if(side)rows.forEach((row,i)=>{if(row.includes('turn'))next['look'+(i+1)]=side==='左'?'left':'right'})
  next.plan=rows.map(row=>row.join('.')).join('-')
 }
 validateRoutine(next)
 return next
}

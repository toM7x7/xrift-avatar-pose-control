// Extra readings are requested explicitly after generation. They never
// replace the first draft or take part in automatic ranking.
import {actorReaction} from './story-reaction.mjs'
import {evidence} from './acting-model.mjs'
import {library} from './acting-references.mjs'
import {parseScore} from '../planner/score.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

export function otherReadings(text,draft){
 const pool=[]
 if(!text||text.length>80||!draft.intent||draft.editing||draft.parent||draft.example||draft.choices||
  /(?:しないで|禁止|せず|やめて|不要|なしで|ずに|秒|回|右手|左手|左腕|右腕|左足|右足)/.test(text)||draft.source!=='suggestion'||blocksMotion(text))return pool
 // Do not override a literal primary choice. A user can compare the
 // response alone with the performance suggested by the action reader.
 if(!draft.intent.plan?.includes('nuance')&&!draft.roles){
  const angle=actorReaction(text.normalize('NFKC'))
  if(angle)pool.push({label:angle.label,intent:angle.intent})
 }
 if(draft.directed)return pool
 const seen=new Set([draft,...draft.takes??[]].map(d=>d.intent.plan??d.intent.motion))
 const parts=text.replace(/[「『]([^」』]*)[」』]/g,(_,s)=>s.replace(/[、,。!?]/g,''))
  .split(/たら|のに|のはずが|けれど|けど|でも|ところが|すると|と思いきや|そのあと|[。!?,、]+/)
  .map(s=>s.trim()).filter(s=>s.length>=3)
 const rank=s=>{
  const scores=evidence(s)
  const floor=Math.max(.18,.30*scores[0].score)
  return scores.filter(x=>x.score>floor&&Object.hasOwn(library,x.key)).slice(0,4)
 }
 function add(keys){
  if(!keys.length||pool.length===2)return
  let intent
  try{intent=parseScore(keys.map(k=>library[k][4]).join(';'))}catch{return}
  if(seen.has(intent.plan))return
  seen.add(intent.plan)
  pool.push({intent,label:keys.map(k=>library[k][0]).join(' → ')})
 }
 const overall=rank(text)
 if(parts.length>=2){
  const starts=rank(parts[0]),ends=rank(parts.at(-1))
  const pairs=starts.flatMap(a=>ends.filter(b=>a.key!==b.key)
    .map(b=>({keys:[a.key,b.key],score:a.score+b.score}))).sort((a,b)=>b.score-a.score)
  if(pairs.length)add(pairs[0].keys)
  if(ends.length)add([ends[0].key])
 }
 for(const x of overall)add([x.key])
 return pool
}

// Offline coverage study. Preserve the selected take and the scoring rubric.
// The alternative path proposes a different reading of the story, not a speed change.
// No prompt text, user model or inference request leaves this process.
import {audit} from './audit-imagination.mjs'
import {readRequest} from '../service/request.mjs'
import {eligible} from '../service/local-votes.mjs'
import {otherReadings} from '../service/other-readings.mjs'
for(const name of ['blind','transfer','final','paraphrases','scenes']){
 const {cases}=await import('./orchestra-'+name+'.mjs')
 const study=Object.fromEntries(Object.entries(cases).filter(([g])=>g!=='explicit'&&g!=='negative'))
 const registry=new Map()
 for(const [text] of Object.values(study).flat()){
  const draft=readRequest(text)
  registry.set(text,{draft,shown:draft.takes??[draft],explore:[draft,...otherReadings(text,draft)]})
 }
 const measure=key=>{
  const runs=[0,1,2].map(i=>audit(t=>registry.get(t)[key][i]??registry.get(t).draft,study))
  return runs[0].rows.map((r,i)=>runs.some(a=>a.rows[i].pass))
 }
 const base=audit(readRequest,study)
 const vote=[...registry].filter(([text,{draft}])=>eligible({...draft,text})).length
 const shown=measure('shown'),explore=measure('explore')
 const count=rows=>rows.filter(Boolean).length
 console.log(name,{...base.abstract,vote,shown:count(shown),withOtherReadings:count(shown.map((x,i)=>x||explore[i])),
  gained:count(explore.map((x,i)=>x&&!shown[i]))})
}

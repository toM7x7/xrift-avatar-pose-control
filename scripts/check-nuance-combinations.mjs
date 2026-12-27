// Exercise both orders, including air, floor and hand contacts.
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {firstNuances} from './nuance-gallery.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {validateRoutine} from '../src/authoring/routine.mjs'
const [tag='mixed',part='1/1']=process.argv.slice(2)
const [shard,n]=part.split('/').map(Number)
assert(/^[\w-]+$/.test(tag)&&tag&&Number.isInteger(shard)&&Number.isInteger(n)&&shard>=1&&shard<=n&&n<=32)
const folder='artifacts/nuance/'+tag
mkdirSync(folder,{recursive:true})
const skills=['wave','bow','jump','clap','dogeza','stomp','collapse','lie','wild','tilt']
const details=(id,j)=>id==='jump'?{['beats'+j]:'1'}:{}
const all=skills.flatMap(k=>firstNuances.flatMap(({role1})=>[
 {plan:k+'-nuance',...details(k,1),role2:role1},
 {plan:'nuance-'+k,...details(k,2),role1}
]))
all.push(...skills.flatMap(a=>skills.map(b=>({plan:a+'-'+b,...details(a,1),...details(b,2)}))))
const rows=[]
for(const [i,fields] of all.entries()){
 if(i%n!==shard-1)continue
 const intent={motion:'routine',...fields}
 const row={intent}
 rows.push(row)
 try{
  validateRoutine(intent)
  const result=perform(intent,{seed:0})
  row.warn=[...new Set(result.bodies.flatMap(b=>b.verdicts.filter(v=>['warn','fail'].includes(v.status)).map(v=>v.metric)))]
  row.bytes=bakeVrma(result.clip).length
  row.score=Math.min(...result.bodies.map(b=>b.score))
  row.speed=Math.ceil(Math.max(...result.bodies.map(b=>b.maxSpeed.value)))
 }catch(e){row.error=e.message.slice(0,176)}
}
writeFileSync(folder+'/mixed-'+shard+'-'+n+'.json',JSON.stringify(rows,null,2)+'\n')
const failures=rows.filter(r=>r.error||r.warn?.length)
console.log(tag,shard,rows.length,'errors',rows.filter(r=>r.error).length,'flagged',failures.length)
if(failures.length){
 console.log(failures.slice(0,2).map(r=>[r.intent.plan,r.error??r.warn]))
 process.exitCode=1
}

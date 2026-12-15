// Collect only the supervised movement sequences; captions stay in the lab.
import {readFileSync,writeFileSync} from 'node:fs'
import {stages} from '../src/authoring/routine.mjs'
const rows=['stories','figures'].flatMap(name=>JSON.parse(readFileSync(new URL('director-'+name+'.json',import.meta.url),'utf8')))
const seen=new Set()
for(const r of rows){
 if(r.plans.length!==3||new Set(r.plans).size!==3)throw Error(r.id)
 for(const p of r.plans){stages(p);seen.add(p)}
}
writeFileSync(new URL('../service/stage-plans.json',import.meta.url),JSON.stringify(rows.map(r=>r.plans))+'\n')
console.log(rows.length,'families',seen.size,'distinct plans')

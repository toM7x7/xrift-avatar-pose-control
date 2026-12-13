// Run the standard 3-size sweep + 240 Hz and six read-backs in bounded shards.
// node scripts/review-cohort.mjs teachers batch-name R09 R10 ...
import {spawn} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {join} from 'node:path'
const [mode,batch,...ids]=process.argv.slice(2)
if(!['teachers','learned'].includes(mode)||!/^[a-z0-9-]+$/.test(batch)||!ids.length||
 ids.some(id=>!(/^[AR]\d{2,3}$/.test(id)))||new Set(ids).size!==ids.length)throw Error('Specify a mode, batch and unique IDs')
const dir=join('artifacts','cohorts',batch)
mkdirSync(dir,{recursive:true})
const jobs=Array.from({length:Math.min(6,ids.length)},()=>[])
ids.forEach((id,i)=>jobs[i%jobs.length].push(id))
const trials=[]
await Promise.all(jobs.map(async(list,i)=>{
 const folder=join(dir,'part-'+i)
 const result=await new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,['scripts/review-item-motions.mjs',mode],{
   stdio:'inherit',env:{...process.env,MOTION_IDS:list.join(','),MOTION_BATCH:batch+'/part-'+i}})
  child.on('exit',resolve);child.on('error',reject)
 })
 const rows=JSON.parse(readFileSync(join(folder,'report.json'),'utf8')).trials
 if(![0,1].includes(result)||rows.length!==list.length*(mode==='learned'?3:1))throw Error('Incomplete audit')
 for(const row of rows){
  if(!row.error)copyFileSync(join(folder,row.id+'.vrma'),join(dir,row.id+'.vrma'))
  trials.push(row)
 }
}))
trials.sort((a,b)=>a.id.localeCompare(b.id))
writeFileSync(join(dir,'report.json'),JSON.stringify({mode,trials},null,2))
for(const t of trials)console.log(t.id,t.status,t.error??[...new Set(t.alerts.map(v=>v.metric))].join(','))
if(trials.some(t=>t.status==='fail'))process.exitCode=1

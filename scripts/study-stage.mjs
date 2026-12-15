// Use the exact same audit for both versions and every surfaced alternative.
// The reference path is a clean checkout of fbbe591; no expected labels reach the generator.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {audit} from './audit-imagination.mjs'
import {readRequest} from '../service/request.mjs'
import {otherReadings} from '../service/other-readings.mjs'
import {validateRoutine} from '../src/authoring/routine.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const tests=process.argv.slice(2).filter(s=>!s.startsWith('--'))
const previous=process.argv.find(s=>s.startsWith('--baseline='))?.slice(11)
const baseline=previous?await import(pathToFileURL(resolve(previous,'service/request.mjs'))):null
const baseReadings=previous?await import(pathToFileURL(resolve(previous,'service/other-readings.mjs'))):null
const families=['figures','stories'].flatMap(name=>JSON.parse(readFileSync('scripts/director-'+name+'.json','utf8')))
const norm=t=>t.normalize('NFKC').toLowerCase().replace(/[\s。!?、,「」…]/g,'')
const anchors=Object.values(JSON.parse(readFileSync('scripts/stage-anchors.json','utf8'))).flat()
const trained=new Set([...families.flatMap(g=>g.texts),...anchors].map(norm))
function measure(cases,read,more){
 const input=Object.values(cases).flat()
 const pool=new Map()
 for(const [text] of input){
  const d=read(text)
  const options=[d,...(d.takes??[]),...more(text,d)]
  for(const {intent} of options)if(intent?.motion==='routine')validateRoutine(intent)
  pool.set(text,options)
 }
 const main=audit(s=>pool.get(s)[0],cases)
 const masks=Array.from({length:6},(_,i)=>audit(t=>pool.get(t)[i]??pool.get(t)[0],cases).rows)
 let distinct=0,ends=0,any=0,screen=0,directed=0
 const unique=new Set()
 const detail=main.rows.map((row,j)=>{
  const options=pool.get(row.text)
  const plans=[...new Set(options.map(o=>o.intent?.plan??o.intent?.motion).filter(Boolean))]
  if(!['negative','explicit'].includes(row.group)){
   if(options[0].directed)directed++
   const final=new Set(plans.map(s=>s.split('-').at(-1)))
   if(plans.length>=3)distinct++
   if(final.size>=2)ends++
   if(masks.some(m=>m[j].pass))any++
   if(row.intent?.plan)unique.add(row.intent.plan)
   if(row.intent?.plan&&row.intent.plan.split('-').length>1)screen++
  }
  return {text:row.text,accepted:!!row.intent,pass:row.pass,plans}
 })
 return {stats:{...main.abstract,any,distinct,ends,screen,directed,unique:unique.size,explicit:main.groups.explicit?.passed,negative:main.groups.negative?.passed},detail,groups:main.groups}
}
for(const name of tests){
 if(!/^[a-z0-9-]+$/.test(name))throw Error('Bad name')
 const path='./'+name+'.mjs'
 const {cases}=await import(path)
 const overlap=Object.values(cases).flat().filter(([s])=>trained.has(norm(s))).length
 const trial=measure(cases,readRequest,otherReadings)
 const prev=baseline?measure(cases,baseline.readRequest,baseReadings.otherReadings):null
 const delta={won:0,lost:0}
 for(const [i,r] of trial.detail.entries()){
  if(!prev||i>=trial.stats.total)continue
  if(!prev.detail[i].pass&&r.pass)delta.won++
  if(prev.detail[i].pass&&!r.pass)delta.lost++
 }
 const hash=createHash('sha256').update(readFileSync(new URL(path,import.meta.url))).digest('hex')
 console.log(JSON.stringify({name,hash,overlap,prev:prev?.stats,after:trial.stats,delta,split:Object.fromEntries(Object.entries(trial.groups).map(([k,r])=>[k,r.passed]))}))
 if(process.argv.includes('--inspect'))for(const [i,row] of trial.detail.entries())if(!row.pass||!prev?.detail[i].pass)console.log(row.pass?'won':prev?.detail[i].pass?'lost':'miss',row.text,prev?.detail[i].plans[0],row.plans)
}

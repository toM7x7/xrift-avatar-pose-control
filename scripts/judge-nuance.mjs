// Closed labels and proxies, fixed before opening the first blind set.
// This tests the selected scene, not a human observer or the pixels.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {readRequest} from '../service/request.mjs'
import {rankFeelings} from '../service/rank-feelings.mjs'
import {foldText} from '../service/nuance-features.mjs'
import {says,match} from './nuance-labels.mjs'
import rankModel from '../service/nuance-rank.v1.json' with {type:'json'}
import {validateRoutine} from '../src/authoring/routine.mjs'
import {encodeDraft,decodeDraft,describe} from '../service/draft.mjs'

const [file,output,before]=process.argv.slice(2)
const baseline=before&&(await import(pathToFileURL(resolve(before,'service/request.mjs')))).readRequest
const bytes=readFileSync(file)
const hash=createHash('sha256').update(bytes).digest('hex')
const text=bytes.toString().trim()
const teaching=new Set(['scenes',...rankModel.v>=2?['contrast']:[]].flatMap(name=>readFileSync('research/nuance/'+name+'.txt','utf8').split(/\r?\n/).filter(s=>s&&!s.startsWith('#')).flatMap(s=>s.split('|')).map(foldText)))
function eva(r,k){
 const takes=[r.intent,...(r.takes??[]).map(t=>t.intent)].filter(Boolean)
 for(const i of takes){
  if(i.motion==='routine')validateRoutine(i)
  assert.equal(decodeDraft(encodeDraft(i)),describe(i))
 }
 return {first:says(r.intent,k),any:takes.some(i=>says(i,k)),made:!!r.intent,plan:r.intent??null}
}
const rows=[]
for(const line of text.split(/\r?\n/)){
 const [key,kind,prompt]=line.split('|').map(s=>s.trim())
 assert(Object.hasOwn(match,key)&&prompt&&kind)
 const raw=rankFeelings(prompt)
 const old=baseline&&eva(baseline(prompt),key),now=eva(readRequest(prompt),key)
 rows.push({key,kind,prompt,overlap:teaching.has(foldText(prompt)),model:raw.score>0?raw.key:null,score:+raw.score.toFixed(3),gap:+raw.gap.toFixed(3),old,now})
}
const n=(rows,test)=>rows.filter(test).length
const unique=rows.filter(r=>!r.overlap)
console.log(hash,'rows',rows.length,'exact overlaps',rows.length-unique.length,'distinct',new Set(rows.map(r=>foldText(r.prompt))).size)
const brief=(key,set)=>console.log(key,set.length,n(set,r=>r.old?.first),n(set,r=>r.model===r.key),n(set,r=>r.now.first),n(set,r=>r.now.any),n(set,r=>r.now.made),n(set,r=>r.old?.first&&!r.now.first))
console.log('set n before model now top3 generated broken')
brief('all',rows)
brief('unseen',unique)
for(const k of new Set(rows.map(r=>r.kind)))brief(k,unique.filter(r=>r.kind===k))
for(const k of Object.keys(match))brief(k,unique.filter(r=>r.key===k))
if(output)writeFileSync(output,JSON.stringify({hash,rows},null,2)+'\n')

// Measure the classifier alone, separately from scene splitting and
// explicit controls. Run against movements in any position in the scene.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {cueRanker} from '../service/packed-scorer.mjs'
const inputs=process.argv.slice(2)
const baseline=inputs.find(p=>p.startsWith('--baseline='))?.slice(11)
const files=inputs.filter(s=>!s.startsWith('--'))
assert.ok(files.length)
const norm=t=>t.normalize('NFKC').toLowerCase().replace(/[、。,.!?\s]/g,'')
const seen=new Set()
const rows=files.flatMap(part=>{
 assert.match(part,/^air-[a-z0-9-]+$/)
 return JSON.parse(readFileSync('scripts/'+part+'.json')).map(([group,text,plan,opts={}])=>{
  const steps=plan.split('-')
  const k=steps.findIndex(id=>['gravity','invert'].includes(id))
  const role=k<0?'ground':opts['role'+(k+1)]??(steps[k]==='gravity'?'flail':'press')
  const t=norm(text)
  assert.ok(!seen.has(t))
  seen.add(t)
  const gesture=opts['signal'+(k+1)]
  return {part,text,role:role==='float'&&gesture?gesture+'Air':role,root:role}
 })
})
for(const dir of [baseline,'.'].filter(Boolean)){
 const load=p=>JSON.parse(readFileSync(resolve(dir,p)))
 for(const [, ...ts] of load('scripts/invert-stories.json'))assert.ok(!ts.some(t=>seen.has(norm(t))),'Training overlap')
 const model=load('service/invert-model.json')
 const {invertFeatures}=await import(pathToFileURL(resolve(dir,'service/invert-features.mjs')))
 const predict=cueRanker(model,invertFeatures)
 const record=()=>({count:0,positive:0,role:0,accepted:0,correct:0,base:0,legs:0,negative:0,rejected:0,exact:0})
 const totals={all:record()},confusion={}
 for(const {text,part,role,root} of rows){
  const ranked=predict(text)
  const first=ranked.find(r=>r.key!=='ground')
  const neutral=ranked.find(r=>r.key==='ground').score
  const accept=first.score>=.19&&neutral-model.margin*first.score<=model.threshold
  const vote=accept?first.key:'ground'
  for(const group of ['all',part]){
   const m=totals[group]??=record()
   m.count++
   m.exact+=Number(vote===role)
   m.base+=Number((vote.endsWith('Air')?'float':vote)===root)
   if(role.endsWith('Air')&&vote===role)m.legs++
   if(role!=='ground'){
    m.positive++
    m.role+=Number(first.key===role)
    m.accepted+=Number(accept)
    m.correct+=Number(vote===role)
   }else{
    m.negative++
    m.rejected+=Number(!accept)
   }
  }
  const pair=role+' > '+vote
  if(vote!==role)confusion[pair]=(confusion[pair]??0)+1
 }
 console.log(JSON.stringify({cues:model.detail.length,totals,confusion}))
}

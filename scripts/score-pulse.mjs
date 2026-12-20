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
  const k=steps.findIndex(id=>['pulse','lag'].includes(id))
  const role=k<0?'ground':opts['role'+(k+1)]??(steps[k]==='pulse'?'thrill':'thaw')
  const t=norm(text)
  assert.ok(!seen.has(t))
  seen.add(t)
  return {part,text,role}
 })
})
for(const dir of [baseline,'.'].filter(Boolean)){
 const load=p=>JSON.parse(readFileSync(resolve(dir,p)))
 for(const [, ...ts] of load('scripts/pulse-stories.json'))assert.ok(!ts.some(t=>seen.has(norm(t))),'Training overlap')
 const from=inputs.find(p=>p.startsWith('--result='))?.slice(9)
 const model=from&&dir==='.'?load(from).text:load('service/pulse-model.json')
 const {pulseFeatures}=await import(pathToFileURL(resolve(dir,'service/pulse-features.mjs')))
 const predict=cueRanker(model,pulseFeatures)
 const record=()=>({count:0,positive:0,role:0,accepted:0,correct:0,negative:0,rejected:0,exact:0})
 const totals={all:record()},confusion={}
 for(const {text,part,role} of rows){
  const ranked=predict(text)
  const first=ranked.find(r=>r.key!=='ground')
  const neutral=ranked.find(r=>r.key==='ground').score
  const accept=first.score>=.19&&neutral-model.margin*first.score<=model.threshold
  const vote=accept?first.key:'ground'
  for(const group of ['all',part]){
   const m=totals[group]??=record()
   m.count++
   m.exact+=Number(vote===role)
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
  if(inputs.includes('--verbose')&&vote!==role)console.log(text,role,first.key,first.score.toFixed(2),neutral.toFixed(2))
  const pair=role+' > '+vote
  if(vote!==role)confusion[pair]=(confusion[pair]??0)+1
 }
 console.log(JSON.stringify({order:model.order??0,cues:model.detail.length,totals,confusion}))
}

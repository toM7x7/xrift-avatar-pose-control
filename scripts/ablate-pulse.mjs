// Node 22.15+ diagnostic. Only the two trained readers see this
// ranker proxy. The actual editor and all historical readers are
// unchanged. Never edit the installed weights or the working tree.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pulseDefaults} from './pulse-expected.mjs'
import {strideDefaults} from './stride-expected.mjs'
import {cueRanker as ranker} from '../service/packed-scorer.mjs'

const slots=new Map(['pulse-language','episode'].map((file,i)=>[
 new URL('../service/'+file+'.mjs',import.meta.url).href,['arc','event'][i]
]))
const original=new URL('../service/packed-scorer.mjs',import.meta.url).href
const seen=new Set(),off=new Set()
const hooks=registerHooks({
 resolve(specifier,context,next){
  const resolved=next(specifier,context)
  const slot=slots.get(context.parentURL)
  if(resolved.url===original&&slot){
   seen.add(slot)
   return {...resolved,url:original+'?reader='+slot}
  }
  return resolved
 },
 load(url,context,next){
  if(!url.startsWith(original+'?reader='))return next(url,context)
  const slot=new URL(url).searchParams.get('reader')
  assert.ok(['arc','event'].includes(slot))
  // Reuse the original cue encoder and model when enabled.
  return {format:'module',shortCircuit:true,source:
   'import {masked} from '+JSON.stringify(import.meta.url)+';'+
   'export const cueRanker=masked('+JSON.stringify(slot)+')'}
 }
})
export function masked(slot){
 return (...args)=>{
  const run=ranker(...args)
  return text=>off.has(slot)?
   [{key:'ground',score:2},{key:'rise',score:0},{key:'fall',score:0}]:run(text)
 }
}
const cases=process.argv.slice(2)
assert.ok(cases.length>0&&cases.every(k=>/^air-[a-z0-9-]+$/.test(k)))
function grade(row,read){
 const [,text,plan,opts]=row
 const {intent:r}=read(text)
 if(plan==='!pulse')return !r?.plan?.split('-').some(k=>k==='pulse'||k==='lag')
 return plan===r?.plan&&Object.entries(pulseDefaults(plan,strideDefaults(plan,opts)))
   .every(([k,v])=>(r[k]??null)===v)
}
async function audit(){
 const {readRequest}=await import('../service/request.mjs')
 hooks.deregister()
 assert.deepEqual(seen,new Set(['arc','event']))
 for(const part of cases){
  const data=JSON.parse(readFileSync(new URL('./'+part+'.json',import.meta.url)))
  assert.ok(data.every(r=>r[2]==='!pulse'||r[2].split('-').some(k=>k==='pulse'||k==='lag')))
  let current
  for(const [mode,list] of Object.entries({both:[],arc:['event'],event:['arc'],neither:['arc','event']})){
   off.clear()
   list.forEach(k=>off.add(k))
   const result=data.map(row=>grade(row,readRequest))
   if(!current)current=result
   const positives=result.filter((hit,i)=>hit&&data[i][2]!=='!pulse').length
   const total=result.filter(Boolean).length
   const better=current.filter((hit,i)=>hit&&!result[i]).length
   const worse=current.filter((hit,i)=>!hit&&result[i]).length
   console.log(part,mode,total,positives,total-positives,'both gained',better,'lost',worse)
  }
 }
}
// Let this module finish loading before importing the two proxies.
setImmediate(audit)

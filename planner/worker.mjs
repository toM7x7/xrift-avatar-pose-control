import {storyPlan} from './story.mjs'
import {mistakenGreeting} from './greeting.mjs'
import {explicitBody} from '../service/explicit-body.mjs'
import {hints} from './hints.mjs'
import {DurableObject} from 'cloudflare:workers'
import {instruction,compileScore,reserve} from './score.mjs'

export class Budget extends DurableObject{
 async take(){
  return this.ctx.storage.transaction(async tx=>{
   const next=reserve(await tx.get('daily'),Date.now())
   if(!next)return false
   await tx.put('daily',next)
   return true
  })
 }
}
const origin='https://tom7x7.github.io'
export default {
 async fetch(req,env){
  const json=(body,status=200)=>Response.json(body,{status,headers:{
   'access-control-allow-origin':origin,'access-control-allow-methods':'POST',
   'access-control-allow-headers':'content-type','cache-control':'no-store'
  }})
  if(new URL(req.url).pathname!=='/plan'||req.headers.get('origin')!==origin)return json({},403)
  if(req.method==='OPTIONS')return json({})
  if(req.method!=='POST'||req.headers.get('content-type')!=='application/json'||!req.headers.has('content-length')||Number(req.headers.get('content-length'))>800)return json({},400)
  const text=(await req.json().catch(()=>null))?.text
  if(typeof text!=='string'||!text.trim()||text.length>80||/[\x00-\x08]/.test(text))return json({},400)
  if(mistakenGreeting(text))return json({intent:{motion:'A51'},source:'scene'})
  try{
   if(!await env.BUDGET.getByName('global').take())return json({},429)
   const cues=hints(text)
   const story=storyPlan(text)
   const direction=story?'\n場面の推定 '+story.mood+'。参考案 '+story.score+'。文脈に合わせて工夫し、発端と結末を残す。':''
   const result=await env.AI.run('@cf/qwen/qwen3.8-27b',{
    messages:[{role:'system',content:instruction+direction+(cues.length?'\n補助分類器が検出した動作候補 '+cues.join(' ')+'。入力に合う候補を活かしつつ、前後の状況も演じる。':'')},{role:'user',content:text}],
    max_tokens:160,temperature:0.15,chat_template_kwargs:{enable_thinking:false}
   })
   try{
    const intent=explicitBody(text)??compileScore(result.response??result.choices?.[0]?.message?.content)
    if(story&&!intent.plan?.includes('-'))return json({intent:story.intent,source:'story',usage:result.usage})
    return json({intent,cues,usage:result.usage})
   }catch{
    if(story)return json({intent:story.intent,source:'story',usage:result.usage})
    const reason=result.response?.trim?.()==='none'?'unmatched':'invalid'
    return json({intent:null,reason,usage:result.usage})
   }
  }catch{return json({},503)}
 }
}

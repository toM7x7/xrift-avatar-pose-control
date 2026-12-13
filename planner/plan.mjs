import {instruction,compileScore} from './score.mjs'
import {storyPlan} from './story.mjs'
import {hints} from './hints.mjs'
import {localPlan} from './local-plan.mjs'

// The entire multi-beat story takes priority over a fragment. A dedicated
// take can be retained only when no other scene would be lost.
export function choose(raw,story){
 let intent
 try{intent=compileScore(raw)}catch{
  if(story)return {intent:story.intent,source:'story'}
  return {intent:null,reason:typeof raw==='string'&&raw.trim()==='none'?'unmatched':'invalid'}
 }
 if(story&&!intent.plan?.includes('-'))return {intent:story.intent,source:'story'}
 return {intent,source:'ai'}
}

export async function planText(text,env){
 const local=localPlan(text)
 if(local)return [200,local]
 const gate=await env.BUDGET.getByName('global').take()
 if(!gate.ok)return [429,{reason:gate.reason}]
 const story=storyPlan(text),cues=hints(text)
 const sys=instruction
  +(story?'\n場面の推定 '+story.mood+'。参考案 '+story.score+'。文脈に合わせて工夫し、発端と結末を残す。':'')
  +(cues.length?'\n補助分類器が検出した動作候補 '+cues.join(' ')+'。入力に合う候補を活かしつつ、前後の状況も演じる。':'')
 const result=await env.AI.run('@cf/qwen/qwen3.8-27b',{
  messages:[{role:'system',content:sys},{role:'user',content:text}],
  max_tokens:160,temperature:0.15,chat_template_kwargs:{enable_thinking:false}
 })
 return [200,{...choose(result.response??result.choices?.[0]?.message?.content,story),cues,usage:result.usage}]
}

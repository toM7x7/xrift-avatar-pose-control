// Score a movement against a sentence. A test names the tags it would accept, so two different performances of
// the same idea both pass.
import {adjustmentFields} from '../service/controls.mjs'
import {moments} from '../service/meaning.mjs'
export {moments}
const w=s=>s.split(' ')
const loud=new Set(w('joy sad angry refuse apologize worry surprise proud beam kick dance'))
const kinds={hand:['hand','swing','signal','side','look'],height:['size','height','lift'],speed:['rate','pace'],hold:['hold'],turn:['spin','look'],count:['beats','count','turns']}
const same={height:{high:['strong','high'],low:['soft','low']}}
/** Which of the settings written in the sentence did not reach the movement: [[name, 'lost' | 'no field']]. */
export function lostSettings(intent,set={},m=moments(intent)){
 let fields=[];try{fields=adjustmentFields(intent)}catch{}
 return Object.entries(set).flatMap(([name,want])=>{
  if(name==='feet')return m.some(s=>['jump','float','fly','flip'].some(t=>s.has(t)))?[[name,'lost']]:[]
  if(intent.motion==='compose'&&(name==='hold'&&want==='long'||name==='hand'&&['auto',undefined].includes(intent[want==='left'?'rightArm':'leftArm'])&&!['auto',undefined].includes(intent[want+'Arm'])))return []
  const list=fields.filter(f=>kinds[name]?.some(k=>f.key.replace(/\d$/,'')===k)),ok=same[name]?.[want]??[String(want)]
  if(name==='count'){
   // Ten squats may be three scenes of dips, and three nods are three scenes.
   const sum=(intent.plan??'').split('-').reduce((a,row,i)=>a+Number(intent['beats'+(i+1)]??list.find(f=>f.key==='beats'+(i+1))?.defaultValue??1),0)
   if(sum===Number(want)||intent.count===Number(want))return []
  }
  if(!list.length)return [[name,'no field']]
  return list.some(f=>{const v=String(intent[f.key]??f.defaultValue).toLowerCase();return ok.some(o=>name==='turn'||name==='hand'?v.includes(o):v===o)})?[]:[[name,'lost']]
 })
}
/** null when the movement fits the sentence, otherwise the first reason it does not. */
export function misses(intent,test){
 const m=moments(intent)
 if(test.none)return intent?'出しすぎ':null
 if(!intent)return '未生成'
 if(test.avoid?.some(t=>m.some(s=>s.has(t)&&!test.steps.some(e=>e.some(x=>s.has(x))))))return '出しすぎ'
 let at=0;const used=new Set()
 for(const e of test.steps){let i=at;while(i<m.length&&!e.some(t=>m[i].has(t)))i++;if(i===m.length)return test.steps.every(e=>m.some(s=>e.some(t=>s.has(t))))?'順番':test.steps.some(e=>m.some(s=>e.some(t=>s.has(t))))?'一部が無い':'別の動き';used.add(i);at=i}
 const known=new Set(test.steps.flat())
 if(m.some((s,i)=>!used.has(i)&&[...s].some(t=>loud.has(t))&&![...s].some(t=>known.has(t))))return '余計な動き'
 // The same feeling once more, after its opposite, is a different story.
 const mark=s=>s.has('joy')?'+':s.has('sad')?'-':'',line=m.map(mark).join('').replace(/(.)\1+/g,'$1'),asked=test.steps.map(e=>e.includes('joy')&&!e.includes('sad')?'+':e.includes('sad')&&!e.includes('joy')?'-':'').join('').replace(/(.)\1+/g,'$1')
 if(asked.length&&line.length>asked.length&&test.steps.every(e=>e.includes('joy')||e.includes('sad')))return '余計な動き'
 const lost=lostSettings(intent,test.set,m)
 return lost.length?'指定落ち':null
}

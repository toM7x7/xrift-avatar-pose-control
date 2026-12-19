import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {clapMarks} from '../src/authoring/sky-basis.mjs'

const example=(plan,settings)=>({motion:'routine',plan,...settings})
const soft={rate1:'slow',size1:'soft',landing1:'soft'}
const bold={rate1:'fast',size1:'strong'}
const applause=plan=>[{}, {beats1:'2',...soft}, {beats1:'3',...bold}].flatMap((settings,i)=>
 [false,true].map(alt=>example(plan,{...settings,...(alt?{meet1:plan==='skybeat'?'chest':'above'}:{}),
  ...(plan==='floatbeat'&&i?{spin1:i===1?'left1':'right1',...(alt?{hand1:'left'}:{})}:{})})))
export const skyTakes=[
 ...applause('skybeat'),...applause('floatbeat'),
 ...[{}, {...soft,look1:'left'},bold].flatMap(settings=>[{}, {hand1:'left'}].map(side=>example('spinkick',{...settings,...side})))
]

export function skyMarks({row:[id],air,start}){
 const seg=air.segments[0],d=seg.duration
 const before=-.19*air.scale/d,after=1+.16*air.scale/d
 let phases,fractions
 if(id==='spinkick'){
  phases=['ひねる','脚を畳む','蹴り出す','引き戻す','踏みとどまる']
  fractions=[before,.33,.625,.786,after]
 }else{
  const marks=clapMarks(id,air.claps),first=marks[0],last=marks.at(-1)
  const float=id==='floatbeat',w=float?.097:air.claps===1?.188:air.claps===2?.128:.104
  if(marks.length===3){
   fractions=[first,first+w,marks[1],last,last+w]
   phases=['1回目','離す','2回目','3回目','余韻']
  }else if(marks.length===2){
   fractions=[first-w,first,.5,last,last+w]
   phases=['開く','1回目','離す','2回目','余韻']
  }else{
   fractions=[float?.242:before,first-w,first,last+w,float?.8:after]
   phases=[float?'浮き上がる':'構える','手を開く','合わせる','離す',float?'降りる':'着地']
  }
 }
 return {seconds:fractions.map(u=>Math.round(60*(start+seg.start+u*d))/60),phases}
}
export function skyShot(intent){
 return {intent,title:routineText(intent),...skyMarks(makeRoutine(intent).idle.routine[0])}
}
export const skyShots=only=>skyTakes.filter(r=>!only||r.plan===only).map(skyShot)

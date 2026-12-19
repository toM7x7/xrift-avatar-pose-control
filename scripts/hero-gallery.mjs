// Five useful instants per movement, at the exact speed used by the
// editor. Shots can also be used for an individual scene of a sequence.
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'

const mirror=f=>[{}, {hand1:'left'}].map(side=>({...f,...side}))
const take=(plan,opts)=>({motion:'routine',plan,...opts})
const forward=[{}, {spin1:'left1',rate1:'slow',size1:'soft'},
 {spin1:'right1',rate1:'fast',size1:'strong'}]
const ground=[{}, {rate1:'slow',hold1:'long'}, {rate1:'fast',hold1:'short'}]
export const heroTakes=[
 ...[{}, {role1:'sting'}, {role1:'burst'}].flatMap(end=>
  forward.flatMap(variant=>mirror(take('hero',{...end,...variant})))),
 ...[{}, {role1:'vow'}].flatMap(kind=>
  ground.flatMap(variant=>mirror(take('kneel',{...kind,...variant}))))
]

export function heroMarks({hero,start}){
 const {duration,rate,end,comedy,stand,burst,offer,vow}=hero
 const peak=-.574*duration/rate
 const entries=offer?
  [[-.775,'踏み込む'],[.135,'片膝をつく'],[1.38,vow?'胸に拳':'相手を待つ'],
   [stand-.25,vow?'顔を上げる':'手を戻す'],[stand+.65,'立ち上がる']]:
  burst?[[peak,'浮く'],[.566,'拳をつく'],[1.658,'力をためる'],[2.125,'放つ'],[2.525,'反動']]:
  comedy?[[peak,'浮く'],[.667,'拳をつく'],[1.368,'手を見る'],[1.743,'振り上げる'],[1.966,'振り下ろす']]:
  [[(-duration/rate)-.31,'踏み切り'],[peak,'浮く'],[.394,'拳をつく'],[.914,'顔を上げる'],[stand+.664,'立ち上がる']]
 return entries.map(([t,label])=>[+(start+end+t*rate).toFixed(4),label])
}
export function heroShots(){
 return heroTakes.map(intent=>{
  const marks=heroMarks(makeRoutine(intent).idle.routine[0])
  return {intent,title:routineText(intent),seconds:marks.map(x=>x[0]),phases:marks.map(x=>x[1])}
 })
}

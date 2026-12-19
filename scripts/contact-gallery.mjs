// Matched triplets for recognition. Identical launch, different ending.
// The fourth set has no aerial setup at all.
import {playEnding} from '../service/air-endings.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {bumpShot} from './bump-gallery.mjs'
const base=[
 {plan:'boost'},
 {plan:'levitate',size1:'strong',signal1:'left',hold1:'short'},
 {plan:'airspin',look1:'left',turns1:'2'}
]
export const contactTakes=['strike','miss','after','solo'].flatMap(kind=>base.map((row,i)=>{
 const setup={motion:'routine',...row}
 const hand=i===1?'left':'right'
 const intent=kind==='solo'?{motion:'routine',plan:'bonk',hand1:hand,...[{}, {rate1:'slow'},{rate1:'fast',size1:'strong'}][i]}:
  kind==='miss'?{...setup,impact1:'avoid'}:playEnding(setup,'bump',null,{when:kind,hand}).intent
 return {kind,intent}
}))

export function contactShot({kind,intent}){
 if(kind==='miss')return bumpShot(intent)
 const {routine:steps}=makeRoutine(intent).idle
 const t=steps[0]
 const at=(step,f)=>step.start+f*step.length
 const moment=step=>at(step,step.peak??.5)
 let phases,seconds
 if(kind==='strike'){
  const [{prepare,hit,end}]=t.air.segments
  phases=['上昇','接触','肩をすくめる','地面へ','頭を押さえる']
  seconds=[prepare,hit,hit+.31*(end-hit),end,moment(steps.at(-1))]
 }else if(kind==='after'){
  phases=['上昇','空中','接地','びっくり','頭を押さえる']
  const [{start,peak,end}]=t.air.segments
  seconds=[(start+peak)/2,peak,end,moment(steps[1]),moment(steps[2])]
 }else{
  phases=['気づく','手を上げる','頭を押さえる','ためる','戻る']
  seconds=[.11,.28,t.peak??.5,.66,.83].map(f=>at(t,f))
 }
 return {intent,title:routineText(intent),phases,seconds:seconds.map(t=>Math.round(60*t)/60)}
}
export const contactShots=()=>contactTakes.map(contactShot)

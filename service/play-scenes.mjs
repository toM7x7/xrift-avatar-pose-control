import {routineText} from '../src/authoring/routine.mjs'
import {aerialMoves} from '../src/authoring/aerial.mjs'
import {joinScenes} from './air-director.mjs'

// A short prompt gets a short first take. For an explicit sequence,
// change the buildup but leave the requested ending in place.
export const step=plan=>({motion:'routine',plan,...(plan==='dip'?{beats1:'1'}:{})})
export function playScenes(rows,ideas){
 const first=joinScenes(rows),note=routineText(first)
 const takes=[{intent:first,label:'そのまま',title:note,note}]
 const at=rows.findIndex(row=>Object.hasOwn(ideas,row.plan))
 // Only these two brief reactions share the physical landing curve.
 // A separate standing gesture would split the impact in two.
 const launch=rows[at].plan==='plop'&&['jump',...aerialMoves].includes(rows[at-1]?.plan)
 const plans=launch?[
  ['着地で両手を上げて驚く','shock'],['足元をのぞいてバランスを崩す','tilt']
 ]:ideas[rows[at].plan]
 for(const [caption,before,after] of plans){
  if(rows.length===6||takes.length===3)break
  const choices=launch?[rows.toSpliced(at,0,step(before))]:
   rows.length===1?[[step(before),rows[0],step(after)]]:[
    ...(at<rows.length-1?[rows.toSpliced(at+1,0,step(after))]:[]),rows.toSpliced(at,0,step(before))]
  for(const beats of choices){
   // Keep repetitions in the request, such as two dodges in opposite
   // directions. Only the new reaction must not echo its neighbour.
   if(beats.some((beat,i)=>beats[i-1]?.plan===beat.plan&&
     (!rows.includes(beat)||!rows.includes(beats[i-1]))))continue
   const intent=joinScenes(beats)
   if(takes.some(t=>t.intent.plan===intent.plan))continue
   const title=routineText(intent)
   const extra=beats[at]===rows[at]?after:before
   const label=launch||rows.length===1?caption:routineText(step(extra))+'を挟む'
   takes.push({label,intent,title,note:title})
   break
  }
 }
 return {intent:first,source:'suggestion',directed:true,note,takes,selected:0}
}

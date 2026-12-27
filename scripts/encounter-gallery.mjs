import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {encounterMoves} from '../src/authoring/encounter.mjs'

export const encounterTakes=[
 ...encounterMoves.map(plan=>({motion:'routine',plan})),
 ...encounterMoves.map(plan=>({motion:'routine',plan,hand1:'left',size1:'strong',rate1:'fast',...plan==='jog'?{beats1:'8'}:{hold1:'short'}})),
 ...encounterMoves.map(plan=>({motion:'routine',plan,size1:'soft',rate1:'slow',...plan==='jog'?{beats1:'2'}:{hold1:'long'}}))
]
export function encounterShots(set=encounterTakes){
 return set.map(intent=>{
  const {encounter:e}=makeRoutine(intent).idle.routine[0]
  const moments=e.id==='jog'?[e.start*.68,e.start+e.span*.5,e.start+(e.span+e.period)*.5,e.start+e.period+e.span*.5]:
   e.id==='warp'?[e.hit*.6,e.hit,e.leave+.209*e.rate,e.leave+.656*e.rate]:
   [e.hit*.58,e.hit,e.leave+.27*e.rate,e.leave+.61*e.rate]
  const phases=e.id==='jog'?['予備動作','見せ場','両足の浮き','反対の足']:
   e.id==='warp'?['気配','見せ場','消える構え','現れる構え']:['振りかぶり','見せ場','反動','余韻']
  return {intent,title:routineText(intent),seconds:moments.map(t=>Math.round(t*60)/60),phases}
 })
}

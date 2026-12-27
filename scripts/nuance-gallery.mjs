import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {nuanceRoles} from '../src/authoring/nuance.mjs'

export const firstNuances=Object.keys(nuanceRoles).map(role1=>({motion:'routine',plan:'nuance',role1}))
export const nuanceTakes=[...firstNuances,
 ...firstNuances.map((intent,i)=>({...intent,rate1:'fast',size1:'strong',signal1:i%2?'forward':'back',hand1:'left',hold1:'short'})),
 ...firstNuances.map((intent,i)=>({...intent,rate1:'slow',size1:'soft',signal1:i%2?'back':'forward',hold1:'long'}))
]

export function nuanceCuts(){
 return [
  ['peek','recoil'],['recoil','relief'],['joy','shy'],['loss','resolve'],
  ['pride','loss'],['relief','joy'],['shy','pride'],['resolve','peek']
 ].map(([role1,role2],i)=>{
  const intent={motion:'routine',plan:'nuance-nuance',role1,role2,
   ...i>=4&&{size1:'strong',size2:'strong',rate1:'fast',rate2:'fast',hold1:'short',hold2:'short',signal1:'forward',signal2:'back',hand2:'left'}}
  const [a,b]=makeRoutine(intent).idle.routine
  return {intent,title:routineText(intent),
   seconds:[a.nuance.peak,b.start-.25,b.start,b.start+.2,b.start+b.nuance.peak],
   phases:['最初','直前','つなぎ','直後','次の反応']}
 })
}

export function nuanceShots(set=firstNuances){
 return set.map(intent=>{
  const {nuance:n}=makeRoutine(intent).idle.routine[0]
  const keys=[['気づき',n.prep],...n.stride?[['足の運び',(n.out+n.land)/2]]:[],['見せ場',n.peak],['余韻',n.settle]].sort((a,b)=>a[1]-b[1])
  return {intent,title:routineText(intent),seconds:keys.map(k=>k[1]),phases:keys.map(k=>k[0])}
 })
}

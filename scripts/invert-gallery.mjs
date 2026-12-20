import {makeRoutine,routineText} from '../src/authoring/routine.mjs'

export function inversion(role,size,rate,hold,beats,look,spin){
 return {motion:'routine',plan:'invert',...role&&{role1:role},...size&&{size1:size},...rate&&{rate1:rate},
  ...hold&&{hold1:hold},...beats&&{beats1:String(beats)},...look==='left'&&{look1:look},...spin&&{spin1:spin}}
}
const sizes=[null,'soft','strong'],speeds=[null,'slow','fast'],lengths=[null,'short','long']
export const invertTakes=[
 ...speeds.map((rate,i)=>inversion(null,null,rate,lengths[i])),
 ...sizes.flatMap((size,i)=>[inversion('split',size,speeds[i],lengths[i]),inversion('split',size,speeds[(i+1)%3],lengths[(i+2)%3],null,'left')]),
 ...sizes.map((size,i)=>inversion('straddle',size,speeds[i],lengths[i])),
 ...[1,2,3].flatMap(n=>sizes.map((size,i)=>inversion('pedal',size,speeds[(i+n+1)%3],null,n,(i+n)%2?'right':'left'))),
 ...sizes.flatMap((size,i)=>[null,'right','left'].map((turn,j)=>inversion('float',size,speeds[(i+j)%3],lengths[(i+3-j)%3],null,null,turn&&turn+(1+(j+i)%2))))
]

export function invertMarks(step){
 const {up,stay,beats}=step.invert
 const role=step.invert.signal??step.invert.role
 const before=role==='pedal'?stay*(.05+.225/beats):role==='float'?stay*.32:stay*.23
 const after=role==='pedal'?stay*(.05+.675/beats):role==='float'?stay*.68:stay*.79
 const focus=role==='pedal'?stay*(.05+.45/beats):.5*stay
 const names=role==='pedal'?['先の膝','踏み替え','逆の膝']:['広がる','見せ場','戻し始め']
 return [[.275*up,'前屈'],[.444*up,'手をつく'],[.58*up,'かかとを上げる'],[.658*up,'足が離れる'],[.818*up,'腰を送る'],[.91*up,'伸びる'],
  [up,'倒立'],[up+before,names[0]],[up+focus,names[1]],[up+after,names[2]],[step.length-.724*up,'戻る'],[step.length-.46*up,'足に乗る']]
  .map(([t,name])=>[Math.round((step.start+t)*60)/60,name])
}

export function invertShots(){
 return invertTakes.map(intent=>{
  const step=makeRoutine(intent).idle.routine[0]
  const marks=invertMarks(step)
  return {intent,title:routineText(intent),seconds:marks.map(r=>r[0]),phases:marks.map(r=>r[1])}
 })
}

import {makeRoutine,routineText} from '../src/authoring/routine.mjs'

export function balanceCase(role,size,look,rate,before={}){
 const n=before.plan?before.plan.split('-').length+1:1
 const part={...role!=='catch'&&{role},...size&&{size},...look==='left'&&{look},...rate&&{rate}}
 return {motion:'routine',...before,plan:before.plan?before.plan+'-balance':'balance',
   ...Object.fromEntries(Object.entries(part).map(([k,v])=>[k+n,v]))}
}
const launch=[
 [{plan:'jump',beats1:'1'},{plan:'flip',flip1:'back'},{plan:'airspin',look1:'left'}],
 [{plan:'rebound',beats1:'3'},{plan:'boost',hand1:'left'},{plan:'star'}],
 [{plan:'airdash'},{plan:'spinkick',look1:'left'},{plan:'glide',spin1:'right1'}]
]
export const balanceTakes=[]
for(const [i,id] of ['catch','wheel','brake'].entries()){
 for(const [j,size] of ['soft',null,'strong'].entries()){
  balanceTakes.push(balanceCase(id,size,'right',null))
  balanceTakes.push(balanceCase(id,size,'left',null,launch[i][j]))
  balanceTakes.push(balanceCase(id,size,'right',['slow',null,'fast'][j],launch[i][j]))
 }
}

export function balanceMarks(step,prior){
 const wheel=step.role==='wheel',brake=step.role==='brake'
 const t=wheel?[.09,.211,.32,.426,.559,.658,.861]:brake?[.102,.239,.322,.447,.602,.712,.892]:[.112,.246,.326,.42,.52,.705,.90]
 const phases=wheel?['動き出す','傾く','輪を描く','反対へ','逆の腕','戻りかけ','安定']:
  brake?['沈む','止める','突き出す','耐える','反動','戻す','安定']:
  ['膝を曲げる','傾く','腕で耐える','揺り戻し','反対へ','小さく修正','安定']
 const marks=t.map((x,i)=>[Math.round((step.start+x*step.length)*60)/60,phases[i]])
 if(prior){
  marks.unshift([Math.round((prior.start+prior.peak*prior.length)*60)/60,'空中'],[step.start,'接地直後'])
 }
 return marks
}
export function balanceShots(){
 return balanceTakes.map(intent=>{
  const steps=makeRoutine(intent).idle.routine
  const marks=balanceMarks(steps.at(-1),steps.at(-2))
  return {intent,title:routineText(intent),seconds:marks.map(r=>r[0]),phases:marks.map(r=>r[1])}
 })
}

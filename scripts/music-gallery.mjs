import {makeRoutine,routineText} from '../src/authoring/routine.mjs'

// Verify the full bar count, not just the first entrance to a repeating passage.
export const musicTakes=[]
for(const name of ['smooth','quick','pluck','snap','cue']){
 for(const meter1 of ['4','3']){
  for(const settings of [{},{beats1:'2',rate1:'slow',size1:'soft'},{beats1:'3',rate1:'fast',size1:'strong'}]){
   const plan=name==='cue'?'conduct':'violin'
   const role=name==='cue'||name==='smooth'?{}:{role1:name}
   musicTakes.push({motion:'routine',plan,...role,...(meter1==='3'&&{meter1}),...settings})
  }
 }
}

export function musicMarks(step){
 const {role,beats,music:{meter,step:beat}}=step
 const n=meter*beats
 const t=role==='cue'?[-1,0,...(meter===4?[1]:[.54]),meter-2,meter-1,n+.44]:
  role==='snap'?[0,meter/2,n-.99,n-.53,n+.08,n+.51]:
  role==='quick'?[0,.25,.5,.75,1,n-.5]:
  role==='pluck'?[0,.25,.5,.74,1,n-.5]:
  [0,meter*.25,meter*.5,meter*.75,meter,n+.61]
 const names=role==='cue'?['予備拍','下へ',meter===4?'内へ':'返す','外へ','上へ','切る']:
  role==='snap'?['構え','弓先','切れる','反動','見直す','余韻']:
  role==='pluck'?['指をのせる','引く','指を離す','戻す','次の音','最後の音']:
  ['弓元','引く','弓先','返す','弓元',role==='quick'?'最後の音':'余韻']
 return t.map((v,j)=>[Math.round(60*(step.start+(2.5+v)*beat))/60,names[j]])
}
export function musicShots(){
 return musicTakes.map(intent=>{
  const marks=musicMarks(makeRoutine(intent).idle.routine[0])
  return {intent,title:routineText(intent),seconds:marks.map(r=>r[0]),phases:marks.map(r=>r[1])}
 })
}

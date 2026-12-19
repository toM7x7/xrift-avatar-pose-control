import {makeRoutine,routineText} from '../src/authoring/routine.mjs'

export const waltzTakes=['lead','follow'].flatMap(role1=>
 [{},{rate1:'slow',size1:'soft'},{rate1:'fast',size1:'strong'}].map(o=>({motion:'routine',plan:'dance',role1,...o})))

// The second and third rounds have their own entrance and exit timing.
for(const role1 of ['lead','follow']){
 waltzTakes.push({motion:'routine',plan:'dance',role1,beats1:'2'},
  {motion:'routine',plan:'dance',role1,beats1:'3',rate1:'fast',size1:'strong'})
}

export function waltzMarks(step){
 const first=step.role==='lead'?'前へ':'後ろへ'
 const other=step.role==='lead'?'後ろへ':'前へ'
 // The neighbouring half-beat shows the free foot passing the other.
 const offsets=[.57,1.72,2.84,3.55,4.74,5.93]
 return offsets.map((b,i)=>[
  Math.round(60*(step.start+(2.5+6*(step.beats-1)+b)*step.waltz.step))/60,
  [first,'横へ','そろえる',other,'反対へ','そろえる'][i]])
}
export function waltzShots(){
 return waltzTakes.map(intent=>{
  const marks=waltzMarks(makeRoutine(intent).idle.routine[0])
  return {intent,title:routineText(intent),seconds:marks.map(r=>r[0]),phases:marks.map(r=>r[1])}
 })
}

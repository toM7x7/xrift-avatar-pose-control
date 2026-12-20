import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {inversion,invertMarks} from './invert-gallery.mjs'

const fly=(signal,size,rate,hold,spin,look,beats)=>({...inversion('float',size,rate,hold,beats,look,spin),signal1:signal})
export const flightTakes=[
 fly('pedal',null,null,null,null,'left',2),
 fly('pedal','soft','fast','short','left1',null,1),
 fly('pedal','strong','slow','long','right2','left',3),
 fly('pedal',null,'slow',null,'right1','left',1),
 fly('pedal','strong','fast',null,'left2',null,2),
 fly('pedal','soft',null,'short','right1',null,3),
 fly('split',null,null,null,null,'left'),
 fly('split','strong','fast','long','left1'),
 fly('split','soft','slow','short','right2','left'),
 fly('straddle',null,null,null,null),
 fly('straddle','soft','fast','short','left2'),
 fly('straddle','strong','slow','long','right1')
]

export function allFlights(){
 const cases=[]
 for(const rate of [null,'slow','fast'])
  for(const size of [null,'soft','strong'])
   for(const hold of [null,'short','long'])
    for(const spin of [null,'left1','left2','right1','right2']){
     cases.push(fly('straddle',size,rate,hold,spin))
     for(const look of [null,'left']){
      cases.push(fly('split',size,rate,hold,spin,look))
      for(const n of [1,2,3])cases.push(fly('pedal',size,rate,hold,spin,look,n))
     }
    }
 return cases
}

export function flightShots(){
 return flightTakes.map(intent=>{
  const step=makeRoutine(intent).idle.routine[0]
  const marks=invertMarks(step)
  return {intent,title:routineText(intent),seconds:marks.map(r=>r[0]),phases:marks.map(r=>r[1])}
 })
}

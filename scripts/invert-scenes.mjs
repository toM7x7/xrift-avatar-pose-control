// Handstands in sequences, including the landing-to-stumble transfer.
// These examples are kept out of the trajectory averages.
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {invertMarks} from './invert-gallery.mjs'
import {gravityMarks} from './gravity-gallery.mjs'

const take=(plan,extra={})=>({motion:'routine',plan,...extra})
export const invertScenes=[
 take('gravity-balance-proud',{size1:'strong',size2:'strong',role3:'akimbo'}),
 take('gravity-balance-scratch',{spin1:'left1',role2:'wheel',look2:'left'}),
 take('gravity-balance',{role1:'sail',spin1:'right2',role2:'brake',size2:'strong'}),
 take('gravity-balance',{role1:'freeze',spin1:'left2',role2:'wheel',size2:'soft',look2:'left'}),
 take('gravity-balance',{rate1:'fast',role1:'sail',rate2:'fast',look2:'left'}),
 take('gravity-balance',{size1:'soft',rate1:'slow',role1:'freeze',rate2:'slow',role2:'brake'}),
 take('gravity-turn-sad'),
 take('gravity-wave-curtain',{role1:'sail',size1:'strong',hand2:'both'}),
 take('gravity-proud-cheer',{role1:'freeze',spin1:'left1',role2:'akimbo'}),
 take('shock-gravity-proud',{role3:'akimbo'}),
 take('bow-gravity-scratch',{role2:'sail',spin2:'right1'}),
 take('wave-gravity-balance',{hand1:'left',role2:'freeze',role3:'wheel'}),
 take('invert-turn-sad',{role1:'pedal',beats1:'3'}),
 take('invert-wave-curtain',{role1:'straddle',size1:'strong'}),
 take('invert-proud-cheer',{role1:'float',spin1:'right2',role2:'akimbo'}),
 take('wave-invert-bow',{hand1:'left',role2:'split',look2:'left'}),
 take('bow-invert-clap',{role2:'pedal',beats2:'2',look2:'left',beats3:'3'}),
 take('jump-invert-proud',{beats1:'2',role3:'akimbo'})
]
export function invertSceneShots(){
 return invertScenes.map(intent=>{
  const steps=makeRoutine(intent).idle.routine
  const marks=[]
  for(const s of steps){
   const rel=(u,name)=>marks.push([s.start+s.length*u,name])
   if(s.gravity){
    const all=gravityMarks(s)
    for(const i of [0,2,4,6,8,10,12,13,14])marks.push(all[i])
    if(!s.gravity.save)marks.push(all[15])
   }else if(s.invert){
    const all=invertMarks(s)
    for(const i of [1,3,5,6,7,8,9,10,11])marks.push(all[i])
   }else if(s.balance){
    rel(s.peak,'こらえる')
    rel(.5,s.role==='wheel'?'腕を回す':'踏み込む')
    rel(.83,'立て直す')
   }else{
    rel(s.peak??.5,s.start?'反応':'始まり')
   }
  }
  return {intent,title:routineText(intent),seconds:marks.map(r=>Math.round(r[0]*60)/60),phases:marks.map(r=>r[1])}
 })
}

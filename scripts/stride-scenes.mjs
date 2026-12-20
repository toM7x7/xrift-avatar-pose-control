// Whole acts reserved for checking transitions. None are in the
// movement or language inputs.
import {actions,makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {strideMarks} from './stride-gallery.mjs'

const take=(plan,params)=>({motion:'routine',plan,...params})
// Include the return across the loop seam. No pose, pace or
// launch from this sweep is added to the training set.
export function strideLinks(){
 return ['skip','skyrun'].flatMap(key=>Object.keys(actions).map(neighbour=>
  take(key+'-'+neighbour,{beats1:key==='skip'?'1':'2'})))
}
export const strideScenes=[
 take('wave-skip',{hand1:'left',beats2:'2'}),
 take('skip-proud',{beats1:'4',role1:'double'}),
 take('skip-cheer-proud',{role1:'cross',hand1:'left'}),
 take('skip-scratch',{role1:'cross',landing1:'snag',foot1:'left'}),
 take('skip-turn-scratch',{role1:'step',hand1:'left',foot1:'right',landing1:'snag'}),
 take('skip-collapse',{role1:'double',beats1:'5',landing1:'snag'}),
 take('skip-bow',{role1:'step',beats1:'4',size1:'strong'}),
 take('skip-skip-bow',{beats1:'2',role2:'double',beats2:'2'}),
 take('skip-skip-skip',{role1:'cross',role2:'step',hand2:'left',role3:'double',beats3:'1'}),
 take('skip-skyrun',{role1:'double',spin2:'left1'}),
 take('skyrun-skip',{rate1:'fast',role2:'cross',hand2:'left'}),
 take('skyrun-proud',{spin1:'right1'}),
 take('skyrun-turn-scratch',{landing1:'panic'}),
 take('skyrun-collapse',{landing1:'panic'}),
 take('skyrun-collapse',{role1:'moon',beats1:'6'}),
 take('skyrun-bow',{hand1:'left',spin1:'left1',beats1:'2'}),
 take('skyrun-dogeza',{role1:'moon',size1:'strong',spin1:'right1',landing1:'panic'}),
 take('skyrun-stomp-collapse',{role1:'moon',size1:'soft',hand1:'left'}),
 take('skyrun-proud-bow',{hand1:'left',beats1:'7'}),
 take('skyrun-scratch',{spin1:'right1',landing1:'panic'}),
 take('skyrun-skyrun',{beats1:'3',spin1:'right1',spin2:'left1',role2:'moon',landing2:'panic'}),
 take('dance-skip-dance',{rate1:'fast',role2:'step',beats2:'4'}),
 take('proud-skip-shock-collapse',{role2:'double',beats2:'1',landing2:'snag'}),
 take('jump-skyrun-lie',{beats1:'1',spin2:'left1',hand2:'left',landing2:'panic'})
]
const captions={wave:'手を振る',bow:'一礼',proud:'自慢',cheer:'喜ぶ',shock:'びっくり',
 collapse:'力が抜ける',stomp:'地団駄',turn:'振り向く',scratch:'照れる',lie:'横になる',
 jump:'ジャンプ',dance:'ダンス',dogeza:'平謝り'}
export function strideSceneShots(){
 return strideScenes.map(intent=>{
  const rows=makeRoutine(intent).idle.routine,frames=[]
  const count=rows.filter(s=>s.strides).length
  for(const [i,s] of rows.entries()){
   if(s.strides){
    const marks=strideMarks(s)
    const keep=/先の一歩|次の一歩|足場|焦る|もがく|靴の下|二周目|腕を重ねる|足が残る|着地/
    frames.push(...marks.filter(([,label],j)=>count===1||j===0||keep.test(label)))
    if(rows[i+1])frames.push([s.start+s.length-.05,'次の動きへ'])
   }else frames.push([s.start+s.length*(s.peak??.5),captions[s.row[0]]])
  }
  const seconds=frames.map(([t])=>Math.round(t*60)/60)
  if(!seconds.every((v,i)=>i===0||v>seconds[i-1])||frames.some(([,label])=>!label))
   throw Error('Check transitions in '+intent.plan)
  return {intent,title:routineText(intent),seconds,phases:frames.map(([,label])=>label)}
 })
}

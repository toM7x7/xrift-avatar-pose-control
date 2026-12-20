// Whole acts reserved for checking transitions. None are in the
// movement or language inputs.
import {actions,makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {pulseMarks} from './pulse-gallery.mjs'

const take=(plan,params)=>({motion:'routine',plan,...params})
// Include the return across the loop seam. No pose, pace or
// launch from this sweep is added to the training set.
export function pulseLinks(){
 return ['pulse','lag'].flatMap(key=>Object.keys(actions).map(neighbour=>
  take(key+'-'+neighbour,key==='pulse'?{role1:'swing'}:{role1:'retry',landing1:'glitch'})))
}
export const pulseScenes=[
 take('pulse-proud'),take('pulse-collapse',{role1:'hasty'}),
 take('pulse-scratch',{role1:'hasty',hand1:'left',spin1:'left1'}),
 take('pulse-turn-bow',{role1:'hasty',signal1:'stay'}),
 take('pulse-dance',{role1:'rescue',hand1:'left'}),
 take('pulse-dogeza',{role1:'dip',spin1:'right1'}),
 take('pulse-stomp-collapse',{role1:'dip',signal1:'stay'}),
 take('pulse-cheer-bow',{role1:'swing',size1:'strong'}),
 take('wave-pulse',{hand1:'left',role2:'hasty'}),
 take('shock-pulse',{role2:'rescue',spin2:'left1'}),
 take('wild-stomp-pulse',{role3:'wilt'}),
 take('skip-pulse',{landing1:'snag',role2:'rescue',signal2:'stay'}),
 take('lag-scratch',{role1:'paused',hand1:'left',landing1:'glitch'}),
 take('lag-bow',{landing1:'glitch',rate1:'slow'}),
 take('lag-proud',{role1:'retry',spin1:'right1'}),
 take('lag-shock-collapse',{role1:'retry',spin1:'left1',landing1:'wilt'}),
 take('lag-turn-scratch',{size1:'soft',hand1:'left'}),
 take('lag-stomp-lie',{role1:'paused',landing1:'wilt'}),
 take('skyrun-lag',{beats1:'4',spin1:'right1',hand2:'left'}),
 take('dance-lag-dance',{role2:'retry',landing2:'glitch',rate2:'fast'}),
 take('pulse-lag',{role1:'rescue',role2:'paused',spin2:'left1'}),
 take('lag-pulse',{role1:'retry',landing1:'wilt',role2:'rescue'}),
 take('pulse-pulse',{role1:'hasty',role2:'rescue',hand2:'left',signal2:'stay'}),
 take('lag-lag',{role1:'paused',role2:'retry',spin1:'left1',spin2:'right1',landing2:'glitch'})
]
const captions={wild:'激しい踊り',skip:'縄跳び',skyrun:'空を駆ける',wave:'手を振る',bow:'一礼',proud:'自慢',cheer:'喜ぶ',shock:'びっくり',
 collapse:'力が抜ける',stomp:'地団駄',turn:'振り向く',scratch:'照れる',lie:'横になる',
 jump:'ジャンプ',dance:'ダンス',dogeza:'平謝り'}
export function pulseSceneShots(){
 return pulseScenes.map(intent=>{
  const rows=makeRoutine(intent).idle.routine,frames=[]
  const count=rows.filter(s=>s.pulse).length
  for(const [i,s] of rows.entries()){
   if(s.pulse){
    const marks=pulseMarks(s)
    const keep=/歓喜|うなだれる|ちらり|手が落ちる|停止|手を見る|手首が落ちる|巻き戻る|着地|照れ隠し/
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

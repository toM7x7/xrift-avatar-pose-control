import {phaseTime} from '../src/authoring/pulse-mark.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'

const pulse=(role,opts)=>({motion:'routine',plan:'pulse',...role&&role!=='thrill'&&{role1:role},...opts})
const lag=(role,landing,opts)=>({motion:'routine',plan:'lag',...role&&{role1:role},...landing&&{landing1:landing},...opts})
export const openingTakes=[
 pulse('hasty'),lag(null,'glitch',{hand1:'left'}),pulse('rescue'),lag('retry','wilt'),
 pulse('thrill',{size1:'strong',spin1:'right1'}),lag('paused',null,{spin1:'left1'}),
 pulse('swing'),pulse('dip'),pulse('wilt'),pulse('hasty',{signal1:'stay'}),
 lag(),lag(null,'wilt'),lag('paused','glitch'),lag('paused','wilt'),lag('retry'),lag('retry','glitch')
]

// All directions of a reversal, plus 3 ways to hold in the air
// crossed with 3 different landings. Include planted versions.
const changes=['thrill','hasty','rescue','swing','dip'].flatMap(key=>[
 {size1:'strong',rate1:'fast',hold1:'short',spin1:'left1',hand1:'left'},
 {size1:'soft',rate1:'slow',hold1:'long',spin1:'right1'},
 {size1:'strong',rate1:'fast',hold1:'long'},
 {signal1:'stay',hand1:'left',hold1:'long',rate1:'fast'},
 {signal1:'stay',hold1:'short',rate1:'slow'}
].map(opts=>pulse(key,opts)))
const stops=[null,'paused','retry'].flatMap(role=>[null,'wilt','glitch'].flatMap(end=>[
 {size1:'strong',rate1:'fast',hold1:'short',spin1:'right1'},
 {size1:'soft',rate1:'fast',hold1:'short',spin1:'left1',hand1:'left'},
 {size1:'strong',rate1:'slow',hold1:'long',hand1:'left'}
].map(opts=>lag(role,end,opts))))
export const pulseTakes=[
 ...openingTakes,...changes,
 pulse('wilt',{hold1:'long',rate1:'slow'}),pulse('wilt',{hold1:'short',rate1:'fast'}),
 ...stops
]

const markers={
 lift:[[.31,'沈む'],[.455,'踏み切る'],[.60,'歓喜'],[.745,'着地'],[.825,'受け止める']],
 soften:[[.134,'気づく'],[.294,'あれ？'],[.454,'手が落ちる'],[.622,'肩が落ちる'],[.795,'うなだれる']],
 breathe:[[.295,'ちらり'],[.596,'ため息'],[.83,'起き上がる']],
 sink:[[.203,'期待'],[.346,'気づく'],[.586,'肩が落ちる'],[.792,'うなだれる']],
 smile:[[.23,'得意げ'],[.394,'拳を握る'],[.597,'ひと息']],
 pose:[[.218,'振りかぶる'],[.432,'沈む'],[.62,'蹴る'],[.805,'跳び上がる'],[.996,'停止']],
 stalled:[[.231,'気づく'],[.365,'手を見る'],[.498,'手首が落ちる'],[.587,'指で確認'],[.722,'手が垂れる'],[.997,'復帰']],
 rewind:[[.159,'固まる'],[.361,'戻る'],[.539,'巻き戻る'],[.756,'やり直す'],[.964,'復帰']],
 frozen:[[.5,'止まる'],[.993,'復帰']],
 land:[[.132,'落ちる'],[.296,'着地'],[.42,'受け止める'],[.594,'踏ん張る'],[.83,'起き上がる']],
 shrug:[[.13,'落ちる'],[.296,'着地'],[.409,'受け止める'],[.555,'手が動く'],[.708,'照れ隠し'],[.822,'手を振る']],
 slump:[[.13,'落ちる'],[.296,'着地'],[.412,'受け止める'],[.573,'膝が折れる'],[.80,'うなだれる']]
}
export function pulseMarks(step){
 const points=[]
 for(const piece of step.pulse.pieces){
  const keys=markers[piece.key==='back'?'lift':piece.key]
  for(const [phase,label] of keys){
   const value=phaseTime(piece,phase)
   const name=step.pulse.grounded?({'着地':'下ろす','踏み切る':'伸び上がる'}[label]??label):label
   points.push([Math.round((step.start+value)*60)/60,name])
  }
 }
 return points
}
export function pulseShots(rows=pulseTakes){
 return rows.map(intent=>{
  const marks=pulseMarks(makeRoutine(intent).idle.routine[0])
  return {intent,title:routineText(intent),seconds:marks.map(([t])=>t),phases:marks.map(([,s])=>s)}
 })
}

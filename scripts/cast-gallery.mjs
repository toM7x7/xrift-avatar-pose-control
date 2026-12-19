// A listener may be applauding, guarding or reacting without moving
// into the partner's stunt. Check both orders of claps and jumps.
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {joinScenes} from '../service/air-director.mjs'
import {step} from '../service/play-scenes.mjs'

const names={clap:'手を合わせる',jump:'跳ぶ',dodge:'かわす',brace:'受け止める',
 sad:'うなだれる',collapse:'崩れ落ちる',dip:'屈む',shock:'驚く',cheer:'喜ぶ',plop:'尻もち'}
const plans=['clap','jump','jump-clap','clap-jump','dodge','brace','dodge-clap','sad-collapse','dip','shock','cheer','clap-dodge']
// The second version joins the clap to the last jump.
const extras=['shock-plop','jump-clap']
const pose=(part,u)=>Math.round(60*(part.start+part.length*u))/60
export function castShots(){
 return [...plans,...extras].map((plan,i)=>{
  const intent=joinScenes(plan.split('-').map(p=>({...step(p),...(['jump','clap'].includes(p)?{beats1:'1'}:{})})))
  if(i===plans.length+1)intent.sync2='touch'
  const [a,b]=makeRoutine(intent).idle.routine
  const peak=a.peak??.5
  const seconds=b?.afterJump?[pose(a,.52),pose(a,peak),pose(b,b.peak),pose(b,.28),pose(b,.77)]:b?[pose(a,.22),pose(a,peak),pose(a,.76),pose(b,b.peak??.5),pose(b,.81)]:
   [.16,peak-.105,peak,peak+.105,.81].map(t=>pose(a,t))
  const phases=b?.afterJump?['踏み切る','頂点','着地で拍手','手を開く','戻し']:b?['構え',names[a.row[0]],'移る',names[b.row[0]],'戻し']:
   ['構え','入り',names[a.row[0]],'余韻','戻し']
  return {intent,seconds,phases,title:routineText(intent)}
 })
}

// Shot names and the time grid are shared by lab and playback checks.
// All times refer to the edited pace. Never deduce a contact from
// normalized duration when the middle of the motion can repeat.
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {stringMoves} from '../src/authoring/strings.mjs'
export const take=(plan,options={})=>({motion:'routine',plan,...options})
const stance=[
 {},{hand1:'left'},{beats1:'2'},{hand1:'left',beats1:'3'},
 {beats1:'3',rate1:'fast'},{hand1:'left',beats1:'2',rate1:'slow'}
]
const float=[
 {},{hand1:'left'},{spin1:'right1'},{spin1:'left1',hand1:'left'},
 {rate1:'slow',size1:'soft',hold1:'long'},
 {hand1:'left',rate1:'fast',size1:'strong',hold1:'short'},
 {spin1:'left1',rate1:'fast',size1:'soft',hold1:'short'},
 {spin1:'right1',hand1:'left',rate1:'slow',size1:'strong',hold1:'long'}
]
export const stringTakes=stringMoves.flatMap(id=>id==='shutter'?
 [null,'up','low'].flatMap(look1=>stance.map(c=>take(id,{...look1&&{look1},...c}))):
 (['puller','limp'].includes(id)?stance:float).map(c=>take(id,c)))
const segments={
 shutter:[[.07,'気づく'],[.17,'脇をひらく'],[.25,'両手を運ぶ'],[.31,'のぞく'],[.42,'狙いを定める'],[.476,'指を上げる'],[.53,'シャッター'],[.607,'指を戻す'],[.64,'押し終える'],[.721,'見届ける'],[.826,'手元を見る'],[.914,'下ろす']],
 puller:[[.114,'手を前へ'],[.25,'糸を取る'],[.319,'糸を緩める'],[.397,'引く'],[.429,'止める'],[.49,'戻す'],[.566,'持ち替え'],[.635,'逆の手で引く'],[.704,'緩める'],[.75,'そろえる'],[.838,'解く'],[.921,'余韻']],
 limp:[[.122,'力を抜く'],[.26,'停止'],[.335,'手首から'],[.398,'膝が追う'],[.45,'戻る'],[.497,'止まる'],[.557,'反対へ'],[.612,'膝を上げる'],[.661,'揺り戻し'],[.739,'停止'],[.811,'首を落とす'],[.918,'目が覚める']],
 puppet:[[.134,'眠る'],[.24,'手から'],[.285,'引っ張られる'],[.305,'離れる'],[.389,'膝を引く'],[.49,'吊り上がる'],[.559,'たわむ'],[.628,'もう片方へ'],[.684,'空中で足踏み'],[.757,'降ろされる'],[.861,'受ける'],[.938,'周りを見る']],
 tangle:[[.113,'仕掛ける'],[.206,'操る'],[.282,'糸を引く'],[.371,'自分の膝が'],[.432,'引かれる'],[.46,'浮く'],[.565,'糸が張る'],[.621,'操り人形に'],[.729,'逆の手へ'],[.794,'足踏み'],[.86,'戻る'],[.9,'着地']],
 drifter:[[.106,'違和感'],[.18,'ふわり'],[.284,'脚が遅れる'],[.363,'漂う'],[.446,'力を抜く'],[.523,'宙に座る'],[.6,'手が遅れる'],[.667,'見回す'],[.738,'足を戻す'],[.819,'触れる'],[.88,'着地'],[.943,'知らんぷり']],
 beamup:[[.083,'気づく'],[.154,'見上げる'],[.222,'足が離れる'],[.332,'吸い込まれる'],[.438,'足を振る'],[.521,'手を伸ばす'],[.558,'蹴る'],[.658,'反対へ蹴る'],[.73,'降下'],[.789,'身構える'],[.872,'着地'],[.915,'見回す']]
}
export function stringClock(step,u,n=0){
 const {from,to,start,end,cycle}=step.strings
 const early=u<from
 const t=early?u*start/from:u>to?end+(u-to)*(step.length-end)/(1-to):
  start+(n+(u-from)/(to-from))*cycle
 return step.start+t
}
export function stringMarks(step){
 const id=step.row[0],{from,to,count}=step.strings
 const list=segments[id]
 const many=count===1?list.map(([u,label])=>[u,label,0]):[
  ...list.filter(([u])=>u<from).slice(-2),
  ...Array.from({length:count},(_,n)=>list.filter(([u])=>u>=from&&u<to)
   .filter(([u])=>id==='shutter'?u!==.42:id==='puller'?[.397,.49,.635].includes(u):[.398,.497,.612].includes(u))
   .map(([u,label])=>[u,(n+1)+'・'+label,n])).flat(),
  ...list.filter(([u])=>u>to).slice(-1)
 ]
 return many.map(([u,label,n])=>[Math.round(60*stringClock(step,u,n))/60,label])
}
export function stringShots(){
 return stringTakes.map(intent=>{
  const grid=stringMarks(makeRoutine(intent).idle.routine[0])
  return {intent,title:routineText(intent),seconds:grid.map(([t])=>t),phases:grid.map(([,label])=>label)}
 })
}

import {signals} from '../src/authoring/hover-signal.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
export const bumpTakes=[
 ['boost'],['levitate',{impact1:'left'}],['airspin',{turns1:'2',look1:'left'}],
 ['boost',{size1:'strong',hand1:'left',rate1:'fast',impact1:'left'}],
 ['levitate',{spin1:'right2',hand1:'left',signal1:'both'}],
 ['airspin',{rate1:'fast',look1:'right',size1:'soft',impact1:'left'}],
 ['boost',{size1:'soft',landing1:'soft',rate1:'slow',impact1:'left'}],
 ['levitate',{size1:'strong',hold1:'short',signal1:'shieldLeft',rate1:'fast'}],
 ['levitate',{size1:'strong',spin1:'left1',hand1:'left',signal1:'flap',impact1:'left'}],
 ['levitate',{signal1:'pulse',hold1:'short',size1:'soft',spin1:'left2',rate1:'fast'}],
 ['levitate',{hold1:'long',signal1:'flail',impact1:'left'}],
 ['airspin',{landing1:'soft',size1:'strong',turns1:'2',rate1:'slow',look1:'right',impact1:'left'}],
 ['jump',{beats1:'1'}],
 ['jump',{size1:'strong',beats1:'2',swing1:'left',impact1:'left',landing1:'softEnd'}],
 ['jump',{size1:'soft',rate1:'fast',beats1:'3',swing1:'down',landing1:'stumbleEnd'}]
].map(([plan,opt])=>({motion:'routine',plan,impact1:'right',...opt}))

export const duckTakes=bumpTakes.map(intent=>({...intent,impact1:'avoid'}))

export function bumpShot(intent){
 const {idle}=makeRoutine(intent),step=idle.routine[0]
 const {hit,prepare,end}=(step.air??step.bump.air).segments[0]
 const gesture=intent.signal1
 const {impact1,...base}=intent
 const original=gesture?makeRoutine(base).idle.routine[0]:null
 if(impact1==='avoid'){
  const phases=[signals[gesture]??'上昇','気づく','頭を下げる','両手を開く','見上げる']
  const seconds=[original?original.peak*original.length:prepare,prepare+.37*(hit-prepare),hit,hit+.73*Math.max(.337,end-hit),end+.28*(step.length-end)]
  return {intent,title:routineText(intent),phases,seconds:seconds.map(t=>Math.round(60*t)/60)}
 }
 const phases=[signals[gesture]??'上昇','こつん','肩が跳ねる','頭へ手を伸ばす','着地後']
 const seconds=[original?original.peak*original.length:prepare,hit,hit+.30*Math.max(.337,end-hit),hit+.78*Math.max(.337,end-hit),end+.241*(step.length-end)]
 return {intent,title:routineText(intent),phases,seconds:seconds.map(t=>Math.round(60*t)/60)}
}
export function bumpShots(duck=false){
 return (duck?duckTakes:bumpTakes).map(bumpShot)
}

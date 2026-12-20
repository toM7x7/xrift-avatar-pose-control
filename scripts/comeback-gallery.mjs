import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {courtTakes} from './court-gallery.mjs'

export const reactions=['face','catch','evade']
export const arrivals=reactions.flatMap(recoil=>[null,'fast','slow'].flatMap(rate=>
 (recoil==='catch'?[null]:[null,'left']).map(look=>({
  motion:'routine',plan:'receive',...recoil!=='catch'&&{recoil1:recoil},...rate&&{rate1:rate},...look&&{look1:look}
 }))))
export const comebackTakes=[1,6,9,14,18,21,25,30].flatMap(n=>reactions.map(recoil1=>({...courtTakes[n-1],recoil1}))).concat(arrivals)

export function comebackMarks(step){
 const {start,incoming,length}=step,air=step.air??incoming
 const {cue,recoil,court}=air
 const {start:up,duration,end}=air.segments?.[0]??{}
 const release={shot:.43,dunk:.55,twin:.55,spike:.56,comet:.74}[court]
 const sec=x=>Math.round(60*(start+x))/60
 const events={
  face:[[.28,'気づく'],[.313,'額に当たる'],[.366,'両腕が開く'],[.477,'勢いを返す'],[.574,'額を押さえる'],[.64,'さする'],[.72,'平気なふり'],[.792,'見せる']],
  catch:[[.276,'手を広げる'],[.34,'迎える'],[.399,'受ける'],[.464,'引き寄せる'],[.526,'膝で吸収'],[.58,'胸に抱く'],[.73,'見せる'],[.804,'胸を張る']],
  evade:[[.27,'危ない'],[.323,'身を引く'],[.41,'頭を下げる'],[.45,'通り過ぎる'],[.517,'目で追う'],[.61,'反対へ'],[.71,'振り返る'],[.786,'見送る']]
 }
 const prep=incoming?[[sec(.03*length),'待つ'],[sec(.084*length),'気づく'],[sec(.13*length),'顎を上げる']]:
  [[sec(up+release*duration),'放つ'],[sec(end),'着地'],[sec(cue),'衝撃を受ける']]
 return [...prep,
  ...[[.174,'見上げる'],...events[recoil]].map(([u,p])=>[sec(cue+(length-cue)*u),p])]
}

export function comebackShots(){
 return comebackTakes.map(intent=>{
  const marks=comebackMarks(makeRoutine(intent).idle.routine[0])
  return {intent,title:routineText(intent),seconds:marks.map(r=>r[0]),phases:marks.map(r=>r[1])}
 })
}
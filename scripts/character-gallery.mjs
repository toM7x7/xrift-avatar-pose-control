import {characterMoves} from '../src/authoring/character-actions.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
export const characterTakes=characterMoves.flatMap(plan=>[{}, {rate1:'fast',size1:'strong'}, {rate1:'slow',size1:'soft'}].map((style,i)=>{
 const hand1=i===1?'left':'right',beats1=['2','3','1'][i]
 return {motion:'routine',plan,...style,
  ...(['knock','plop','comfort'].includes(plan)?{hand1}:{}),
  ...(plan==='refuse'?{look1:hand1}:{}),
  ...(['refuse','knock'].includes(plan)?{beats1}:{})}
}))
export function characterShot(intent){
 const {idle}=makeRoutine(intent)
 const k=intent.plan,n=Number(intent.beats1??2)
 const phases={
  plop:['のけぞる','腕を広げる','ぺたん','足が浮く','照れ隠し'],
  knock:['ためらう','振りかぶる','ノック','引く','耳を澄ます'],
  comfort:['気づく','見上げる相手にかがむ','手を差し伸べる','両手で迎える','うなずく'],
  refuse:['首を引く','片側へ','逆へ','押しとどめる','目を合わせる'],
  worry:['はっとする','両手を上げる','頭をつかむ','うずくまる','顔を上げる']
 }[k]
 const fractions={
  plop:[.103,.191,.301,.373,.553],
  knock:[.27,.76,.98,1.18+.44*(n-1),1.94+.44*(n-1)].map(v=>v/(2.4+.44*n)),
  comfort:[.117,.276,.466,.628,.776],
  refuse:[.298,.72,1,1.20+.56*(n-1),1.8+.56*(n-1)].map(v=>v/(1.62+.56*n)),
  worry:[.115,.239,.348,.529,.718]
 }[k]
 const seconds=fractions.map(t=>Math.round(idle.duration*t*60)/60)
 return {intent,title:routineText(intent),seconds,phases}
}
export const characterShots=only=>characterTakes.filter(r=>!only||r.plan===only).map(characterShot)

import {makeRoutine,routineText} from '../src/authoring/routine.mjs'

const moves=['brace','dodge','wall','flutter']
export const mimeTakes=[...moves.map(plan=>({plan})),
 ...moves.map(plan=>({plan,size1:'strong',rate1:'fast',
  ...(plan==='brace'?{hand1:'left'}:plan==='dodge'?{look1:'left'}:{beats1:'3'})})),
 ...moves.map(plan=>({plan,size1:'soft',rate1:'slow',
  ...(plan==='brace'?{hand1:'left'}:plan==='dodge'?{look1:'left'}:{beats1:'1'})}))
].map(x=>({motion:'routine',...x}))

export function mimeShot(intent){
 const {plan}=intent
 const total=makeRoutine(intent).idle.duration
 const n=Number(intent.beats1??2)
 const [phases,times]={
  brace:[['予備','受ける','圧される','踏ん張る','押し返す'],[.141,.288,.409,.504,.662]],
  dodge:[['気配','沈む','すり抜ける','見送る','振り返る'],[.147,.256,.388,.516,.735]],
  wall:[['近づく','手が止まる','押す','力をゆるめる','手を離す'],[.58,.918,1.346,n>1?1.69+.72*(n-2):1.625,2.32+.72*n-.633].map(s=>s/(2.32+.72*n))],
  flutter:[['予備','翼を上げる','振り下ろす',n>1?'羽が乱れる':'着いたまま','足元を見る'],[.29,.608,1.029,n>1?1.51:1.421,2.37+.88*n-.794].map(s=>s/(2.37+.88*n))]
 }[plan]
 return {intent,title:routineText(intent),phases,seconds:times.map(t=>+(t*total).toFixed(4))}
}
export function mimeShots(){
 return mimeTakes.map(mimeShot)
}

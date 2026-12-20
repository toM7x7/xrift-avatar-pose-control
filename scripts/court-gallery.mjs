import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
export function action(plan,hand,size,rate,landing,spin,hold){
 return {motion:'routine',plan,...hand&&hand!=='right'&&{hand1:hand},...size&&{size1:size},...rate&&{rate1:rate},
  ...landing&&{landing1:landing},...spin&&{spin1:spin},...hold&&{hold1:hold}}
}
const singles=key=>[null,'left'].flatMap((hand,i)=>[
 action(key,hand),action(key,hand,'soft',i?'slow':'fast','soft'),action(key,hand,'strong',i?'fast':'slow')
])
const slam=(hand,turn,sign)=>[
 action('dunk',hand),action('dunk',hand,'soft','fast','soft',turn+'1'),action('dunk',hand,'strong','slow',null,sign+'1')
]
export const courtTakes=[
 ...singles('shot'),...singles('spike'),
 ...slam(null,'right','left'),...slam('left','left','right'),
 ...slam('both','right','left'),action('dunk','both','strong','fast'),
 action('dunk','both','soft','slow','soft','left1'),action('dunk','both',null,null,null,'right1'),
 action('comet'),action('comet',null,'soft','fast',null,null,'short'),
 action('comet',null,'strong','slow','soft',null,'long'),
 action('comet',null,'soft','fast','soft','left1','short'),action('comet',null,'strong','slow',null,'right1','long'),
 action('comet',null,null,null,null,'left1')
]
export function courtMarks(step){
 const {air,start,length}=step,seg=air.segments[0]
 const early=seg.start,late=length-seg.end,d=seg.duration
 const marks=air.court==='shot'?
  [[-.64,'構える'],[-.28,'沈む'],[0,'踏み切り'],[.18,'頭上へ'],[.33,'押し上げる'],[.43,'放す'],[.56,'指先を残す'],[.77,'見送る'],[1,'着地'],[1.22,'受け止める'],[1.46,'目で追う'],[1.69,'手を下ろす']]:
  air.court==='comet'?
  [[-.7,'手を開く'],[-.25,'抱える'],[0,'上昇へ'],[.17,'持ち上げる'],[.32,'頭上へ'],[.48,'光をためる'],[.55,'反る'],[.63,'狙いを決める'],[.7,'放つ'],[.74,'押し切る'],[.95,'反動'],[1.26,'腕を引く']]:
  ['dunk','twin'].includes(air.court)?
  [[-.68,'構える'],[-.25,'沈む'],[0,'踏み切り'],[.2,'膝を上げる'],[.37,'ボールを上げる'],[.48,'狙う'],[.55,'叩き込む'],[.67,'リングの向こう'],[.8,'手を離す'],[1,'着地'],[1.2,'受ける'],[1.53,'前を見る']]:
  [[-.62,'準備'],[-.33,'腕を引く'],[-.16,'踏み込む'],[0,'地面を離れる'],[.19,'逆手で狙う'],[.34,'振りかぶる'],[.46,'肘を伸ばす'],[.56,'叩く'],[.72,'振り抜く'],[.91,'反対側へ'],[1.09,'着地'],[1.26,'衝撃を受ける']]
 return marks.map(([u,name])=>[Math.round(60*(start+(u<0?early*(1+u):u>1?seg.end+late*(u-1):early+u*d)))/60,name])
}
export function courtShots(){
 return courtTakes.map(intent=>{
  const marks=courtMarks(makeRoutine(intent).idle.routine[0])
  return {intent,title:routineText(intent),seconds:marks.map(r=>r[0]),phases:marks.map(r=>r[1])}
 })
}
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
export function gravity(role,size,rate,spin){
 return {motion:'routine',plan:'gravity',...role&&{role1:role},...size&&{size1:size},...rate&&{rate1:rate},...spin&&{spin1:spin}}
}
const casts=[null,'sail','freeze']
export const gravityTakes=[
 ...casts.map(r=>gravity(r)),
 ...casts.flatMap((r,i)=>[gravity(r,'soft','fast'),gravity(r,'strong','slow'),gravity(r,'soft','slow',i%2?'left2':'right1'),gravity(r,'strong','fast',i%2?'right2':'left2')])
]
export function gravityMarks(step){
 const {take,duration,press}=step.gravity
 const up=press.invert.up
 const end=take+duration
 return [[.48*up,'両手をつく'],[.82*up,'引き上げる'],[up,'倒立'],[take,'開脚'],
  ...[[.102,'指が離れる'],[.218,'ばらける'],[.31,'空中姿勢'],[.371,'宙に止まる'],[.523,'切り返す'],
   [.57,'体を起こす'],[.663,'水平を通る'],[.786,'足が先に'],[.917,'足をそろえる']].map(([u,s])=>[take+u*duration,s]),
  [end,'着地'],[end+.25,'膝で受ける'],[end+.75,'立ち上がる']]
  .map(([t,name])=>[Math.round((step.start+t)*60)/60,name])
}
export function gravityShots(){
 return gravityTakes.map(intent=>{
  const marks=gravityMarks(makeRoutine(intent).idle.routine[0])
  return {intent,title:routineText(intent),seconds:marks.map(r=>r[0]),phases:marks.map(r=>r[1])}
 })
}

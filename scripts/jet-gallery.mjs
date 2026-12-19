import {jetDuration} from '../src/authoring/jet.mjs'
import {makeRoutine,routineFields,routineText} from '../src/authoring/routine.mjs'

export function* jetOptions(intent,fields=routineFields(intent)){
 if(!fields.length){yield intent;return}
 const [{key,options:list,defaultValue},...rest]=fields
 for(const {value} of list){
  const next=value===defaultValue?intent:{...intent,[key]:value}
  yield* jetOptions(next,rest)
 }
}

const soft={rate1:'slow',size1:'soft',landing1:'soft'}
const bold={rate1:'fast',size1:'strong'}
const take=(plan,style)=>({motion:'routine',plan,...style})
export const jetTakes=[
 ...[{},bold,soft].flatMap(style=>[{}, {look1:'left'}].map(side=>take('airdash',{...style,...side}))),
 ...[{}, {spin1:'right1',...bold}, {spin1:'left1',...soft}].flatMap(style=>
  [{}, {hand1:'left'}].map(hand=>take('glide',{...style,...hand}))),
 ...[{}, {beats1:'2',...soft}, {beats1:'3',...bold}].flatMap(style=>
  [{}, {recoil1:'shrug'}].map(end=>take('airswim',{...style,...end})))
]
export function jetMarks({air,start,row}){
 const seg=air.segments[0]
 const shrug=air.recoil==='shrug'
 const duration=jetDuration('airswim',air.strokes,air.recoil)
 const at=u=>.51+u*1.44
 const last=at(air.strokes)
 const [phases,fractions]={
  airdash:[['沈み込む','前へ','伸びきる','急停止','着地'],[-.15/seg.duration,.19,.431,.688,1+.131/seg.duration]],
  glide:air.spin?[['水平飛行','横を向く','背面飛行','一周','翼を広げる'],[.335,.437,.483,.647,.75]]:
   [['踏み切る','拳を伸ばす','水平飛行','翼を広げる','着地'],[-.09/seg.duration,.202,.482,.75,1+.131/seg.duration]],
  airswim:[['脚を抱える','伸ばす','水をかく','蹴る',shrug?'進まない':'ゆっくり降りる'],
   [at(0),at(.234),at(.452),at(.815),last+(shrug?1.041:.56)].map(t=>t/duration)]
 }[row[0]]
 const seconds=fractions.map(t=>Math.round((start+seg.start+t*seg.duration)*60)/60)
 return {seconds,phases}
}
export function jetShot(intent){
 const {idle}=makeRoutine(intent)
 return {intent,...jetMarks(idle.routine[0]),title:routineText(intent)}
}
export const jetShots=only=>jetTakes.filter(t=>!only||t.plan===only).map(jetShot)

// Examples of short performances. These are trials of transitions and
// outcomes, excluded from both the pose and the language export.
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {courtMarks} from './court-gallery.mjs'
import {comebackMarks} from './comeback-gallery.mjs'

const take=(plan,settings={})=>({motion:'routine',plan,...settings})
export const gameScenes=[
 take('shot-turn-sad',{hand1:'left'}),
 take('shot-wave-curtain',{hand1:'left',hand2:'both'}),
 take('shot-proud-cheer',{hand1:'left',role2:'akimbo'}),
 take('spike-shock-collapse',{recoil1:'face'}),
 take('spike-scratch-bow',{recoil1:'face'}),
 take('spike-proud-wave',{recoil1:'catch',role2:'akimbo'}),
 take('wave-dunk-bow',{hand2:'both',spin2:'left1'}),
 take('bow-dunk-dance',{hand2:'both',spin2:'right1'}),
 take('dunk-dogeza',{spin1:'left1',recoil1:'face'}),
 take('comet-turn-sad',{hold1:'long'}),
 take('comet-shock-collapse',{spin1:'right1',recoil1:'face'}),
 take('comet-jump-cheer',{size1:'strong',recoil1:'catch',beats2:'1'}),
 take('receive-turn-proud',{recoil1:'evade',look1:'left',role3:'akimbo'}),
 take('receive-shock-collapse',{recoil1:'evade',look1:'left'}),
 take('receive-proud-wave',{role2:'akimbo'}),
 take('shot-dunk',{hand1:'left',hand2:'both'}),
 take('receive-spike',{hand2:'left'}),
 take('dunk-spike-comet',{hand1:'both',spin1:'right1',hand2:'left',spin3:'left1',recoil3:'evade'})
]
const caption={wave:'手を振る',turn:'客席を見る',proud:'胸を張る',cheer:'喜ぶ',sad:'肩を落とす',bow:'一礼',
 curtain:'お辞儀',scratch:'照れ隠し',shock:'びっくり',collapse:'力が抜ける',dance:'踊る',dogeza:'平謝り',jump:'跳び上がる'}
export function gameShots(){
 return gameScenes.map(intent=>{
  const rows=makeRoutine(intent).idle.routine
  const games=rows.filter(s=>s.air?.court||s.incoming).length
  const frames=[]
  for(const s of rows){
   const part=(list,ids)=>{for(const i of ids)frames.push(list[i])}
   const event=s.air?.recoil||s.incoming
   if(s.air?.court){
    const full=courtMarks(s)
    const at=full.findIndex(([,n])=>['放す','叩く','叩き込む','放つ'].includes(n))
    part(full,games>1?[1,at-1,at]:event?[1,3,at-1,at]:[0,1,3,at-1,at,at+1,at+2,11])
   }
   if(event)part(comebackMarks(s),games>1?[4,6,9]:s.incoming?[1,3,4,5,6,7,8,9,10,11]:[1,4,5,7,9,11])
   if(s.flinch)frames.push([s.start-.25,'引く途中'],[s.start,'息を飲む'])
   if(!event&&!s.air?.court)frames.push([s.start+s.length*(s.peak??.5),caption[s.row[0]]??'反応'])
   if(s.flinch)frames.push([s.start+s.length*.74,'手を引く'],[s.start+s.length,'膝がゆるむ'],
    [s.start+s.length+.31,'沈み始め'],[s.start+s.length+.72,'崩れる'])
  }
  return {intent,title:routineText(intent),seconds:frames.map(([sec])=>Math.round(sec*60)/60),phases:frames.map(([,name])=>name)}
 })
}

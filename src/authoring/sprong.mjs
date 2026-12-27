import {pulseMoves} from './pulse.mjs'
import {strideMoves} from './stride.mjs'
import {stringMoves} from './strings.mjs'
import {courtMoves} from './court.mjs'
// Each generated take is reproducible. No user text is sent to the model host.
import {traceBvh,toTrack,sourceStats} from './sprong-bvh.mjs'
import {reviewLoop} from './review-loop.mjs'
export const seeds=[1,7,42]
import {aerialMoves} from './aerial.mjs'
import {reactionMoves} from './reactions.mjs'
import {mimeMoves} from './mime.mjs'
import {characterMoves} from './character-actions.mjs'
import {encounterMoves} from './encounter.mjs'
const fixed=['nuance',...encounterMoves,...pulseMoves,...strideMoves,...stringMoves,...courtMoves,...characterMoves,...mimeMoves,...aerialMoves,...reactionMoves,'dogeza','lie','collapse','release','approach','bow','hero','kneel','violin','conduct','balance','invert','gravity']
export function canAnimate(intent){
 return intent?.motion==='routine'&&typeof intent.plan==='string'&&intent.plan.split('-').some((r,i)=>
  !fixed.includes(r)&&!(r==='dance'&&intent['role'+(i+1)])&&!intent['impact'+(i+1)]&&!(r==='shock'&&intent['impact'+i]==='linked'))
}
const cues={
 shock:'suddenly recoils in surprise, leaning back and raising both hands',
 jump:'jumps up and down for joy with both arms raised high',
 scratch:'awkwardly scratches the back of their head with the right hand and looks away',
 proud:'puts both hands on the hips and proudly pushes the chest forward',
 sway:'dances slowly, making wide flowing waves with both arms spread out to the sides',
 sad:'slumps forward, dropping their head and shoulders with both arms hanging down',
 turn:'turns their head to look over the right shoulder and turns back',
 tilt:'tilts the head to one side and shrugs in confusion',
 nod:'nods their head in agreement and leans forward a little',
 wave:'smiles and waves the right hand above the shoulder',
 open:'opens both arms out wide to welcome a friend',
 cheer:'throws both arms overhead in celebration',
 reach:'reaches out with the right hand in front',
 dance:'dances in place, shifting weight to the beat and swinging the arms',
 wild:'dances energetically in place with arms bouncing up and down',
 stomp:'stomps in frustration with fists clenched and elbows bent',
 dip:'bends the knees and straightens up again'
}
export function cueFor(step){
 const {row,hand,look}=step
 if(step.waltz||step.play||step.bump||step.fallTo!=null||row.some(k=>fixed.includes(k)))return
 const ids=row.includes('scratch')?['scratch']:row
 const words=ids.map(k=>cues[k]).join(' and ')
  .replaceAll('right hand',hand==='left'?'left hand':hand==='both'?'both hands':'right hand')
  .replace('right shoulder',look==='left'?'left shoulder':'right shoulder')
 return 'a person '+words
}
export function chooseTrack(generate,prompt,seed){
 let reason
 for(let i=0;i<seeds.length;i++){
  const actual=seed+100*i
  const frames=traceBvh(generate(prompt,actual))
  const stats=sourceStats(frames)
  if(stats.yawStep>35||stats.pitch>60||stats.roll>45){
   reason='急な姿勢変化'
   continue
  }
  return {flow:toTrack(frames),seed:actual,reason}
 }
 throw Error('姿勢が不安定なためアレンジを見送りました')
}

export function arrangeWithModel(result,seed,generate){
 if(!seeds.includes(seed)||!canAnimate(result.intent)||result.failed)throw Error('この動作はアレンジの対象外です')
 const scenes=[]
 const clip=structuredClone(result.clip)
 for(const step of clip.idle.routine){
  const prompt=cueFor(step)
  if(!prompt)continue
  const track=chooseTrack(generate,prompt,seed)
  step.flow=track.flow
  scenes.push({prompt,seed:track.seed,reason:track.reason})
 }
 const {out,failed}=reviewLoop(clip)
 const bodies=Object.values(out.bodies)
 const problems=new Set(bodies.flatMap(b=>b.verdicts.filter(v=>v.status==='fail'||v.status==='warn').map(v=>v.metric)))
 if(failed||problems.size){
  const error=Error('アレンジの品質検査で要修正　'+Array.from(problems).join('、'))
  error.clip=clip
  throw error
 }
 return {...result,clip,bodies,issues:[],arrangement:{seed,scenes}}
}

import {playEnding} from '../service/air-endings.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'

const heads={
 empty:{plan:'flip',flip1:'back'},acclaim:{plan:'flip'},
 dizzy:{plan:'airspin',look1:'left',turns1:'2'},bump:{plan:'boost'},
 fall:{plan:'star'},fear:{plan:'levitate',spin1:'right1'},spent:{plan:'rebound'},
 shy:{plan:'tuck'},win:{plan:'airspin'},self:{plan:'airkick'}
}
export const endingTakes=Object.entries(heads).flatMap(([key,head])=>{
 const start={motion:'routine',...head}
 return playEnding(start,key).takes.map(({intent,label},index)=>({key,start,index,label,intent}))
})
export function endShots(intent){
 const steps=makeRoutine(intent).idle.routine
 const [first,next]=steps,last=steps.at(-1)
 const peak=step=>step.start+step.length*(step.peak??({shock:.32,sway:.25,wave:.42,scratch:.43,dance:.25}[step.row[0]]??.5))
 const {segments,scale}=first.air
 const seconds=[segments[0].peak,segments.at(-1).end+.205*scale,
  next===last?next.start+.19*next.length:peak(next),
  next.row[0]==='clap'?peak(next)+.26:next.row[0]==='stagger'?next.start+.595*next.length:next===last?peak(last):last.start+.15*last.length,
  next===last?last.start+.68*last.length:peak(last)]
 return {intent,title:routineText(intent),seconds:seconds.map(t=>+t.toFixed(4)),phases:['空中','着地','反応',next.row[0]==='clap'?'手を開く':next.row[0]==='stagger'?'切り返し':'つなぎ','結末']}
}

// Independent checks on the 60 Hz VRMA readback. The robot and the
// human model have different shoulder widths and finger lengths.
import assert from 'node:assert/strict'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'

export function* clapCases(){
 for(const meet1 of [null,'tips'])for(const size1 of [null,'soft','strong'])
  for(const rate1 of [null,'fast','slow'])for(const beats1 of ['1','2','3']){
   yield {motion:'routine',plan:'clap',beats1,...(meet1&&{meet1}),...(rate1&&{rate1}),...(size1&&{size1})}
  }
}
export const clapTakes=[...clapCases()].filter(({rate1,size1,beats1})=>
 (!size1&&!rate1&&beats1==='2')||
 (size1==='strong'&&rate1==='fast'&&beats1==='3')||
 (size1==='soft'&&rate1==='slow'&&beats1==='1'))
export function clapShots(intent){
 const step=makeRoutine(intent).idle.routine[0]
 const first=step.peak*step.length
 const at=t=>+(t*first/1.05).toFixed(4)
 return {intent,title:routineText(intent),seconds:[.79,.93,1.05,1.31,step.beats===1?1.56:1.57].map(at),
  phases:['開く','寄せる','合わせる','離す',step.beats===1?'戻す':'もう一度']}
}

export function checkClap({traits,frames},intent){
 const {seam,maxStep,intervals,minFeet}=traits
 assert.ok(seam<1e-6&&maxStep<1400/60+.001)
 assert.ok(!intervals.length&&minFeet>-.003)
 const tips=intent.meet1==='tips'
 const gap=frames.map(({xyz})=>xyz[2].x-xyz[3].x)
 const min=Math.min(...gap)
 assert.ok(min>(tips?.22:.068)&&min<(tips?.26:.099),'wrist order or distance')
 const limit=min+.015
 const hits=[]
 for(const [i,d] of gap.entries()){
  if(d>=limit)continue
  if(!i||gap[i-1]>=limit)hits.push({start:i})
  hits.at(-1).end=i
 }
 const step=makeRoutine(intent).idle.routine[0]
 assert.equal(hits.length,step.beats,'contact count')
 for(const [i,{start,end}] of hits.entries()){
  const expected=step.peak*step.length*(1+i*.52/1.05)
  assert.ok(Math.abs((start+end)/120-expected)<.025,'mistimed clap')
  const pause=i?hits[i-1].end:0
  assert.ok(Math.max(...gap.slice(pause,start))>min+.265,'did not open between claps')
 }
 const feet=frames.flatMap(({xyz})=>[6,7].map(i=>xyz[i].distanceTo(frames[0].xyz[i])))
 const drift=Math.max(...feet)
 assert.ok(drift<.002,'foot drift')
 return {hits,min,drift}
}

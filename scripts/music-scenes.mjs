// The first three stories deliberately share their opening movement
// across takes. Keep the reaction and the outcome on distinct marks.
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {musicMarks} from './music-gallery.mjs'
import {heroMarks} from './hero-gallery.mjs'
import {waltzMarks} from './waltz-gallery.mjs'

const requests=[
 "バイオリンを弾いたら会場が静まり返った",
 "指揮をしていたら会場がスタンディングオベーション",
 "バイオリンを弾いて自分で拍手",
 "バイオリンのトレモロを披露→空中スピン",
 "フィドルの弦を切ってしまったあと波動を撃つ",
 "ヴァイオリンの弦を切っちゃった→土下座",
 "指揮をしてからワルツを踊る",
 "バイオリンを長い弓で→ピチカート",
 "トレモロからの三点着地"
]
const paths=[
 'violin-turn-sad','violin-tilt-wave','violin-scratch-proud',
 'conduct-wave-curtain','conduct-scratch-bow','conduct-cheer-wave',
 'violin-clap-proud','violin-nod-clap','violin-scratch-clap',
 'violin-airspin','violin-release','violin-dogeza','conduct-dance','violin-violin','violin-hero'
]
const words={turn:'見回す',sad:'しょんぼり',tilt:'不思議そうに',wave:'手を振る',scratch:'頭をかく',
 proud:'胸を張る',clap:'拍手',cheer:'万歳',curtain:'深いお辞儀',nod:'うなずく',bow:'お辞儀'}

function pairMarks(step){
 const id=step.row[0]
 if(step.music)return musicMarks(step).slice(0,3)
 if(step.hero)return heroMarks(step).slice(0,3)
 if(step.waltz)return waltzMarks(step).slice(0,3)
 if(step.air){
  const seg=step.air.segments[0]
  return [.18,.5,.82].map((u,i)=>[step.start+seg.start+seg.duration*u,['上昇','回転','降下'][i]])
 }
 const names=id==='release'?['構え','溜める','放つ']:['膝をつく','伏せる','平伏']
 return (id==='release'?[.21,.44,.683]:[.18,.42,.62]).map((u,i)=>[step.start+step.length*u,names[i]])
}

export function musicScenes(){
 const result=[]
 for(const [n,prompt] of requests.entries()){
  const {takes}=readRequest(prompt)
  assert.equal(takes.length,3)
  for(const {intent,label} of takes.slice(0,n<3?3:1)){
   assert.equal(intent.plan,paths[result.length],prompt)
   const {idle}=makeRoutine(intent)
   const [lead,next,last]=idle.routine
   const head=musicMarks(lead)
   const ix=last?[0,2,3,5]:lead.role==='snap'?[0,2,4]:[0,2,5]
   const tail=last?[next,last].map(s=>[s.start+(s.peak??.5)*s.length,words[s.row[0]]]):pairMarks(next)
   const marks=[...ix.map(j=>head[j]),...tail]
   const seconds=marks.map(([t])=>Math.round(t*60)/60)
   const phases=marks.map(([,title])=>title)
   assert.ok(phases.length===6&&phases.every(Boolean))
   assert.ok(seconds.every((t,i)=>t>(seconds[i-1]??0)&&t<idle.duration))
   result.push({prompt,label,intent,title:routineText(intent),phases,seconds})
  }
 }
 return result
}

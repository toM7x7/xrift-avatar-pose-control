// Fixed local rehearsal. Some prompts have already been seen in the
// language checks. Never count these captures as new cold tests.
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {skyMarks} from './sky-gallery.mjs'
import {jetMarks} from './jet-gallery.mjs'
import {onStage} from '../src/authoring/sky-basis.mjs'
import {isJet} from '../src/authoring/jet.mjs'

const frame=t=>Math.round(t*60)/60
const pose=(part,label)=>[part.start+(part.peak??.5)*part.length,label]
const moment=(part,i)=>{
 const {seconds,phases}=(isJet(part.row[0])?jetMarks:skyMarks)(part)
 return [seconds[i],phases[i]]
}
const group=(part,...ids)=>ids.map(i=>moment(part,i))
const label={bow:'お辞儀',tilt:'首をかしげる',shock:'びっくり',proud:'胸を張る',stagger:'よろける',
 collapse:'崩れ落ちる',cheer:'バンザイ',scratch:'照れ隠し',turn:'向き直る',sad:'がっかり',
 worry:'頭を抱える',lie:'寝転ぶ',wave:'手を振る',curtain:'一礼',dogeza:'土下座',
 bonk:'ごつん',release:'放つ',dance:'ダンス',clap:'拍手',dip:'沈み込む'}
function landing(parts){
 const [a,b]=parts,seg=a.air.segments[0],last=parts.at(-1)
 const {length,skip}=last.arrival
 const at=u=>last.start-skip+u*length
 const react=parts.length===2?[at(.149),'踏ん張る']:pose(b,b.row[0]==='tilt'?'足元を見る':'両手を上げる')
 return [moment(a,2),[a.start+seg.end,'着地'],react,[at(.206),'支えに移る'],[at(.36),'尻もち']]
}


function stages(parts){
 if(parts.at(-1).arrival)return landing(parts)
 const stunt=parts.filter(x=>onStage(x.row[0]))
 assert.ok(stunt.length)
 const other=parts.filter(x=>!onStage(x.row[0])&&!isJet(x.row[0]))
 const acts=parts.length-other.length
 return parts.flatMap(part=>{
  const [id]=part.row
  if(!onStage(id)&&!isJet(id)){
   assert.ok(label[id],id)
   return [pose(part,label[id])]
  }
  if(acts===1)return group(part,...(parts.length===3?[0,2,4]:[0,1,2,4]))
  if(acts===2)return group(part,...(part===parts[0]?[1,2]:[1,2,4]))
  return group(part,...(part===parts.at(-1)?[2]:[1,2]))
 })
}
export function skyScenes(){
 return storyboards.flatMap(([prompt,settings,versions])=>{
  const {intent,takes}=readRequest(prompt)
  assert.deepEqual(intent,{motion:'routine',...settings},prompt)
  assert.equal(takes.length,3,prompt)
  if(versions)assert.deepEqual(takes.map(t=>t.intent.plan),versions,prompt)
  return (versions?takes:takes.slice(0,1)).map(({intent:r,label:title})=>{
   const {idle}=makeRoutine(r)
   const marks=stages(idle.routine)
   const seconds=marks.map(([s])=>frame(s))
   assert.equal(seconds.length,5,prompt)
   assert.ok(seconds.every((s,i)=>s>(seconds[i-1]??0)&&s<idle.duration),prompt+' '+seconds)
   return {intent:r,prompt,label:title,title:routineText(r),seconds,phases:marks.map(([,name])=>name)}
  })
 })
}

const storyboards=[
  ["無重力で両手を鳴らしたのに無音だった",{"plan":"floatbeat-tilt-worry"},["floatbeat-tilt-worry","floatbeat-shock-scratch","floatbeat-proud-sad"]],
  ["ジャンプで拍手を煽ったら客席が静まり返る",{"plan":"skybeat-shock-sad"},["skybeat-shock-sad","skybeat-tilt-scratch","skybeat-proud-worry"]],
  ["竜巻キックのあと視界がぐるぐる",{"plan":"spinkick-stagger-collapse","size2":"strong"}],
  ["空中の回し蹴りを披露したら優勝した",{"plan":"spinkick-proud-cheer","size2":"strong","size3":"strong"}],
  ["跳びながら拍手→浮きつつクラップ→竜巻キック",{"plan":"skybeat-floatbeat-spinkick"}],
  ["会釈、ふわふわ拍手、最後に深々お辞儀",{"plan":"bow-floatbeat-bow","size1":"soft"}],
  ["両手で手を振ってからジャンプして頭上拍手、最後にドヤ顔",{"plan":"wave-skybeat-proud","hand1":"both"}],
  ["水平飛行のあと宙で止まって拍手",{"plan":"glide-floatbeat"}],
  ["浮遊拍手してから空中を平泳ぎ",{"plan":"floatbeat-airswim"}],
  ["空中旋風脚の着地をミスってしりもち",{"plan":"spinkick-plop"},["spinkick-plop","spinkick-shock-plop","spinkick-tilt-plop"]],
  ["空に浮いて自分で拍手したら尻もちついちゃった",{"plan":"floatbeat-plop"},["floatbeat-plop","floatbeat-shock-plop","floatbeat-tilt-plop"]],
  ["ジャンプで拍手に夢中になったらお尻から落ちちゃった",{"plan":"skybeat-plop"},["skybeat-plop","skybeat-shock-plop","skybeat-tilt-plop"]],
  ["勢いで飛び回し蹴り→ごめんなさいと土下座",{"plan":"spinkick-dogeza"}],
  ["飛び回し蹴りをしたら着地後に上から植木鉢が降ってきた",{"plan":"spinkick-shock-bonk","rate2":"fast","size2":"strong","size3":"strong"}],
  ["空中で拍手してからエネルギー弾を飛ばして",{"plan":"skybeat-release"}],
  ["両手でビームを撃ってからスピンキック",{"plan":"release-spinkick"}],
  ["おはようと手を振ってから宙に浮かんで拍手",{"plan":"wave-floatbeat"}],
  ["踊ってからジャンプ中に胸の前でクラップ",{"plan":"dance-skybeat","meet2":"chest"}],
  ["無重力で浮きながら頭上で2回手拍子した後にお辞儀",{"plan":"floatbeat-bow","beats1":"2","meet1":"above"}]
]

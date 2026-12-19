// Camera marks for the final VRMA, including the different endings of
// one interpretation. These rehearsals are not additional blind tests.
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {waltzMarks} from './waltz-gallery.mjs'
import {heroMarks} from './hero-gallery.mjs'

const frame=t=>Math.round(t*60)/60
const labels={
 bow:'お辞儀',tilt:'首をかしげる',shock:'びっくり',proud:'胸を張る',
 cheer:'バンザイ',scratch:'照れ隠し',sad:'がっかり',wave:'手を振る',
 dance:'ダンス',clap:'拍手',dip:'沈み込む',nod:'うなずく',brace:'防ぐ'
}
function stages(parts){
 if(parts.length===1)return heroMarks(parts[0])
 if(parts.length===2&&parts[0].hero?.offer&&parts[1].waltz){
  const [offer,dance]=parts,low=heroMarks(offer),high=waltzMarks(dance)
  return [low[1],low[2],high[0],high[1],high[4]]
 }
 const both=parts.every(step=>step.hero)
 return parts.flatMap((step,i)=>{
  const {hero:h}=step
  if(!h){
   const id=step.row[0]
   assert.ok(Object.hasOwn(labels,id),id)
   return [[step.start+(step.peak??.5)*step.length,labels[id]]]
  }
  const marks=heroMarks(step)
  const ix=both&&i===1?[1,2]:parts.length===3||both?
   (h.offer?[1,2,3]:h.burst?[0,1,3]:h.comedy?[1,2,3]:[1,2,3]):
   (h.offer?[0,1,2,3]:h.burst?[0,1,3,4]:h.comedy?[0,1,2,3]:[0,1,2,3])
  return ix.map(i=>marks[i])
 })
}

export function heroScenes(){
 return storyboards.flatMap(([prompt,settings,versions])=>{
  const {intent,takes}=readRequest(prompt)
  assert.deepEqual(intent,{motion:'routine',...settings},prompt)
  assert.equal(takes.length,3,prompt)
  if(versions)assert.deepEqual(takes.map(t=>t.intent.plan),versions,prompt)
  return (versions?takes:takes.slice(0,1)).map(({intent:r,label})=>{
   const {idle}=makeRoutine(r)
   const marks=stages(idle.routine)
   const seconds=marks.map(([s])=>frame(s))
   assert.equal(seconds.length,5,prompt)
   assert.ok(seconds.every((s,i)=>s>(seconds[i-1]??0)&&s<idle.duration),prompt+' '+seconds)
   return {intent:r,prompt,label,title:routineText(r),seconds,phases:marks.map(([,word])=>word)}
  })
 })
}

const storyboards=[
 ["右に一周して左ひざでヒーロー着地",{"plan":"hero","spin1":"right1","hand1":"left"},["hero","nod-hero-proud","dip-hero-scratch"]],
 ["左手から三点着地。いてて。低くジャンプ",{"plan":"hero","role1":"sting","hand1":"left","size1":"soft"},["hero","proud-hero-scratch","dip-hero-sad"]],
 ["左の拳で着地し左手から波動を撃つ。高く跳んで",{"plan":"hero","role1":"burst","hand1":"left","size1":"strong"},["hero","brace-hero-proud","shock-hero-tilt"]],
 ["ひざまずいて左手を差し出し、長めに待つ",{"plan":"kneel","hold1":"long","hand1":"left"},["kneel","wave-kneel-scratch","nod-kneel-cheer"]],
 ["左膝をついて胸に拳を当てる騎士の礼。ゆっくり",{"plan":"kneel","hand1":"left","rate1":"slow","role1":"vow"},["kneel","proud-kneel-nod","shock-kneel-bow"]],
 ["手を振ってから片膝をついて忠誠を誓う",{"plan":"wave-kneel","role2":"vow"}],
 ["お辞儀をしてから特撮ヒーローの登場",{"plan":"bow-hero"}],
 ["ヒーロー着地のあとにドヤ顔",{"plan":"hero-proud"}],
 ["三点で舞い降りて立ち上がって左手を振る",{"plan":"hero-wave","hand2":"left"}],
 ["地面に拳をついて着地、痛すぎて手を振ってから照れ隠し",{"plan":"hero-scratch","role1":"sting"}],
 ["ヒーロー登場、したものの手が痛くて最後にしょんぼり",{"plan":"hero-sad","role1":"sting"}],
 ["片膝の着地でビームを放って最後にお辞儀",{"plan":"hero-bow","role1":"burst"}],
 ["片膝で着地と同時に気功波を撃ってからドヤ顔",{"plan":"hero-proud","role1":"burst"}],
 ["片膝で着地から一撃放つ→王様に忠誠の誓い",{"plan":"hero-kneel","role1":"burst","role2":"vow"}],
 ["三点着地→陛下に忠誠を誓う",{"plan":"hero-kneel","role2":"vow"}],
 ["プロポーズが成功して両手を上げて喜ぶ",{"plan":"kneel-cheer"}],
 ["プロポーズしたらフラれてしまう",{"plan":"kneel-sad"}],
 ["一曲お願いしますと片膝のお誘い→ダンス",{"plan":"kneel-dance","role2":"lead"}],
 ["片ひざで忠誠を誓い、立ち上がってからお辞儀",{"plan":"kneel-bow","role1":"vow"}],
 ["ひざまずいて女王に誓いを立ててから胸を張る",{"plan":"kneel-proud","role1":"vow"}]
]

import model from './motion-mood-ja-v1.json' with {type:'json'}
import {predictMotionText,unsupportedAction} from './motion-language.mjs'

// A mood can suggest an editable starting point when no concrete action was
// found. A rejected action, negation or explicit unsupported limb is not a mood.
const plans={
 rally:['会場を盛り上げる',{rightArm:'up'}],
 joy:['弾むように喜ぶ',{style:'circle'}],
 playful:['かわいく揺れる',{style:'wave',turn:1}],
 proud:['胸を張って決める',{rightArm:'up',leftArm:'down',turn:-1}],
 gentle:['ゆったり揺れる',{style:'wave'}],
 shy:['控えめに揺れる',{leftArm:'down',rightArm:'down',turn:1}]
}
export function moodSuggestion(text,lessons){
 if(!text||text.length>80||lessons?.lookup(text)==='reject')return
 const value=text.normalize('NFKC').replace(/[\s、。,.！!？?]/gu,'')
 const instruction=value.replace(/目立たない(?:程度に?|ように)/g,'控えめに')
 if(unsupportedAction(instruction)||/好きだな|楽しかった|面白かった|曲が好き|曲は好き/.test(value))return
 if(/せず|ません|なく|だめ|[動振踊回走]くな|したく|しろよ|次に|それから|あとで|てから|後に|その後|[→/]|続けて|[0-9]|[一二三四五六七八九十]回/.test(instruction))return
 if(/手|腕|足|腰|指|脚|膝|頭|ピース|座|飛|跳|立つ|走|空中|前転|後転|回転|回って|回す|回し|転が|ジャンプ|スピン|ターン|ブレイク|スキップ|ステップ|踊|ダンス|寝|蹴|パンチ|キック|屈伸|しゃが|歩|映像|画像|動画|[左右上下]に|土下座|お辞儀/.test(value))return
 const grams=new Set()
 for(let n=1;n<=3;n++)for(let i=0;i+n<=value.length;i++)grams.add(value.slice(i,i+n))
 const scores=model.bias.slice()
 let matches=0
 for(const key of grams){
  if(!Object.hasOwn(model.weights,key))continue
  if(key.length>=2)matches++
  model.weights[key].forEach((weight,i)=>{scores[i]+=weight/1000})
 }
 const top=Math.max(...scores)
 const label=model.classes[scores.indexOf(top)]
 const confidence=1/scores.reduce((s,x)=>s+Math.exp(x-top),0)
 if(!plans[label]||matches<1||confidence<.7)return
 const [name,style]=plans[label]
 const [x,y,b]=model.defaults[label]
 const {power,bpm}=predictMotionText(value)
 const tempo=/ゆっくり|のんびり|遅く|速[くめ]|ハイテンポ|素早く/.test(value)?bpm:b
 const amp=/小さく|控えめに|大きく|激しく|ほんの少し|全力で/.test(value)?power/68:1
 const scale=n=>Math.min(100,Math.round(n*amp))
 return {intent:{motion:'compose',sway:scale(x),dip:scale(y),bpm:tempo,...style},source:'suggestion',mood:name}
}

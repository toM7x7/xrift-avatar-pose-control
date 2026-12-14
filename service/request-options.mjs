import {blocksMotion} from '../planner/text-guard.mjs'
import {reactionPlan,relatedReactions} from './reaction-plan.mjs'
import {describe} from './draft.mjs'
import {readRequest} from './request.mjs'

// This path is only for an unsuccessful submission. Never silently replace
// the request. A choice is a separate, explicitly selectable motion.
const unavailable=[
 [/ジャンプ|跳[ぶんび]|飛[ぶんび]|跳ね/,'ジャンプ'],
 [/宙返り|前転|後転|回転|ターン|スピン|側転|バク転|バク宙|バック転|バック宙|ばくてん|でんぐり/,'回転'],
 [/片[足脚]|[左右][足脚]だけ/,'片足立ち'],
 [/拍手|手を[叩た]/,'拍手'],
 [/指[先差さ]|ピース/,'指の形'],
 [/走[るっり]|ダッシュ/,'走る動き']
]
const connector=/その(?:あと|後)|それから|続けて|次に|その次|[→/]|[たて]後に?/
const negative=/ない|らず|しゃがまず|せず|ずに|なし|無し|無い|なく|やめ|禁止|不要|だめ|ダメ|取消|取り消|中止|ません|するな|振るな|上げるな|やらん|キャンセル|以外/
const explain=message=>({message,choices:[]})

function labelFor(intent){
 if(intent.motion==='compose'&&Object.keys(intent).every(k=>['motion','leftArm','rightArm'].includes(k))){
  const {leftArm:left,rightArm:right}=intent
  const action={up:'を上げる',down:'を下ろす',open:'を横に伸ばす',front:'を前に出す'}[left||right]
  if(action&&(!left||!right||left===right))return (left&&right?'両腕':left?'左手':'右手')+action
 }
 return describe(intent).replace(/^合成 /,'')
}

export function requestOptions(text,current,lessons){
 const value=String(text??'').normalize('NFKC').replace(/\s+/g,'').replace(/[。!?]+$/,'')
 if(!value||value.length>80)return explain('動かしたい部位と動きを80文字以内で書いてください。')
 if(blocksMotion(value)||negative.test(value)||lessons?.lookup(value)==='reject'){
  return explain('動かしたい部分だけを「右手を上げる」のように書いてください。')
 }
 const plan=reactionPlan(value)
 if(plan?.choices)return {message:plan.error,choices:plan.choices}
 const separated=value.replace(/([てで])(?:から|[、,。](?=お辞儀|おじぎ|手を振|[左右]手を振))/g,'$1→')
 const multi=connector.test(separated)
 if(!multi&&(/速[くめ]|高速/.test(value)&&/ゆっくり|遅[くめ]/.test(value)||
    /浅/.test(value)&&/深/.test(value)||
    /([左右両])(?:手|腕).*?\1(?:手|腕)|(?:顔|目線|視線).*(?:左と右|右と左)/.test(value))){
  return explain('同じ部位の向きや速さ、深さはそれぞれ1つに絞ってください。')
 }
 if(/BPM\d+|\d+BPM|テンポ\d+/i.test(value)){
  const rates=[...value.matchAll(/(?:BPM|テンポ)(\d+)|(\d+)BPM/gi)]
  const rate=Number(rates[0][1]||rates[0][2])
  if(rates.length!==1||rate<75||rate>150)return explain('テンポは75〜150 BPMの整数を1つ指定してください。')
 }
 const choices=[]
 function add(phrase){
  const part=phrase.replace(/^[、,。]*(?:まず[、,]?)?|[、,。]+$/g,'')
   .replace(/^(腕|手)を(?=(?:高く)?(?:[上挙あ]げ|下[ろげ]|横に|前に))/,'両$1を')
  if(!part||lessons?.lookup(part)==='reject'||unavailable.some(([re])=>re.test(part)))return
  const {intent}=readRequest(part,undefined,lessons)
  if(!intent)return
  const label=labelFor(intent)
  if(!choices.some(c=>c.label===label))choices.push({label,intent})
 }
 const count=value.match(/\d+回/g)
 if(!multi&&value.includes('回')&&(/屈伸|スクワット/.test(value)||current?.motion==='bounce'&&/^\d+回(?:にして)?$/.test(value))){
  if(count?.length===1&&Number.parseInt(count[0],10)>8&&!/[+−.\-]\d|\d[,、]\d/.test(value)){
   const {intent}=readRequest(value.replace(count[0],'8回'),current,lessons)
   if(intent?.motion==='bounce'&&intent.count===8)choices.push({label:labelFor(intent),intent})
  }
  return {message:'屈伸は1〜8回で指定してください。',choices}
 }
 const unsupported=unavailable.filter(([re])=>re.test(value)).map(([,name])=>name)
 const parts=separated.split(connector)
 if(parts.length<=5){
  for(const part of parts){
   if(unsupported.length){
    const linked=part.replace(/(?:右手と左手|左手と右手|右腕と左腕|左腕と右腕)/g,'両腕')
     .replace(/([てで])(?=ジャンプ|拍手|回転|スピン)/g,'$1、')
    for(const item of linked.split(/ながら|つつ|[、,。]|して(?=[左右両手腕])|と(?=[左右両手腕])/))add(item)
   }else add(part)
  }
 }
 if(unsupported.length){
  if(unsupported.includes('ジャンプ'))return {message:'ジャンプとこの指定の組み合わせには未対応の部分があります。'+(choices.length?'次の部分だけ試せます。':'「その場でジャンプ」から調整できます。'),choices}
  const advice=choices.length?'次の動きだけなら作れます。':'腕を上げる、腰を左右に揺らすなど、別の動きを指定してください。'
  return {message:unsupported.join('・')+'にはまだ対応していません。'+advice,choices}
 }
 if(multi)return {message:choices.length?'連続した動きはまだ作れません。1つずつ選んで作れます。':'「左手を振る」のように、動きを1つずつ入力してください。',choices}
 if(choices.length)return {message:'この動きで試しますか？',choices}
 return relatedReactions(value)??explain(current?.motion==='routine'?'前の動きを残しています。変えたいところを「もっと高く」「右手にして」のように指定できます。':'どんな仕草に近いですか？　下の「動きの例から試す」で近い動きを選んで調整できます。')
}

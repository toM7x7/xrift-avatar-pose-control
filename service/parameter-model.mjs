import {validateMotion} from '../src/authoring/motion-intent.mjs'
import {normalizeExample} from './learner.mjs'
import {extract} from './modifiers.mjs'

// Match the Colab pipeline: binary 1–3 character features, not UTF-16 units
// or frequencies. Head outputs share the same features but have separate biases.
export function predictParameters(model,text){
 if(model?.version!==1||!model.heads)throw Error('未対応のモデルです')
 const chars=Array.from(text.normalize('NFKC').replace(/[\s、。,.！!]/gu,''))
 const grams=new Set()
 for(let n=1;n<=3;n++)for(let i=0;i+n<=chars.length;i++)grams.add(chars.slice(i,i+n).join(''))
 const features=[...grams].sort() // Match the notebook's logit accumulation order.
 const intent={}
 for(const [key,{classes,bias,weights}] of Object.entries(model.heads)){
  if(!['motion','pace','depth','breath','lift','rhythm','arms'].includes(key))throw Error('未対応の調整項目です')
  const scores=bias.slice()
  for(const gram of features){
   if(!Object.hasOwn(weights,gram))continue
   const row=weights[gram]
   for(let i=0;i<scores.length;i++)scores[i]+=row[i]
  }
  if(!scores.length||classes.length!==scores.length||!scores.every(Number.isFinite))throw Error('モデルの係数を確認してください')
  const label=classes[scores.indexOf(Math.max(...scores))]
  if(label!=='-')intent[key]=label
 }
 return intent
}

// A linear classifier must choose a class even for text with no known features.
// Require some evidence for the action, independently of the classifier's bias.
function compatible(motion,text){
 const moving=/歩|移動|前進|進[むんみめ]|前へ|前に行|忍び足|抜き足/.test(text)
 const low=/しゃが|かが|屈[むんみ]|中腰|低[いくめ]|腰[をはが]?(?:落|下)|膝|ひざ/.test(text)
 const repeat=/屈伸|スクワット|曲げ伸ばし|連打|上下|しゃがんだり|煽|あおり|交互に|繰り返/.test(text)
 if(moving)return motion==='walk'&&(low||/忍び|こそ|抜き足|そろり|隠密/.test(text))
 if(repeat)return motion==='bounce'
 if(motion==='standing')return !low&&/立|背筋|まっすぐ|真っすぐ/.test(text)
 if(motion==='bounce'&&/じっと|静止|待つ|話す|会話|待機/.test(text))return false
 if(motion==='crouch'||motion==='bounce')return low
 return false
}

function checkedText(text){
 if(typeof text!=='string'||text.length>160)return ''
 const raw=text.normalize('NFKC')
 if(/\d[\s、。,.!]+\d/.test(raw))return ''
 // Distances and body-relative directions use から without introducing
 // another action. Recognize them before the sequence check.
 const s=raw.replace(/\s+/gu,'').replace(/[。!?]+$/u,'')
  .replace(/(床|地面|体)から/g,'$1より')
  .replace(/呼吸を目立たなく/g,'呼吸を控えめに')
  .replace(/足を(?:あまり|ほとんど)上げずに/g,'足を低くして')
 // Check the whole phrase before extracting settings. Otherwise a one-arm
 // request such as 「片手を広げて」 could silently become a two-arm operation.
 if(/頭|目線|視線|首を|顔を|頷|うなず|振り向|寝そべ|あいさつ|挨拶|お茶を飲/.test(s))return ''
 if(/[片左右](?:腕|手|足|脚|膝|ひざ)|指[差さ]|手[をは](?:合わ|重ね|たた|叩|つな|腰|胸)|腕を組/.test(s))return ''
 if(/(?:腕|手|脇)(?:は|を)?(?:閉|下ろ|戻|たた|畳|引|上げ|挙げ|体に|体の前|くっつ)/.test(s))return ''
 if(/後ろ[にへ歩]|後退|後ずさ|横移動|[左右]に曲が|その場で回/.test(s))return ''
 // Treat a trailing question mark as politeness. Sentence breaks are allowed
 // only when the rest describes settings, not a second action.
 const [first,...rest]=s.split(/[。!]+/)
 const setting=/^(?:あと[、,]?)?(?:もう少し|もっと|少し)?(?:両?[腕手]|呼吸|息|足|膝|ひざ|深さ|テンポ|速さ|リズム|強弱|回数|一歩ごと|速[いくめ]|遅[いくめ]|ゆっくり|[浅深][いくめ]|[大小]さ?く|[1-8一二三四五六七八]回)/
 if(!first||rest.some(part=>!setting.test(part)||
  /立|しゃが|かが|歩|移動|進[むんみめ]|忍び|屈伸|スクワット|ジャンプ/.test(part.replace(/一歩ごと/g,''))))return ''
 if(/[まらかさがえめれけしせ][ずぬ]|しなけれ|だあと|のあと|後で|後に|あとで|次は|次いで|たら|終えて/.test(s.replace(/^まず[、,]?/,'')))return ''
 return normalizeExample(first+rest.join(''))
}

// Suggestions must still be confirmed by the user. Numbers always come from
// the original text. Do not discard an incompatible or contradictory condition.
export function suggestParameters(model,text,learner){
 const checked=checkedText(text)
 if(!checked)return null
 try{
  const {changes,rest}=extract(checked)
  if(/[\d〇零二三四五六七八九十百千万]|一[回度秒分]/.test(rest))return null
  // Keep personal examples and explicit rejections ahead of model guesses.
  const known=learner?.lookup(checked)??learner?.lookup(rest)
  if(known==='reject')return null
  const predicted=predictParameters(model,text)
  if(!compatible(predicted.motion,rest)||known&&known!==predicted.motion){
   const match=known?null:learner?.predict(rest)
   const motion=known??match?.motion
   if(!motion||motion==='reject')return null
   // A second classifier may resolve an action mismatch only when supported
   // by the wording. Never turn the model's reject class into a default pose.
   if(!known&&!match.personal&&(predicted.motion==='reject'||!compatible(motion,rest)))return null
   predicted.motion=motion
  }
  // Lowering the waist defines a crouch walk. Its depth isn't adjustable.
  if(predicted.motion==='walk'&&predicted.depth==='low'&&/腰を低く/.test(rest)&&!/深|沈/.test(rest))delete predicted.depth
  for(const [key,value] of Object.entries(changes)){
   if(key in predicted&&predicted[key]!==value)return null
   predicted[key]=value
  }
  validateMotion(predicted)
  return predicted
 }catch{
  return null
 }
}

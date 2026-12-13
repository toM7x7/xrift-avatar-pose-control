import model from './motion-note-ja-v2.json' with {type:'json'}
import {validateMotion} from '../src/authoring/motion-intent.mjs'
import {socialFields} from '../src/authoring/social-intent.mjs'
import {dynamicFields} from '../src/authoring/dynamic-intent.mjs'

const normalize=text=>text.normalize('NFKC').replace(/[\s、。,.！!？?]/gu,'')
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Math.round(v)))
const sequence=/から|終わ|その後|あとで|後で|後に|たあと|次に|次は|それから|[→/]|または|それとも|もしくは|代わり|交互|順番|して[、,]?から|続けて/
export const hasSequence=text=>sequence.test(text)
const invalid=/無い|ない|やめ|やらず|しなく|なくて|不要|キャンセル|しな[いく]|しません|[らまけれせがかず]ず|ずに|振るな|上げるな|するな|禁止|しちゃだめ|嫌|パス|無し|なし|ダメ|違う|以外|止めて|中止|取消|しない|ジャンプ|飛[ぶんび]|跳[ぶんびね]|前転|後転|バク転|回転|拍手|走[るっり]|片足|逆立ち|転が|側転|宙返り|ターン|ブレイクダンス|バレエ|寝[るて]|ピース|片膝|蹴|パンチ|キック|スピン|スキップ|ムーンウォーク|回って|転ん|ステップ|足踏み|倒立|腕立て|挙手しない/
const axis=/ダンス|踊|おど[るっり]|左右|右[へに]左|右左|上下|縦[揺ノに]|横[揺ノに]|ゆらゆら|ユラユラ|スウェー|リズム|ビート|バウンド|ノリノリ|腰を振|体重移動|弾[むん]|グルーヴ|振り子/
export const unsupportedAction=text=>invalid.test(text)||/バク宙|バック転|バック宙|ばくてん|でんぐり|ハイタッチ/.test(text)
const hand=/([右左両])(?:の)?(?:手|腕)/
const bowFloor=/土下座|どげざ|ひれ伏|跪|ひざま[ずづ]|平伏|正座|(?:床|地面|膝|ひざ).*(?:頭|額|謝|つ[いく])|額を(?:床|地面)/
const active=/^(?:dance|vertical|lateral)$/
const gesture=/手を?[振ふ]|手振り|バイバ[ー~]?イ|ばいば[ー~]?い|万歳|バンザイ|ばんざい|歓迎|迎え|案内|紹介|お辞儀|おじぎ|一礼|会釈|指[さ差]/
const fast=/速く|早く|急いで|速め|ハイテンポ|高速|素早く|スピーディ|すばやく/
const slow=/ゆっくり|ゆったり|遅く|スロー|じっくり|遅め|のんびり/
const high=/大き[くめ]|激し|強く|全力|思いっきり|ダイナミック|派手に|豪快に/
const low=/控えめ|小さ[くめ]|ほんのり|かすかに|ちょっとだけ|少しだけ|小刻み|弱く/
const styles={
 wave:/波(?:のよう|の様|みたい|打|うつ|を打|を描)|ウ[ェエ]ーブ|うね[らりるっ]|しなやかに/,
 robot:/ロボット|カクカク|かくかく|機械的|機械(?:のよう|みたい)/,
 circle:/(?:円|丸|まる)を?(?:描|か[いきくこ])/
}
export const hasMotionStyle=text=>Object.values(styles).some(re=>re.test(text))

// The timing model predates these words. Remove the style qualifiers so
// that switching the trajectory does not also change the requested tempo.
function neutralStyle(text){
 return text.replace(/(?:波|ロボット|機械)(?:のように?|の様に?|みたいに?|っぽく)?|カクカク|かくかく|しなやかに|(?:ボディ)?ウ[ェエ]ーブ/g,'')
  .replace(/大きな/g,'大きく').replace(/小さな/g,'小さく')
}

function features(value){
 const chars=Array.from(normalize(value)),tags=new Set()
 for(let n=1;n<=3;n++)for(let i=0;i+n<=chars.length;i++)tags.add(chars.slice(i,i+n).join(''))
 return tags
}
function score(key,tags){
 const {weights,classes,bias}=model.heads[key]
 const scores=bias.slice()
 for(const tag of tags){
  if(!Object.hasOwn(weights,tag))continue
  const row=weights[tag]
  for(let i=0;i<row.length;i++)scores[i]+=row[i]/1000
 }
 if(!classes.length)return scores[0]
 const top=Math.max(...scores)
 return {label:classes[scores.indexOf(top)],confidence:1/scores.reduce((n,s)=>n+Math.exp(s-top),0)}
}

// Raw model predictions are also used separately for held-out evaluation.
export function predictMotionText(value){
 const tags=features(value),{label:motion,confidence}=score('motion',tags)
 const intent={motion}
 for(const key of socialFields[motion]??dynamicFields[motion]??[]){
  if(!Object.hasOwn(model.heads,key))continue
  const {label}=score(key,tags)
  if(label!=='-')intent[key]=label
 }
 return {intent,confidence,power:clamp(score('power',tags),1,100),bpm:clamp(score('tempo',tags),75,150)}
}

function readArm(fragment){
 const {label,confidence}=score('arm',features(fragment))
 if(label==='reject'||confidence<.52)return null
 return label
}

// Split only at body-part boundaries. Each hand is inferred separately, so
// "left forward, right up" can be combined with a beat never seen in training.
function parts(text,style){
 const result={},targets=[...text.matchAll(/([右左両])(?:の)?(?:手|腕)/g)]
 for(const {index:i,0:word,1:side} of targets){
  const phrase=text.slice(i+word.length).split(/[、。,.]|(?:右|左|両)の?(?:手|腕)|顔|視線|腰|上下|左右|体を|リズム|テンポ|踊|ダンス/)[0]
  const start=style?phrase.search(styles[style]):-1
  const arm=start<0?phrase:phrase.slice(0,start)
  const follows=start>=0&&!/上|下|横|前|伸ば|広げ|まま|固定/.test(arm)
  const pose=follows?'auto':readArm(arm)
  if(!pose)return null
  for(const key of side==='両'?['leftArm','rightArm']:[side==='右'?'rightArm':'leftArm']){
   if(key in result)return null
   result[key]=pose
  }
 }
 if(style==='circle'){
  // Only the named arm should trace the circle. Keep an explicit pose on
  // the other arm, or lower it if no pose was given.
  if(result.leftArm==='auto')result.rightArm??='down'
  else if(result.rightArm==='auto')result.leftArm??='down'
  else if(targets.length===2||targets[0]?.[1]==='両')return null
 }
 const gaze=[...text.matchAll(/(?:顔|目線|視線|頭)(?:だけ)?[はをが]?([右左]|正面|前)|([右左]|正面|前)(?:側|の方)?を?(?:向(?:く|い|き|け)|見たまま|見つつ|見て|見ながら|見てる|見る)/g)]
 if(gaze.length>1)return null
 if(gaze.length){
  const d=gaze[0][1]||gaze[0][2]
  result.turn=d==='右'?-1:d==='左'?1:0
 }else if(/顔|目線|視線|頭を/.test(text))return null
 return result
}
function composition(value,style){
 // Resolve an omitted limb only next to an arm direction, never in 左右.
 value=value.replace(/両方の(腕|手)/g,'両$1')
  .replace(/(?:手|腕)は(?=左|右)/g,'')
  .replace(/(^|[、。,]|まま|て)(左|右)(?=(?:は|を|だけ)(?:まっすぐ|真|前|横|上|下|高く|低く|天井|空|頭上|だらん))/g,'$1$2腕')
  .replace(/(両[腕手][はを]?)左右に(?=伸|広|開)/g,'$1横に')
  .replace(/縦にも?横にも?|横にも?縦にも?|縦横に/g,'上下左右に')
  .replace(/横に(?=[大ち小激強弱少控細揺ゆ振動])/g,'左右に')
  .replace(/縦に(?=[大ち小激強弱少控細揺ゆ振動])/g,'上下に')
 const text=normalize(value)
 const draft=parts(value,style)
 if(!draft)return null
 const bpm=[...text.matchAll(/(?:bpm|テンポ)(\d+)|(\d+)bpm/gi)]
 if(bpm.length>1)return null
 const speed=bpm.length?Number(bpm[0][1]||bpm[0][2]):null
 if(speed!==null&&(speed<75||speed>150))return null
 const plain=text.replace(/(?:bpm|テンポ)\d+|\d+bpm/gi,'')
 if(/\d/.test(plain))return null
 let clean=plain.replace(/(?:腕|手)を?左右に(?:広げ|開)/g,'').replace(/横に(?:伸|広|出|開)/g,'')
 if(style)clean=neutralStyle(clean)
 const rhythm=style||axis.test(clean)||/テンポ/.test(clean)||speed!==null
 if(!rhythm&&!Object.keys(draft).length)return null
 const motion={motion:'compose',...draft}
 if(style)motion.style=style
 if(!rhythm)return motion
 const {intent,power,bpm:rate,confidence}=predictMotionText(clean)
 const x=/左右|右[にへ]左|右左|横揺|横ノリ|横に揺|横にゆら|スウェー|体重移動/.test(clean)
 const y=/上下|縦揺|縦ノリ|縦に|バウンド/.test(clean)
 const dance=style?!x&&!y:/踊|ダンス|おど[っる]|縦横|ノリノリ/.test(clean)
 if(!x&&!y&&!dance&&!axis.test(clean)){
  if(!Object.keys(draft).length)return null
  return {...motion,bpm:speed??rate}
 }
 if(!x&&!y&&!dance&&(!active.test(intent.motion)||confidence<.51))return null
 const kind=dance||x&&y?'dance':x?'lateral':y?'vertical':intent.motion
 motion.bpm=speed??rate
 const segmented=value.split(/[、,。]|(?=左右|上下)/).filter(Boolean)
 const independent=x&&y&&!/上下左右|左右上下/.test(clean)
 const amplitude=word=>{
  if(!independent)return power
  const part=segmented.find(c=>c.includes(word))
  return part?predictMotionText(style?neutralStyle(part):part).power:power
 }
 if(kind!=='vertical')motion.sway=amplitude('左右')
 if(kind!=='lateral')motion.dip=amplitude('上下')
 if(/(?:横揺れ|左右)(?:の動き|の揺れ)?[はをが]?(?:ゼロ|無し)/.test(text))motion.sway=0
 if(/(?:縦揺れ|上下)(?:の動き|の揺れ)?[はをが]?(?:ゼロ|無し)/.test(text))motion.dip=0
 return motion
}

export function suggestFreeMotion(value){
 if(typeof value!=='string'||value.length>80)return null
 value=value.normalize('NFKC').replace(/\s+/g,'').replace(/^正座から/,'正座で')
  .replace(/(手|腕)(?:は|を)両方(?:とも)?/g,'両$1を')
  .replace(/(手|腕)を(ぐるぐる|グルグル)回(?:して|す|し)/g,'$1で円を描く')
  .replace(/([てで])くれない(?:かな)?[?！!。]*$/,'$1')
  .replace(/^立った(?:姿勢の)?まま[、,]?(?=.*(?:会釈|一礼|お辞儀))/,'')
 const text=normalize(value)
 if(/(?:顔|目線|視線|頭).{0,4}(?:左と右|右と左|左右両方|右か左|左か右)/.test(text))return null
 // A reason can precede an action. Keep the ordering guard for 〜してから.
 const instruction=value.replace(/^(?:[一-龠ぁ-んァ-ン]{0,12}(?:負けた|失敗した|勝った|嬉しい|うれしい|楽しい|やらかした)|せっかくだ)から[、,]?/,'')
 if(!instruction||sequence.test(instruction)||unsupportedAction(text)||/[左右]脚|^(?:合成|テンポ\d+$)/.test(text))return null
 if(/[-+−.]\d|\d[.,、]\d|[一二三四五六七八九十百]+(?:回|秒|度)|\d+(?:回|秒|度)/.test(value))return null
 if(fast.test(text)&&slow.test(text)||high.test(text)&&low.test(text)&&!(/左右|横に/.test(text)&&/上下|縦に/.test(text)))return null
 if(/深/.test(text)&&/浅|会釈/.test(text)||/広/.test(text)&&/狭/.test(text))return null
 if(/立[っつち]|直立|前進|移動したい|指|ハートを|最後に|そのあと|姿勢で待|二人|相手と|ときだけ|時だけ/.test(text))return null
 const floor=bowFloor.test(text)
 if(!floor&&/座|椅子|寝|すわ|しゃが|横たわ|回し|ハイキック|片脚|持ち上げて運/.test(text))return null
 if(/しゃが|スクワット|屈伸|歩[くきい]|忍び|中腰|立ち待機|立ち姿/.test(text))return null
 if(floor&&(/手を振|ダンス|左右|踊|バンザイ|腕を|片手/.test(text)))return null
 // Do not attach the verb 振る to a hand across an explicit change of subject.
 const upper=text.split(/腰[はをがの]|体[をはが]/)[0]
 if(/両手を?[振ふ]|(?:右|左)手.*(?:左|右)手.*[振ふ]/.test(upper)||/片手でバンザイ|手.*(?:拍手|叩|たた)/.test(text))return null
 const social=gesture.test(text)||/頭を下げ|礼を|ぺこ|喜[ぶん]|歓喜|こちらへ|お別れ|さよなら/.test(text)||/手.*[ふ振]/.test(upper)
 const requested=Object.keys(styles).filter(key=>styles[key].test(text))
 if(requested.length){
  if(requested.length>1||floor||social||/回[るりらす]|旋回|一周|踊るな|描くな|描かず|せず|じゃなく|つな[いぐ]/.test(text))return null
  if(requested[0]==='circle'&&/(?:首|腰|足|脚|つま先|体|身|頭)(?:だけ)?で[^、。]*?(?:円|丸|まる)/.test(value))return null
  if(requested[0]==='robot'&&!axis.test(text)&&!/動[きかくい]|カクカク|かくかく/.test(text))return null
 }
 if(!floor&&!social&&(requested.length||hand.test(text)||/顔|目線|視線|向いて|向き|bpm|テンポ\d|両方の[腕手]|[左右]は(?:前|横|上|下)/i.test(text)||axis.test(text))){
  const intent=composition(value,requested[0])
  if(intent){validateMotion(intent);return intent}
  return null
 }
 if(!floor&&!social||/\d/.test(text))return null
 if(!floor&&/踊|ダンス|上下|土下座/.test(text))return null
 if(/(手を[ふ振]|バイバイ)/.test(text)&&/礼|おじぎ|辞儀|歓迎|バンザイ/.test(text))return null
 const {intent,confidence}=predictMotionText(text)
 if(confidence<.54||intent.motion==='reject'||floor!==(intent.motion==='dogeza')||active.test(intent.motion))return null
 const fields=socialFields[intent.motion]??dynamicFields[intent.motion]
 if(intent.motion==='bow'&&/会釈|ぺこり/.test(text))intent.depth='high'
 if((fast.test(text)||slow.test(text))&&!fields.includes('pace'))return null
 if(/[左右]手/.test(text)&&!fields.includes('side'))return null
 if(fields.includes('side')){
  if(/右手|右腕/.test(text))intent.side='right'
  if(/左手|左腕/.test(text))intent.side='left'
 }
 validateMotion(intent)
 return intent
}

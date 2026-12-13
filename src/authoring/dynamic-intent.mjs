import labels from './learned-labels.json' with {type:'json'}
export const exerciseNames={
 stretch:'伸び体操',swing:'腕振り体操',sidebend:'側屈',fold:'前屈体操',hoist:'大玉を掲げる',
 push:'両手の押し出し',alternate:'交互の腕出し',ride:'雲乗り'
}
export const learnedNames={
 ...Object.fromEntries(Object.entries(labels).map(([id,s])=>[id,s.name])),
 R01:'やっほー',R06:'またね',R11:'一度うなずく',R12:'二度うなずく',
 R51:'フリーズ',R52:'二度見',A22:'縦ノリ',A71:'ステップダンス'
}
export const learnedPeak={...Object.fromEntries(Object.entries(labels).map(([id,s])=>[id,s.peak])),R01:.3125,R06:.81,R11:.36,R12:.65,R51:.35,R52:.64,A22:.375,A71:.5625}
export const dynamicNames={...learnedNames,dance:'ダンス',vertical:'上下に揺れる',lateral:'左右に揺れる',dogeza:'土下座',...exerciseNames}
const moving=['intensity','pace','arms']
export const dynamicFields={
 ...Object.fromEntries(Object.keys(learnedNames).map(k=>[k,['pace']])),
 dance:moving,vertical:moving,lateral:moving,dogeza:['depth','pace','headroom'],
 ...Object.fromEntries(Object.keys(exerciseNames).map(k=>[k,['intensity','pace']])),
 alternate:['intensity','pace','side']
}

// Amplitude and pace are separate controls, including in follow-up instructions.
export const dynamicCues=[
 ['side',/右手から/g,'right'],['side',/左手から/g,'left'],
 ['headroom',/頭に余裕を(?:も|持)って|頭の余裕を増やして|頭が大きい(?:ので|から)|大きい頭で/g,'extra'],
 ['arms',/(?:両?腕|両手)を?(?:(?:横|左右)に)?(?:広げて|広げる|開いて|開く)/g,'open'],
 ['pace',/ゆっくりと?|ゆったりと?|遅(?:く|めに?)/g,'slow'],
 ['pace',/素早く|すばやく|[速早](?:く|めに?)/g,'fast'],
 ['intensity',/(?:振り幅[をは]?)?(?:激し[いく]|大き(?:い|く|めに?)|強(?:く|めに?))/g,'strong'],
 ['intensity',/(?:振り幅[をは]?)?(?:控えめに?|小さ(?:い|く|めに?)|弱(?:く|めに?)|軽く)/g,'soft'],
 ['depth',/深(?:い|く|めに?)/g,'low'],['depth',/浅(?:い|く|めに?)/g,'high']
]

export function checkDynamicIntent(intent){
 const fields=dynamicFields[intent.motion]
 for(const [key,value] of Object.entries(intent)){
  if(key==='motion')continue
  if(!fields.includes(key)||!dynamicCues.some(([k,,v])=>key===k&&value===v)){
   throw Error('この動きには対応していない設定です　'+key)
  }
 }
}

// Keep a complete exercise request together. A stray "左右" in a rejected
// side bend should not be handed off to the generic side-to-side dance.
const poseCue=/連弾|れんだん|交互の腕出し|交互に前|かめは(?:は)?め|カメハ(?:ハ)?メ|押し出し|両手を前に(?:押し出|突き出)|雲|きんとうん|キントウン/
export const hasExercise=text=>poseCue.test(text)||/体操|ストレッチ|背伸び|伸び(?:る|て|の?運動|$)|(?:背筋|全身|体)を[^手腕]*伸ば|前屈|側屈|脇腹|わき腹|わきばら|体側|腕振り|腕.*[振ふ].*(?:膝|ひざ)|(?:膝|ひざ).*腕.*[振ふ]|(?:体|腰).*(?:前|横|左右).*(?:倒[すしさ]|曲げ)|玉|球|ボール/.test(text)

const exercisePhrases={
 push:/^(?:両手の押し出し|両手を前に(?:押し出す|突き出す|押し出して|突き出して)|(?:かめはは?め(?:は|波)?|カメハハ?メ(?:ハ|波)?)(?:のポーズ)?)$/,
 alternate:/^(?:交互の腕出し|(?:両手|左右の(?:手|腕))を交互に前に出(?:す|して)|(?:連弾|れんだん)(?:のポーズ)?)$/,
 ride:/^(?:雲乗り|雲に乗(?:る|って|った)(?:ポーズ|姿勢)?|(?:筋斗雲|金斗雲|きんとうん|キントウン)(?:に乗る|に乗って|に乗った|の)?(?:ポーズ|姿勢)?)$/,
 stretch:/^(?:(?:両手|両腕)を(?:頭の)?上に(?:上げて|伸ばして))?(?:(?:背)?伸び(?:の?(?:体操|運動))?|(?:背筋|全身|体|身体)を(?:上に)?伸ばす(?:体操|運動)?|(?:背筋|全身|体|身体)を(?:上に)?伸ばして|(?:両腕|両手)を(?:頭の)?上に伸ばす(?:体操|運動))$/,
 swing:/^(?:腕振り(?:の?(?:体操|運動))?|両?腕を[振ふ]る(?:体操|運動)|両?腕を[振ふ]りながら(?:膝|ひざ)[をの]?曲げ伸ばし(?:する|して)?|(?:膝|ひざ)[をの]?曲げ伸ばし(?:を)?しながら両?腕を[振ふ](?:る|って))$/,
 sidebend:/^(?:側屈(?:の?(?:体操|運動))?|(?:左右に)?(?:脇腹|わき腹|わきばら|体側)を?(?:左右に)?(?:伸ばす|伸ばして|ストレッチ)(?:体操|運動)?|(?:体|身体|上体)を(?:左右|横)に(?:倒す|倒して|曲げる|曲げて)(?:体操|運動)?)$/,
 fold:/^(?:前屈(?:の?(?:体操|運動))?|(?:体|身体|上体|腰)を前(?:に|へ)(?:倒す|倒して|曲げる|曲げて)(?:体操|運動)?)$/,
 hoist:/^(?:両手で)?(?:大玉|大きな(?:球|玉|ボール)|ボール|玉|球)を(?:両手で)?(?:頭の上(?:まで|に|へ)|頭上(?:まで|に|へ)|高く|上に)?(?:持ち[上あ]げ|掲げ|かかげ|[上あ]げ)(?:る|て)$/
}

// Recognize only complete requests. Leave unfamiliar wording to the language
// model, which must offer a candidate for confirmation before generation.
export function parseDynamicMotion(text){
 if(text==='うん')return {motion:'R11'}
 const named=text.match(/^(ゆっくり|速く)?(.+)$/)
 if(named){
  const motion=Object.keys(learnedNames).find(id=>learnedNames[id].normalize('NFKC')===named[2])
  if(motion)return {motion,...(named[1]&&{pace:named[1]==='速く'?'fast':'slow'})}
 }
 const exercise=hasExercise(text)
 if(!exercise&&!/踊|ダンス|上下|左右|[縦横]揺れ|土下座/.test(text))return null
 let phrase=text.replace(/^その場で/,'').replace(/[!?]+$/,'')
  .replace(/(?:ください|下さい|ほしい|欲しい|もらえる|お願い(?:します)?|したい)$/,'')
 if(exercise)phrase=phrase.replace(/大きい(?=玉|球|ボール)/g,'大きな')
 const intent={}
 for(const [key,re,value] of dynamicCues){
  phrase=phrase.replace(re,match=>{
   if(key in intent)throw Error('指定が重複しています　'+match)
   intent[key]=value
   return ''
  })
 }
 if(exercise){
  const action=phrase.replace(/^(?:ラジオ体操(?:のように|みたいに|の)|準備体操の)/,'')
  const noun=action.replace(/を?(?:して|する)$/,'')
  const match=Object.entries(exercisePhrases).find(([,re])=>re.test(action)||re.test(noun))
  if(!match)return null
  intent.motion=match[0]
  if(intent.motion==='ride'&&intent.arms==='open')delete intent.arms
  if(intent.depth&&['fold','sidebend'].includes(intent.motion)){
   if(intent.intensity)throw Error('振り幅の指定は1つにしてください')
   intent.intensity=intent.depth==='low'?'strong':'soft'
   delete intent.depth
  }
 }
 else if(/^土下座(?:を?して|を?する)?$/.test(phrase))intent.motion='dogeza'
 else if(/^(?:上下左右[にへ]?)?(?:踊る|踊って|踊りたい|ダンス(?:を?して|を?する)?)$/.test(phrase))intent.motion='dance'
 else if(/^[縦横]揺れ(?:して|する)?$/.test(phrase))intent.motion=phrase[0]==='縦'?'vertical':'lateral'
 else{
  const match=/^(?:(?:体|身体)を)?(上下左右|上下|左右)[にへ]?(?:揺れる|揺れて|動く|動いて|(?:体を)?(?:揺らす|揺らして|動かす|動かして))?$/.exec(phrase)
  if(!match)return null
  intent.motion=match[1]==='上下左右'?'dance':match[1]==='上下'?'vertical':'lateral'
 }
 checkDynamicIntent(intent)
 return intent
}

export const dynamicNames={dance:'ダンス',vertical:'上下に揺れる',lateral:'左右に揺れる',dogeza:'土下座'}
const moving=['intensity','pace','arms']
export const dynamicFields={dance:moving,vertical:moving,lateral:moving,dogeza:['depth','pace','headroom']}

// Amplitude and pace are separate controls, including in follow-up instructions.
export const dynamicCues=[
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

// Recognize only complete requests. Leave unfamiliar wording to the language
// model, which must offer a candidate for confirmation before generation.
export function parseDynamicMotion(text){
 if(!/踊|ダンス|上下|左右|[縦横]揺れ|土下座/.test(text))return null
 let phrase=text.replace(/^その場で/,'').replace(/[!?]+$/,'')
  .replace(/(?:ください|下さい|ほしい|欲しい|もらえる|お願い(?:します)?|したい)$/,'')
 const intent={}
 for(const [key,re,value] of dynamicCues){
  phrase=phrase.replace(re,match=>{
   if(key in intent)throw Error('指定が重複しています　'+match)
   intent[key]=value
   return ''
  })
 }
 if(/^土下座(?:を?して|を?する)?$/.test(phrase))intent.motion='dogeza'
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

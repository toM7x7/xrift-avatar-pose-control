// These gestures have no training labels in the four-class language model.
// An unsupported variation must not be reinterpreted as a different motion.
export const socialNames={
 wave:'手を振る',bow:'お辞儀',present:'片手で案内',welcome:'両腕を広げて迎える',cheer:'バンザイ'
}
export const socialFields={
 wave:['side','pace'],bow:['depth','pace'],present:['side','height'],welcome:['width'],cheer:['width']
}
export function checkSocialIntent(intent){
 const fields=socialFields[intent.motion]
 for(const [key,value] of Object.entries(intent)){
  if(key==='motion')continue
  if(!fields.includes(key)||!socialCues.some(([k,,v])=>key===k&&value===v))throw Error('この動きには対応していない設定が含まれます。')
 }
}

export function hasSocialCue(text){
 return /(?:手|てを).*(?:振[っるり]|ふ[っるり])|手振り|バイバイ|ばいばい|お辞儀|おじぎ|一礼|会釈|ぺこり|案内|紹介|歓迎|迎え|バンザイ|ばんざい|万歳/.test(text.normalize('NFKC').replace(/\s+/gu,''))
}

// Delete only recognized modifiers, then require a single complete gesture.
// This accepts both 「ゆっくり左手を振って」 and 「左手をゆっくり振って」.
export const socialCues=[
 ['side',/左手[でをは]?/g,'left'],['side',/右手[でをは]?/g,'right'],
 ['pace',/ゆっくりと?|ゆったりと?|遅く|遅めに?/g,'slow'],['pace',/素早く|すばやく|[速早](?:く|めに?)/g,'fast'],
 ['depth',/深(?:く|めに?|い)/g,'low'],['depth',/浅(?:く|めに?|い)|軽く/g,'high'],
 ['height',/(?:手の高さ[をは]?)?高(?:く|めに?)(?:して|上げて)?/g,'high'],
 ['height',/(?:手の高さ[をは]?)?低(?:く|めに?)(?:して|下げて)?/g,'low'],
 ['width',/(?:腕の幅[をは]?)?(?:広く|広めに?|大きく|大きめに?)/g,'wide'],
 ['width',/(?:腕の幅[をは]?)?(?:狭く|狭めに?|小さく|小さめに?)/g,'narrow']
]
export function parseSocialMotion(text){
 if(!hasSocialCue(text))return null
 let phrase=text.replace(/[!?]+$/,'').replace(/^(?:立ったまま|その場で)/,'')
  .replace(/(?:ください|下さい|ほしい|欲しい|くれる|くれますか|もらえる|(?:を|で)?お願い(?:します)?|したい)(?:ね|よ)?$|ね$/,'')
  .replace(/(振|ふ)りたい$/,'$1る')
 const intent={}
 for(const [key,re,value] of socialCues){
  phrase=phrase.replace(re,match=>{
   if(key in intent)throw Error('指定が重複しています　'+match)
   intent[key]=value
   return ''
  })
 }
 if(/^(?:(?:片?手を?|てを)(?:振|ふ)(?:って|る)|手振り|(?:バイバイ|ばいばい)(?:して|する)?)$/.test(phrase)||
  intent.side&&/^(?:振|ふ)(?:って|る)$/.test(phrase))intent.motion='wave'
 else if(/^(?:お辞儀|おじぎ|一礼|会釈|ぺこり)(?:を?して|を?する|を)?$/.test(phrase)){
  intent.motion='bow'
  if(/^(?:会釈|ぺこり)/.test(phrase)){
   if(intent.depth==='low')throw Error('会釈は浅いお辞儀です。深さを確認してください。')
   intent.depth='high'
  }
 }else if(/^(?:片手で|手のひらで)?(?:ご?案内|紹介)(?:を?して|を?する)?$/.test(phrase))intent.motion='present'
 else if(/^(?:両?(?:腕|手)(?:で|を?(?:横に)?(?:広げて|開いて)))?(?:お?迎え(?:る|て|して|する)?|歓迎(?:して|する)?)$/.test(phrase))intent.motion='welcome'
 else if(/^(?:両(?:手|腕)を?(?:上げて|挙げて))?(?:バンザイ|ばんざい|万歳)(?:して|する)?$/.test(phrase))intent.motion='cheer'
 else throw Error('動きを1つに絞り、手の左右や速さなどを指定してください。')
 checkSocialIntent(intent)
 return intent
}

// Shared before statistical inference and before spending a server request.
// Match prohibitions on movement, not negative events ("知らない人", "誰もいない").
export const negativeMessage='動かしたい部分だけを「右手を上げる」のように書いてください。'
export function blocksMotion(text){
 const s=text.normalize('NFKC').replace(/\s+/g,'')
 return /(?:上げ|あげ|下げ|さげ|振ら|踊ら|跳ば|跳ね|飛ば|曲げ|広げ|回さ|伸ばさ|しゃがま|揺らさ|喜ば|向か|開か)(?:ず|ない|なく)|動か(?:ず|なく|ない(?=で|よう|こと|$|[、,。!?]))|(?:踊る|振る|動く|跳ぶ|上げる|する)な(?:よ|って)?(?:$|[、,。!?])|(?:ダンス|ジャンプ|土下座|屈伸|地団駄|お辞儀|万歳|手振り)(?:は|を)?(?:しない|せず|禁止|なし|不要|しなく)/.test(s)
}

export function armsDownDance(text){
 const s=text.normalize('NFKC').replace(/\s+/g,'').replace(/[。!]+$/,'')
 if(/^(?:両)?(?:腕|手)を(?:上げ|あげ)(?:ずに?|ないで)[、,]?(?:踊る|踊って|ダンス(?:する|して)?)(?:ください)?$/.test(s)){
  return {motion:'compose',leftArm:'down',rightArm:'down',bpm:105,sway:62,dip:62}
 }
}

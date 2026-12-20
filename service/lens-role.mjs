// Identify the actor before parsing shots. "The photographer waves",
// "wave to the photographer" and "photograph a wave" have different
// owners. Only extract a shorter explicit action, never a guessed pose.
const posed=/(?:振|会釈|一礼|あいさつ|挨拶|お辞儀|礼を|[飛跳]ぶ|ジャンプ|手を上げ|ピース|ポーズ|笑|叫|踊|ダンス|しゃが|ばんざい|バンザイ|拍手|まわ|回転|ウインク|おじぎ|手を叩|おど|親指|両手|片手|喜|照れ|驚|隠|顔を|うなず|頷|小躍り|ハート|倒れ|土下座|転|崩|逃げ|かが|伏せ|ガッツ|飛び|かくれ|しゃがみ|ドヤ|仰け反|のけぞ)/
const operator=/(?:フォトグラファー(?:の方)?|カメラ(?:マン|係|担当)(?:の方)?|写真係(?:の方)?|撮影係(?:の方)?|[撮写]影(?:係|者|班|担当)|写真家|カメラ(?:を|が)?(?:構|かま)え(?:る|た|て(?:い)?る)(?:人|方|友達|相手|仲間)|(?:シャッターを[切押][るった]|撮影中の|撮影する|撮影し(?:た|て(?:い)?る)|撮っ(?:てくれ[たる]|て(?:い)?る|た)|撮る)(?:人|方|仲間|親友|先生|友[達人]|相手|係|あの子|彼女?))(?:に(?:向かって|向けて|対して)?|へ|が|は|も)(.+)$/
const poseFor=/(?:撮られ(?:る|た|て(?:い)?る)|撮影され(?:る|た|ている)|撮って(?:もらう|もらった|くれ[るた])|写る|カメラを向けられ(?:た|て|る))(?:ので|から|のに|ときに?|瞬間に?|時に?|ために?|んで|なら|たら|[、,。])\s*[、,。]?(?:私|自分|こっち|僕|俺|わたし)?[はがも]?(.+)$/
// An explicitly named photographer in a subordinate clause is often
// background direction. Keep an explicit action after the change of actor.
const people='(?:[友親]人|友だち|ともだち|友達|あの子|仲間|先生|相手|親友|向こう|あっち|先輩|後輩|そっち|[兄姉弟妹父母]|家族|お[兄姉父母]さん|彼[女氏]?|同行者|スタッフ|相方|連れ|誰か|みんな|他人|カメラマン|撮影係|写真家|写真部の人|知り合い|ほかの人|他の人|あの人|別の人)'
const photo='(?:[撮写]影(?:す[るれ]|し(?:た|てい[るた]))?|撮(?:る|った|って(?:くれ|い)?[るた])|シャッターを?[押切](?:った|る)|カメラを?(?:(?:構|かま)え(?:る|てい?る|た)|持ち上げた|向けた))'
const switchToMe=new RegExp('(?:'+people+'[はがも].{0,22}'+photo+'|'+photo+'の?[はがも]'+people+')(?:ら|時|とき|瞬間|間|そば|横|前|となり|隣|[、。,.]|から|ので|のに|うち|で)(?:に|は|で|も)?[、。,. ]*(?:(?:私|わたし|自分|こっち|こちら|俺|僕|ぼく)(?:の方)?[はがも])?(.+)$')
const third=/(?:友達|友人|仲間|相手|あの子|親友|先生|彼女?|他の人)(?:が|は)(?:私[をの]|こっちを|仲間を|写真を)?(?:撮[るっ影]|シャッター|カメラを|連写|激写)/
export function lensRole(text){
 if(!/写真|[撮写]|カメラ|シャッター|フォト|チーズ/.test(text))return
 // A low camera angle is still a shot when the person crouching
 // has the camera and an explicitly named subject.
 if(/(?:を|に)(?:撮る|写す|撮影する|狙う)(?:カメラマン|写真家|フォトグラファー|人)(?:が|は).{0,5}(?:かが|屈[むん]|しゃが|低く|仰[ぐい]|見上)/.test(text))return
 const passive=text.match(poseFor)
 const observed=text.match(/(?:カメラマン|写真家|撮影[者係]|撮る(?:人|係))(?:の前|の横|のとなり|の隣)で(.+)$/)??
  text.match(/(?:シャッター|撮影|写真).{0,18}(?:人|友達|友人|仲間|先生|あの子|彼女|親友)[、。,.](?:[僕私俺]|自分|こっち)[はがも](.+)$/)
 const model=text.match(/(?:撮る側|カメラマン|撮[影る]係|写真家|撮影担当|撮って(?:い)?る人).{0,15}(?:モデル|被写体|写る(?:人|側|方)|映る(?:人|側|方))(?:が|は)(?:私|僕|ぼく|俺|こっち|自分)[、,.。 ]*(.+)$/)??
  text.match(/(?:チーズ|撮るよ|撮りま[すー]|撮るぞ|笑って|目線くださ[いー]).{0,5}(?:言われ|頼まれ|声を[掛か]けられ)(?:たので|たら|て|たから)[、。,. ]*(.+)$/)
 const assistant=text.match(/(?:カメラ|撮影|写真)(?:係|スタッフ|マン|の人|担当)(?:が|は)(?:構えた|構える|構えてい?る|撮った|押した|撮る|合図した)(?:ら|から|ので|ため|とき|時|瞬間|間|なら)[、,.。 ]*(.+)$/)
 const owner=model??assistant??passive??observed??text.match(switchToMe)??text.match(operator)
 if(owner){
  const part=owner[1].replace(/^[、。,. ]+/,'')
  if(posed.test(part)&&!/(?:写し|撮[ろるりっ影]|シャッター|連写|カメラ|レンズ|ファインダ)/.test(part))return {own:part}
 }
 // A sentence ending with somebody else taking a photo has no action
 // for the user. A later reaction or a shot of them can still follow.
 if(third.test(text)&&/(?:撮る|撮った|撮影し(?:た|ている)|撮っていた|カメラを構えた|連写した)[!。]*$/.test(text)&&
  !/(?:撮って|撮影して|[私僕俺]が|自分が|自分も).{0,18}(?:撮[るっ影]|かまえ|連写|カメラを構)/.test(text))return {other:true}
}

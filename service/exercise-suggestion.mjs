import model from './motion-item-ja-v1.json' with {type:'json'}
import {classifyPhrase} from './character-model.mjs'
import {hasSequence,unsupportedAction} from './motion-language.mjs'
import {hasExercise} from '../src/authoring/dynamic-intent.mjs'

// A single explicit physical cue must back the model's prediction. Ambiguous
// multi-action requests and goals like touching the floor are left for feedback.
const pushName=/かめは(?:め|はめ)|カメハ(?:メ|ハメ)|両手の押し出し/
const alternating=/交互|かわりばんこ|代わる代わる|片手ずつ|順番に|右左|左右左右|右と左|左と右/
const handOrder=/(右左右左|左右左右|[左右]手から)/
const singleArm=/[右左]の?(?:手|腕)/
const cues={
 stretch:/背伸び|伸び(?:の|を|する|して|て)|(?:腕|手|背筋|全身|体).*(?:上|高く|天井|縦|空).*(?:伸ば|のば)|(?:天井|空|上).*(?:腕|手).*(?:伸ば|のば)|(?:上|縦)に?伸びる/,
 swing:/腕振り|(?:腕|手).*[振ふ].*(?:膝|ひざ|屈伸|体操)|(?:膝|ひざ|屈伸|体操).*(?:腕|手).*[振ふ]/,
 sidebend:/側屈|脇腹|わき腹|わきばら|体側|(?:脇|わき)の下.*伸|(?:体|腰)の横を伸|(?:左右|横).*(?:曲げ|倒|傾)/,
 fold:/前屈|前.*(?:倒|曲げ|屈|かが|折る)|前かがみ|(?:上半身|上体|身体|体)を前に傾け/,
 hoist:/(?:球|玉|ボール).*(?:掲げ|かかげ|(?:持ち|抱え)[上あ]げ|頭上|高く上げ|上に上げ)/,
 ride:/筋斗雲|金斗雲|きんとうん|キントウン|雲.*(?:乗|のっ|のる|バランス|踏ん張|立つ|立って|立ち)/
}
function candidates(value){
 const found=Object.keys(cues).filter(key=>cues[key].test(value))
 const forward=/(?:前|正面).*(?:出[すし]|押|伸ば|のば)|突き出|押し出/.test(value)
 const alternate=/連弾|れんだん|交互の腕出し/.test(value)||
  (forward&&alternating.test(value)&&/手|腕|左右/.test(value))
 if(alternate)found.push('alternate')
 // "交互に押し出して" is an alternating gesture. A request with an
 // independent name for each action still counts as two actions.
 if(pushName.test(value)||(!alternate&&forward&&/(?:両手|両腕|手のひら)/.test(value)&&
    /押し出|突き出|腰|ためて|溜めて|そろえ|揃え|合わせ/.test(value)))found.push('push')
 return found
}
function unsupported(value,motion){
 // A starting pose isn't a sequence. Alternation is part of the movement
 // itself, but any additional action or explicit ordering is unsupported.
 let action=value.replace(/(?:下|腰|肩|足元|立った姿勢|立位|腰の(?:横|脇|辺り|あたり|位置))から/g,'')
 // Drawing the hands back is the first phase of a two-handed push.
 if(motion==='stretch')action=action.replace(/寝起き|寝覚め/g,'')
 if(motion==='push')action=action.replace(/(?:ためて|溜めて|引いて|引き寄せて|構えて|そろえて|合わせて)から(?=.*(?:前|正面).*(?:出|押|伸))/,'')
 if(motion==='alternate'){
  // A repeated hand order describes this one loop. Keep "続けて" guarded
  // if it connects separate actions rather than the order and its verb.
  action=action.replace(/(?:右左右左|左右左右)(?:って|と)?続けて(?=(?:押|出|突き出))/,'')
   .replace(handOrder,'')
  action=action.replace(/胸の前から|交互|順番に|片手ずつ|右手と左手|左手と右手|右腕と左腕|左腕と右腕|(?:左右|右と左|左と右)の?(?:手|腕)/g,'')
  if(/同時|一緒に|鍵盤|ピアノ|演奏|楽器|弾[いく]|曲|楽譜|上に|横に/.test(value))return true
 }
 if(motion==='ride'){
  action=action.replace(/(?:ふらつか|転ば|落ち|よろけ)ないように/g,'')
  action=action.replace(/(?:両?腕|両手)を?(?:横に|左右に)?(?:広げ|ひろげ|開い)/g,'')
  // A pose likened to flying doesn't require a moving cloud. An actual
  // request for flight, movement or speed remains unsupported.
  action=action.replace(/飛んで(?:い)?る(?:時|とき)(?=.*(?:バランス|ポーズ|姿勢))/,'')
  if(/飛|速度|時速|速さ|雲を|上昇|降下|移動して|進[むん]|加速|走|乗り物/.test(action))return true
 }
 if(hasSequence(action)||unsupportedAction(action)||singleArm.test(action))return true
 if(/せず|ません|いらな|だめ|を止め|[0-9]|[一二三四五六七八九十]回|投げ|転が|踊|ダンス|回[すし]|拍手|座|寝|片手|片腕|片方|足の先|つま先|床|届[くけ]|触[るれ]|広げ|揺れ|お辞儀|礼を|指を|足を上げ|蹴|ストップ/.test(action))return true
 return /[とは]何|どこ|動画|写真を撮|やり方|コツ|エフェクト|表示|光らせ|ビーム|音を/.test(value)
}
export function exerciseSuggestion(text,learner){
 const value=text.normalize('NFKC').replace(/[\s、。,.！!？?]/gu,'')
 const found=candidates(value)
 // Arm directions accompanied by sway, dip or gaze belong to the composer.
 if(found.length===1&&found[0]==='push'&&!pushName.test(value)&&/上下|横揺れ|左右に|リズム|テンポ|視線|顔を/.test(value))return
 if(!hasExercise(value)&&!found.includes('alternate')&&/(?:[左右]の?|片)(?:腕|手)/.test(value))return
 if(!found.length&&!hasExercise(value))return
 const decline={error:'動きを1つずつ指定し、振り幅と速さを調整してください。'}
 if(found.length!==1||text.length>80||learner?.lookup(text)==='reject'||unsupported(value,found[0]))return decline
 const normalized=found[0]==='alternate'?value.replace(/(?:右左右左|左右左右)(?:って|と)?(?:続けて)?/,'左右交互に').replace(handOrder,'交互に'):value
 const motion=classifyPhrase(model,normalized)
 if(motion!==found[0])return decline
 const fast=/速[くめ]|早[くめ]|素早|高速|すばや/.test(value)
 const slow=/ゆっくり|ゆったり|のんびり|遅[くめ]|スロー|じっくり/.test(value)
 const strong=/深[いくめ]|大き[くめ]|激し|思いっ?きり|力強く|全力/.test(value)
 const soft=/浅[いくめ]|軽[くめ]|小さ[くめ]|弱く|控えめ/.test(value)
 if(fast&&slow||strong&&soft)return decline
 const intent={motion}
 const first=motion==='alternate'&&value.match(handOrder)
 if(first)intent.side=first[0][0]==='右'?'right':'left'
 if(fast||slow)intent.pace=fast?'fast':'slow'
 if(strong||soft)intent.intensity=strong?'strong':'soft'
 return {intent,source:'suggestion'}
}

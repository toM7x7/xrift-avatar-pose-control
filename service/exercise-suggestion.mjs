import model from './motion-item-ja-v1.json' with {type:'json'}
import {classifyPhrase} from './character-model.mjs'
import {hasSequence,unsupportedAction} from './motion-language.mjs'
import {hasExercise} from '../src/authoring/dynamic-intent.mjs'

// A single explicit physical cue must back the model's prediction. Ambiguous
// multi-action requests and goals like touching the floor are left for feedback.
const cues={
 stretch:/背伸び|伸び(?:の|を|する|して|る|て)|(?:両腕|両手|腕|手|背筋|全身|身体|体).*(?:上|高く|天井|縦|空へ).*(?:伸ば|のば)|(?:天井|空|上).*(?:両腕|両手|腕|手).*(?:伸ば|のば)/,
 swing:/腕振り|(?:腕|両手).*[振ふ].*(?:膝|ひざ|屈伸|体操)|(?:膝|ひざ|屈伸|体操).*(?:腕|両手).*[振ふ]/,
 sidebend:/側屈|脇腹|わき腹|わきばら|体側|(?:左右|横).*(?:曲げ|倒|傾)/,
 fold:/前屈|前(?:に|へ)?.*(?:倒|曲げ|屈|かが)|前かがみ/,
 hoist:/(?:大玉|球|玉|ボール).*(?:掲げ|かかげ|持ち[上あ]げ|頭上|高く上げ)/
}
export function exerciseSuggestion(text,learner){
 const value=text.normalize('NFKC').replace(/[\s、。,.！!？?]/gu,'')
 // Independent arm directions belong to the composer unless an exercise
 // or prop was requested, in which case the two-handed guard still applies.
 if(!hasExercise(value)&&/(?:[左右]の?|片)(?:腕|手)/.test(value))return
 const found=Object.keys(cues).filter(key=>cues[key].test(value))
 if(!found.length&&!hasExercise(value))return
 const decline={error:'体操は1つずつ指定し、振り幅と速さを調整してください。'}
 // Starting positions ("下から", "立った姿勢から") aren't a list of actions.
 if(found.length!==1||text.length>80||learner?.lookup(text)==='reject'||unsupportedAction(value)||
   hasSequence(value.replace(/(?:下|腰|肩|足元|立った姿勢|立位)から/g,''))||
   /せず|ません|いらな|だめ|を止め|[0-9]|[一二三四五六七八九十]回|投げ|転が|踊|ダンス|回[すし]|拍手|座|寝|片手|[左右]の?(?:腕|手)|片腕|片方|足の先|つま先|床|届[くけ]|触[るれ]|広げ|揺れ|お辞儀|礼を|指を|足を上げ|蹴|ストップ|[とは]何|どこ|動画|写真を撮/.test(value))return decline
 const motion=classifyPhrase(model,value)
 if(motion!==found[0])return decline
 const fast=/速[くめ]|早[くめ]|素早|高速|すばや/.test(value)
 const slow=/ゆっくり|ゆったり|のんびり|遅[くめ]|スロー/.test(value)
 const strong=/深[いくめ]|大き[くめ]|激し|思い[っき]|力強く|全力/.test(value)
 const soft=/浅[いくめ]|軽く|小さ[くめ]|弱く|控えめ/.test(value)
 if(fast&&slow||strong&&soft)return decline
 const intent={motion}
 if(fast||slow)intent.pace=fast?'fast':'slow'
 if(strong||soft)intent.intensity=strong?'strong':'soft'
 return {intent,source:'suggestion'}
}

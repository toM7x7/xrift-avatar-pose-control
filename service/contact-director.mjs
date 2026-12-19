// Plan the interaction relative to the landing. The same word (e.g.
// "ゴチン") can describe the avatar, an approaching object, a miss, or
// somebody else's action. Only the first two warrant a head tap.
import model from './contact-model.json' with {type:'json'}
import {cueRanker} from './packed-scorer.mjs'
import {contactFeatures,turnOfEvents} from './contact-features.mjs'
import {playEnding,playMiss} from './air-endings.mjs'
import {separateFinish} from './story-finishes.mjs'
import {motionText,onlooker} from './air-context.mjs'
import {namedAerial,airOptions} from './air-directives.mjs'
import {planSignal} from './hover-director.mjs'
import {overheadMoves} from '../src/authoring/bump.mjs'
import {routineText} from '../src/authoring/routine.mjs'

export const rankContact=cueRanker(model,contactFeatures)
const airborne=/(?:空|宙)(?:を|で)(?:踏|蹴|けっ)|ぴょ[んー]|跳[びねぶん躍]|はね[るてた]|飛び[上跳あは]|浮[遊かくきい]|無重力|重力ゼロ|ジャンプ|ホバリング|滞空|漂[うっい]|宙(?!返)|空中|上昇/
const surprise=/[避除]け|よけ[たるて]|通過|[ぎギ][りリ][ぎギ][りリ]|危機一髪|すんで|すれすれ|棒|スレスレ|頭(?!脳)|[オお][デで][コこ]|ひたい|額|コメカミ|こめかみ|たんこぶ|てっぺん|[ガゴコポカ]ッ?[チツン]|[ごがこぽ]っ?[ちつん]|直撃|衝[突撃]|激突|ぶつ|天[板井窓]|梁|鴨居|かすめ|照明|[タた][ラら][イい]|くぐ|間一髪|回避|かわ[しす]/
const body=/頭(?:部|頂|と)|頭(?:突|を|が|に|で|へ|の(?:てっぺん|上))|[オお][デで][コこ]|ひたい|額|てっぺん|たんこぶ/
const negation=/ないで|しないで|やめ|止めて|禁止|カット|消して|取り消|なしで|をしない|翻訳|説明|教えて|とは[?？]?$|を調べ|[4-9四五六七八九十](?:段|回|周)/
const handNear=/([左右])の?手(?:だけ|で|を|が|は|に)*(?=(?:そっと|痛そうに)?(?:(?:頭|[おオ][でデ][こコ]|額|ひたい|痛い(?:所|ところ|部分)|たんこぶ|ぶつけた(?:所|ところ))(?:の上|の横)?(?:を|に|へ|まで))?(?:さす|なで|[押お]さえ|添え|当て|や[りるっ]|かば|あて|触れ|持って))/
const handReach=/(?:頭|額|おでこ)(?:を|に|へ)([左右])の?手|([左右])の?手を(?:頭|おでこ|額)(?:に|へ)$/
export function patHand(s){
 const side=handNear.exec(s)?.[1]??handReach.exec(s)?.slice(1).find(Boolean)
 return side==='左'?'left':side==='右'?'right':undefined
}
const landed=/足[をが](?:地面|床|地上|地)に[つ着]|着[地陸氷](?!前|せず|しない)|[降下]り[立てた]|足が[着つ]|地[上面]に戻|床(?:に|へ)(?:戻|足を?[着つ])|[飛跳]び終|[跳飛]んだあと/
// Sound effects are tokens. The end of an ordinary katakana word
// (ドラゴン, ハイタッチ) is not an impact or a cry of pain.
const audible=/(?<![ァ-ヶー])(?:[ゴガ]ッ?[チツ]?[ンッ]|[ゴガ]ッ?[チツ]|コッ?[ツチ][ンッ]?|ポコン|ゴーン|ドスン|イテテ?|イタ[ッタ]?)(?![ァ-ヶー])|ごっ?[ちつ][んっ]|ごん|がつん|こつん|ぽこん/
const impact=/ぶつ|頭突|強打|[打当][つたてちっ]|直撃|衝[撃突]|激突|叩[いく]|ノック|落ち[るてた]|降っ|ズキ|痛[いく]|やらか|一撃|キス|割[っる]/
const overhead=/(?:頭上|棚|梁|天井|障害物|吊|上の|頭の上|落ち[たて]|上から|真上|看板|屋根|電灯|照明|ライト|たらい|タライ|鴨居|戸口|ブロック)/
const escape=/危機一髪|一歩手前|衝突寸前|ぶつか[るり]直前|ぎりぎり|セーフ|当たら[ずな]|触れそう|[ゴガコ]ッ?[チツン].{0,10}(?:いきそう|いく前|しそう)|(?:打|当た|ぶつ|強打|ゴ|ガ|ごっ?).{0,7}(?:[りけちいれつ]そう|かけ|前に|ない|ずに|寸前|ところ|手前|かも|セーフ)|ギリギリ|スレスレ|すれすれ|すんで|間一髪|かすめ|避け|よけ|回避|かわ[すし]|くぐ|あわや|危うく/
// Resolve whether the dodge succeeded before applying the hit. A loud
// effect on an object, or helping a victim, does not imply self-contact.
const braced=/(?:飛び出|頭上|障害物|上から|天井|迫|近[づ付]|目の前|急に|不意|とっさ|咄嗟|慌て|とたん|ヒヤ).{0,16}(?:首を?[引す]|身を?[か縮]|かが[んむ]|頭を?[下さ])/
const hitEvidence=new RegExp(impact.source+'|'+audible.source)
export function timing(s,guess='strike'){
 const t=s.search(landed),hit=s.search(hitEvidence)
 if(t!==-1&&(hit===-1||t<hit||/のは|のが/.test(s.slice(hit,t))))return 'after'
 return guess
}
export function incidental(s){
 if(!surprise.test(s)||negation.test(s)||onlooker(s))return
 if(/(?:友達|友人|仲間|相手|先輩|彼女|自分以外の人|猫|犬|子ども|後輩|他の人)(?:が|の|は)|(?:人を|仲間を)(?:見|助)|見守|見てい|応援/.test(s))return
 if(/(?:[打う]った|ぶつけた|当たった|当てた|強打した).{0,10}(?:を|に)(?:慰め|駆け寄|かけよ|助け|声を|大丈夫|手を差し伸べ)|(?:ドア|扉|壁|窓|テーブル)(?:を|に)(?:ノック|拳|手を|手で|叩)|(?:相手|敵|人)の(?:頭|額|顔)(?:を|に|めがけ)/.test(s))return
 if(/(?:頭|後頭部)を[掻か撫な振ふ]|帽子(?:を|が)(?:押さ|と|取|落と|飛[びんぶ]|脱|深く)|頭が(?:グラ|ぐら|ふわ|フワ|クラクラ|真っ白|くらくら|回)|(?:靴|足|拳|ボール|手を).{0,6}(?:当て|ぶつけ)|頭を抱え/.test(s))return
 const ranked=rankContact(s)
 const top=ranked.find(r=>r.key!=='ground')
 const background=ranked.find(r=>r.key==='ground').score
 if(top.score<.19||background-(model.margin??0)*top.score>model.threshold)return
 // A nearby body part alone is insufficient to infer an accident.
 const reversal=turnOfEvents(s)
 const failedDodge=reversal==='strike'&&airborne.test(s)&&hitEvidence.test(s)
 const near=escape.test(s)||braced.test(s)
 const capable=!failedDodge&&(top.key==='miss'||reversal==='miss'||near&&ranked.find(r=>r.key==='miss').score>.23)
 if(capable){
  if(!near&&reversal!=='miss'&&!/すくめ|かが|縮め|引[いっ]|ヒヤ|かす[っる]/.test(s))return
 }else{
  if(!impact.test(s)&&!audible.test(s))return
  if(!body.test(s)&&!overhead.test(s)&&!audible.test(s))return
  if(escape.test(s)&&!failedDodge&&!/(?:[直強]撃|結局|やっぱり|回避失敗|避けきれず|たが|たけど)/.test(s))return
 }
 return {when:capable?'miss':failedDodge?'strike':top.key,hand:patHand(s)}
}

function launch(s,setupOnly){
 // Keep the waving hand or the raised knee independent of the hand
 // reaching for the forehead. Likewise, a low bar is not a low jump.
 const clean=s
  .replace(/空中(?:で|から)(?:もう[一1]度|再度|再び|さらに)(?:飛[びんぶ]|跳[びんぶね]|ジャンプ)/,'二段ジャンプ')
  .replace(/[二2](?:回|度)目の(?=(?:空中|二段|2段|ダブル)ジャンプ)/,'')
  .replace(/(?:空|宙)(?:で|を)(?:もう一度)?(?:蹴り|蹴って|けって)/,'空中を蹴って')
  .replace(handNear,'').replace(handReach,'')
  .replace(/低(?:い|めの|くて|かった)(?=.{0,3}(?:梁|屋根|看板|天井|枠|アーチ|鴨居|照明|棒|鉄棒|鉄板|ライト|門|吊|庇|ひさし|手すり|ハードル|障害物|通路|トンネル))|(?:天井|梁|屋根|頭|首)(?:が|を|は)低[いく]/g,'')
 const source=clean.replace(/(?:[、,。]|したら|して|したとき|の途中|た途端|時に)?(?:頭|おでこ|額|天井|梁|金だらい|着地|(?:両?足[をが])?(?:床|地面|地上)に(?:[着つ戻]|足)|足を床に|(?:上の|真上の|頭上の)(?:板|棒|障害物)|(?<![ァ-ヶー])[ゴコガ]ッ?[チンツ]).*$/,'')
 const start=(airborne.test(source)?source:clean).replace(/(?:[、,。]|したあと|した後|してから|したところで|のあと|の後|して|しながら|の途中|を終え)+$/,'')
 const prefix=airborne.test(start)?start:clean
 const cue=namedAerial(prefix)
 if(cue&&!overheadMoves.includes(cue))return
 const setup=setupOnly(prefix)?.intent
 if(setup?.plan&&(overheadMoves.includes(setup.plan)||setup.plan==='jump'))return setup
 if(setup?.plan?.includes('-')&&/[→⇒]|次に|それから/.test(prefix))return
 if(!cue&&/^(?:空中|宙)(?:で|に|へ|のまま)?$/.test(prefix))return {motion:'routine',plan:'levitate'}
 if(cue)return airOptions(cue,prefix,undefined,cue==='levitate'?planSignal(prefix,cue,false):undefined).intent
 if(/ジャンプ|跳躍|垂直[跳飛]び|跳[ぶびね]|飛び[上あ跳]|[跳飛]ん|ぴょ[んー]/.test(prefix)){
  const count=prefix.match(/([1-3一二三])(?:回|度)(?!転)/)?.[1]??'1'
  const beats1=({一:'1',二:'2',三:'3'})[count]??count
  return {motion:'routine',plan:'jump',beats1,...(/低[くい]|小さ[くい]/.test(prefix)?{size1:'soft'}:/高[くい]|大き[くい]/.test(prefix)?{size1:'strong'}:{})}
 }
}

const simple=intent=>({intent,note:routineText(intent),source:'suggestion'})
// The motion belongs to the witness. A possessive launch ("a friend's
// advice made me jump") or an incoming projectile is not a witness.
function observer(s){
 if(negation.test(s)||!hitEvidence.test(s)||!(body.test(s)||overhead.test(s)))return
 if(/(?:私|自分|俺|僕|ぼく)(?:の)?(?:頭|おでこ|額)(?:が|を|に|へ)|(?:の)?(?:投げ|撃っ|放っ|蹴っ|落とし|飛ばし)た/.test(s))return
 const whom='(?:友人|友達|友だち|仲間|親友|先輩|後輩|妹|姉|弟|兄|子供|子ども|相手|あの人|同僚|隣の人|その人|人|先生|彼女?)'
 const elsewhere=new RegExp(whom+'(?:[がは].{0,28}(?:頭|額|おでこ|ぶつ|直撃)|の(?:頭|額|おでこ))|(?:た|ていた)のは'+whom+'|(?:ぶつけた|打った|受けた)'+whom+'(?:[をに]|の(?:様子|方|近く|そば))')
 if(!elsewhere.test(s)||/(?:自分|僕|私|俺|ぼく)(?:は|が).{0,8}(?:[振跳飛]ぶ|ジャンプ|頭をぶつけ|一礼|拍手|手を振|お辞儀)/.test(s))return
 if(/(?:励ま|応援)/.test(s))return simple({motion:'routine',plan:'cheer'})
 if(/(?:心配|助け|慰め|様子を|大丈夫|駆け寄|差し伸べ|手を差し出)/.test(s))
  return simple({motion:'routine',plan:'shock-reach.tilt',rate1:'fast',hand2:'both',size2:'soft'})
 if(/(?:見た|見て|見守|見かけ|見つ|目撃|を見|驚|びっくり|無事|自分以外|たのは)/.test(s))
  return simple({motion:'routine',plan:'shock-tilt',rate1:'fast',look2:'left'})
}
export function directContact(text,setupOnly){
 if(!surprise.test(text))return
 const s=motionText(text)
 // A reaching hand that falls short says nothing about a collision.
 if(/(?:手|指).{0,10}届[きか].{0,10}届か|(?:届か|届きそう).{0,7}(?:手|指)を伸/.test(s)&&!body.test(s)){
  const setup=launch(s,setupOnly)
  if(setup)return simple(setup)
 }
 if(!airborne.test(s)&&/頭.{0,7}(?:当たら|ぶつから|打た)[なず]/.test(s)&&/お辞儀|おじぎ|会釈/.test(s)){
  return simple({motion:'routine',plan:'bow'})
 }
 // Only the other actor bumped their head. The performer's part is
 // the response. Keep both hands available when offering support.
 if(!negation.test(s)&&/(?:[打う]った|ぶつけた|[当あ]たった|強打した).{1,16}(?:を|に)(?:そっと|優しく|やさしく)?(?:慰め|なぐさめ|駆け寄|かけよ|助け|声を|大丈夫|手を差し伸べ)/.test(s)){
  return simple({motion:'routine',plan:'reach.tilt-nod',hand1:/左手/.test(s)?'left':/右手/.test(s)?'right':'both',size1:'soft',rate1:'slow'})
 }
 const nearby=observer(s)
 if(nearby)return nearby
 // An object being knocked is not the performer's head.
 if(!negation.test(s)&&!body.test(s)&&/(?:ドア|扉|壁|窓|テーブル)(?:を|に)(?:コンコン(?:と)?|軽く|そっと)?(?:ノック|拳で叩|手で叩)/.test(s)){
  return simple({motion:'routine',plan:'reach-reach-tilt',size1:'soft',size2:'soft',rate1:'fast',rate2:'fast',...(/左/.test(s)&&{hand1:'left',hand2:'left'})})
 }
 const reading=incidental(s)
 if(!reading)return
 const {hand}=reading
 // A flying object is not a take-off by the actor. A cancelled
 // jump leaves the performer on the ground as well.
 const incoming=/(?:飛んで[来きく]|飛来|降って|飛び込|落ちて).{0,18}(?:頭|おでこ|額|ひたい)/.test(s)
 const aborted=/(?:ジャンプ|飛[ぼび]|跳[ぼび]).{0,10}(?:する前|直前|ようと|寸前|しそこね|しそびれ).{0,8}(?:先に|その前|まだ|間に合わ|頭に|額を)/.test(s)
 if(!airborne.test(s)||aborted){
  if((incoming||aborted)&&reading.when!=='miss'&&hitEvidence.test(s)&&body.test(s))
   return simple({motion:'routine',plan:'bonk',...(hand&&{hand1:hand})})
  if(reading.when!=='solo'||namedAerial(s)||escape.test(s))return
  return simple({motion:'routine',plan:'bonk',...(hand&&{hand1:hand})})
 }
 const setup=launch(s,setupOnly)
 if(!setup)return
 const when=timing(s,reading.when)
 if(when==='miss'){
  if(!body.test(s)&&!overhead.test(s)&&!impact.test(s)&&!escape.test(s))return
  return playMiss(setup,s)
 }
 if(when==='solo')return
 const finish=separateFinish(s)
 return playEnding(setup,'bump',finish?.id,{when,hand})
}

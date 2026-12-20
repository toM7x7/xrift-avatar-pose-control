import {courtMoves} from '../src/authoring/court.mjs'
import model from './air-ending-model.json' with {type:'json'}
import {closingPose} from './closing-pose.mjs'
import {timing,patHand} from './contact-director.mjs'
import {likelyEvents} from './scene-links.mjs'
import {separateFinish} from './story-finishes.mjs'
import {endingFeatures} from './ending-features.mjs'
import {cueRanker} from './packed-scorer.mjs'
import {isEndingPlan,playEnding} from './air-endings.mjs'
import {isAerial,namedAerial} from './air-directives.mjs'
import {selfClap} from './reaction-language.mjs'
import {mimeMoves} from '../src/authoring/mime.mjs'
import {routineText,validateRoutine} from '../src/authoring/routine.mjs'

// This head reads only the consequence. It is deliberately blind to the
// named stunt, so switching front/back cannot change the acting direction.
export const rankOutcome=cueRanker(model,endingFeatures)

// A concrete action after the jump is not an invitation to improvise.
// Protect the actor's own directions, negations and the landing control.
const explicit=/(?:カーテンコール|最敬礼|照れ隠し|大喜び|へたり込|腰を抜か|膝をつ|膝から崩|頭を押さえ|深く礼|手を?[振ふ][るっり]|バイバイ|頭を[か掻]|会釈|お[辞じ][儀ぎ]|ぺこり|ペコリ|一礼|土下座|万歳|バンザイ|ばんざい|寝転|寝そべ|横にな|うなず|首を|顔を[背そ]|胸を張|ドヤ|得意[げ気]|誇らし|決め顔|キメ顔|踊|ダンス|地団駄|[腕手]を[上広]|うなだれ|落ち込|屈伸|波動|[崩くず]れ落ち|ジャンプ|しゃが|キック|飛び蹴り|拳を|力こぶ|のけぞ|驚[いく]|しょんぼり|自分で拍手(?!しちゃ|してしま|したくな|を?送りたくな))/
const other=/^.{0,8}(?:友達|友人|先輩|相手|彼女?|隣の人|仲間|先生|親友)(?:は|が)/
const response=/(?:ブラボー|アンコール|応援|ほめて|たたえ|讃え|[拍喝歓声称褒]|手を[た叩]|喜|盛り上が|見て|視線|見つ|夢中|無視|沸|目が合|ほめ|ウケ|受け|帰|寝て|よそ見|スルー)/
const skip=/(?:^(?:だんだん|徐々に|次第に|少しずつ|最後は)?(?:勢い|弾み|跳ね|高さ|速さ|速度|振幅|回転|スピード)(?:を|は|が|も)(?:落と|[小低弱遅]く|小さく|無く|なく|減|弱[まめ])|ないで|ないよう|なかったことに|しない|せず|避け|禁止|せずに|ません|こけず|ずに|[な無]しで|しなく|ならない|怖くない|(?:頭|足|脚)(?:が|は)(?:下|上)(?:向き|だ|になる|に)?$|[がは]ないよう|(?:柔らか|やわらか|ふんわり|静か|そっと|慎重|ソフト).{0,4}(?:着地|降り)|(?:着地|降り).{0,5}(?:柔らか|やわらか|静か|ふんわり|慎重))/
const passage=/(?:[しりい]すぎて|を終えると|の競技(?:会)?で(?=優勝|入賞)|勢いで(?=.{0,14}(?:ゴ[チツン]|ぶつ|打[っちつ]|転[ん倒]|天井))|(?:を)?成功させた(?=自分に|自分を)|ているうちに|でいるうちに|てるうちに|でるうちに|(?:て|で)しまった結果|のせいで|のおかげで|をやり切った|をやりきった|を見た(?=仲間|友[達人だ]|観客|人)|に反応した(?=友[達人だ]|観客|仲間)|→|⇒|と(?:思|おも)ったら|(?:した|た)?つもりが|(?:した|た)?はずが|てみたら|してたら|したら|したっけ|たら|(?<=ん)だら|(?:決めて|キメて|決まって|きまって|成功して|終えて|(?:を|で)やって(?=自分|周り|みんな|仲間|客)|[ぎき]て(?=自分|我ながら|周り|皆|みんな|僕|俺|わたし|客|歓声|声援|拍手))|(?<=ジャンプ|キック|蹴り|跳躍|宙返り|[前後ク]宙|浮遊|バウンド|回転|スピン|周|ターン)に(?=みんな|仲間|先輩|友[達人]|会場|歓声|拍手|保護者|先生|大歓声|観客|観衆|客|ファン|周囲|周り|子供|みなさん|全員|皆)|(?:披露|実演|披露して|演じて|挑戦)(?:する|した|みる|みた)と(?!き|ころ)|(?:している|してる|していく)と|(?<=ジャンプ|スピン|回転|浮遊|ホバリング|滞空|披露目?|実演|競技|演技|飛行)中に|(?<=練習を)続けて|(?:した|た|った)(?:ところ|瞬間|途端|直後)に?|着地(?:の直後|したら|したとき|後|で)|(?:した|た|だ|の)(?:後(?!ろ|方|頭|転|宙)|あと|直後)(?:で|に)?|(?:から|た|した|な)?のに|けれども?|けど|(?<!い|な|る)ところが|しかし|[ただ]が(?=[^、。])|続いて|そのあと|その後|最後[はに]|[て]たのを|してから|てから|からの|[、。,]+|(?<=ジャンプ|キック|飛び蹴り|跳び蹴り|宙返り|後ろ宙|[前後ク]宙|ホバリング|浮遊|バウンド|回転|スピン|周|ターン|跳び|飛び)(?:して(?!い|た|る|みたけど|みたら)|した(?:っけ|けど|が)?|し(?!ながら|つつ|て|た|ちゃ|そう|よう|ま|ず|ない|たい)|が|で|から|をして))/g
export function consequences(s){
 const inputs=[]
 for(const m of s.matchAll(passage)){
  // 動かしてみたら contains 動かす. Do not cut off the stem.
  // 飛んだら and 飛んで…。 Recover the verb ending at the split.
  const stem=s.slice(0,m.index)
  const actionStem=/つもり/.test(m[0])?stem.replace(/(?:の?あと[でに]?|の?後[でに]?|、|,)(?:かっこよく|上手[にく]|綺麗に|きれいに)?(?:キメ|決め|成功し|決まっ|きまっ|キマっ)$/,''):stem
  const prefix=m[0]==='だら'&&/飛ん$/.test(actionStem)?actionStem.slice(0,-1)+'ぶ':actionStem.replace(/(?:からの|の|(?<!動か|押|話|出|探)し|[、。,])+$/,'')
  let after=s.slice(m.index+m[0].length).replace(/^(?:その後|そのまま|しかし|なのに|ところが|最後[はに]|(?:オチ|おち|結末)[はにが]|[、。,])+/,'')
  // "ホバリングで技を出したら…" describes one setup. A split at
  // the particle で would drop the entire gesture before the consequence.
  if(m[0]==='で'&&/(?:ホバリング|浮遊|滞空)$/.test(prefix)&&
     /(?:手|腕|撃|振|放|挨拶|魔法|もが|あたふた|慌|注目|視線|関心).{0,15}(?:たら|のに|着地|と思ったら|はずが)/.test(after))continue
  // A second impulse still takes place in the air. "届かなかった"
  // is a reason to push off again, not an empty audience.
  if(/(?:ジャンプ|跳ん|飛ん|上昇)/.test(prefix)&&
    /(?:[空宙]|頂点|浮い).{0,14}(?:追加|二段目|さらに|もう[一1]|再び).{0,10}(?:蹴|踏|飛|上[が昇へ]|噴射|ジャンプ|加速)/.test(after))continue
  // A barrier or a flapping arm belongs to the setup. Keep the
  // incoming force with the body that absorbs it.
  if(/^(?:で|して|中に|[、。,]+)$/.test(m[0])&&
     /(?:衝撃波|気功|気弾|ビーム|レーザー|両[腕手]から|結界|シールド|バリ[アヤ]|ガード|防[御いぐぎ]|身を守|かば[いうっ]|[羽は]ばた|ハバタ|翼|羽根?|受け止め|支え[てる]|遮断|食い止め)/.test(after))continue
  // A named shape can follow the word "jump". Keep it together
  // until the turn of events instead of replacing it with a plain jump.
  if(/^(?:して|で|中に)$/.test(m[0])&&/ジャンプ$/.test(prefix)&&
     /^(?:大の字|[Xx]字|開脚|膝|両足|体|身体|手足).{0,16}(?:瞬間|たら|着地|とき|時|直後|[ただ](?:あと|後)|はずが|のに)/.test(after))continue
  // In "AでBのはずがC" the expectation B and the actual
  // outcome C disagree. Give the classifier only what happened.
  if(/(?:思ったら|はずが|つもりが|のに|ところが|けれど|けど|しかし|実際は).{2}/.test(after))continue
  if(/(?:ぷかぷか|ふわふわ|ふんわり|漂[いうっ]|浮かんで|ふわり|浮いてる|(?:水|風|空気|流れ|波|気流|上昇気流)(?:に|を|で)(?:運ば|揺ら|押さ|巻か|乗[るっり]|受け|まかせ|任せ))/.test(after)&&!/(?:ふら|フラ|眩|酔|目|病|転ん|衝突|めまい)/.test(after))continue
  // A hand raised on the way up belongs to the trick. Keep it on
  // the setup side, even if the following impact is easy to identify.
  if(/^(?:[左右両]の?)?(?:手|腕|拳|こぶし)(?:を|で).{0,10}(?:突き|突っ|持ち|振り)?(?:上げ|伸ば|出し|掲げ|構え|広げ).{0,7}[、。,]/.test(after))continue
  const fixed=separateFinish(after)
  if(fixed)after=fixed.cause
  if(selfClap(after)&&!/^自分(?:に|を)/.test(after)&&!(/^(?:盛大な|大きな)(?:拍手|手拍子)$/.test(after)&&/たら|のに|決め|ところ|瞬間/.test(m[0])))continue
  // A decaying impact sound describes the movement itself. It is not
  // a second character's mishap or a failure *after* the jump.
  if(/(?:ぽ[むんよ]|ポ[ムンヨ]|ボ[ヨン]|ぼ[んよ]|ぴょん|ピョン)[っッー、,。.ぁ-んァ-ン]{0,4}(?:ぽ[むんよ]|ポ[ムンヨ]|ぼ[んよ]|ボ[ヨン]|ぴょん|ピョン)/.test(after)&&!/(?:失敗|つまず|こけ|転ん|倒れ|崩れ|滑っ)/.test(after))continue
  // Independent punctuation may be emphasis, a verb suffix, or one
  // more bounce. None supplies a consequence on its own.
  if(/^(?:みた|みて|みよう|みたい|みたよ|みせる|見せる|見せよう|ほしい|みせて|下さい|ください|くれる|します|して|したい|[ぽぼポボ][ょよョヨー]?[んン][っッ]?|ぴょん|ピョン)$/.test(after))continue
  // 空間が「できた」 describes clearance, not successful performance.
  if(/(?:隙間|すきま|空間|距離|間隔|すき間)(?:が|を)(?:開[くい]|あ[いく]|でき|出来|空[いく]|広が|作)/.test(after)&&!/(?:すぎ|怖|落ち|失敗|焦|倒|つまず)/.test(after))continue
  if(prefix.length<2||after.length<2||explicit.test(after)||skip.test(after))continue
  if(/(?:[一二三123](?:周|回転)|スピン|反転|くるり|[0-9]+[度°])/.test(after))continue
  if(namedAerial(after)||other.test(after)&&!response.test(after))continue
  inputs.push([prefix,after,m[0].startsWith('着地'),fixed?.id])
 }
 return inputs
}
// A predicate about the room describes the reaction of the audience.
// Don't transfer the shaking of a hall to the performer's balance.
const ovation=/(?:拍手|喝采|大歓声|歓声|声援|万雷|歓呼|スタ(?:ンディング)?オベ|どよめき|アンコール|ブラボー)/
const auditorium=/(?:席|会場|会館|劇場|競技場|客席|舞台|ドーム|ステージ|スタジアム|スタンド|ホール|アリーナ|会場中|体育館|フロア)(?:中|全体|ごと)?(?:[がをもは]|まで)?(?:大きく|上下に|歓声で|拍手で|声援で|ブラボーで|大歓声で|喝采で)?(?:揺[るれら]|震[えわせ]|沸[くい]|どよめ|割れ|爆発|燃え|吹[きっ]飛)/
function publicReaction(s){
 return ovation.test(s)&&auditorium.test(s)&&
  !/(?:無し|ない|なかっ|ならない|凍|静|[僕私俺]の|目が|酔|視界|[私俺僕]が|肩[がを]|膝[がを]|手[がを]|[かも]しれな|だったら|の予定|夢[をでだ]|空[席っ]|無人|誰[もの]|転[んぶ倒]|気分|聞こえ[なず]|足元|地震|みたいに|見え)/.test(s)
}

// Once a punch line is explicit, remove the discarded premise before
// scoring. "What if" and a promised future reaction are not facts.
function actually(s){
 const reveal=/(?:と思っていたら|と思ってたら|と思ったら|と見せかけて|と思ったのに|というのは夢で|つもりが|はずが|実際には|ところが|なのに|だが|のに)[、,。]?(?=.{2})/g
 const final=s.split(reveal).at(-1)
 if(final!==s&&/(?:空席|無人|誰(?:も|の姿)|[一1]人も|優勝|大会|見られ|恥ずかし|撮られ|目撃|真っ赤|[見人]違|別人|収録|放送|終わって|いなかった)/.test(final))s=final
 if(/(?:客席|観客席|スタジアム|劇場|会場|ホール|観客|アリーナ|客[席や]|スタンド)[にはがもで]*?(?:がらんどう|ガランドウ|がらんと|すっからかん|人がいな[いか]|人っ子一人いな)|(?:誰の姿も|人影[すさもが]|誰[もひ]|物音[すも]|人っ子ひとり|誰一人).{0,6}(?:ない|なかっ|見えず)|(?:[一1]人も|誰も).{0,7}(?:手を[た叩]|拍手).{0,7}(?:ない|なかった|くれず)/.test(s)&&!/(?:わけ|はず|じゃ)が?ない|じゃなくて|どころか|いないのに|聞こえないほど|できないほど|拍手喝采/.test(s))return '会場は無人で静まり返った'
 if(/(?:別人だった|人違いだった|見間違いだった|知らない人だった)/.test(s)&&!/(?:じゃなく|わけじゃ|ことはない)/.test(s))return '人違いに気づいて恥ずかしい'
 return s
}
export function readOutcome(s){return classify(s)}

// Affirmative short clauses can be well separated from every rival
// reading but close to the rejection threshold. Require both the fitted
// winner and independent evidence of who changed state.
function confirmed(top,ranked,s){
 if(top.score<.60||ranked.some(r=>r.key!=='ground'&&r.key!==top.key&&top.score-r.score<.21))return false
 if(/(?:やめ|ずに|せず|ない|なかっ|じゃなく|はず|なし|[不無]明|取り消|不要|かどう|わから|分から|下さい|したい|ほしい|欲しい|カット|無し|抜き|外し|かも|仮に|教えて|出来ず|お預け|ではなく|わけが|フリ|ふり)/.test(s))return false
 switch(top.key){
  case 'acclaim':return /(?:歓声|大声援|拍手|喝采|喜びの声|どよめき|歓呼).{0,12}(?:湧|わ[いく]|響|あが|上が|[起沸][きこいく]|浴び|降[るっり]|嵐|轟|押し寄せ|包[むま]|鳴り)|(?:スタ(?:ンディング)?オベ|拍手喝采|万雷の拍手)/.test(s)
  case 'empty':return /(?:無人|空席|がらがら|ガラガラ|がらん|空っぽ|もぬけ|閑散|誰もい[なず]|[誰だ]れ一人|物音ひとつ|人気がな|すっからかん|客[席がは].{0,5}ゼロ)/.test(s)
  case 'shy':return /(?:人違い|見間違|別人|知らない人|勘違い|照れ|赤面|視線[をが]|気まず|目が合|見られ[てた]|目撃され|恥[ずを])/.test(s)
  case 'win':return /(?:一等[賞を]|[一1]位|優勝|勝利|勝[っち]|栄冠|制覇|勝者|記録[達を更新]|金[賞メ]|初制覇|グランプリ)/.test(s)
  default:return false
 }
}

function classify(text,onLanding=false){
 text=actually(text)
 // The ending classifier sees what actually happened, not the user's
 // framing, the wording of an edit or a consequence they ruled out.
 text=text.replace(/(した|った|れた|[いけ]た)(?:自分|私|僕|人|とき|時|場面|様子|姿)(?:を|の)(?:表現|再現|演じ|見せ|作[っりる]|お願い)(?:し[てた]?い?|たい|て|ます|ください)*$/,'$1')
 if(/(?:こと|シーン|場面|ところ|の|演技|オチ)(?:を|は)?(?:取り消|なくして|削[りるっ]|やめ[てた]|外[しす]|いらない|なしで)|(?:踏み(?:とど|留)ま|持ち直|倒れず|立て直|転ばず|転倒を回避)/.test(text)&&
    !/(?:できな|失敗|つもりが|と思ったら|優勝|勝利|称賛|拍手)/.test(text))return
 // "Stumbled" alone can be a wobble. At touchdown a loss of footing
 // means an impact, unless the performer recovered or was only cautious.
 const touchdown=onLanding||/(?:着地|接地|着陸|着氷|降り[たて際る]|降り立[っつち])/.test(text)
 const slip=/(?:足|脚|あし|くつ|靴|つま先|かかと)(?:元|の裏)?[がをは]?(?:もつれ|縺れ|(?:滑|すべ)(?:ら[せし]|っ)|とられ|取られ|絡[まん]|引っ?[か掛]け)|踏み外し|つまず[いきく]|躓[いきく]/.test(text)
 const recovered=/(?:転ば[ずな]|倒れ[ずな]|こけ[ずな]|滑ら[ずな]|もつれ[なず]|[踏ふ]み(?:とど|留)ま|踏ん[張ば]|耐え|持ち直|立て直|こらえ|回避|セーフ)/.test(text)
 if(recovered&&slip)return
 const stumble=touchdown&&slip&&!/(?:目|視界|めまい|ふら|フラ|酔|まわ[りっる]|回[りっる])/.test(text)
 // Metaphors of ranking in a competition refer to winning. A literal
 // apex of a jump or a mountain is not a podium.
 const situation=/(?:大会|試合|競技|競争|決勝|コンテスト|ランキング|レース)/.test(text)&&
  /頂点(?:に立|を[取と])|てっぺんを|栄冠|制覇|表彰台の(?:一番|てっぺん)|頂上を/.test(text)?
  text+' 大会で優勝':text
 // An explicit impact / alarm after an ambiguous build-up is the
 // event the audience must see. Expand the consequence, not the setup.
 const spinningRoom=/(?:景色|世界|周[り囲]|目の前|地面|床|風景|天井|視界)(?:が|は|の回転が)(?:[ぐグ][るル][んン][ぐグ][るル][んン]|(?:ぐるぐる)?回り続け|止まらな)/.test(situation)||/(?:風景|景色|周[囲り]|まわり|世界|床|地面|部屋|会場|街|背[景後]|空間|天地|天井|視界).{0,20}(?:回[っ転る]|まわ[っる]|回り[だ始]|ぐる[っぐ]|グルグル|ぐらぐら|クルクル).{0,9}(?:見え|気分|みたい|錯覚|幻覚|感じ)/.test(situation)
 const landed=stumble||/(?:尻もち|しりもち|尻餅|すっ転|転倒して|転びました)/.test(situation)&&!/(?:転ばず|つかず|つかない|回避)/.test(situation)
 const alarm=/(?:ギョッ|ぎょっ|ギクリ|ぎくり|ゾクッ|背筋).*/.test(situation)&&/(?:眼下|高さ|高い|高すぎ|崖|真下|下を見)/.test(situation)
 // Supply the missing predicate in a short noun phrase only when the
 // audience is explicitly the source. Never rewrite a negative response.
 const heard=situation.replace(/^((?:お客(?:さん|様)?|観客(?:席)?|客席|会場|客|ファン|みなさん|皆さん|みんな|仲間|周り|友だち|友達|友人|先輩|後輩|先生|家族|同僚|子ども|子供)(?:たち)?から)の?((?:大きな|大|盛大な)?(?:拍手|歓声|喝采|手拍子|声援))$/,'$1$2が起こった')
 // A show which has already ended has no live spectators. Merely
 // being on camera still belongs to the model's "noticed" reading.
 const offline=/(?:放送|配信|中継|収録|撮影|録画)(?:が|は|を).{0,10}(?:終了|終わ[っり]|終え|切れ|切って|切った|止まっ)/.test(heard)&&
  !/(?:前|直前|まで|そう|ずに|ない|なかっ|見られ|見て[たい])/.test(heard)
 const absent=/(?:観客|聴衆|観衆|楽団員|参加者|お客(?:さん)?|見物人|視聴者|コメント|リアクション|拍手|歓声|声援|喝采|反応|返事)(?:数|の音)?(?:が|は|すら|も|さえ)?(?:まるで|まったく|全く|一度も|一切|[一1]つも|ひとつも|[一1][個件人]も)?(?:[無な]かっ|[無な]い|いな[いか]|来な[いか]|流れな|起[きこ]ら?な|上がらな|ゼロ|(?<![0-9])0[人名件]|[無な]し|聞こえな|届かな)/
 const silent=absent.test(heard)&&
  !/(?:わけ|はず|こと|訳)が?ない|もらう前|起きない(?:よう|で)|聞こえないほど|じゃない|ではない/.test(heard)
 const applauded=/^(?:観客からの?|会場からの?)?(?:大きな|盛大な|万雷の)?拍手(?:を浴び(?:た|る|て)|された|されました|(?:を|して)もら(?:った|えた|いました))$/.test(heard)
 const own=/^(?:自画自賛|(?:頑張った|がんばった)?自分(?:自身)?に)(?:で|として)?(?:盛大な|思い切り|大きな)?拍手(?:を[贈送]りたい|を?したい|を?する|を?して)$/.test(heard)
 const ranked=rankOutcome(own?'自分で自分をほめて拍手':offline||silent?'誰も見ていなかった':applauded||publicReaction(heard)?'観客から大歓声と拍手を浴びた':spinningRoom?situation+' 目が回る':landed?situation+' 転んだ':alarm?situation+' 怖くて足がすくむ':heard)
 const other=ranked.find(r=>r.key==='ground').score
 const top=ranked.find(r=>r.key!=='ground')
 // A named speaker resolves a high-quality but borderline reading.
 // This cannot make the performer clap or turn an absence into praise.
 // Touching an overhead target with a hand does not injure the head.
 if(top.key==='bump'&&/(?:手|拳|腕|指|こぶし|パンチ|ボタン|スイッチ|剣|刀|ブロック)/.test(text)&&
   !/(?:額|おでこ|頭(?!上)|脳天|てっぺん|ひたい|ぶつか|ぶつけ|強打|当た[っる]|ゴツ|ゴン|衝突|直撃|激突|痛[いっそ])/.test(text))return
 const crowd=top.key==='acclaim'&&top.score>=.45&&
  /(?:拍手(?:の嵐|喝采|が起き|が湧|の渦|の雨)|(?:客|仲間|観衆|みんな|会場|友達|友だち|友人|周り|彼女?|子供|子ども|先輩|観覧|見物|チーム|全員|ファン|スタンド).{0,15}(?:拍手|手拍子|歓声|喝采|ブラボー|手を[た叩]|パチパチ|ぱちぱち|応援|アンコール))/.test(text)
 // Retain a clear passive reading when the text names an involuntary
 // reaction. A raised hand and a deliberate rotation are not outcomes.
 const noticed=top.key==='shy'&&top.score>=.66&&top.score-other>.16&&
  /赤面|目が合|笑われ|からかわれ|失笑|照れ|恥ずかし|我に返|素に戻/.test(text)&&
  !/(?:ない|なかった|ずに|演技|のふり|ふりを|教えて|したい)/.test(text)
 if(top.score<.19||other-(model.margin??0)*top.score>model.threshold+(crowd||noticed||confirmed(top,ranked,heard)?.18:0))return
 return top
}
export function finishStory(text,setupFor){
 const tested=new Set()
 // 「慌てたのは…を決めた直後」 puts the result before its cause.
 // Only reorder with an explicit time anchor and independent setup.
 const reversed=text.match(/^(.{3,34}?)(?:のは|のも|のが)[、,。]?(.{2,34}?)(?:した|った|いた|た|だ|の)(?:直後|後|あと|瞬間)(?:のこと|だ|だった|です|でした)?$/)
 if(reversed&&namedAerial(reversed[2])&&!namedAerial(reversed[1])&&
    !explicit.test(reversed[1])&&!other.test(reversed[1])&&!skip.test(reversed[1])){
  const top=classify(reversed[1])
  const start=top&&setupFor(reversed[2])
  const draft=start&&playEnding(start,top.key,null,{when:timing(text)})
  if(draft)return draft
 }
 for(const [prefix,after,onLanding,finish] of consequences(text)){
  // Bound ambiguous long input, including repeated punctuation.
  if(tested.has(after)||tested.size>=6)continue
  tested.add(after)
  const top=classify(after,onLanding)
  if(!top)continue
  const start=setupFor(prefix)
  if(!start)continue
  const draft=playEnding(start,top.key,finish,{when:timing(text),hand:patHand(after)})
  // A second comma can be inside the consequence. Once we have a
  // complete reading, do not invent a new beat from the first half.
  if(draft)return draft
 }
 // Elliptical Japanese can omit the usual temporal connectors. Look
 // for a learned break only if the ordinary reading supplied no ending.
 // Never let a learned cut absorb another named trick, a request for
 // control, or an action by someone else.
 if(text.length<8||/[→⇒]|しない|せず|ままに|という[設定言葉]|しなく|のやり方/.test(text))return
 for(const [prefix,tail] of likelyEvents(text)){
  // A gravity change or a prop can set the scene for floating itself.
  // Require an actual action before assigning the landing to the avatar.
  if(!/(?:ジャンプ|飛[ぶびん行]|跳[ぶねびん躍]|キック|空中|浮[遊いきか]|滞空|ホバ|回転|スピン|宙|羽ばた|バウンド)/.test(prefix))continue
  if(/(?:たゆた|ふんわり|ふわ[りふっ]|漂[うっい]|浮かん|ぷかぷか)/.test(tail)&&
    !/(?:おかし|くらく|グラグラ|ぐらぐら|回[るっ]|酔|着地|眩暈|落ち|めまい|目が)/.test(tail))continue
  // A nominal description of the actor has no change of state.
  if(/(?:酔[っい]?[ぱ払]らい|酔っ払い|初心者|練習生|選手|達人|ヒーロー|ファン|名人|観客)(?:です|の気分|のように|の真似)?$/.test(tail))continue
  // An object and its verb can follow an arm movement without a break.
  if(/(?:魔力|魔法|エネルギー|気弾|波動|光線|ビーム)(?:を|で).{0,7}(?:放[つちっ]|飛ば|打[つちっ]|撃[つちっ]|押し出|使[うっい])(?:た|て|ている|した)?$/.test(tail))continue
  if(/(?:頭を[掻か][いき]|胸を張[っり]|手を[振ふ][っり]|(?:会釈|挨拶|土下座|お辞儀)し)[てた]?$/.test(prefix)&&/^(?:ごまか|誤魔化|みせ|見せ|やり過ご|振る舞)/.test(tail))continue
  const fixed=separateFinish(tail)
  const event=fixed?.cause??tail
  if(tested.has(event)||event.length<2||skip.test(event)||explicit.test(event)||namedAerial(event)||
     other.test(event)&&!response.test(event)||selfClap(event)||
     /(?:自身|自分|私|僕)の[右左]|左手|右手|両手を|右回り|左回り|(?:もっと|少し)?(?:高く|低く|早く|速く|遅く|ゆっくり)|(?:回転|スピン|ひねり|周|回)(?:する|して)|[一二三123](?:度|回|周)|浮きながら|ジャンプ|そのままの姿勢/.test(event))continue
  const result=classify(event,/着地|降り/.test(prefix))
  if(!result||result.score<.45)continue
  const start=setupFor(prefix)
  if(!start)continue
  const draft=playEnding(start,result.key,fixed?.id,{when:timing(text),hand:patHand(tail)})
  if(draft)return draft
 }
}

// A change of story does not rebuild the action from the original prompt.
// Retain every explicit control, including edits made with the sliders.
function endingSetup(current){
 if(current?.motion!=='routine')return
 const rows=validateRoutine(current).map(r=>r.join('.'))
 let n=rows.findLastIndex(id=>courtMoves.includes(id)||isAerial(id)||id==='jump'||id==='balance'||id==='invert'||id==='gravity'||id==='violin'||id==='conduct'||mimeMoves.includes(id))+1
 if(!n||n===6)return
 const tail=rows.slice(n).join('-')
 if(tail&&tail!=='clap'&&!isEndingPlan(6-n,tail)){
  // A bespoke sequence may have a counterattack or a wave *after*
  // the last contact. Preserve it when appending a new ending. Later
  // replacements only remove an ending we can recognise.
  if(!rows.some(id=>mimeMoves.includes(id)))return
  while(++n<rows.length){
   const suffix=rows.slice(n).join('-')
   if(suffix==='clap'||isEndingPlan(6-n,suffix))break
  }
  if(n===6)return
 }
 const setup={motion:'routine',plan:rows.slice(0,n).join('-')}
 for(const [key,value] of Object.entries(current))if(Number(key.at(-1))<=n)setup[key]=value
 if(setup['impact'+n]==='linked')delete setup['impact'+n]
 return setup
}
export function changeEnding(text,current){
 const last=text.match(/^最後(?:だけ|の場面(?:だけ)?|の動き|は|に)(?:[をは])?(.+)$/)
 const request=text.match(/^(?:.{1,15}(?:を|は)(?:そのまま(?:で)?|変えずに)[、,]?)?(?:オチ|おち|結末|着地後|降りた後|着地した後)(?:[はをに]|だけ|[、,])*(.+)$/)
 if(!request&&!last)return
 const append=last&&/^最後に/.test(text)
 const setup=endingSetup(current)
 if(!setup)return
 const s=(request??last)[1].replace(/(?:という(?:演技|感じ)|になった感じ|にして|みたいに|に変えて|に変更|にする|に)$/,'')
 const action=closingPose(s)
 if(action){
  const n=setup.plan.split('-').length
  // 「最後だけ」 keeps the earlier reaction, even within an existing
  // two-part ending. 「オチは…」 replaces both parts.
  const keep=last?Math.max(n,current.plan.split('-').length-(append?0:1)):n
  if(keep>=6)return
  const intent={motion:'routine',plan:current.plan.split('-').slice(0,keep).concat(action.plan).join('-')}
  for(const [key,v] of Object.entries(current))if(Number(key.at(-1))<=keep)intent[key]=v
  for(const [key,v] of Object.entries(action))if(key.endsWith('1'))intent[key.slice(0,-1)+(keep+1)]=v
  if(intent['impact'+keep]==='linked')delete intent['impact'+keep]
  validateRoutine(intent)
  return {editing:true,intent,note:routineText(intent)}
 }
 if(!request)return
 // An explicit edit like "オチを自分で三回拍手にして" should not
 // add a flourish or discard the kick side and landing choices.
 const hands=selfClap(s)
 if(hands){
  const scene=validateRoutine(setup).length+1
  const intent={...setup,plan:setup.plan+'-clap'}
  for(const [name,value] of Object.entries(hands))if(name.endsWith('1'))intent[name.slice(0,-1)+scene]=value
  validateRoutine(intent)
  return {editing:true,intent,note:routineText(intent)}
 }
 const fixed=separateFinish(s)
 const event=fixed?.cause??s
 if(!event||explicit.test(event)||skip.test(s)||/拍手(?:する|し[てた])|禁止|しない|やめ|教えて|調べて|翻訳/.test(s))return
 const outcome=classify(event)
 if(!outcome)return
 const result=playEnding(setup,outcome.key,fixed?.id,{when:timing(text),hand:patHand(s)})
 if(result)return {...result,editing:true}
}

export function endingReply(current){
 const setup=endingSetup(current)
 if(!setup)return
 return current.plan.endsWith('-wave-curtain')?'オチは誰も見ていなかった':'オチは拍手喝采'
}

import {supportsPartner,invertedEarth,invertedBase,stillPicture,refersToAct,flightPicture,legPicture} from './invert-context.mjs'
// Classify the pose with the local trajectory/language model. Then keep
// explicit support, direction and duration constraints out of the vote.
import model from './invert-model.json' with {type:'json'}
import {cueRanker} from './packed-scorer.mjs'
import {invertFeatures,invertSignals,uprightWords} from './invert-features.mjs'
import {notTheActor,orientation} from './invert-support.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'
const predict=cueRanker(model,invertFeatures)
export const rollOff=/(?:回転|ひねり|捻り|スピン|回すの|回るの|回り|旋回)(?:は|を|が|し)?(?:無[しく]|な[しくい]|抜き|止め|やめ|不要|いらな|要ら|外[しす]|消[しす]|キャンセル|せず|しな(?:い|く)|禁止|[0零ゼロ])|(?:回[らさ]|まわ[らさ]|ひねら|捻ら)(?:ない|ず|なく)/
const rollCue=/ひね[るりっ]|捻[るりっ]|スピン|回(?:転|り|る|っ)|まわ[るりっ]|旋回|くる(?:っ|り|くる)|[一二123三四五六\d]周|コマのように/
const high=/高[くいめ]|大き[いくなめ]|大き目|強[くめ]|思い[き切]|深[くめ]|豪快|派手|力強|ぐ[ーっん]*と|目一杯|めいっぱい|大げさ|大幅|ワイド|大胆|大きさを上げ/
const low=/低[くいめ]|控えめ|かすか|少[しな]|軽[くめ]|小さ[めくいな]|ちょっと|わずか|ちょっぴり|ほんのり|気持ちだけ|静かめ|ちょい/
const quick=/速[めくい]|急いで|素早|すばや|早[めくい]|ぱっ|勢いよ|さっと|俊敏|高速|機敏|キビキビ|一気に/
const slow=/ゆっくり|ゆっ?たり|じわ|静かに|遅[めくい]|のんびり|じっくり|のろのろ|スロー|スローモーション|緩[くめ]/
const brief=/一瞬|短[くめい]|[1一]秒|ちょっとだけ(?:キープ|止|保|維持)|一拍|すぐ[下お戻降]/
const stay=/長[めくい]|たっぷり|しばらく|しっかりキープ|ずっと|ずいぶん|いつまでも|長時間|のんびり浮|まを取|間を取/
const n=v=>String(Number(v)||'〇一二三四五六七八九十'.indexOf(v))
const invalid=error=>({error,choices:[]})
const number=/(?:[0-9]+|[一二三四五六七八九十])/
const quantity=new RegExp('('+number.source+')(?:回(?!転)|こぎ|漕ぎ|度(?!目)|セット|周)')
const pedalCue=/エア(?:ロ|ー)?バイク|[キき][コこ][キき][コこ]|てくてく|[脚足]で駆け|[脚足].{0,4}かけっこ|天井[でを].{0,5}(?:走|駆け|かけっこ)|ペダル|自転車|サイクリング|空中散歩|[こ漕][いぎぐご]|[左右両]膝から|両[脚足].{0,3}交互|交互に曲げ|足踏み|駆け足|全力疾走|足だけ.{0,4}疾走|走[りるっ].{0,6}[足脚]|ジョギング|膝を交|[足脚]で走|[足脚](?:で|を|が|は|だけ|先で)?[バパばぱ][タた]|[足脚]だけ.{0,10}(?:走|駆け|忙し|急[いが])|かわりばんこ|[足脚膝].{0,5}交[代互]に|駆け回る/
const opens=/つま先.{0,10}(?:開|広げ|[vy])|[足脚].{0,6}(?:[vy](?:の|字)|ブイ|ワイ字)|シザース|[足脚靴].{0,15}(?:サイド|開き|左右へ|左右に|観音開)|開脚|スプリット|横に[ぱパ][かカ]|[左右]に[パぱ][ッっ]|ハサミ|はさみ|[足脚].{0,15}(?:[開割]|[広ひ]ろ?げ|お?っ?[ぴひ]ろげ|万歳|アンテナ|[vy]の?字|[vy]に|ピース|チョキ)|股割|縦割|横割/
const side=/[vy]の(?:字|ポーズ|形)|ブイ|ワイ字|左右|[よ横]こ|横|ワイド|両サイド|両側|[vy]の?字|[vy]に|万歳|扇|アンテナ|ピース|チョキ|正面/
const longitudinal=/横顔|側[面方]から|縦|奥|前後|後[ろ方]|前[方にへと]|シザー|ハサミ|はさみ|コンパス|横から|手前|背中(?:側|の方|のほう)|胸の[側方ほ]/
const rolled=/[足手]掻|あが[くいき]|ぶっ飛|大[慌騒]|何とか|なんとか|やっと|必死|もが[きくい]|[ばバ]たばた|バタバタ|あたふた|慌て|焦[るりっ]|わちゃ|空を[け蹴]|パニック|じたばた|蹴り回|あわて|空を[か掻]い/
const still=/頭(?:の中)?[がはも]?真っ?白|途方に暮|反応でき|気を失|意識[がをの]?(?:な[いく]|無[いく]|消え|失)|何もでき[なず]|なにもでき[なず]|棒(?:人間|に[な変]|みたい|状態)|抜け殻|金縛|硬[いく]|唖然|石化|思考.{0,5}止|ラグ[っる]|石像|[コこ][マま]止め|一枚絵|フリーズ|[凍固]ま|凍[りるっ]|硬直|呆然|ぽかん|マネキン|人形|彫刻|彫像|時間が止|時が止|動けなく|静止|停止|石にな|ロック|スリープ|シャットダウン|電源[オをが]|目が点|放心|機能停止|電池[がはを切]|通信[エ切障]|カチ[ンッ]|動けない/
const wing=/華麗|美しく|ひらり|綺麗に|きれいに|滑空|飛行機|ツバメ|羽[ばを]|翼|舞[いうっ]|鳥|優雅|バレエ|片[脚足]を伸ば|グライド|両腕を広げ|白鳥/
export const isRelease=role=>['flail','sail','freeze'].includes(role)
export function releaseStyle(s){
 if(still.test(s))return 'freeze'
 if(wing.test(s)&&!(rolled.test(s)&&!/(?:翼|[鳥羽]|滑空|風に乗|グライ[ドダ])/.test(s)))return 'sail'
 if(rolled.test(s))return 'flail'
}
export function poseStyle(s){
 if(/時計|[長短]針/.test(s)&&/側面|横から|前と後|奥と手前/.test(s)||
    /(?:足|脚).{0,7}(?:胸|前).{0,16}(?:背中|後ろ)|片方.{0,8}背中.{0,8}胸/.test(s))return 'split'
 if(pedalCue.test(s))return 'pedal'
 if(/[脚靴足].{0,16}(?:観音開|左右へ開|両サイド|両脇へ)|(?:左右|横)(?:へ|に)(?:大きく|ぱっと)?(?:開|広げ)/.test(s)&&!/縦|前後|横から|側面/.test(s))return 'straddle'
 if(opens.test(s)){
  if(longitudinal.test(s))return 'split'
  if(side.test(s)||/開脚|[脚足].{0,16}開[きくけい]/.test(s))return 'straddle'
 }
 if(/前後[にへ]|縦に|縦割|[左右]の?[脚足].{0,5}(?:前|手前|奥|後ろ|背中[側の])/.test(s))return 'split'
 if(/横[にへ]開|左右[にへ]開|横割|[vy]の?字|[足脚]でピース/.test(s))return 'straddle'
 if(/棒のよう|まっすぐ|真っすぐ|まっ直ぐ|[揃そ]ろ?え[てたる]|直立|直線|天(?:空)?[へに]伸[びば]/.test(s))return 'press'
}
function precedingLeg(s){
 const source=s.replace(/左右|右[とや]左|左[とや]右/g,'')
 const m=source.match(/([左右])(?:の)?(?:脚|足|膝)(?:は|が|を)?(?:最初に|先に|まず|[真一]番に)?(後ろ|背中(?:側|のほう|の方)|奥|後方|前|手前|から|先|スタート)/)??source.match(/(?:前|最初|先).{0,7}([左右])(?:脚|足|膝)?/)
 if(m)return (m[1]==='左')!==/後ろ|背中|奥|後方/.test(m[2])?'left':'right'
 const d=source.match(/([左右])(?:脚|足|膝|から|スタート)/)
 if(d)return d[1]==='左'?'left':'right'
}
const turnsOfFeet=/(?:[脚足]を|自転車(?:のペダル)?を?|ペダルを?|ギアを?|車輪を?|膝を)[0-9一二三四五六七八九十]+回(?:まわ|回)[すしそせ]/g
const legTurn=/(?:[左右]の?[膝脚足]|ペダル|自転車|[脚足]を).{0,6}(?:[1-3一二三])回(?:だけ)?[こ漕]/
const liftedBody=/(?:離れ[たて].{0,4}浮|浮遊|浮上|浮[いかきく]|漂[いうっ]|ホバ|手[をが]離|宙[吊づ]|ぶら下|ぷかぷか|宙に[い居]|空に留|滞空)/
export const legInFlight=shape=>['straddle','split','pedal'].includes(shape)
export function invertOptions(s,role,gesture){
 const shape=gesture??role
 const out={}
 const cadence=s.match(turnsOfFeet)?.[0].match(quantity)
 if(cadence)s=s.replace(turnsOfFeet,'ペダル')
 const airborne=isRelease(role)||role==='float'
 if(slow.test(s))out.rate1='slow'
 else if(quick.test(s))out.rate1='fast'
 if(role!=='press'){
  if(low.test(s))out.size1='soft'
  else if(high.test(s))out.size1='strong'
 }
 if(!isRelease(role)&&role!=='pedal'){
  if(stay.test(s))out.hold1='long'
  else if(brief.test(s))out.hold1='short'
 }
 if(shape==='pedal'||shape==='split'){
  // A leg cue and a spin direction can be opposite and occur in
  // either order. Never treat a turn as pedal cadence.
  const legs=airborne?s.replace(/[左右]?(?:に|へ)?[0-9一二三四五六七八九十]*(?:周|回転|回(?:だけ)?(?=ひね|回|まわ|スピン))|[左右](?:に|へ)?(?:回[っる]|スピン|ひねり|旋回)/g,''):s
  const lead=precedingLeg(legs)
  if(lead)out.look1=lead
  if(shape==='pedal'){
   const count=cadence??quantity.exec(legs)
   const beats=count?n(count[1]):/ひとこぎ|ひと漕ぎ/.test(s)?'1':/ふたこぎ/.test(s)?'2':undefined
   if(beats&&!['1','2','3'].includes(beats))return invalid('自転車こぎの回数は1〜3回から選べます。')
   if(beats)out.beats1=beats
  }
 }
 if(airborne&&!rollOff.test(s)&&rollCue.test(s)){
  const axis=s.replace(/左右|右左|[左右]の?[手腕脚足膝]|[左右]から(?:こ|漕)/g,'').replace(legTurn,'')
  const d=axis.match(/[左右]/)?.[0]
  const count=axis.replace(/(?:[0-9]+|[一二三四五六七八九十])回(?:だけ)?[こ漕]/g,'').match(new RegExp('('+number.source+')(?:周|回転|回(?=.{0,5}(?:ひね|捻|回|まわ|スピン)))'))
  const turns=count?n(count[1]):/ふたまわり|ダブル/.test(s)?'2':'1'
  if(!['1','2'].includes(turns)||/半周|半回転|[0-9]+度|[0-9]+[.][0-9]|回転半|左右[にへ]?[一1]回/.test(s))return invalid('逆さで浮くときのひねりは、左か右に1周または2周を選べます。')
  out.spin1=(d==='左'?'left':'right')+turns
 }
 return out
}
const noun=/構図|見切れ|撮影した|撮って|コツ(?:って|です|は|を)|(?:映像|シーン|動画|写真).{0,6}(?:一時停止|止め|再生|再開|削除|保存)|倒立(?:振[り子]|顕微鏡|像)|(?:[毛髪鳥]|鳥肌|背筋|耳|しっぽ|尻尾).{0,5}逆立|逆立[ちっつ].{0,5}(?:髪|毛)|写真|方法|手順|やり方|ルール|説明|カメラ[はがの]|画面[がのは]|[読描書]き方|教えて|コツ(?:を|が|は|$)|できる[?かな]|ですか[?]?$/
const bystander=/(?:人|コーチ|同期|部員|観客|客|スタッフ|メンバー)が.{0,7}(?:逆立ち|倒立)|(?:逆立ち|倒立)(?:中の|した|する|してる|している)(?:コーチ|観客|メンバー|人|部員).{0,13}(?:応援|拍手|見[てたる]|に[向対])|(?:[友彼君]|あの人|誰か|同僚|家族|選手|相手|子ども|子供|[先後]輩|先生|仲間|友だち|友人|親友|友達|[兄姉妹弟父母]|あの子)(?:ちゃん|さん|たち)?(?:が|は|の)[^。!?、,]{0,15}(?:倒立|逆立[ちっつ]|逆さ|両[手腕]で立)|(?:倒立|逆立[ちっつ]|逆さ|腕で立).{0,15}(?:のを見|する人|してい?る人|姿を見|[先後]輩|相手[がに]|誰か[にを]|親友[にを]|あの子[をに]|友[達人][をに]|を見て|選手[にを])/
const prohibited=/(?:倒立|逆立[ちつっ]|逆さに立つ|手をつ[かく]|[掌手腕]で立).{0,6}(?:なし|無し|しな(?:い|く)|省[いくき]|抜き|不要|禁止|やら[ずな]|せず|したくな|やめ|できな|代わり|じゃなく|ではなく|取り消)|(?:手[をは].{0,5}(?:突か|つか|着か)|支え|ささえ|脚を上げ)(?:ず|ない)|逆立た(?:ず|ない)/
const unsupported=/(?:[片一]腕|片[手掌]|[左右]手のみ|[腕手]一本[のだ]|一本の[腕手]|[左右]手だけ|手一本|頭で|三点|3点|頭を(?:地面|床)|ヘッドスタンド|壁倒立|壁に[足脚]|片手で|手で歩|逆立ち歩|倒立歩|逆立ちのまま歩|片[肘ひ]|ブリッジ|バク転|側転|宙返り|バク宙|後方転回|前方転回)/
export const isInvertCue=s=>invertedBase(s)||/天と地|[手掌腕](?:が|を)(?:支点|軸|脚|足)|足元.{0,8}[手掌腕]|倒立|逆立[ちっつ]|逆さ|天地|[頭足脚手腕掌靴踵].{0,8}(?:上|立[つてっち]|床|地球|天井|下)|宙[づ吊]|こうもり|コウモリ|逆[さ]?吊|[腕手掌](?:だけ|のみ|の力)?で|つま先|手の力|くるぶし|大地|天井|[手腕掌]の上|[手掌腕]に(?:体重|重さ|重み)|上[下向]|[重引]力/.test(s)
// A hand bearing a weight is not sufficient. Resolve which end of the
// body is high, whether it has support, and what is attached overhead.
function support(s,c){
 const ankle=/(?:ブーツ|スニーカー|シューズ|靴[底下]?|[脚足]首?|踵|くるぶし|つま先)/
 const upper=/(?:天井|天[へに]|頭上|空の|上空|高い|[頭手]より上|上を向)/
 const ceiling=/(?:天井|上から|頭上).{0,10}(?:ぶら下が|[吊つ]られ|[吊つ]る|下げ|垂れ|[吊つ]り|逆さ)|(?:ぶら下が|[吊つ]られ|垂れ).{0,10}天井/.test(s)
 const hanging=ankle.test(s)&&!/(?:[頭手肘]がぶつか|[頭手腕肘]をぶつけ|蹴り|[両右左]足でキック|天井に届く)/.test(s)&&/(?:糸|無重力|宙|空中|天井|逆さ|吊|下に垂れ)/.test(s)&&
  (ceiling||upper.test(s)&&/(?:頭[がをは].{0,5}下|髪が下|重力|宇宙|くっつ|張りつ|[貼張]り付|吸い付|ぶら|固定)/.test(s))
 const bat=/(?:こうもり|コウモリ).{0,7}(?:にな|みたい|の[真ま]|のポーズ|の格好|のよう)|天井.{0,12}(?:こうもり|コウモリ)(?:[!。]|$)/.test(s)
 const base=/(?:[腕手掌](?:二本)?の上|[腕手掌].{0,9}(?:[をで]支え|に体重|大地|床を押|下[へに、]|を下)|体を[腕手掌]で)/.test(s)
 const lift=/(?:足|脚|靴|つま先).{0,5}(?:裏から|上[がげ]|左右|前後|空|高く)|(?:左右|前後).{0,7}(?:はさみ|ハサミ|シザー|分ける)|(?:体育|体操|ヨガ|曲芸|大道芸)/.test(s)
 const standing=base&&(lift||c.feet&&c.depth||c.straight&&!/(?:片[足脚]|持つ|取る|置く)/.test(s))

 // A "standing" metaphor may describe which limb replaces the feet.
 // Require either an inverted axis or two complementary support cues.
 const swapped=/(?:腕|手|掌)(?:のひら)?(?:を|が|は)(?:両)?[足脚](?:がわり|代わり|なら|とし|と[入交]|の(?:替|代|かわり))|[足脚](?:元|の裏|の位置|の代わり)(?:が|に|は).{0,5}(?:両(?:方の)?[腕手]|[手掌]のひら|掌)|(?:[手腕掌]と[脚足]|[足脚]と[手腕掌]).{0,7}(?:[入取]れ|交[換替])/.test(s)
 const pivot=/(?:[手腕掌]).{0,6}(?:支点|を?軸|[がを]下|[にへ]乗[るりっ]|[にへ]重心|柱)|(?:軸|支点).{0,6}(?:[手腕掌])/.test(s)
 const opposite=/(?:天と?地|上下|[足脚]と頭|頭と[足脚]|上と下).{0,8}(?:逆|反対|あべこべ|入れ[替変]|ひっくり)|逆さ.{0,4}(?:から|にし|にな)|[足脚靴].{0,5}てっぺん/.test(s)
 const frame=(pivot||base||c.lowArms)&&(opposite||pivot&&(c.highLegs||c.legShape&&c.apart||c.straight)||/天で|空で|空の|上空/.test(s)&&(c.legDance||pedalCue.test(s)))
 // A descending ceiling or a magnetic knee says nothing about an
 // upside-down pose. Look for a tether attached to the shoes.
 const ceilingPose=ankle.test(s)&&!c.floor&&!/(?:[頭膝手肩肘].{0,3}(?:吸|[張貼]りつ|ぶつか)|天井.{0,6}(?:迫|落ち|降り|下が)|落ちて.{0,5}天井)/.test(s)&&(
  /天井/.test(s)&&/吸い[つ付]|くっつ|磁石|マグネット|引[かっ]|[張貼]り付/.test(s)||
  /[糸紐ひも]|つられ|引かれ/.test(s)&&/宙[吊づ]|[吊つ]られ|ぶら下/.test(s))
 return {standing:standing||frame||swapped&&!c.item,
  suspended:hanging||bat||ceilingPose||opposite&&c.hover&&!c.lowArms&&!c.stand}
}
const noPedalling=/(?:自転車(?:のように)?|ペダル|[足脚]で)?(?:を)?(?:[こ漕](?:ぐの|ぐ|ぎ|いだり)|[こ漕]が)(?:だけ)?(?:は|を|のは)?(?:し?ない|ず|無し|なし|やめて|禁止|不要)/
// Resolve the owner of a motion before interpreting its direction.
// A hand rotating a prop, a floating costume and a runner on a ceiling
// have different subjects even if each sentence includes 浮く.
const observer=/(?:実演|逆立ち|倒立|手で立|逆さ).{0,14}(?:[彼君]|友達?|相手|先輩|同僚|選手|先生|人|コーチ|兄|姉)(?:が|を|のほうに|に向かい?).{0,15}(?:応援|拍手|手を[振叩]|私[はも]|[指ゆび]|[見み]て|目で|驚)/
const prop=/(?:ぬいぐるみ|人形|玩具|おもちゃ|[自動転]車|自転車のペダル|花|風船|ボール|服|ビン|コップ|[鞄傘箱球])(?:に手を|に向か|を[手指目]で|を[握見持引捕追掴取回]|のほうに)|(?:逆さ|浮かべ).{0,12}(?:を(?:目|指|手)で|を[見持引受眺]け?|の(?:動き|様子)を見)/
function movingBody(line){
 // Do not count a shoe or a skirt lifting as the whole body floating.
 return line.replace(/浮き足[立だ]つ?|浮かれ(?:て|た|る)/g,'')
  .replace(/(?:両|左右の)?[足脚膝](?:だけ)?[がを](?:真?上|空|天井側|高い所)に浮か[せすし]/g,'')
  .replace(/(?:衣装|スカート|上着|マント|髪|前髪|コート|シャツ|服|裾|靴(?:だけ)?|[つ爪]ま?先だけ|[脚足]だけ)(?:だけ)?(?:[がをは])?.{0,6}?(?:ふわ|浮[きいかく]|漂[いうっ])/g,'')
  .replace(/(?:浮いた|浮かせた|浮かした|浮いている|上げた)(?=(?:両|左右の|右|左)?[脚足膝])/g,'')
  .replace(/(?:(?:左右|片方|両)の?)?[脚足膝](?:だけ)?[がを](?:軽く|少し|高く)?(?:浮か[しせす]|浮い)/g,'')
  .replace(/(?:ふよふよ|フヨフヨ|ただよ[いうっ])/g,'漂う')
  .replace(/(?:両手|[手掌])も離/g,'手を離')
}
export function invertAction(text){
 const normalized=uprightWords(text)
 const source=normalized.replace(noPedalling,'')
 const s=movingBody(source)
 const vision=flightPicture(s)
 if(!isInvertCue(s)||notTheActor(s)||s.length>80||supportsPartner(s)||refersToAct(s)||noun.test(stillPicture(s)?s.replace(/写真/g,''):s)||bystander.test(s)||observer.test(s)||prop.test(s)&&!invertedEarth(s)||/呼び名|なんて(?:い|呼)|何と呼|名称|技の名前|解説|原因/.test(s))return
 const c=invertSignals(s)
 const evidence=support(s,c)
 const contact=orientation(s,c)
 if(/(?:[をが]逆立ちさせ|倒立させた)(?:て|[るた、。]|$)|(?:これ|ポーズ|画像|写真).{0,14}(?:に見え|合ってる|かどうか)|(?:動画|映像|配信|放送)(?:を)?見て|(?:動物|犬|猫|ネコ|イヌ|子ども|子供|友達)の(?:動画|映像|写真)/.test(s))return
 if(!c.stand&&(c.item&&!stillPicture(s)&&!invertedEarth(s)||/(?:コウモリ|こうもり)が(?:ぶら下|天井|逆さ|い[たる])/.test(s)))return
 // A raised knee, a nod under a ceiling and standing back up are
 // weak cues. Count support only if a hand carries the body.
 const vertical=/(?:[手腕掌](?:の力|二本|の上|のみ|だけ|のひら)?(?:で)?(?:逆さに|体を支えて|まっすぐ|床に|地面に)?立[つっちてと]|両[手腕]立ち|両[手腕]だけで直立)/.test(s)&&!/(?:腕立|見立て|立て直|片足立ちを[すし]|膝立ち)/.test(s)
 const bearing=/(?:[手腕掌].{0,13}(?:床|地面|地球|天井|[をで]支え|根っこ|重さ|体重|つ[いくき])|(?:床|地面|地球).{0,7}(?:[手腕掌]|押[しす]))/.test(s)
 const axis=evidence.suspended||/(?:逆さ|天地.{0,3}(?:逆|反転|ひっくり|入れ替)|上下逆|頭.{0,5}下(?:に|の|のまま|で|の方)|宙[吊づ]|[脚足靴]が上のまま|[吊つ]り[下さ]|コウモリ|こうもり)/.test(s)
 const bodyLine=c.straight&&/[手腕掌]の上/.test(s)&&!/(?:置[いく]|のせ|乗せ|持[っつ]|見[てる]|支え)/.test(s)
 const primary=invertedBase(s)||axis&&vision.lift||axis&&contact.stationary||axis&&c.hover&&legInFlight(poseStyle(s))||evidence.standing||evidence.suspended||c.stand||vertical||bodyLine||(bearing||c.mounts)&&(axis||c.feetUp)
 if(!primary&&/(?:前のめり|宙返|回転[しす]).{0,12}(?:放り出|天地|上下)|(?:頭|こうべ)を下げ|片膝|片[足脚]だけ|手を[合叩]|掌を合わせ|[右左]の?[足脚]を上げ|座り込|看板|[傘箱球玉]を|足が浮|足を取られ/.test(s))return
 const suggest=primary||axis&&(c.hover||c.feetUp||c.hands||c.open||c.cycle||c.legDance||c.suspended||c.straight||c.change||c.fly||c.turn||c.free)
 if(!suggest)return
 if(!c.stand&&!evidence.suspended&&/(?:キック|土下座|寝|転ん|腕立|[膝ひざ]をつ|蹴り上げ|両手を[上あ]げ|逆さの[傘本]|転び|落ちかけ|四つん|お辞儀|床に伏|跳び蹴り)/.test(s))return
 const mod=s.replace(rollOff,'').replace(/(?:[両左右]?膝)(?:は|を)?曲げ(?:ずに?|ないで)/,'').replace(/(?:姿勢を|形を)?(?:崩さ|動かさ|変え)(?:ず|ない)(?:で|に)?/g,'')
 if(prohibited.test(mod)||/(?:ポーズ|動作|仕草|動き|演技|倒立|逆立ち|逆さ)(?:は|が|を)?(?:要ら[んな]|いら[んな]|不要|禁止|外[しす]|やめ)/.test(mod)||blocksMotion(mod))return c.stand?invalid('逆立ちを省くときは、残したい動きを指定できます。'):undefined
 if(unsupported.test(s))return c.stand?invalid('両手で体を支える逆立ちに対応しています。片手や頭を支点にする技と転回は組み合わせられません。'):undefined
 const ranked=predict(text),first=ranked.find(r=>r.key!=='ground')
 const neutral=ranked.find(r=>r.key==='ground').score
 const combined=first.key.endsWith('Air')?first.key.slice(0,-3):null
 // The ground gate also sees many ordinary hovering and gliding
 // examples. A specified orientation plus a flight verb supplies
 // independent evidence; retain the ranked pose when both agree.
 const explicitFlight=/(?:逆さ|上下逆|天地逆|頭.{0,4}下|宙[吊づ])/.test(s)&&
  (c.hover||c.fly&&c.land)&&!/(?:写真|カメラ|看板|相手|天井から落ち|ぶつか|キャッチ|落ちてくる|[物箱球車船]を)/.test(s)
 const trusted=first.score>=.19&&(neutral-model.margin*first.score<=model.threshold||
  explicitFlight&&first.score>.45&&(first.key==='float'||combined||isRelease(first.key)))
 if(!trusted&&!primary&&!(axis&&(pedalCue.test(s)||c.inverted&&c.hover&&c.turn)))return
 let role=trusted?(combined?'float':first.key):'press'
 const hold=evidence.suspended||c.suspended||/逆さ.{0,4}まま|姿勢を保|のまま.{0,7}(?:浮|漂|ぷか|止ま)|[手掌]は床|姿勢を崩さ|姿勢を変え|逆さを保|頭[はがを]?.{0,4}下.{0,5}まま/.test(s)
 // "靴が天井に", or simply returning to standing, is not liftoff.
 const landCue=c.legsFirst||c.regained||c.land
 const tool=/[足脚].{0,5}(?:で|だけ).{0,5}(?:[ぱばバパ][たタ]|走|駆け|ペダル)|[足脚]だけ.{0,6}(?:空中|宙)/.test(s)
 const dislodged=vision.ejected||c.lifted&&landCue||/テレポート|舞い上が|はじき飛|ぶっ飛|浮き上が|持ち上げられ/.test(s)
 const exit=releaseStyle(s)
 const free=!invertedEarth(s)&&(vision.lift||vision.release||contact.lifted||contact.active&&!!exit||evidence.suspended||liftedBody.test(s)||dislodged||c.hover||c.event&&c.change||c.incident||c.fly||
  /飛ばされ|離陸|持ち上が|遠の|放り出|浮遊|投げ出|[重引]力|空中|宙|ロケット|手を(?:離|放)|手が離/.test(s))
 const changes=vision.release||vision.feet||vision.ejected||/ワープ|飛ばされ|空へ跳|空に跳/.test(s)||c.legsFirst||c.regain||c.land&&free||c.event&&c.change||c.incident||/体を起こ|戻[っりる]|両手を離|引力が|重力[がを]|無重力の?(?:事故|トラブル)/.test(s)
 // The classifier learns the joint motion from the exported takes.
 // Retain explicit instructions when they disagree with the prior.
 const flightChoice=trusted&&combined&&legInFlight(combined)&&!contact.planted&&
     !noPedalling.test(normalized)&&(free||c.hovering||c.liftedHands)
 const shape=legPicture(s)??contact.leg??poseStyle(s)??(flightChoice?combined:undefined)
 // End support controls the trajectory. Hands returning to the floor
 // select a hovering hold. Landing on feet needs a mid-air roll.
 const backOnHands=vision.hands||/(?:[手腕掌]で(?:降|下|着|おり)|[掌手腕]を(?:床|地面|マット|空[間中])?[にへ]?戻[すし]|[掌手腕]が(?:床|地面|マット)[にへ]戻)|(?:[掌手腕].{0,6}(?:跳ね|はね|離れ|はなれ|浮き).{0,13}(?:同じ|元の|もど|戻っ|帰っ))|(?:再び|また|もう一度|同じ所|元の場所).{0,7}[腕掌手].{0,5}(?:つ|着|付|戻|床|地面)|(?:[手腕掌]).{0,6}(?:元|同じ場所).{0,5}戻|[手掌]で(?:受け|着[地床])|倒立に戻/.test(s)
 const stayInverted=(c.remain||hold||c.suspended)&&!c.legsFirst&&!c.regain&&
  (!c.land||/巻き戻/.test(s))&&!/無重力|脱出|急に|慌|飛び出|突然|事故|切れ/.test(s)&&
  (c.hover||c.turn)&&!wing.test(s)&&!rolled.test(s)
 // A pose can have an independent, simultaneous leg gesture. A
 // reference to the feet followed by 逆立ち is not an upright landing.
 const flying=legInFlight(shape)&&(vision.lift||contact.stationary||c.hover||/宙[でに]/.test(s)||liftedBody.test(s)||contact.lifted||flightChoice)&&(!contact.planted||vision.lift)&&
  !contact.active&&!c.legsFirst&&
  (vision.lift||hold||c.remain||contact.stationary||!exit||flightChoice||shape==='pedal'&&/ペダル|自転車|交互/.test(s))
 if(vision.hands)role='float'
 else if(free&&(vision.feet||vision.release&&exit)&&!backOnHands&&!contact.planted)role=exit??(isRelease(role)?role:'flail')
 else if((vision.lift||vision.hold&&free)&&!contact.active&&!landCue&&!vision.ejected)role='float'
 else if(contact.stationary&&!contact.active&&!c.legsFirst&&(!exit||shape||!c.change||c.hover))role='float'
 else if(shape&&!contact.active&&(!free||contact.planted))role=shape
 else if(flying)role='float'
 else if((c.stand||primary)&&backOnHands)role='float'
 else if(tool&&!dislodged&&shape==='pedal')role='pedal'
 else if(free&&(stayInverted||c.suspended&&!c.legsFirst&&!c.land&&!exit&&!c.event||c.hover&&c.remain&&!changes&&!exit)){
  role='float'
 }else if(free&&(changes||landCue&&dislodged||isRelease(role)&&(exit||c.flurry||!c.hover))&&(!hold||c.legsFirst||c.land||c.regain)){
  role=exit??(c.stun||c.shutdown?'freeze':isRelease(role)?role:'flail')
 }else if(free&&(hold||c.hover||c.turn)&&!(shape==='pedal'||shape==='straddle'||shape==='split')){
  role='float'
 }else if(shape&&shape!=='press')role=shape
 else if(!free&&(isRelease(role)||role==='float'))role='press'
 if((contact.active||vision.ejected||vision.release&&exit||/ワープ|空を[か掻](?:い|く|き)|脱出/.test(s))&&free&&!backOnHands&&(exit||c.legsFirst||c.flurry||c.incident))role=exit??(isRelease(role)?role:'flail')
 if(!free&&(shape==='press'||noPedalling.test(normalized)||c.tight&&!legInFlight(shape)&&!c.cycle&&!c.lines&&!opens.test(s)))role='press'
 if(bodyLine&&!free&&!shape&&!c.open&&!c.cycle)role='press'
 if(evidence.standing&&!free&&!shape&&(c.depth||c.apart))role=c.depth?'split':'straddle'
 if(role==='straddle'&&shape!=='straddle'&&longitudinal.test(s))role='split'
 // A straight handstand or an explicitly named leg gesture keeps
 // its original support when the room is only part of the metaphor.
 if(!c.land&&!c.hover&&!c.free&&!dislodged&&trusted&&first.key==='press'&&shape==='press'&&c.stand)role='press'
 const move=isRelease(role)?'gravity':'invert'
 if(rollCue.test(s)&&!rollOff.test(s)&&move==='invert'&&role!=='float'&&/回転|ひねり|周|スピン/.test(s))return invalid('両手をついたまま回転する技は作れません。「逆立ちで浮いて一周」なら、手を離してから回ります。')
 const gesture=role==='float'&&legInFlight(shape)&&(flying||backOnHands)?shape:undefined
 const options=invertOptions(s,role,gesture)
 if(options.error)return options
 return {motion:'routine',plan:move,...!['press','flail'].includes(role)&&{role1:role},...gesture&&{signal1:gesture},...options}
}

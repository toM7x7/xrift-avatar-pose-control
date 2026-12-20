// Local Japanese reading of a repetitive action. Grip revolutions,
// jumps, steps and whole-body turns have different counters.
import {cueRanker} from './packed-scorer.mjs'
import model from './stride-model.json' with {type:'json'}
import {strideWords,strideCues,strideFeatures} from './stride-features.mjs'
import {courtPace,courtHeight,turnWords} from './court-language.mjs'
import {turningHands,otherContext,groundGone,longStride} from './stride-context.mjs'

const rank=cueRanker(model,strideFeatures)
export function strideVote(text){
 const scores=rank(text)
 const neutral=scores.find(x=>x.key==='ground').score
 const first=scores.find(x=>x.key!=='ground')
 const accepted=first.score>=.19&&neutral-model.margin*first.score<=model.threshold
 return {...first,accepted,neutral}
}
export const readStride=text=>strideWords(text)
 .replace(/うで/g,'腕')
 .replace(/(^|[。!、,]|ペースは|テンポは|少し|やや)はやめ(?=に|で|の|[,、。!]|$)/g,'$1速め')
export const strideHint=s=>/(?:[左右両](?:手|腕)|[手腕]を).{0,12}(?:[2二]周|[2二]回転|ふた回|[跳飛]ぶ|ジャンプ|くるくる)|縄|トビ|とび|手をx|ばってん|グリップ|取っ?手|持ち?手|輪|紐|ひも|ぴょ|二重|ダブル[・ー]?アンダ|だぶる[・ー]?あんだ|[交綾差]跳|[跳飛]び|手首|綾|走|ラン|ジョグ|ジョギ|[駆か]け|マラソン|スプリント|ダッシュ|階段|奈落|谷|崖|空|雲|宙|重力|浮|ひゅん|ヒュン|月[面ので]|低重力|[膝足]を交互|[足脚]を?交互|[ひ膝]ざ|[ひ引]っか|ロープ|[踏飛]み?場/.test(s)
const negated=/じゃなくて?|ではなくて?|をやめて|はやめて|の代わりに/
const skipTypes=/縄[飛跳と]|[飛跳]び縄|縄の|ジャンプロープ|短縄|ロープスキ|跳縄|(?:あや|綾|交差|交叉|二重|前|まえ|かけあし|[駆か]け足|交互|走り|クロス|ランニング|足踏み)[と跳飛]び|ダブル[・ー]?アンダ/
const notSkill=/(?:[跳飛と]び|[短跳]縄|縄とび|ダブルアンダー?|エアラン|ランニング|空中走|走る|駆ける|ダッシュ|かけっこ|走り)(?:の(?:場面|運動|まね|真似|動き|演技|ふり))?(?:を|は|も|自体は)?(?:絶対に?|もう|今は|今回は|一切|決して)?(?:パス|やめ|辞め|せず|キャンセル|しな(?!がら)|やらな|飛ば[しす]|不要|いらな|無[しで]|なし|禁止|な[!。]*$)|(?:と[ばべ]|[跳飛]ば|走ら|駆け)(?:ずに?|ない|なく)|(?:脚|足).{0,4}(?:動かさ|上げ)(?:ず|ない|なく)/
// The grammatical subject may be scenery or the other performer.
// Competing support (balancing on the hands) changes the entire rig.
const onHands=/(?:天地逆|逆立|さかだち|倒立|逆さ|ハンドスタンド|両?手で(?:地面を踏|立)|腕で立|手の?(?:ひら|平)で支|手[でを]床|重力が逆)/
const unasked=/(?:[駆か]ける|走る|[跳飛と]ぶ|ロープスキップ|ダッシュ|縄[跳飛と]び|ラン(?:ニング)?)(?:の?(?:動作|演技|シーン|部分))?(?:[をはもが]|のは|だけは)?(?:しない|な(?:$|よ)|ダメ|無[しで]|キャンセル|禁止|却下|やめ|取り[消け]|なし|抜き|不要)/
const unrelated=/(?:月を(?:[眺見]|指[差さ]|撮[るっ]|探[すし])|月(?:が|の).{0,4}[綺き]|[風雲]に(?:なり|なっ)|[気風光]の(?:一?粒|かけら)|[翼羽]を|(?:魔法|体重|腰|力|声|時間|手間|鍵|カギ|ロック|呪い|重心|負荷)(?:[をがに]|.{1,4}に)?かけ|(?:手|腕)から(?:先|空)|(?:(?:[二2]段|ダブル)ジャンプ|(?:[二2]段|もう[一1]段)[跳飛と]び)|[空前後]宙返|宙返り|[前後]宙|でんぐり|フリップ|[噴点]火|再噴射|エンジン|空中.{0,4}[横左右](?:に|へ).{0,4}ダッシュ|急制動|空中ダッシュ|(?:急|フル)?ブレーキ|飛び降り|浮かぶ(?:いす|椅子)|(?:胸|腹|ひざ|へそ).{0,8}(?:しま|丸ま|寄せ|抱え)|(?:膝|ひざ).{0,8}(?:胸|引き[上寄]|たたみ|畳み)|(?:縄|ロープ).{0,7}(?:から逃|避け|やり過ご)|(?:[跳飛と]び).{0,5}(?:勢い|まね|真似|要領|感じ).{0,8}(?:回転|ジャンプ))/
const props=/(?:長縄|大縄|ロープ|縄|ひも|紐).{0,13}(?:買[ういおっ]|売[りるっ]|持[ちっ].{0,4}(?:立|だけ)|直す|手入|選[ぶび]|結[ぶん]|巻き取|ほど[くい]|拾[っういお]|調整|片[付づ]|交換|回し(?:役|手)|(?:持[つっ]|回[すし])(?:人|係|側|方)|収納|渡[すし]|避[けよ]|よけ[るてた])|(?:とび|飛び|跳び|縄跳び|ラン|マラソン|空走).{0,6}(?:コツ|上達|歴史|値段|ルール|大会の(?:日|会場|種目|規則|場所)|やり方|使い方|由来|意味|仕組み|方法|イラスト|絵を|必要な)|長縄を回|縄を編/
const otherPerson=/(?:子[ど供]も?|子|娘|息子|親|父|母|お父さん|お母さん|兄|姉|孫|彼氏|お姉さん|後輩|[周隣]りの人|選手|ランナー|[友親]人|仲間|[友親]達|彼女?|先輩|先生|弟|妹|誰か|あの人|あの子|あいつ|相手|向こう|選手|他人)(?:が|は).{0,25}(?:走|縄|とび|跳び|ラン|駆け)|(?:跳|走|縄|[飛と]び|ラン|駆け).{0,14}(?:子|人|[友親]達|仲間|相手|弟|妹|選手|誰か|ランナー|姿|様子|ところ|あの子|名人)(?:に|を|へ|の[前横隣])|(?:縄|走|ラン|とび)[^、。,.]{0,14}(?:の|姿)を(?:見|撮|眺|応援)|(?:走る|走った|走ってる|駆ける)(?:雲|光|流れ?星|星|電車|列車|竜|鳥|犬|猫|車|ネズミ|赤外線|もの|光線|稲妻|光の|雷|リス|雷光|流星)|(?:空|雲).{0,8}(?:走る|駆ける)(?:星|流星|雲|稲妻|彗星|飛行|乗り物)/
export function spectating(s){
 const spectates=/(?:[友親][人達]|仲間|同級生|選手|あの子|彼女?|ランナー|他人)(?:に|を).{0,8}(?:声援|エール|応援|拍手|励ま|ほめ|褒め)|(?:[駆か]けっ?こ|マラソン|[飛跳と]び|走り?|ダッシュ|ラン(?:ニング)?)(?:[をに]|の様子を|をする人を)(?:じっと|遠くから)?(?:眺め|見[届守送]|観戦|声援|エール|応援|拍手|見て(?:る|い))/.test(s)
 const doneByOther=/(?:他人|後輩|先輩|[親友][人達]|先生|彼女?|子ども|姉|弟|妹|兄|子供|仲間|選手)の.{0,13}(?:[跳飛と]び|[駆走]け|走|ラン).{0,14}(?:応援|撮|拍手|見|褒め|ほめ|励ま|讃え)|(?:走って|駆けて|飛んで|跳んで)(?:来|き)[たて](?:[ぁ-んァ-ヴ一-龯]{1,6}人|仲間|選手|友[人達])(?:[にへとが]|から)/.test(s)
 const expert=/(?:名人|選手|達人|人|友人|相手)が.{0,10}(?:目の前|前方|隣に|横に|やってき|来た|見せてくれ)/.test(s)
 return (expert||spectates||otherPerson.test(s)||doneByOther)&&!/(?:相手|人|友人|仲間|友達|先輩|選手|弟|妹)(?:を|の)?(?:[真ま][似ね]|演じ|イメージ)|みたいに|のように|[僕私俺自]分?[がもは]|を?[気き]取|になり[き切]|[がを]お手本|(?:姿|さま|様子|仕草|ところ)を(?:真似|やり|して|やっ|演じ|再現|見せ)/.test(s)
}
// A turn into a hero landing is a separate skill. A runner rotating
// during the stride still has to be able to land without a mishap.
const landingTurn=s=>/(?:回転|周).{0,8}着地/.test(s)&&
 (!/(?:走[っりる]|走[、,]|[駆か]け|空中走|空中ラン|エアラン|ランニング|スプリント|ジョギング|月面ラン|[二三四五六七八2-8]歩)/.test(s)||
 /膝|ひざ|片足で着地|[三3]点|ヒーロー着地|拳|こぶし|片手(?:[をで])/.test(s))
export const skipSubject=s=>otherContext(s)||landingTurn(s)||
 /飛び上が/.test(s)&&!turningHands(s)||/(?:縄|ロープ).{0,7}かわす/.test(s)&&!skipTypes.test(s)||onHands.test(s)||unasked.test(s)||spectating(s)||unrelated.test(s)||
 /(?:飛び抜け|輪.{0,4}(?:飛|跳)).{0,12}(?:応援|見て|褒め)|(?:[友仲]人?|親友|仲間)が.{0,9}空を[飛跳]|(?:取っ手|輪っか|輪).{0,8}(?:頭から|狙|[取握]る)/.test(s)
const reject=s=>notSkill.test(s)||props.test(s)||skipSubject(s)||
 /(?:空[港手腹]|(?<![足脚]が)空回|交差点|走り(?:高|幅)[跳と飛]び|綱引|ロープウェ|ジャンプ(?:を|で)?スキップ|スキップ[機すしで]|空の下|月を[眺見]|月夜|月明かり|空を見[て上])/.test(s)
const noTrip=/(?:失敗|ミス)(?:せず|をせず|せぬ|しない)|(?:[足脚]を?(?:取|と)られ|[引ひ]っ?か[かけ]|引っ?掛[かけ]|つま[ずづ]|転[ばび]|(?:絡|から)[まめ]|失敗し|しくじら|ミスし|よろけ).{0,8}(?:な[いく]|(?<!台)[無な]し|せず|ず|禁止|不要)|(?:オチ|失敗|ミス|引っかかり)(?:は|を)?(?:なし|無し|抜き|ぬき|不要|やめ|いらない)/
const noPanic=/(?:消え|焦ら|驚か|慌て|落ち|崩れ|落っこち|[あア]わて|[ばバ][たタ][ばバ][たタ]し)(?:ず|ずに|な[いく])|(?:落ちる|消える|失敗|慌てる|バタバタ|崩れる|落下)?(?:オチ|演出|場面)?を?(?:は|を)?(?:つけず|付けず|いらない|やめて)|(?:失敗|オチ|パニック|落下|バタバタ).{0,3}(?:無し|なし|不要|抜き|ぬき)|普通に(?:着地|降り)/
const snagCue=/[すス][っッ][転こコ]|つま[ずづ]|つっか[えか]|[引ひ]っ?[掛か][けか]|[掛か]か[っる]|もつれ|(?:絡|から)[まめむん]|失敗|ミス|[足脚]を?(?:取|と)られ|[ずズ][っッ][こコ]|[踏ふ]ん|[痛直]撃|(?<![飛跳と])(?:[バビ][チシ]|[ばび][ちし](?:っ|ん|！|!|と|$))|[噛か]んで|しくじ|食い込|引っ掛|すねに|スネに|靴[底先]?.{0,5}(?:当た|止ま)|巻き[付つ]|[足脚]に.{0,7}(?:残|当た)/
const panicCue=/足[場元].{0,9}(?:消え|消滅|な(?:い|く|かっ)|[抜途切]|無[いくか])|[私走]っ?.{0,8}(?:宙|崖).{0,10}気[付づ]|(?:走|駆け|ダッシュ|宙).{0,10}(?:足元|下).{0,12}(?:見て|見た|気[付づ])|パニック|落下|[気き][づ付]い|(?:あわ|慌)て|焦[っる]|奈落|ばたばた|バタバタ|落っこち|落ちる|崖の(?:先|外)|時間切れ|空振り|[足脚]が?空回り|我に返/
const noCross=/(?:交差|クロス)(?:なし|無し|せず|させず|しな|させな|はしな|はなし|じゃな)/
export function skipStyle(s){
 if(/(?:[一1]ジャンプ|いっぺん|一気|一度|ひと跳び).{0,13}[二2](?:度(?:[ま回]|通)|回[、,]?.{0,10}(?:縄|ロープ).{0,5}通)|(?:脚|足|[跳飛]ぶ|あんよ).{0,5}[一1]度.{0,5}(?:縄|紐|ひも|ロープ).{0,4}[二2]度|二重(?!は[無む]理)|ダブル[・ー]?アンダ|(?:縄|ロープ|紐|ひも|手|グリップ).{0,8}(?:[2二]周|[2二]回転|ふた[回ま]|[2二]回[ま回通])/.test(s))return 'double'
 if(!noCross.test(s)&&/(?:あや|綾|交[差叉]|クロス|[ばバ]っ?[てテッ][んンテ]|バッテン|[ばバ][つツ]|[手腕].{0,6}[x×]|[x×][にを字]|[組重]み?替え|[手腕](?:首)?(?:を|は|が).{0,8}(?:入れ[替換変]|重ね|入れ違))/.test(s))return 'cross'
 if(/(?:あしぶみ|足踏み|[足脚]を?交[代替]|[足脚]から[足脚]|(?:違う|別[のな]|逆の|反対の)[足脚]|[足脚]を?順番|[足脚]の?タイミングを.{0,5}ずら|かけあし|走り縄|[駆か]け足縄)|(?:交互|かけあし|[駆か]け足|走り|足[踏ぶ]み?|あしぶみ|ランニング|ジョギング)(?:で|[飛跳と]び)|(?:左[右左](?!に持|の持|にひと|に一つ|の手|の腕|のグリップ)|交互|片[脚足方]ずつ|[足脚]を?[替変]え|入れ[替変]|足踏み|ランニング|[駆か]け足[跳飛と]び|走って|走りながら|駆けながら)/.test(s))return 'step'
 if(/(?:前|まえ)[と跳飛]び|両(?:足|脚)(?:[飛跳と]び|[をが]?[そ揃])/.test(s))return 'basic'
}
const unit=/([0-9]+|[零一二三四五六七八九十]+)(?:回(?!転|し(?![たてまよ]|ながら|続け|つづけ)|す(?!る)|ま|目)|度(?!回)|連(?:続|発|ちゃん|チャン)?|本|セット|発|歩(?!幅|目)|段|つ(?=$|[とだの]))/g
const numeral=value=>/^[0-9]+$/.test(value)?Number(value):value.length===1?'零一二三四五六七八九十'.indexOf(value):11
function count(s,rope,style){
 let p=s
  .replace(/(?:ひと|ふた|みっ|よっ|いつ|むっ|なな|やっ|ここの)つ(?!ずつ|き|目)/g,t=>String(['','ひとつ','ふたつ','みっつ','よっつ','いつつ','むっつ','ななつ','やっつ','ここのつ'].indexOf(t))+'つ')
  .replace(/(?:あと|後|残り)[一二三四五六七八1-8](?:回|歩)(?=だった|足り|で記録|でゴール)/g,'').replace(/(?:回転|[0-9]+度[回旋]|二度見|[1一]度に|一歩[ずご]|一歩一歩|[一1](?:歩|段)ずつ|[1一]回[にの](?:着地|[ジ跳飛])|[1一]度(?:の|[と飛跳])|[一1]度だけで)/g,'')
 if(style==='double')p=p
  .replace(/(?:[一1]ジャンプ|いっぺん|一気|一度|ひと跳び)(?:で|に|の間に)?.{0,6}[二2](?:度[ま回]|回(?=[、,]?.{0,10}(?:縄|ロープ).{0,5}通))/g,'')
  .replace(/(?:ロープ|縄|紐|ひも|手(?:首)?|グリップ|[足脚]の?下を|空中で)(?:が|を|[はで])?(?:さっと|素早く|高速で)?[2二](?:回|度)(?!跳|[飛と]ぶ)/g,'')
  .replace(/[2二](?:度|回)(?:[通く回ま]|[ひ紐]も|ロープ|縄|手首|ヒュン)/g,'')
  .replace(/(?:回し|まわし|手首|ひも|[紐縄]|握り).{0,4}[二2]つ/g,'')
 if(rope)p=p.replace(/[一1]回ずつ(?:交互|片[足脚])/g,'')
 if(!rope)p=p.replace(/[一1]歩(?=[がのはを]?(?:すごく|かなり|やたら|とても|妙に|異様に)?(?:大き|長))/g,'').replace(/(?:でかい|でっかい|大き[なめい]|小さ[いな]|長い|軽い|深い|広い|伸びやかな)[一1]歩/g,'').replace(/[0-9一二三四五六七八九十]+(?:回|度|連続)(?![走駆])/g,'')
 const hits=[...p.matchAll(unit)].map(m=>numeral(m[1]))
 if(!hits.length&&rope&&/[一1]回目(?:だけ|[がはでを])/.test(s))return 1
 if(!hits.length&&rope&&/ひと[っッ]?[跳飛]|一跳びだけ|いっかい/.test(p))return 1
 return hits.at(-1)
}
const convert=s=>s==='左'?'left':s==='右'?'right':undefined
const opposite=key=>key==='left'?'right':'left'
const sideFrom=(s,re)=>convert(s.match(re)?.slice(1).find(Boolean))
const legSide=s=>sideFrom(s,/([左右])(?:の)?(?:足|脚|ひざ|膝|[靴腿]|つま先|爪先)|([左右])(?:から|スタート)/)??
 sideFrom(s,/([左右])(?:から|スタート|リード|で踏み出)/)??
 sideFrom(s,/(?:最初|はじめ|初め|一歩目|先|開始|先行)(?:[にのはが])?(?:上げる|出す)?(?:足|脚)?[はがを]?([左右])/)??
 sideFrom(s,/(?:[脚足]|[、。])(?:の|[はがを])?([左右])(?:を先|を最初|[左右](?:で|と|の|に|を))/)
function armSide(s){
 const above=sideFrom(s,/([左右])(?:の)?(?:腕|手首?)の下(?:側)?に/)
 if(above)return above
 const stacked=sideFrom(s,/([左右])(?:の)?(?:腕|手首?)の上(?:側)?に/)
 if(stacked)return opposite(stacked)
 const lower=sideFrom(s,/([左右])(?:の)?(?:腕|手首?)?(?:[のがをは])?下|下(?:側)?は([左右])/)
 if(lower)return opposite(lower)
 return sideFrom(s,/([左右])(?:の)?(?:腕|手首?)|([左右])[をはが]?上/)??sideFrom(s,/(?:上は|上側[がは]?|上の[手腕][はをがに]|上に)([左右])/)
}
export const optionsError=error=>({error,choices:[]})
export function strideOptions(text,plan,role,ending){
 const s=readStride(text)
 const changes={},skip=plan==='skip'
 const big=longStride(s)||/月で(?![なはも])|月の(?:上|表面|砂|地面)/.test(s)
 const type=skip?skipStyle(s)??role??'basic':
  big||/月面|ムーン|低重力|大股|大また|[歩足]幅[のをはが]?大|大きい歩幅|ストライド|無重力/.test(s)?'moon':
   /全力|スプリント|猛ダッシュ|疾走/.test(s)?'sprint':role??'sprint'
 if(skip?skipStyle(s):big||/月面|ムーン|低重力|無重力|大股|大また|歩幅|ストライド|全力|スプリント|猛ダッシュ|疾走/.test(s))changes.role1=type
 const amount=count(s,skip,type)
 if(amount!=null){
  if(amount<(skip?1:2)||amount>8)return optionsError(skip?'縄跳びは1〜8回で指定できます。':'空中を走る歩数は2〜8歩で指定できます。')
  changes.beats1=String(amount)
 }
 const pace=courtPace(s)??(/猛[ダ走]|[全高]速|素速|はや[いくめ]|急いで|テンポ[はがを]?速|ハイスピード|ハイテンポ|スピード(?:を)?(?:上|あ)げ/.test(s)?'fast':
  /ゆ[ー〜]っくり|ゆっくり|スローモー|のろのろ/.test(s)?'slow':null)
 const height=courtHeight(s.replace(/(?:[届つ]かない高さ|届く高さ|軽い星|低重力|軽い重力|重力.{0,4}軽[くい])/g,''))??
   (/低空|ひく[くい]|控えめに[跳飛]|地面すれすれ/.test(s)?'soft':/(?<!ない)高[さくめい]|大ジャンプ|おおきく/.test(s)?'strong':null)
 if(pace)changes.rate1=pace
 if(height)changes.size1=height
 let last=ending
 if(skip){
  if(noTrip.test(s))changes.landing1=last=null
  else if(snagCue.test(s))changes.landing1=last='snag'
 }else{
  const spin=turnWords(s.replace(/(?<=[歩脚膝足])まわり|周りを見|[見回]回り/g,''))
  if(spin===false)return optionsError('走りながらの回転は左右どちらかに1周までです。')
  if(spin!==undefined)changes.spin1=spin
  if(noPanic.test(s)&&!/(?:慌て|気[付づ][いく]|あせ|焦[っる])(?:る|って|た)?(?:けど|が|ても|けれど|ものの)/.test(s))changes.landing1=null
  else if(panicCue.test(s)||groundGone(s))changes.landing1='panic'
 }
 const leg=legSide(s)
 if(skip&&type==='cross'&&armSide(s))changes.hand1=armSide(s)
 if(!skip||type==='step'){
  const feet=skip&&last==='snag'?s.replace(/(?:[左右](?:の)?(?:足|脚|靴|つま先|爪先)(?:だけ|が|は|で|を|に)?(?:紐|縄|ロープ)?(?:が|を|に)?)?(?:[引ひ]っ?[掛か]|絡|もつれ|当た|取られ|[踏ふ]ん).*/,''):s
  const lead=legSide(feet)
  if(lead)changes.hand1=lead
 }
 if(skip&&last==='snag'&&leg){
  const caught=sideFrom(s,/(?:最後|引っ?かかる足|もつれる足)[はにがを]?([左右])/)
   ??sideFrom(s,/([左右])(?:の)?(?:足|脚|靴|つま先|爪先)(?:だけ|が|は|で|を|に)?(?:紐|縄|ロープ)?(?:が|を|に)?(?:[引ひ]っ?[掛か]|絡|もつれ|当た|取られ|[踏ふ]ん)/)
   ??sideFrom(s,/(?:[引ひ]っ?[掛か]|[踏ふ]ん|[踏ふ]み|絡|当た|もつれ).{0,8}([左右])(?:の)?(?:足|脚|靴|つま先|爪先)/)
  if(type==='cross'||type==='step'){
   if(caught)changes.foot1=caught
  }else changes.hand1=caught??leg
 }
 return changes
}
function classify(s,c){
 // First establish that the actor is skipping or running. A rope
 // held by a spectator and a wheel in the air have different roles.
 const rope=c.rope&&!/(?:靴[紐ひ]|(?:扉|ドア|窓|引き戸).{0,5}取っ?手|綱[引渡]|(?:ゴール|宙返り|シュート).{0,7}輪)/.test(s)
 const crosser=/(?:[×x]|反[対転]|バッテン|ばってん|交[差叉]|クロス|[組重]み[替変])/.test(s)
 const handles=/(?:持ち手|取っ手|グリップ)/.test(s)
 const bouncing=c.leap||/跳ね|はね[るて]|[ポぽ][ンん][ポぽ][ンん]/.test(s)
 const underneath=/(?:足|靴|脚).{0,4}下|頭の上/.test(s)&&/通[りるっすし]|くぐ|潜/.test(s)
 const orbit=bouncing&&c.hands&&(c.cross&&crosser||c.spin&&c.twin&&/手首|持ち手|握り|飛んでる間|両手|[左右]手/.test(s))
 const struck=rope&&c.misstep&&(c.spin||bouncing)&&c.legs&&snagCue.test(s)
 const twirl=bouncing&&handles&&c.spin&&c.legs
 const thrown=rope&&(bouncing||c.misstep||c.through||c.twin&&c.single||c.spin&&c.legs||c.skip)
 const named=skipStyle(s)
 const explicit=skipTypes.test(s)
 const skip=explicit||orbit||thrown||twirl||rope&&underneath
 const pulse=c.twin&&c.spin&&bouncing&&/ヒュン|ひゅん|ビュン|シュッ|手首|回しの技/.test(s)
 const edge=/絶壁|断崖|崖|峡谷|谷間|渓谷/.test(s)
 const missing=groundGone(s)
 const lost=(c.absence&&!/(?:ひと|一)休み/.test(s)&&(!/駆け抜け|駆けぬけ|走り抜け/.test(s)||/[無な](?:い|かっ|く)|消え|切れ|落ち|[先外][へま]|奈落/.test(s)))||missing
 const beyond=c.beyond&&!/(?:橋|崖)(?:の上|の中)/.test(s)
 const cliff=(c.brink||edge||missing)&&(lost||c.surprise||c.flail)&&(c.speed||c.comic||c.flail||c.beyond)
 const lunarWalk=c.lunar&&longStride(s)&&/踏み出|[歩走]/.test(s)||/(?:月[のを]|月面|低重力|小惑星|月の上|無重力).{0,10}(?:散歩|歩く|ステップ|ウォーキング|一歩一歩|歩ずつ)/.test(s)
 const satellite=/隕石|小天体|彗星の上|火星|衛星|惑星|土星|月世界/.test(s)
 const route=/(?:[足脚]が?|体が?)(?:地面|地上|床)を離れ|空駆け/.test(s)||satellite||c.aerial||c.airroad||c.space||c.brink&&c.absence||/(?:星|地球|地上|街|大地|森|山)(?:の)?(?:頭上|上空|はるか上)/.test(s)
 const running=c.run&&(!/(?:ひっ|引っ|し)かけ/.test(s)||/走|駆け|ランニ|ジョグ|ダッシュ/.test(s))
 const runway=(running||/[駆か]け(?:ぬけ|よう|ろ[!。]?$)|(?:短距離|長距離|空中|天空|月面|宇宙|[0-9](?:m|メートル))走|ダッシュ|(?:空|宙)駆け|[駆か]けながら|ラン(?=を|[ではがに!。→]|$)/.test(s))&&route
 const boots=c.flights&&(c.steps&&/(?:[2-8二三四五六七八何]歩|歩く|歩ずつ)/.test(s)||
  c.legs&&(c.alternate&&c.hands||c.road&&(c.flail&&c.surprise||/靴[底裏]|足裏|足跡|両?脚[でがはを]|足先/.test(s))))
 if(!skip&&!runway&&!boots&&!pulse&&!lunarWalk&&(!cliff||/浮かび|浮いた|浮揚|浮上|浮遊|ジャンプ|着地|飛行/.test(s)&&!c.speed&&!running))return
 const vote=strideVote(s)
 const jumping=['basic','double','step','cross','snag'].includes(vote.key)
 if(struck)return named??'snag'
 if(twirl&&vote.accepted&&jumping)return vote.key
 if(rope&&underneath&&!named&&!c.twin&&!c.other)return 'basic'
 if(pulse&&vote.key==='double')return 'double'
 if(lunarWalk&&(vote.key==='moon'||longStride(s)))return 'moon'
 if(skip){
  if(explicit||thrown&&named||orbit&&named){
   if(named)return named
   // A count on the name of the action counts jumps. Only the
   // rope or the wrists turning twice can change it into a double.
   if(explicit&&/[一二三四五六七八1-8](?:回(?!転)|度|連|セット)/.test(s)&&!c.rotations)return 'basic'
   if(explicit&&/(?:とび|[跳飛]び|とび縄|跳び縄|短縄|跳縄|ロープ)(?:を)?[二2](?:回(?!転)|度|連)/.test(s))return 'basic'
   if(vote.key==='step'&&!c.alternate&&!c.swapLegs&&!/[交片足脚]互|[片足脚]ずつ|[足脚]を換え/.test(s))return 'basic'
   return vote.accepted&&jumping?vote.key:'basic'
  }
  if(thrown&&c.twin&&c.single&&!c.other)return 'double'
  if(vote.accepted&&jumping)return vote.key
 }
 if(c.brake&&!/走り過ぎ|走りすぎ|足元が消|宙を|空中で走/.test(s))return
 if(cliff&&edge&&beyond&&!c.other&&(c.legs||c.speed))return 'alarm'
 if(runway||boots||cliff&&(c.speed||c.beyond||vote.accepted)&&!jumping){
  if(satellite&&c.moon)return 'moon'
  if(!c.speed&&(c.airroad||c.space)&&/綿|飛び石|弾む|弾ん|ふんわり|ぽよ|もふ/.test(s))return 'moon'
  // An amusing ending requires an incident in the input. Nouns
  // like "road" and "running course" alone do not imply an accident.
  if(vote.key==='alarm'&&!cliff&&!c.surprise&&!c.flail&&!lost&&!beyond&&!panicCue.test(s))return c.lunar?'moon':'sprint'
  if(cliff&&!c.lunar&&!longStride(s)&&c.surprise)return 'alarm'
  if(vote.key==='moon'&&!c.lunar&&!c.bound&&!satellite&&/地[上面]|床/.test(s))return 'sprint'
  if(vote.accepted&&!jumping)return vote.key
  return cliff?'alarm':c.lunar||c.moon&&c.bound&&!c.speed?'moon':'sprint'
 }
}
export function strideAction(text){
 const s=readStride(text).split(negated).at(-1)
 if(!strideHint(s)||reject(s))return
 const c=strideCues(s)
 const key=classify(s,c)
 if(!key)return
 const skip=['basic','double','step','cross','snag'].includes(key)
 const plan=skip?'skip':'skyrun'
 const role=key==='snag'?skipStyle(s)??'basic':key==='alarm'?'sprint':key
 const landing=key==='snag'?'snag':key==='alarm'?'panic':undefined
 const changes=strideOptions(s,plan,role,landing)
 if(changes.error)return changes
 const patch={role1:role,landing1:landing,...changes}
 if(patch.role1==='basic'||patch.role1==='sprint')delete patch.role1
 return {motion:'routine',plan,...Object.fromEntries(Object.entries(patch).filter(([,v])=>v!=null))}
}

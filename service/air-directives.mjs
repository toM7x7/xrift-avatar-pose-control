// A number of jumps, a second impulse, and the number of turns in a
// single jump have different meanings. Preserve those values across edits.
import {onStage} from '../src/authoring/sky-basis.mjs'
import {skySettings,skyReplies} from './sky-controls.mjs'
import {isJet} from '../src/authoring/jet.mjs'
import {jetSettings} from './jet-controls.mjs'
import {matchesSignal,missingSignal,shieldKeys,armOnce,dropArmWords,overTime,signalEdit} from './hover-directives.mjs'
import {aerialMoves} from '../src/authoring/aerial.mjs'
import {routineText} from '../src/authoring/routine.mjs'

export const isAerial=id=>aerialMoves.includes(id)
export const hasAerial=plan=>!!plan?.split('-').some(isAerial)
const vertical=/(?:空を(?:蹴|踏)|宙いっぱい|飛[びぶんべ]|跳[びぶんべね躍]|ジャンプ|空中|[宙空]に|上空|離陸|着[地氷]|滞空|舞い上が|浮[くかいき])/
const rotation=/(?:スピン|旋回|回転|回[りるっ]|まわ[りるっ]|ターン|ひねり|くる[りんっく]|クル[リッンク]|[0-9一二三四五六七八九十]周|周[すし]|360[度°]|720[度°]|ピルエット)/
const suspension=/(?:[宙空](?:中)?に浮(?:い|かん)|[宙空](?:中)?(?:に|で)(?:しばらく|そのまま)?(?:留ま|とどま)|浮遊|ホバ(?:ー|リング)|反重力|無重力|浮上|滞空|空中(?:に|で)?(?:長く|しばらく|一瞬|長めに|そのまま)?(?:静止|停止|待機)|(?:浮[いきくか]|う[いきくか])(?:て|び)?(?:ながら|たまま|つつ|続け|ゆっくり)|ふわふわ(?:と)?(?:漂|回|まわ|浮)|宙(?:に|で)漂|(?:しながら|りながら|つつ)(?:ふわっ?と|静かに|ゆっくり|宙に|空中に|上空に){0,3}浮[いくかき])/
// The part and the spin have independent sides, in either word order.
// "膝は左" names a limb. "左へ回る" only sets direction.
const legSide=/([左右])(?:の)?(?:足|脚|膝|ひざ|もも|あし)/
const legTopic=/(?:蹴る|上げる|曲げる|引き寄せる)?(?:足|脚|膝|ひざ|もも|あし)(?:は|が|を使うのは)([左右])(?!(?:回|まわ|へ|に))/
const back=/(?:バック|バク|後宙|後方|後ろ|うしろ|背中(?:の方|側|から|向き)|背面|後頭(?:部)?|ばくちゅう)/
const sidePart=/(?:[両左右]?(?:手首|腕|手|肩|首|足首|腰|顔|指|肘|ひじ|膝|ひざ))(?:だけ)?(?:を|で|が|は|の)?(?:ぐるぐる|くるくる|ぐるり|大きく|ゆっくり|[0-9一二三]回)?(?:回[すしせ転]|まわ[すしせ]|くるくる|ぐるぐる)/
// Two numbered stages can describe a single airborne action. Do not
// merge two jumps separated by a landing or two independent directions.
function secondImpulse(s){
 return /[一1]段(?:目|ジャンプ|跳び|上が)?[、,]?(?:さらに|もう|続けて|それから|そして)(?:空中|上空|宙)(?:で|から)(?:さらに|もう)?[一1]段(?:目|ジャンプ|跳び|飛び|上昇)/.test(s)
}
export function namedAerial(s){
 if(secondImpulse(s))return 'boost'
 const inAir=vertical.test(s)
 // The direction *after* a push distinguishes a second lift from
 // extending the boot towards the viewer.
 if(inAir&&/(?:キック|蹴[っりる]|踏[みん]).{0,9}(?:さらに|もう一|再|二度|もっと|次の段|そのまま上).{0,7}(?:高|上|浮|跳|飛|離陸|ジャンプ)/.test(s))return 'boost'
 // A second impulse pushes off an invisible step. A front kick
 // extends a leg forward. Never treat a stationary kick as a jump.
 if(/(?:空中|飛び|跳び|ジャンプ|ジャンピング)(?:前|フロント|の|で)?(?:キック|蹴り|げり)|(?:飛び|跳び)蹴[っる]|飛びげり|とびげり|とび蹴り/.test(s)||
    inAir&&/(?:キック(?!ボード)|前蹴り)|(?:空中|(?:浮かび|ジャンプし|飛び|跳び)ながら|跳んで|飛んで)(?:で|に|から)?(?:[左右]の?(?:足|脚)(?:で|の))?(?:強く|思い切り)?蹴[るっり]|(?:前[方へに]?|正面[へに]?|まっすぐ|[左右]足で)(?:大きく|向かって|勢いよく)?蹴[りるっ]/.test(s))return 'airkick'
 if(/(?:滞空|空中|跳び上が|浮いた|浮いて|上昇|真上|頂点).{0,24}(?:もう[一1](?:度|段|回)|二度目の|さらに|再び).{0,7}(?:上昇|高[くい]|上が|上へ|踏[みん]|跳[ねびぶ]|飛[ぶび])/.test(s))return 'boost'
 // Rotation can describe an object the avatar is trying to dodge.
 if(/(?:足|脚|膝).{0,6}(?:しまい|たた|畳|引っ込|あげ|上げ)/.test(s)&&/よけ|避け|かわ|くぐ/.test(s))return 'tuck'
 if(/(?:背中|後頭部|後ろ)(?:の方)?(?:から|向きに|側へ|の方へ).{0,6}(?:一周|1周|一回転|1回転)/.test(s)&&/足|脚|頭|天井|地面|空/.test(s))return 'flip'
 if(/(?:バク|バック|後ろ?|前方?|後方|ばく)宙|(?:前|後)(?:方|ろ)?(?:フリップ|サマーソルト)|バックフリップ|フロントフリップ|(?<!宇)宙(?:返り?|がえり)|ちゅうがえり|ばくちゅう|サマーソルト|とんぼ返り/.test(s)||
    inAir&&/(?:前転|後転|縦(?:に|方向の)?回転|縦に.{0,5}(?:一周|1周|一回り|回[るっり]|まわ[るっり])|(?:頭|上半身).{0,4}(?:足|脚|靴|踵|下半身).{0,10}(?:入れ替|逆転|入れかえ)|反っ.{0,5}背中|背中(?:の方|側).{0,3}(?:一周|回)|肩から前に|前[ま回]わ?り|後ろ[ま回]わ?り|(?:前方?|後[ろ方]|うしろ)(?:に|へ)?(?:(?:ぐるり|くるん|ぐるん|くるり)(?:と)?)?(?:[1一](?:回転|周)|ひと回転)|前後に回|上下逆)/.test(s))return 'flip'
 if(/(?:[二2]段(?:階|目)?|ダブル)(?:で|の)?(?:ジャンプ|飛[びぶん]|跳[びぶん躍])|空中(?:ジャンプ|ブースト)|(?:空中?|宙)(?:を|で)(?:踏|蹴)(?:ん|っ)|ダブルホップ|2ndジャンプ/i.test(s))return 'boost'
 if(/(?:ゴム|バネ|スプリング|ボール|トランポリン|まり|弾力|弾性)/.test(s)&&/(?:跳ね|弾み|はね)(?:まわ|回)/.test(s)&&!/(?:[1-9一二三]回転|スピン|[左右]回り)/.test(s))return 'rebound'
 if(suspension.test(s)&&!sidePart.test(s))return 'levitate'
 if(!sidePart.test(s)&&(inAir&&rotation.test(s)||/^(?:(?:左|右)(?:回り(?:で)?|に|へ)?[一二12](?:回転|周)|[一二12]回転)(?=し|終|[、。,]|$)|(?:空中)?ピルエット|ジャンピングターン|[0-9一二三四五六七八九十]回転(?:して|する|のポーズ|したい|[!。]?)$|^(?:(?:左|右)(?:回り|に)?|高速)?(?:ダブル)?スピン(?:して|する)?$/.test(s)))return 'airspin'
 if(/(?:空中)?浮遊|ホバ(?:ー|リング)|反重力|無重力|浮上|空中(?:静止|停止|待機)|滞空|[宙空](?:中)?(?:へ|に|で)(?:ゆっくり|しばらく|ふわっ?と|ふわふわ)?(?:浮|う[いくか]|留ま|とどま|漂)|浮[かき]び?(?:上が|続け)|空を漂|^(?:ふわっ?と)?浮(?:く|いて|かぶ)$/.test(s))return 'levitate'
 if(/タックジャンプ|ニータック|抱え(?:跳び|飛び)|かかえこみ/.test(s)||inAir&&/(?:膝|ひざ|足|脚|腿).{0,8}(?:あご|アゴ|おでこ|折り?[畳た]|たた|畳|高く上げ|回収|収納|しまい込|引っ込|抱え|かかえ|引[いきっ]|胸|顎|お腹|寄せ)|(?:胸|あご|おなか).{0,6}(?:膝|ひざ)|抱え込/.test(s))return 'tuck'
 if(/スター(?:ジャンプ|跳び)|(?:エックス|X)(?:字)?ジャンプ/i.test(s)||inAir&&/(?:大の字|ヒトデ|ひとでの形|星(?:の)?(?:[形型字]|ポーズ|姿勢)|(?:手足|両腕|全身|体|身体)(?:を|で)星(?:のよう|みたい)|開脚|[Xx](?:字|の[形型]|を.{0,6}作)|(?:手足|手[とや]足|両手両足|両脚).{0,9}(?:開|ひら[いく]|広|伸|パー))/.test(s))return 'star'
 if(/(?:[二三23](?:度|回).{0,4}(?:はね|跳ね)|(?:はね|跳ね).{0,4}[二三23](?:度|回))/.test(s)&&/(?:水[面上]|水切り|石|ゴム|まり|弾力|ボール)/.test(s))return 'rebound'
 if(/(?:(?:ぽん|ポン|ボン|ボヨン|ぼよん|ぴょん|ピョン|トン|とん){2,}).{0,7}(?:しぼ|萎|[小弱低]さ?く|消え|減[りっ]|止ま|だんだん|次第に)|バウンド|バウンス|跳ね返(?:っ|る|り)|弾(?:んで|む)(?:跳|ジャンプ)|弾[んむ].*(?:[23二三][度回]|だんだん)|(?:[23二三](?:回|度)|次第に|だんだん|徐々に).*(?:弾[んむ]|はず[んむ])/.test(s))return 'rebound'
}

const countRe=/([0-9.]+|[一二三四五六七八九十百]+|ひと|ふた)(回転|回|周|度|°|段)(半)?/g
function number(n){
 return ({一:1,二:2,三:3,七百二十:720,三百六十:360,ひと:1,ふた:2})[n]??Number(n)
}
const invalid=message=>({error:message,choices:[]})
export function airOptions(id,s,base,layer){
 if(isJet(id)||onStage(id)){
  const settings=isJet(id)?jetSettings:skySettings
  const {patch,error,remove,body=s}=settings(id,s,base,layer)
  if(error)return invalid(error)
  const result=paceAndHeight(id,body,base,patch)
  if(result.error)return result
  for(const k of remove)delete result.intent[k]
  return {...result,note:routineText(result.intent),changed:!!(remove.length||Object.keys(patch).length)}
 }
 const edit=!!base,patch={}
 const spin=id==='airspin',flip=id==='flip',float=id==='levitate'
 // "一段の台" describes scenery. "二段ジャンプの二段目" still
 // describes two pushes, not two independent repetitions.
 const action=float&&!overTime(s)?(layer?layer.value:base?signalEdit(s,base):undefined):undefined
 if(action===null&&base&&!matchesSignal(s,base.signal1))return invalid(missingSignal)
 if(float&&armOnce.test(s)&&!['right','left',...shieldKeys].includes(base?.signal1))
  return invalid('片手で振るときと防御するときに、左右を入れ替えられます。')
 if(action==='pulse'&&/(?:片|右|左)(?:の)?(?:手|腕)(?:で|から)/.test(s))
  return invalid('浮遊中に放つ技は両手を使います。「両手で放つ」か、片手なら「左手を振る」を指定できます。')
 const limbText=float?dropArmWords(s):s
 const knee=(float||id==='airkick'||id==='boost')&&(s.match(legSide)??s.match(legTopic))
 const rest=(knee?limbText.replace(knee[0],''):limbText).replace(/空回り|目(?:が|も)回[りっる]|振り回[しす]/g,'')
 const turning=float&&(rotation.test(rest)||/反時計|時計回|[0-9一二三四五六七八九十]周|回って|ぐる|逆向|逆に|くるり/.test(rest))
 const halt=edit&&float&&/(?:回転|スピン|旋回)(?:は|を)?(?:なし|やめ|外|止め)|回らない/.test(rest)
 const count=[...s.matchAll(countRe)].filter((m,i,ms)=>{
  if(spin&&number(m[1])===1&&['度','回'].includes(m[2])&&/^(?:の)?(?:踏み切り|ジャンプ|跳躍|離陸)/.test(s.slice(m.index+m[0].length)))return false
  if(id==='boost'&&number(m[1])===1&&m[2]==='段'&&secondImpulse(s))return false
  if(id==='rebound'&&number(m[1])===1&&/[度回]/.test(m[2])&&/^.{0,8}(?:ごと|毎|たび|度)に/.test(s.slice(m.index+m[0].length)))return false
  if(id==='boost'&&number(m[1])===1&&/もう$/.test(s.slice(0,m.index))&&/段|回|度/.test(m[2]))return false
  if(id==='boost'&&m[2]==='度'&&number(m[1])===2&&s[m.index+m[0].length]==='目')return false
  if(m[2]!=='段'||id!=='boost')return true
  if(number(m[1])===1&&/台|足場|階段|ステップ/.test(s))return false
  return !(i&&number(m[1])===2&&ms[0][2]==='段'&&number(ms[0][1])===2&&s[m.index+m[0].length]==='目')
 })
 if(count.length>1||count.some(m=>m[3]||m[1].includes('.'))||/半回転|回転半/.test(s))return invalid('空中スピンは1回転と2回転、宙返りは1周を選べます。')
 if(count.length){
  const [,n,unit]=count[0],v=number(n)
  if(spin||turning||float&&edit&&base.spin1){
   const turns=/[度°]/.test(unit)&&v>=90?v/360:v
   if(![1,2].includes(turns)||unit==='段')return invalid('空中スピンは1回転か2回転を指定してください。')
   patch.turns1=String(turns)
  }else if(id==='rebound'){
   if(![2,3].includes(v)||!['回','度'].includes(unit))return invalid('弾んで跳ねる回数は2回か3回です。')
   patch.beats1=String(v)
  }else if(!(id==='boost'&&unit==='段'&&v===2||v===1&&unit!=='段'||flip&&v===360&&/[度°]/.test(unit))){
   return invalid('この技は1場面に1回です。続ける場合は「前宙→後ろ宙」のように書けます。')
  }
 }
 if(id==='rebound'&&!count.length){
  // A repeated sound can be the counter. Count whole syllable groups
  // only when the request is already identified as a rebound.
  const syllables=s.match(/(?:[ぽぼポボ][よょョヨー][んン]|[ぽぼポボ][んン]|ぴょん|ピョン)(?:っ|ッ)?/g)
  if([2,3].includes(syllables?.length))patch.beats1=String(syllables.length)
 }
 const paired=rest.replace(/左右の?(?=ひざ|膝|脚|足|腕|手)/g,'両')
 const sideText=id==='airkick'&&knee?s.replace(/[左右](?:手|腕)(?:を|で)?/g,''):paired
 const left=/左|反時計/.test(sideText),right=/右|(?<!反)時計回/.test(sideText)
 if(left&&right)return invalid('左か右のどちらかを指定してください。')
 const reverse=edit&&/反対|逆回|逆向|反転|逆に/.test(limbText)
 if(spin){
  if(reverse||left||right)patch.look1=(reverse?base.look1!=='left':left)?'left':'right'
  if(/ダブル|二重/.test(s))patch.turns1='2'
 }else if(flip){
  if(!edit||reverse||back.test(s)||/前|フロント/.test(s))
   patch.flip1=(reverse?base.flip1!=='back':back.test(s)||/後転/.test(s))?'back':'front'
 }else if(id==='airkick'){
  const leg=knee?.[1]
  if(reverse||leg||left||right)patch.hand1=(reverse?base.hand1!=='left':leg?leg==='左':left)?'left':'right'
 }else if(float||id==='boost'){
  if(knee)patch.hand1=knee[1]==='左'?'left':'right'
  if(float){
   const flipDirection=reverse&&!/(?:膝|足|脚|ひざ)/.test(rest)
   const prior=base?.spin1
   if(!halt&&(turning||patch.turns1||prior&&flipDirection)){
    const ccw=flipDirection?!prior?.startsWith('left'):left||!right&&prior?.startsWith('left')
    const turns=patch.turns1??(/ダブル|二重/.test(rest)?'2':prior?.at(-1)??'1')
    patch.spin1=(ccw?'left':'right')+turns
   }else if(!knee&&!halt&&(reverse||left||right)){
    patch.hand1=(reverse?base.hand1!=='left':left)?'left':'right'
   }
   delete patch.turns1
   if(/長[くめい]|ゆっくりとどま|しばらく|長時間/.test(s))patch.hold1='long'
   if(/短[くめい]|一瞬|すぐ降/.test(s))patch.hold1='short'
  }else if(reverse||left||right)patch.hand1=(reverse?base.hand1!=='left':left)?'left':'right'
 }
 const result=paceAndHeight(id,s,base,patch,action)
 if(result.error)return result
 const {intent}=result
 if(halt)delete intent.spin1
 if(action===null)delete intent.signal1
 else if(action)intent.signal1=action
 return {intent,source:'direct',note:routineText(intent),editing:edit,changed:halt||action!==undefined||Object.keys(patch).length>0}
}

function paceAndHeight(id,s,base,patch,action){
 const float=id==='levitate'
 const slow=/ゆっくり|スロー|遅[いくめ]|ゆったり|のんびり/.test(s)
 const fast=/素早|すばや|高速|速[いくめ]|早[くめ]|機敏/.test(s)
 // A high guard and a low hover are compatible. Leave height words
 // attached to the hand out of the flight amplitude.
 const body=action?s.replace(/(?:手|腕|掌|手のひら)(?:の位置|の方)?(?:を|は|だけ)?(?:少し|ちょっと|もっと|一番)?(?:高[いくめ]|低[いくめ]|たか[くめ]|ひく[くめ])(?!(?:飛|浮|跳))/g,''):s
 const high=/たか[くめ]|高[いくめ]|高さ(?:は|も|を)?(?:上|出し|出す|増や)|大き[いくめ]|豪快|全力|派手(?:に|な|め)/.test(body)
 const low=/ひく[くめ]|低[いくめ]|高さを下|小さ[いくめ]|控えめ|小刻み|浅く/.test(body)
 if(slow&&fast||low&&high)return invalid('同じ場面に異なる速さや高さが指定されています。')
 if(slow||fast)patch.rate1=slow?'slow':'fast'
 if(high||low)patch.size1=high?'strong':'soft'
 if(!float){
  if(/(?:着地|着氷|降り).{0,5}(?:やさし|優し|ソフト|丁寧|ていねい|そっと|慎重|静か)|(?:優しく|やさしく|ソフトに)(?:着地|着氷|降り)|柔らか|やわらか|(?:ふわっ?と|ふんわり)(?:した)?(?:着地|降り)|そっと(?:着地|[降お]り)|深く着地|着地.*深く|(?:静か|慎重|ていねい|丁寧)に(?:着地|降り)/.test(s))patch.landing1='soft'
  if(/着地.*(?:標準|普通|元に)/.test(s))patch.landing1='normal'
 }
 const intent={motion:'routine',plan:id,...base,...patch}
 return {intent,source:'direct',editing:!!base}
}

export function airReplies(r){
 if(onStage(r.plan))return skyReplies(r)
 const height=r.size1==='strong'?'もう少し低く':'もっと高く'
 const landing=r.landing1==='soft'?'着地を標準に':'着地を柔らかく'
 const pace=r.rate1==='fast'?'踏み切りをゆっくり':'踏み切りを速く'
 switch(r.plan){
 case 'airdash':return ['反対側へ',height,landing]
 case 'glide':return ['反対の拳で',r.spin1?'逆回りに':'左へロール',r.spin1?'ロールを外す':landing]
 case 'airswim':return [r.beats1==='2'?'3回泳ぐ':'2回泳ぐ',r.recoil1?'そのまま降りる':'肩をすくめる',r.rate1==='slow'?'速く':'ゆっくり']
 case 'airspin':return [r.turns1==='2'?'1回転に':'2回転に','反対回り',landing]
 case 'flip':return [r.flip1==='back'?'前向きに':'後ろ向きに',height,landing]
 case 'levitate':return [r.hold1==='long'?'短めに':'長めに',r.signal1?
   ['left','right',...shieldKeys].includes(r.signal1)?'反対の手で':'手振りに変更':'右手を振って',r.spin1?'逆回りに':'左に一周']
 case 'rebound':return [r.beats1==='2'?'3回に':'2回に',height,r.rate1==='slow'?'速く':'ゆっくり']
 case 'airkick':return ['反対の足で',height,landing]
 case 'boost':return ['反対の手で',height,landing]
 default:return [height,pace,landing]
 }
}

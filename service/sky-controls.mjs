import {isSkyBeat} from '../src/authoring/sky-basis.mjs'

const side=c=>c==='左'?'left':'right'
const reverse=x=>x==='left'?'right':'left'
const amount=x=>String(Number(x)||'〇一二三四五六七八九十'.indexOf(x))
const singleTrip=/[一1]回[転り]|[一1]周|360度|ひと回[転り]|一巡/
const turn=/[回廻][転りるっ]|スピン|[捻ひ]ね|[ま回]わ[るりっ]|[くぐクグ][るル]|旋回|時計|一周|1周|一回転|逆回|360度/
const overhead=/頭上|てっぺんで|頭のてっぺん|頭(?:の|ん)?[上う]|頭より上|頭より高|天高|オーバーヘッド|万歳|バンザイ|天に向|手(?:の位置|の高さ)?[をはが]?(?:もう少し|もっと)?(?:上[でへにげ]|高[めく])|高[めい]の?(?:所|ところ|位置)[での]|上[でに]手|真上で|overhead/
const front=/胸|むね|ハート|あごの下|顎の下|顔の真下|みぞおち|鳩尾|首[元の]|襟元|正面|[体目顔胴身]の?前|手元|チェスト|バスト|心臓|手(?:の位置|の高さ)?[をはが]?(?:もう少し|もっと)?(?:下[でへにげ]|低[めく])|低[めい]の?(?:所|ところ|位置)で|chest/
const noTurn=/(?:回転|スピン|ひねり)(?:を|は)?(?:やめる|止め[るて]|外[すし]|なし|なく[しす]|不要)|回ら[ずな]/
const removeHeight=/(?:[両の]*手|掌|拍手|クラップ|手拍子|両腕)(?:の位置|の高さ)?(?:[はをがで]|だけ)?(?:もっと|もう少し)?(?:低[くいめ]|高[くいめ])(?!(?:飛|浮|跳|ジャンプ))|(?:高[めい]|低[めい])の?(?:所|ところ|位置)[でのに](?=.{0,4}(?:[手掌]|拍手|クラップ))|(?:胸|肩|顔|頭)(?:の|より)(?:高さ|高[いくめ]|低[いくめ])/g
const limb=/([左右])の?(?:足|脚|ひざ|膝|かかと|踵)|(?:蹴[るり]足|上げる膝|膝|ひざ|脚|足)(?:だけ|の方)?[はをがも]?([左右])(?!(?:へ|に)?[回廻][転り])/
const heading=/([左右])(?:の?方向|方)?(?:向き|まわり|回り|側|廻り|方向(?:へ|に)|(?:(?:へ|に)(?:と)?(?:小さく|大きく|ぐるっと|くるりと|ゆっくり)?(?:[1一]回[転り]|[1一]周)?(?:回|[くぐクグ]る?|まわ|スピン|ひね|旋回|[一1](?:周|回転)|ターン))|(?:[一1]回)?[回旋]転)|(?:回転(?:方向)?|向き|回る方向|回る方|方向|スピン)(?:だけ)?(?:を|は|[がに])?([左右])(?!(?:の)?(?:膝|脚|足|ひざ))/
export const clearSkySpin=s=>noTurn.test(s)
export function skySettings(id,s,base,key){
 const beat=isSkyBeat(id),hover=id==='floatbeat'
 const patch={},remove=[]
 const leg=s.match(limb)
 const foot=leg?.[1]??leg?.[2]??(!beat?s.match(/([左右])で[蹴け]/)?.[1]??s.match(/([左右])(?:の)?(?:回し蹴り|まわしげり|キック|蹴り|の飛び蹴り)/)?.[1]:null)
 const plain=foot?s.replace(limb,'').replace(/([左右])(?=(?:の)?(?:回し蹴り|まわしげり|蹴り|キック))/,''):s
 const h=plain.match(heading)
 const ccw=/反時計|逆時計/.test(plain)
 const direction=ccw?'left':/時計/.test(plain)?'right':h?side(h[1]??h[2]):
  !foot&&/^(?:もっと|今度は)?[左右](?:に|へ|で)?(?:して)?$/.test(plain)?side(plain.match(/[左右]/)[0]):null
 if(/[左右](?:手|腕)|片手で/.test(s)&&!/左右の?手|左手と右手|右手と左手/.test(s))
  return {error:beat?'空中の拍手は両手を使います。':'回し蹴りの向きと、蹴る足を左右別々に選べます。'}
 const spins=plain.match(/(\d+|[〇一二三四五六七八九十]+)(?:回転|周(?!囲))/)
 if(spins&&amount(spins[1])!=='1'||/(?:\d{2,}|[百千])度/.test(s)&&!s.includes('360度'))
  return {error:'この技で回れるのは1周です。回転だけなら「空中で2回転」も選べます。'}
 if(beat){
  const countText=s.replace(/[一1](?:度|回)(?:の|だけ)?(?=飛[びぶん]|とび|跳[ぶねびん躍]|ジャンプ)/g,'').replace(/(?:ジャンプ|跳躍|飛び上がり)(?:[一1]発|[一1]回(?!転)|は一度)/g,'').replace(/(?:(?:\d+|[一二三四五六七八九十]+)度(?:だけ)?(?:回[っるり]|まわ)|(?:\d+|[一二三四五六七八九十]+)回[転り]|360度|一度に|一度のジャンプで)/g,'')
  const counts=[...countText.matchAll(/(\d+|[〇一二三四五六七八九十]+)(?:回(?![転り])|度(?!目)|つ|発|拍(?!手が)|連(?:続|打)?|クラップ|[かヶ]い)/g)].map(m=>amount(m[1]))
  if(new Set(counts).size>1)return {error:'同じ拍手に異なる回数が指定されています。'}
  const n=counts[0]??(/トリプル|さんかい|みっつ|(?:パン|ぱん|パチン|ぱちん|パンッ|ぱんっ){3}/.test(s)?'3':
   /ダブル|にかい|ふたつ|二つ|(?:パン|ぱん|パチン|ぱちん|パンッ|ぱんっ){2}|[ぱパ][ちチ][ぱパ][ちチ]/.test(s)?'2':/ひとつ|いっかい|一つ/.test(s)?'1':null)
  if(n){
   if(!['1','2','3'].includes(n))return {error:'一度の滞空中に手を合わせる回数は1〜3回です。'}
   patch.beats1=n
  }
  const low=front.test(s),high=overhead.test(s)
  if(high&&low)return {error:'拍手の位置は「胸の前」「頭の上」のどちらか一つにできます。'}
  const location=high?'above':low?'chest':key?.endsWith('high')?'above':key?.endsWith('chest')?'chest':null
  if(location&&(base||location!==(hover?'chest':'above')))patch.meet1=location
  if(!hover&&(foot||turn.test(s)&&!noTurn.test(s)))return {error:'膝を上げて回りながらの拍手は「浮きながら回転して拍手」で試せます。'}
 }else if(noTurn.test(s))return {error:'まっすぐ蹴るなら「ジャンプキック」と指定できます。'}
 if(hover||!beat){
  if(foot)patch.hand1=side(foot)
  if(/(?:反対|逆)(?:側)?の?(?:足|脚|膝|ひざ)|(?:蹴る足|足|脚|膝|ひざ)(?:を|は)?(?:反対|逆|入れ替え)/.test(s))
   patch.hand1=reverse(base?.hand1)
  const swap=/(?:逆|反対)(?:向き|[回廻]り|まわり|方向|回転)|(?:回転|向き)(?:方向)?[をは]?(?:逆|反対)/.test(s)
  const previous=hover?base?.spin1?.slice(0,-1):base?.look1
  const yaw=swap?reverse(previous):direction
  if(!beat&&yaw)patch.look1=yaw
  if(hover&&noTurn.test(s))remove.push('spin1')
  else if(hover&&(yaw||turn.test(plain)||singleTrip.test(plain)))patch.spin1=(yaw??previous??'right')+'1'
 }
 return {patch,remove,body:beat?s.replace(removeHeight,''):s}
}

export function skyReplies(r){
 if(r.plan==='spinkick')return ['反対の足で','逆回りに',r.landing1==='soft'?'着地を標準に':'着地を柔らかく']
 const chest=(r.meet1??(r.plan==='floatbeat'?'chest':'above'))==='chest'
 return [chest?'頭の上で':'胸の前で',r.beats1==='3'?'2回に':'3回に',
  r.plan==='floatbeat'?r.spin1?'回転を外す':'左に一周':r.size1==='strong'?'もう少し低く':'もっと高く']
}

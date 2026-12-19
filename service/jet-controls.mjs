// The roll axis and the leading hand are independent. Air-dash uses
// a lateral target. Swimming counts strokes, not take-offs.
import {isJet} from '../src/authoring/jet.mjs'
const digit=n=>({三百六十:360,一:1,二:2,三:3,ひと:1,ふた:2,み:3}[n]??Number(n))
export const removeSource=s=>s.replace(/[左右](?:側|斜め)?(?:[前後]|真横|方向)?(?:方)?から(?=.{0,27}(?:右|左)(?:へ|に|側))/g,'')
const direction=s=>s==='左'?'left':'right'
const flip=d=>d==='left'?'right':'left'
const reverse=/反対|逆(?:向|側|[回ま]|方向|[ねひ])|左右反転/
const hand=/([左右])(?:の|側の)?(?:腕|手|こぶし|拳)|(?:腕|手|こぶし|拳)(?:は|を|だけ|の向きを)?([左右])/g
const turns=/上下(?:を)?(?:逆|反転)|寝返り|(?:へそ|ヘソ|お腹|おなか|腹|背中).{0,8}(?:向け|[上空]に)|背面|仰向け|ロール|捻|ひね|きり[も揉]み|[錐桐]揉|キリモミ|スクリュー|らせん|螺旋|横転|回転|(?<!飛び)回[っりる]|ねじ[りるっ]|一周|[0123]周|ドリル|スピン|ぐるり|くるり/
const clearSpin=/(?:ロール|横転|回転|ひねり|スピン)(?:を|は|の)?(?:なし|やめ|外|消|無[し効]|いらない|要らない|不要|しな(?:い|く|かった)|せず|抜[きい])|(?:回転|ロール)を?止め|回ら[なず]|ひねら[なず]|ひねりなし/
const clearShrug=/(?:肩(?:を?すくめる)?|お手上げ|オチ|失敗|すくめ)(?:は|を|の)?(?:やめ|外|なし|な[いく]|無[し効]|いら[なず]|要ら[なず]|不要|抜)|すくめ(?:ず|ない|なく)|普通に(?:降り|おり|泳)|ゆっくり降り|ふつうに降り|そのまま降り|そのままおり/
export const resetJetEffect=s=>clearSpin.test(s)||clearShrug.test(s)
const simple=s=>s.replace(/^(?:の|だけ|もう少し|ちょっと|もっと|今度は|そのまま|方向[はを]|回数[はを]|泳ぐ回数[はを])*/,'')
export function jetEditTarget(s,id){
 if(!isJet(id)||s.length>36||/新しく|交換|入れ替|追加|替え|変えない|最後に|次に|てから|を見て|辞儀|ジャンプ|跳[びぶ]|着地して|拍手|踊|土下座|転倒|[⇒→。]/.test(s))return false
 const part=simple(s)
 if(id==='glide')return turns.test(part)||clearSpin.test(part)||/^(?:[左右]|反対|逆|拳|こぶし|手|腕|先頭の|突き出す)/.test(part)
 if(id==='airdash')return /^(?:[左右]|反対|逆|行き先|飛ぶ方|横に)/.test(part)
 return clearShrug.test(part)||/肩|お手上げ|オチ|失敗|泳|かき|[0-9一二三四五六七八九十]+回/.test(part)
}
const bad=error=>({error})
export const noRoll=clearSpin
export const noShrug=clearShrug
export function jetSettings(id,s,base,interpretation){
 const patch={},remove=[]
 s=s.replace(/(?:ひだり|ヒダリ)(?=[へにの側手腕拳回向こ])/g,'左').replace(/(?:みぎ|ミギ)(?=[へにの側手腕拳回向こ])/g,'右')
 if(/低空|低高度/.test(s))patch.size1='soft'
 if(/(?:[光音]速|猛スピード|急い[でだ]|急加速|超[高特]速|[急超]スピード)/.test(s)&&!/スロー|ゆっくり/.test(s))patch.rate1='fast'
 if(/着地.{0,13}(?:静か|そっと|優し|やさし|音を立てず)/.test(s))patch.landing1='soft'
 const counts=[...s.replace(/(?:もう)?一度(?:だけ|目)?(?=(?:うつ[ぶ伏]|[背腹]面|仰向け))|一周して元に戻|同じ[場所]+を/g,'').matchAll(/([0-9.]+|[一二三四五六七八九十百]+|ひと|ふた|み)(回転|回|周|°|度|かき|掻き|ストローク)(半)?/g)]
 if(id==='airswim'){
  const ns=counts.map(([,n,unit,half])=>half||/°|周|転/.test(unit)?0:digit(n))
  if(ns.some(n=>![1,2,3].includes(n))||new Set(ns).size>1)return bad('泳ぐ回数は1〜3回から一つ選べます。')
  if(ns.length)patch.beats1=String(ns[0])
  const setback=/距離が?縮まら|スタートゲート|水[はが]抜か|[泳漕掻こか]い[でて]も.{0,8}最初/.test(s)||/(?:のに|はずが|けど|たが|ところが|たのに|と思ったら).{0,18}(?:元[にの]|出発|最初|[同一]じ|空気|水より|より後ろ|[動進]か?[なず]|そのまま|まだ|[戻帰]っ|ここ[はが]|手応え|てごたえ|[来き]た場所)/.test(s)
  if(clearShrug.test(s))remove.push('recoil1')
  else if(setback||interpretation==='flounder'||/両[手腕]を?(?:開[くい]|広げ|ひら|ひろげ).{0,3}$|より後ろ|恥ずかし|[水空]中じゃない|思い出[すし]|万策|肩を?[竦す]|お手上げ|失敗|前に?進(?:せず|[めま]ん)|(?:全く|まったく|一歩も|[距離量]|[進記]録).{0,4}(?:0|ゼロ|変わら|進ま|動か)|足踏み状態|動[いけ]て?な|水(?:[がは]?(?:ない|無い))|[こ漕]いでも|[景風]色が変わら|のになんで|届かない|前進(?:できな|なし)|オチを?[つ付]|[手掌]を?返[しす]|進[まめ](?:ない|ず)|降参|キョトン|困惑/.test(s))patch.recoil1='shrug'
  if(/(?:右|左|反対|片)(?:の)?(?:手|腕|脚|足)(?:だけ|で|に)/.test(s))return bad('平泳ぎは両腕と両脚をそろえて泳ぎます。')
 }else{
  if(counts.some(([,n,unit,half])=>half||!(digit(n)===1||id==='glide'&&digit(n)===360&&/[°度]/.test(unit))))return bad(id==='glide'?'水平飛行中のロールは左右どちらかへ1周できます。':'空中ダッシュは1場面に1回です。')
  if(id==='airdash'){
   const aim=removeSource(s)
   const dirs=[...aim.matchAll(/([左右])(?![手腕足脚拳])/g)].map(m=>m[1])
   if(new Set(dirs).size>1)return bad('ダッシュする方向を左か右のどちらかで指定してください。')
   if(dirs.length)patch.look1=direction(dirs[0])
   else if(base&&reverse.test(s))patch.look1=flip(base.look1)
  }else{
   const hands=[...s.matchAll(hand)].map(m=>m[1]??m[2])
   const rest=s.replace(hand,'').replace(/(?:反対|逆)の?(?:手|拳|腕)/g,'')
   const dirs=[...rest.matchAll(/[左右]/g)].map(m=>m[0])
   if(new Set(hands).size>1||/両(?:[手腕拳]|方の拳).{0,4}(?:前|伸ば|突き出)/.test(s))
    return bad('水平飛行で前に伸ばす拳は左か右のどちらかを選べます。')
   if(new Set(dirs).size>1&&!/左右反転/.test(rest))return bad('ロールの向きは左か右を一つ選んでください。')
   if(hands.length)patch.hand1=direction(hands[0])
   if(base&&/(?:反対|逆)の?(?:手|拳|腕)/.test(s))patch.hand1=flip(base.hand1)
   const shouldSpin=turns.test(rest)||interpretation==='roll'||base?.spin1
   if(clearSpin.test(s))remove.push('spin1')
   else if(shouldSpin&&(dirs.length||!base?.spin1||reverse.test(rest))){
    const reverseRoll=base&&reverse.test(rest)
    const d=reverseRoll?flip(base.spin1?.slice(0,-1)):direction(dirs[0])
    patch.spin1=d+'1'
   }else if(!shouldSpin&&dirs.length)patch.hand1=direction(dirs[0])
  }
 }
 return {patch,remove}
}

// The learned ranker decides which action and which palm level fit a
// phrase. Do not borrow a hand clap from the audience or treat an
// instruction changing the feet as a change of rotation.
import {blocksMotion} from '../planner/text-guard.mjs'
import model from './sky-model.json' with {type:'json'}
import {airOptions} from './air-directives.mjs'
import {cueRanker} from './packed-scorer.mjs'
import {performanceText} from './sky-events.mjs'
import {skyFeatures,skyRoles} from './sky-features.mjs'

export const rankSky=cueRanker(model,skyFeatures)

const noAction=/(?:役|ジャンプ)を.{0,6}任せ|合わせない|(?:手拍子|拍手)が?合図|合図は|帰還に|(?:[羽鐘鈴旗物]|羽根|ベル)[をに].{0,5}(?:[叩打鳴]|たた)(?!らす(?:みたい|よう)|く(?:みたい|よう))|(?:回転|スピン)を?入れ(?:ず|ない)/

export function skyAction(s){
 // A bounce or a burst can make the sound ポン without using hands.
 if(/ポン|ぽん/.test(s)&&!/[手掌]|クラップ|[ぱパ][んン]/.test(s))return
 s=performanceText(s)
 if(noAction.test(s))return
 if(/拍手を?(?:贈|送|頂|もら|浴び|受け|いただ|くれ|され)|拍手ひとつ|手を叩いてくれ|(?:仲間|相手)が[手拍]|(?:周囲|子供たち|皆|みんな|[来観]客席?|[友先]人?|友達|先輩|誰か|観衆|周り|ライバル)(?:から|は|が).{0,14}(?:拍手|手を叩|手をたた|手拍子)|拍手[にで]迎|拍手を聞|拍手が聞|拍手が起|拍手[のに]包|拍手する中|拍手したのは|[いっん]たら(?:子|[友仲他]人?|誰|みん|皆)|自分で自分に|したら.{0,12}(?:自分(?:で|に)|拍手[すし])|持ち上げた|滑走|コート|[足脚]を軸に/.test(s))return
 const {conflicts,cues,combine,rotate,drift,reach,evidence}=skyRoles(s)
 const [observer,denial,later,prop]=conflicts
 if(denial||later||blocksMotion(s))return
 if(prop&&!/左手と右手|右手と左手/.test(s))return
 if(observer&&!/みたい|のよう|気分|に(?:なりき|化け)|つもり|ごっこ/.test(s))return
 const other=/前[宙転]|宙返|後ろ?宙|バック?宙|バク宙|フリップ|大の字|[二2]段|ジャンプ[台傘]|逆さ|でんぐり|跳び箱|バウンド|飛行機|膝を抱|空中ダッシュ|[前後]方回転|平泳ぎ|空中回避|空[をに]飛|空中ブランコ|両手[両足]*を?広|スカイダイビング|飛び込み|キックボード/.test(s)
 if(other)return
 const clap=combine||reach&&cues.applause||cues.applause&&cues.pause
 const kick=rotate||cues.round||cues.whorl&&cues.kick
 if(!kick&&(cues.kick||/足[蹴技]|キック/.test(s)))return
 if(!kick&&!cues.same&&!drift&&/回転|回る|一周|スピン/.test(s))return
 if(!(kick||clap)||/空中分解|空中戦の[解説]|相手とハイタッチ|床を叩|[手指]を振|指鳴ら|片手で|拍手喝采|手の甲を|お腹を|叩かれ|ジャンプ台/.test(s))return
 if(!kick&&!evidence[6]&&!cues.applause&&!/(?:[ぱパポぽ][んンちチ]|拍を取|ハイタッチ|打ち合わせ|両手を合わ)/.test(s))return
 const scores=rankSky(s),none=scores.find(r=>r.key==='ground').score
 for(const {key,score} of scores){
  if(key==='ground')continue
  if(score<.19)return
  const spin=key==='spinkick',hover=key.startsWith('float')
  if(spin?!kick:!clap)continue
  if(!spin&&drift!==hover&&!(drift&&!hover&&!cues.jump&&combine))continue
  const direct=spin?rotate||cues.round:combine
  if(none-model.margin*score>model.threshold&&!(direct&&score>.32&&!conflicts.some(Boolean)))continue
  if(!spin&&/(?:膝|[足脚股]|ひざ|もも)の?(?:[下裏]|した)|背(?:中|後)|お尻の下/.test(s))
   return {error:'今は胸の前と頭の上で拍手できます。',choices:[]}
  return airOptions(spin?'spinkick':drift?'floatbeat':'skybeat',s,undefined,key)
 }
}

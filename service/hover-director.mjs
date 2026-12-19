// A small fourth ranker chooses only among gestures that can share the
// existing airborne interval. A different character and a later event
// are handled by the scene director before asking this question.
import model from './signal-model.json' with {type:'json'}
import {cueRanker} from './packed-scorer.mjs'
import {signalFeatures,signalCues,signalScope,signalRoles} from './signal-features.mjs'
import {flightRole} from './flight-language.mjs'
import {shieldSide,explicitSignal,gestureArm,overTime,unsupportedWhile} from './hover-directives.mjs'

export const rankSignal=cueRanker(model,signalFeatures)
const floating=/(?:浮遊|浮上|浮[いくかき]|空中|滞空|宙(?:[でにを]|から)|(?<![架青虚])空で|反重力|無重力|ホバ|空に|漂[いっう]|空から|空の上|ぷかぷか|宇宙遊泳|重力(?:を|が|の|から)|重さが|無重|空をふわ|上空|低空|宙ぶらりん|雲(?:から|の上[でか])|天空から|雲間|中空|飛んで(?:い?る|い?た)(?!.{0,8}(?:ボール|もの|人|友|物|相手|仲間|風船|鳥|機体)))/
export function freeFall(s){
 // Losing support becomes a hover with scrambling hands only when
 // panic is also present. A calm fall and a landing stay separate.
 return /(?:引力|重力|足場|足元(?:の床)?|足下|床|地面|地板)(?:を|が|から)?(?:突然|急に|一瞬で)?(?:失[いうっ]|なくな|消え|抜け|無くな)/.test(s)&&
   /(?:あたふた|あわて|ジタバタ|じたばた|パニック|慌て|ワタワタ|手足を泳が|必死に?もが)/.test(s)&&
   !/(?:静か|慌てず|落ち着|立て直|踏ん張|着地|落下|降り|平気|落ち[てる]|見[てた守]|眺め|演技を見|助け|支え)/.test(s)
}
export function hoverContext(s){
 if(freeFall(s))return true
 const {fly,passive,spectate,defend}=flightRole(s)
 if(/(?:空|雲[間海]|大空|上空|空高く|空の上)(?:に|で|を)(?:ただよ|漂|舞[ういっ]|浮|飛[ぶびん])/.test(s)&&
    /(?:羽ばた|はばた|翼|両翼|羽根?を)/.test(s)&&!spectate)return true
 if(/(?:腕|手)(?:の力)?だけで(?:大空を|空を)?飛[びぶんべ]/.test(s))return true
 if(defend&&/(?:[空宙上](?:へ|に)(?:ふわ|フワ|浮|ゆっくり|飛)|浮力で|空の(?:守|騎士|番人|ヒーロー|戦士|守護)|空飛ぶ|空を飛|空の上|空から|飛行中)/.test(s))return true
 if(/(?:鳥|[アあ][ヒひ][ルる]|ヒヨコ|ペンギン|カラス|蝶|蝙蝠|コウモリ|ドラゴン|翼)(?:みたいに|のように|になって|の|で|を使って)(?:大空を|空を)?飛[ぶびん行翔]/.test(s)&&
    !/(?:教え|見[送守て]|撮影|原理|説明|仕組み)/.test(s))return true
 return fly&&!passive&&!spectate&&/(?:羽ばた|はばた|ハバタ|飛[ぶびん行べ]|飛翔|空[をにへ]|上昇|舞[いっう]|離陸)/.test(s)||
    floating.test(s)||/(?:ふわ[っり]|ふんわり|フワリ)/.test(s)&&/膝|ひざ|重力|上昇/.test(s)
}
const elsewhere=/(?:飛んでくる|[をに]見上|地上から|見上げ|[弾球]が|[客仲人友].{0,6}くれ(?!な)|跳び|ジャンプ|宙返り|キック|ダンス|踊|パンチ|お辞儀|会釈|土下座|拍手|バンザイ|一礼|地団駄|寝転|[止と]まったまま地上|物語|方法|動かない|何も(?!振ら|ふら)|だけでいい)/
// Use confidence only when the words refer to the performer in the air.
// A literal action or side is authoritative. With no side, large public
// greetings can use both arms, while a quiet one may stay one-handed.
export function planSignal(s,named,literalOnly=false){
 if(named&&named!=='levitate'&&named!=='airspin')return
 // On a cloud or a board the feet still have support. Keep the
 // adjustable ride unless the user explicitly leaves that surface.
 if(/(?:雲|ボード|板|台)(?:の上|に乗っ)/.test(s)&&/(?:バランス|揺れ|踏ん張)/.test(s)&&
    !/(?:上から|から)(?:離れ|跳|飛)|浮遊|空中で|滞空|ホバリング/.test(s))return
 const motif=flightRole(s)
 const isElsewhere=elsewhere.test(motif.defend?s.replace(/飛んでくる|[弾球]が|(?:パンチ|キック)(?=(?:を|から|に対して))/g,''):s)
 if(!hoverContext(s)||isElsewhere||overTime(s)||unsupportedWhile.test(s))return
 if(motif.fly&&/(?:上空|空|宙).{0,8}(?:飛[ぶん]|舞う|漂う)(?:鳥|機体|生き物|人|仲間|蝶).{0,8}を(?:手で|腕で|目で|見|真似|まね)|(?:鳥|ちょうちょ|蝶|仲間)(?:が|の).{0,10}(?:をまね|のを真似|のを見)|(?:地面|床)(?:の上)?(?:に立|で)|地上から|左右の手を交互/.test(s))return
 if((motif.fly||motif.defend)&&/(?:[仲友]達|仲間|友人|相手|敵|誰か|飛行機|ロボット|選手|人)(?:は|が|の).{0,20}(?:張っ|羽ばた|はばた|守っ|守[るり]|ガードす|防御す|防い|ブロックし|かばっ)(?:てくれ|たの|てい[るた]|のを|姿)|空(?:中|に).{0,6}(?:シールド|バリ[アヤ]|盾)(?:に|を狙)|(?:鳥|蝶|飛ぶ人|相手|空中の人|龍|竜).{0,10}(?:を見|を眺|を撮|を目で追|を応援|に手を振)/.test(s))return
 // Loss of support can motivate frantic movement. Do not confuse
 // it with a carefully specified still pose or an actual landing.
 const slipping=freeFall(s)||/(?:足場|足[元下]|踏み場|床|足の置き場)(?:が|を|から)?(?:突然|急に|すっかり)?(?:[無な]く[すしな]|失[いうっ]|消え|なくな|見失|抜け|外れ)|(?:足|脚)を?(?:踏み外|ふみはず)/.test(s)&&
    !/(?:静か|静止|じっと|じーっ|じいっ|のんびり|穏やか|平気|待機|落ち着|転[んび倒]|倒れ|落下|ゆったり)/.test(s)
 if(!slipping&&/(?:[左右両]?(?:靴|くつ|足|脚)(?:の裏)?(?:を(?!上げ|挙げ|曲げ|あげ|残す|[ばバ]|じた|ジタ|必死に)|で(?!必死|もが|[ばバ]|じた|ジタ))|スニーカー|大の字|[xX](?:字|の|を)|星形|足裏|でんぐり|逆さ|頭から|縦.{0,5}回|宙返|つか[まみむん]|を(?:眺め|撮影)|からの|そして|攻撃を(?:受(?!け止め)|食ら))/.test(s))return
 // A continuing movement followed by a recipient (浮かんだまま友達を歓迎)
 // does not attach that movement to the recipient.
 const subject=s.replace(/(?:浮かんだ|浮いた|浮いている|漂った|飛んでいる)まま(?=.{0,3}(?:友人|仲間|友達|知り合い|人|客|相手|みんな|皆))/,'浮遊してそのまま')
 const {target,other,denial}=signalScope(subject)
 if(target||other)return
 const value=explicitSignal(s)
 if(value===null)return {value,guess:false}
 if(denial&&!(value&&/降りずに|下りずに|着地せずに/.test(s)))return
 const audience=/(?:全員|みなさん|皆さん|みんな|観客席|大勢|大観衆|満員|総出|盛大|会場|ファン|全力で|パレード)/
 const crowd=value==='right'&&!gestureArm(s)&&!/(?:片[手腕]|片方)/.test(s)&&audience.test(s)
 if(value!==undefined&&(!crowd||literalOnly))return {value,guess:false}
 if(literalOnly)return
 const cues=signalCues(s)
 const {social,projecting:casting,worried,faint}=signalRoles(s,cues)
 const danger=worried||slipping
 const [,,,,,single,pair,lr,,power,,,panic]=cues
 // Pure turns, height and knee instructions need no upper body action.
 if(!casting&&!danger&&!social&&!power&&!motif.defend&&!motif.fly)return
 if(named==='airspin'&&!social&&!power&&!panic&&!motif.defend&&!motif.fly)return
 // A spell or a projected light can name the effect but omit the
 // verb "release". Only use a gesture the ranker already selected.
 const magic=/(?:術|魔法)(?:[使師]|をかけ)|(?:魔導|魔道|魔術)師/.test(s)&&
    /(?:広げ|かけ[るてた]|届け|投げ|送り|唱え|生み出|呼び出|召喚|手から|発生させ)/.test(s)
 const rows=rankSignal(subject)
 // Apply role constraints before picking the highest score. A raised
 // shield is not a projectile, and a pair of feet cannot flap like wings.
 const eligible={shield:motif.defend,flap:motif.fly&&!motif.passive&&!motif.spectate,
  wave:social,both:social,pulse:casting||magic,flail:danger}
 const best=rows.find(r=>eligible[r.key])
 if(!best)return
 const {key,score}=best
 const rejection=rows.find(r=>r.key==='ground').score
 const specific=key==='flail'&&!!(slipping||panic)||key==='pulse'&&magic||
    key==='both'&&social&&audience.test(s)&&!single
 if(score<.19||rejection-model.margin*score>model.threshold&&!(specific&&score>.24&&score>rejection*.42))
  return crowd?{value,guess:false}:undefined
 if(crowd)return {value:key==='both'?'both':value,guess:key==='both'}
 if(key==='shield')return {value:shieldSide(s),guess:true}
 if(key==='flap')return {value:key,guess:true}
 if(key==='pulse'&&(/(?:力|反動|魔法|攻撃|パワー|ビーム|衝撃)(?:[もはがを]?)?(?:[無な]く|[無な]し|[無な]い)/.test(s)))return
 if(key==='flail'&&(!panic&&/(?:回転|(?<!空)回り|まわり|くるくる|巻き[込こ]まれ)/.test(s)))return
 if((key==='wave'||key==='both')&&!social)return
 const hand=gestureArm(s)
 if(key==='wave'||key==='both'){
  const lone=single||faint
  return {value:hand??(pair||lr||!lone&&key==='both'?'both':'right'),guess:true}
 }
 return {value:key,guess:true}
}

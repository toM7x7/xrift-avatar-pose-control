import model from './reaction-model.json' with {type:'json'}
import {reactionFeatures} from './reaction-features.mjs'
import {cueRanker} from './packed-scorer.mjs'
import {onlooker} from './air-context.mjs'
import {routineText} from '../src/authoring/routine.mjs'

export const rankResponse=cueRanker(model,reactionFeatures)

// The model proposes one complete response, never a replacement for a
// sequence or an explicit greeting. It is invoked after exact commands.
const many=/(?:フリーズ|二度見|転倒|停止|うなずき|お辞儀|ダンス|ジャンプ|[一二三]礼|屈伸)から|→|⇒|してから|それから|次に|からの|続いて|そのあと|その後|けれど|けど|したら|のに|最後に|と思ったら|(?:した|った|いた)(?:後|あと)(?:で|に)?/
const conflicting=/普通の|会釈|土下座|手を[振ふ]|バイバイ|腕を[振回]|走|しゃが|寝[転そ]|ダンス|万歳|ジャンプ|空中|浮遊|滞空|バウンド|宙返|前宙|後宙|スピン|飛び蹴|キック|頭を[か掻]く|頭を[か掻]い|ストレッチ|(?<!最)敬礼|汗を|熱を|意味|作り方|調べ|教え|翻訳/
const audience=/(?:観客|お客|会場|周囲|見物|観衆|皆|みんな|親友|友達|仲間)(?:から|が|は).{0,13}(?:くれ|もら|拍手[しす]|手を[叩た])|(?:拍手|手拍子|喝采).{0,10}(?:くれ|もら|浴び|受け|聞こ|され|送ら|贈ら|包ま|貰|頼|求め|催促|促[すし]|要求|せが|ねだ|待[つっ]|お願いし)/
const evidence={
 clap:/拍手|クラップ|手拍子|(?:手|掌|指先|指の先).{0,14}(?:[叩打鳴]|たた|ぱち|パチ|パン|ぱん)|ぱちぱち|パチパチ|三本締め/,
 curtain:/最敬礼|腰[をか].{0,14}(?:折|下げ|さげ|曲げ)|礼|お[辞じ][儀ぎ]|頭を(?:[ぁ-ん]{0,5}|深く)(?:下げ|さげ|垂)|カーテンコール/,
 bonk:/頭|おでこ|おつむ|額|でこ|あたま|こめかみ|たんこぶ|つむじ|脳天|片頭痛/,
 stagger:/酔|酒|よろ[めっけより]|くらっと|クラッ|足を(?:[取と]られ|滑らせ)|転[倒落]を免れ|おっとっと|よた|ふら|フラ|目[が眩ま]|眩暈|めまい|立ち[く眩]|視界|平衡|ぐら|くら[っく]|千鳥足|つまず|もつれ|転びかけ|バランス|足[取元下]|足が[^、。]{0,5}ふら/
}
export function suggestResponse(s){
 if(/(?:押し出|[頭顔]の上|両(?:手|腕)を[上下]|ひざ|膝|床|地面|地べた|正座).{0,10}(?:つ[きくいけ]|着[きくいけ]|の上|まで|[上下]げ)|ないよう|[消疲]れ.*立っていられない|(?:体|上体)を前[方にへ].*倒/.test(s))return
 if(onlooker(s)&&/(?:支え|助け|介抱|見守|心配|手を貸|起こ[すし]|駆け寄)/.test(s))return
 if(many.test(s.replace(/最後に(?=最敬礼|カーテンコール)/,''))||conflicting.test(s)||/(?:拍手|手拍子|お辞儀|一礼)(?:してもら|を(?:頼|求|リクエスト))|(?:片|両)腕を(?:上げ|高く|広げ)|手を打って(?:対応|対処)|見ながら[私自僕]|(?:人|相手)(?:へ|を).{0,6}(?:助け|指|心配)/.test(s)||/じゃな|ではな|やめ|せず|ないで|しない|(?:返さ|送ら|贈ら|叩か|たたか|打た|鳴らさ|拍手はし)(?:ず|ない|ぬ|なかった)|抜き|以外/.test(s))return
 if(!Object.values(evidence).some(re=>re.test(s)))return
 // The subject of 回る is meaningful in Japanese. Don't turn the
 // actor when it's the surroundings that seem to revolve.
 const dizzy=/(?:お?酒|酔[いっ]|アルコール).{0,7}(?:[回廻]|まわ|効[いき])|(?:世界|視界|景色).{0,7}(?:揺れ|ゆらゆら|[回廻]る|ぐるぐる)/.test(s)
 const ranked=rankResponse(dizzy?s+' めまいでよろめく':s)
 const top=ranked.find(r=>r.key!=='ground')
 const reject=ranked.find(r=>r.key==='ground')
 const plan=top.key
 // Physical motion and direction are independently observable. A
 // near-boundary prediction can use two corroborating cues, such as an
 // impact on a specific body part. Keep unrelated words behind the gate.
 const evidenceMargin=reject.score-model.margin*top.score-model.threshold
 const confirmed=plan==='stagger'?/(?:くらっ|クラッ|視界|目が|転倒を免|足を[取と]ら|酒|酔|よろ[けよめり]).*(?:ゆら|避け|回|フラ|ぐら|暗|免|来|倒)|(?:世界|視界|景色).{0,7}(?:回|揺れ)|よろり|よろけ|クラクラ|めまい/.test(s):
  plan==='bonk'?/(?:痛|たんこぶ|直撃|ご[っちつ]|ゴ[チツッ]|命中|強打)/.test(s):
  plan==='clap'?/(?:手拍子|拍手|パチパチ|ぱちぱち|クラップ)(?:して|する|しよ|を?[一二三123]|を?贈|を?送)/.test(s):
  /(?:最敬礼|深い一礼|腰から|舞台挨拶|カーテンコール)/.test(s)
 if(!evidence[plan].test(s)||top.score<.19||evidenceMargin>0&&!(confirmed&&top.score>=.4&&evidenceMargin<=.19))return
 // A casual bow keeps its own editable depth. An ordinary raised
 // hand can be part of a multi-axis request with no impact at all.
 if(plan==='curtain'&&!/(?:最敬礼|腰を|腰から|正式|丁重|深々|深い一礼|カーテン|舞台|ステージ|壇上|観客|客席|謝罪|終演|演奏|役者|頭を深く|敬意|御礼|お詫び)/.test(s))return
 if(plan==='bonk'&&!/(?:ぶつ|衝撃|強打|命中|当[たて]|ご[ちつっ]|ゴ[チツッ]|打[っちつた]|攻撃|痛|叩|食ら|くら[いうっ]|こぶ|ガンガン|チョップ|イ[テタ]|押さ|おさえ|抑え|庇|かば|ズキ|キーン|いてて)/.test(s))return
 const intent={motion:'routine',plan}
 const slow=/ゆっくり|のんびり|ゆったり|じっくり|遅め|ゆるやか/.test(s)
 const fast=/手早|素早|すばや|速く|急いで|急に|早め|さっと|高速/.test(s)
 const soft=/小さ|静か|そっと|軽[くいめ]|控え|ひかえ|浅[くい]|わずか/.test(s)
 const strong=/勢い|大き|強[いくめ]|派手|力[強い]|力一杯|渾身|盛大|大げさ|思い切り|元気[によ]/.test(s)||plan==='curtain'&&/深|最敬|最上|腰から|丁重/.test(s)
 if(slow&&fast||soft&&strong)return
 if(slow||fast)intent.rate1=slow?'slow':'fast'
 if(soft||strong)intent.size1=soft?'soft':'strong'
 if(plan==='clap'){
  if(audience.test(s)||/指[をが]|片手|胸を叩|肩|机|ひざ|膝を|静電気|まばた|瞬き|目を|ハイタッチ|両手を[振上]|祈|合掌|対策/.test(s))return
  const tips=/袖|指の?先|手先/.test(s),palm=/掌|手の[平ひ]/.test(s)
  if(tips&&palm)return
  if(tips||palm)intent.meet1=tips?'tips':'palm'
  const hits=[...s.matchAll(/([0-9.]+|[一二三四五六七八九十百]+|ひと|ふた|みっ)(回|度|拍|つ)/g)]
  if(hits.length>1)return
  if(hits.length){
   const n=({一:1,二:2,三:3,ひと:1,ふた:2,みっ:3})[hits[0][1]]??Number(hits[0][1])
   if(![1,2,3].includes(n))return
   intent.beats1=String(n)
  }
 }
 if(plan==='bonk'){
  if(/両手|(?:帽子|かつら|カツラ|めがね|眼鏡|ウィッグ|髪留め|ヘルメット).{0,12}(?:ずれ|外れ|押?さえ|落ち|直す)|熱|まぶし|前髪を|汗|悩|考え|困|敬礼|顔を覆|ぶつけない/.test(s))return
  const side=s.match(/([左右])の?(?:手|掌)/)?.[1]
  if(side)intent.hand1=side==='左'?'left':'right'
 }
 if(plan==='stagger'){
  const side=s.match(/([左右])(?:側)?(?:に|へ|から|向き)/)?.[1]
  if(side&&!/左右|右左/.test(s))intent.look1=side==='左'?'left':'right'
 }
 return {intent,source:'suggestion',note:routineText(intent)}
}

// Interpretation and movement settings are independent. The trained
// reader scores nine kinds of arc plus "some other movement". A stated
// sequence of events or a physical constraint outranks a statistical guess.
import {readEpisode} from './episode.mjs'
import {cueRanker} from './packed-scorer.mjs'
import model from './pulse-model.json' with {type:'json'}
import {moodEvents,personalFeeling,storyCues} from './pulse-events.mjs'
import {pulseWords,pulseCues,pulseFeatures} from './pulse-features.mjs'
import {turnWords} from './court-language.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

const rank=cueRanker(model,pulseFeatures)
export function pulseVote(text){
 const ranked=rank(text)
 const neutral=ranked.find(x=>x.key==='ground').score
 const first=ranked.find(x=>x.key!=='ground')
 const accepted=first.score>=.19&&neutral-model.margin*first.score<=model.threshold
 return {...first,accepted,neutral,ranked}
}
export const lagKey=k=>['thaw','paused','retry'].includes(k)
export const pulseError=error=>({error,choices:[]})
export const footDown=/(?:足|靴)(?:[はがを])(?:地面|床|地上)(?:で|に)(?:ね|お願い|固定)?[。.!]*$|(?:足|靴|かかと|つま先|足裏|靴底)(?:を|は|が|も)?(?:床|地面|地上)に(?:ぺた[っり]と)?(?:つけ|付け|つい|置い|のせ|当て)たまま|(?:床|地上|地面)で(?:お願い|おねがい|頼む|演じ|表現|やって|動いて)|(?:[跳飛と]ば|跳ね|はね|ジャンプ(?:は|を)?し|浮[かこい]|離陸し)(?:ない|なく|ず|ぬ)|(?:(?:つま先|[足脚])(?:を|は|が|も)?|(?:地面|床|地上)から)(?:浮かせ|離さ|離れ|浮[かい]|上げ|動かさ|はなさ)(?:ず|な)|(?:ジャンプ|離陸|跳躍)(?:を|は)?(?:禁止|なし|せず|不要|ナシ|無し|抜き|ぬき|しな[いく]|やめ|いらな)|(?:[足脚]裏?|つま先|かかと|靴)(?:を|は|が)?(?:浮かさ|地面から離さ|床から離さ|動かさ)(?:な[いく]|ず)|(?:地面の?|地上|接地|床(?:の上)?|地に足|つま先をつけ|地面につけ|立っ|足裏?[をはが]?(?:(?:床|地面)に)?[つ付]け)(?:た|に|した|で|の)?まま|足.{0,5}(?:接地|置い[てた]|つけてお(?:く|け|い[てた]?|き)?|つけたまま|ついたまま|地面のまま|固定)|(?:床|地面|地上)(?:に|で)(?:付|つ)(?:けた|いた)(?:足|脚|靴|つま先|両足).{0,4}(?:まま|固定|動かさ)/
const freeze=/(?:時(?:間)?|とき|世界|タイム|ゲーム|動き|秒針|時計|世界中の時間)(?:(?:だけ|を|が|は|の|も|ごと)){0,3}(?:止|停止|固[まめ]|一時停止|凍|フリーズ|ストップ)|タイム(?:・|ザ)?ストップ|ヒットストップ|ストップモーション/
const backward=/巻き?戻|逆[再流向行走戻]|(?:時[間空]?|時計|ゴム|テープ|映像|ジャンプ|姿勢).{0,6}(?:引き|早)戻|タイム(?:リープ|スリップ|ループ)|(?:逆(?:回|まわ)し|逆(?:に|の後).{0,6}再生|逆[回ま]り.{0,5}再生|リテイク|巻き直し|戻って再生|正再生)|アンドゥ|undo|二重再生|デジャ[ヴブ]|(?:時[間刻空]?|テープ|動画|録画|時間の流れ|時の流れ|時間軸)(?:(?![地床].{0,4}戻).){0,9}(?:反転|逆転|逆再生|逆向き|戻)|前(?:まで|の姿に)戻|リワイン|リプレイ|さかのぼ|遡[るっ]|ラバーバンド|やり直|リトライ|セーブポイント|(?:オート)?セーブ(?:した)?(?:地点|場所|位置|とこ)|飛び直|跳び直|[前昔過去]へワープ|(?:時間|動き|さっきの|前の).{0,9}(?:繰り返[すし]|もう一度)|(?:時(?:間)?|時計|途中|過去|ちょっと前|一瞬前|直前|数秒前|さっき|手前|少し前|直前の位置)(?:[にへをが]|だけ){0,3}戻/
const faulty=/(?<![フふ])ラグ|(?<!ふ)らぐ|通信|遅延|時差|時間差|同期|タイムラグ|不具合|バグ|回線|カクつ|処理落ち/
const immobile=/止め|止ま(?!ら)|ピタ|ぴた|フリーズ|静止|停止|彫像|動かな|凍[りっる]|石[化像]|微動だに|[縫ぬ]い[付つ]|[貼は]り付け|ピン留め|一枚絵|一時停止|時[計間]が動かな|空中[でに]?固定|固ま|ストップ|硬直|止[めマ]絵/
const wrist=/重力|動[きいかく]|[と解]け|先[にへ]|柔らか|やわらか|重く|確かめ|プラン|プラリ|ぶら|ぶるぶる|ストン|落下|試[すし]|もぞ|ピク|ぴく|にぎ|だら|ふにゃ|ぷら|垂れ|落ち|しびれ|遅れ|後から|遅く|復活|復帰|再[開生始]|解凍|反応|勝手|自由|抜け|バグ|動作確認|確認|効かない|戻[りるっ]|例外|止まら|遅れて|先行|解消|[ずズ][れレ]/
const faultHand=/(?:手首|指先|片腕|[手指腕掌]|グローブ)(?:だけ|[はがのに]先|から|のみ|一つ|ひとつ|以外|ばかり)|手袋|手のひらだけ/
const inversion=/喜怒哀楽|一喜一憂|浮き沈|二転三転|乱高下|ローラーコース|ジェットコース|絶叫マシン|シーソー|アップダウン|いったりきたり|行ったり来たり|行き来|上がったり|一進一退|高低差|往復|山あり谷あり|落差|大荒れ|波乱万丈|情緒(?:が|の)?(?:忙し|不安定|ぐちゃぐちゃ|壊)/
const swingCue=/(?:気持|感情|テンション|メンタル|気分|心|情緒|喜怒哀楽|一喜一憂|人生|喜び|ぬか喜)/
const impulse=/[希幸]福|幸せ|わーい|がーん|がっく|大逆転|意気|喜ぼ|感[激動]|ワクワク|やった|ハイテンション|ハッピー|喜[ぶびんべぼ]|大喜|歓[喜声]|嬉し|よっしゃ|はしゃ|上機嫌|うなだれ|やる気|テンション|浮かれ|意気消沈|落[胆選]|しょ[げぼ]|肩を落|ぬか喜|失望|失意|がっかり|しょんぼり|天国|地獄|どん底|有頂天|落ち込/
const letDown=/ぬか喜|(?:早とちり|フライング).{0,5}(?:喜|祝|ガッツ)|(?:間違|見間違|空耳|夢だ|夢オチ|うそだ|人違い|別の|隣|残念|落[胆選]|取り消|だまさ|しょ[げぼん]|しゅん|がっかり|うなだれ|なかった|冷め|しぼ[むん]|外れ|ハズレ|消沈|力が抜け|悲し|沈[むん]|[萎枯]れ|取り消し|水の泡|手遅れ|遅かった|遅すぎ|ダメだ|絶望|奈落|地獄|どん底|がっくり|ぐったり|残業|終わり|諦め|気落ち)/
const reverseUp=/歓喜|大喜|有頂天|盛り返|飛び上が|はしゃ|合格|助か|逆転勝|セーフ|ハッピー|上機嫌|成功|復活|希望|受か|勝った|万歳|やった|喜[びぶん]|舞い上が|元気に|うまくい|嬉し|よかった|天国|当たり/
const timeSubject=/(?:[人私僕俺]の)?(?:時間|時空|世界|時を|タイム|一時|時が|凍[結りっ]|停止|巻き戻|[時秒]針|時計|フリーズ|静止|逆再生|リトライ|やり直し|ラグ|遅延|ストップ|通信|バグ)/
export const pulseHint=s=>impulse.test(s)||inversion.test(s)||timeSubject.test(s)||swingCue.test(s)||backward.test(s)||immobile.test(s)

export function explicitFreeze(s,c=pulseCues(s)){
 const clock=freeze.test(s)||/(?:凍り|止まっ|止められ)た?(?:つく|ついた)?世界|世界が静止/.test(s)
 const local=c.air||clock||c.time||/上昇|頂上|高い所|[ぴピ][ょョ][ー〜~っ]*[んン]|ジャンパー/.test(s)||/(?:手|指).{0,6}フリーズ/.test(s)
 if(!local)return
 if(backward.test(s))return 'retry'
 // Distinguish restarting a single joint from restarting the entire body.
 if((clock||c.stop)&&/(?:手首|両?手|(?:右|左)?腕|指先?|グローブ|腕時計)(?:の(?:辺り|[場と]ころ?)|あたり)?(?:だけ|[はが]|から|順に|の)?[^、。.!]{0,8}(?:解[除凍]|解け|[動う][きご]|再始動|反応|復帰|先に|タイムラグ|例外)/.test(s))return 'thaw'
 const start=(c.hand||/[手指掌]/.test(s))&&(faultHand.test(s)&&wrist.test(s)||/(?:手首|指先|左手|右手|手袋|片手|指).{0,9}(?:試[すし]|確かめ|[先]に|動き[出始だ]|動い|垂れ|復帰|解け|ふにゃ|遅れ|先行|ぴく|ピク|揺れ|動く)/.test(s))
 if((clock||c.stop||c.air)&&/(?:指先|手袋|手首|グローブ|指|片手|手)(?:の|に)?(?:動作|動くか|[様調]子|動き|硬さ)?(?:を|は|が)?(?:確認|確かめ|チェック|効かない|試す|試し|自由|動かせ|効かな)/.test(s))return 'thaw'
 if((c.air||clock||c.time)&&/(?:指先|手袋|手首|片手|グローブ|[手腕指掌])(?:だけは?動|以外|だけは?止まら|にだけ|のみが動|だけ(?:に|が)?(?:効かな|自由))/.test(s))return 'thaw'
 if(start&&faultHand.test(s)&&c.air)return 'thaw'
 if((start||faulty.test(s))&&(c.stop||clock||faulty.test(s)||/時間|時空|一時|[宙空]中.{0,4}(?:手|指|腕)だけ/.test(s)))return 'thaw'
 if(clock||local&&immobile.test(s)||c.air&&/(?:時間|時空|時の流れ)(?:[をも]一旦|[をが])?(?:オフ|off|切る|切っ)/.test(s))return 'paused'
}

// Distinguish a rise, a fall and a change of mind. Keep the original
// string for the scorer. Normalisation applies to explicit events only.
export function explicitEmotion(s,c=pulseCues(s)){
 const arc=moodEvents(s)
 // Looking forward to something is not celebrating it prematurely.
 if(arc.length===2&&arc[0]===1&&/(?:期待|楽しみ)(?:に|を)?して(?:い?た|る)/.test(s)&&/(?:延期|中止|完売|無くな|なくな|廃止|キャンセル|打ち切)/.test(s)&&!/跳|喜び|やった|嬉し|一度|わーい|歓喜/.test(s))return 'wilt'
 if(/^(?:うわぁ?|や[ばべ][いっぇえ]|ヤ[バベ][いイッえ])(?:[!、。…]+)/.test(s)&&arc.length===2&&arc[1]===1&&/幸せ|大勝利|最高|大当たり|歓喜|やった|嬉し|優勝|最高だ/.test(s))return 'thrill'
 if(/(?:感情|心|気持ち|テンション|情緒).{0,8}(?:波|揺|行き来|山|上下|上がり下がり|上げ下げ|激し)/.test(s)&&/最後|ラスト|結末|オチ|終わり/.test(s)){
  const end=s.split(/最後|ラスト|結末|オチ|終わり/).at(-1)
  if(/肩を落|しょんぼり|がっかり|うなだれ|落胆|脱力|地獄/.test(end))return 'dip'
  if(reverseUp.test(end))return 'swing'
 }
 if(arc.length>=3){
  // A named reaction after a realised mistake can be a summary.
  const [first,again]=s.split(/ぬか喜/)
  if(again!==undefined&&!reverseUp.test(again)&&/(?:勘違い|見間違|誤解|読み違|間違い|取り消し)/.test(first)&&!/(?:また|もう一|次に|二度|再び|さらに)/.test(first))return 'hasty'
  return arc.at(-1)===1?'swing':'dip'
 }
 if(inversion.test(s)&&swingCue.test(s)){
  const last=s.split(/(?:最後|結末|ラスト|締め|終わり|結局|オチ)[がをにはでも]?/).slice(1).at(-1)
  const tail=/(?:で|に)(?:終|締|フィニッシュ)|がオチ/.test(s)
  const down=last?letDown.test(last)||/悲劇|撃沈|失敗/.test(last)||moodEvents(last).at(-1)===-1:tail&&arc.at(-1)===-1
  return down?'dip':'swing'
 }
 if(/ぬか喜/.test(s)){
  const [before,after]=s.split(/ぬか喜[びぶん]?/)
  if(reverseUp.test(after))return 'swing'
  if(letDown.test(before)&&c.reverse)return 'dip'
  return 'hasty'
 }
 if(/(?:喜び|歓喜|絶頂).{0,7}(?:ふたつ|二回|2回|2つ|二つ).{0,10}(?:間|中)/.test(s))return 'swing'
 if(arc.length===2)return arc[1]===1?'rescue':'hasty'
 if(/(?:逆転(?:勝利|優勝)|大逆転)/.test(s)&&!letDown.test(s)&&!/序盤|中盤|途中|最初|最後|出だし|乱高下/.test(s))return 'rescue'
}
const otherMove=/一礼|ドラム|ピアノ|ギター|正拳突|足(?:[をで])?踏み[鳴なら]|うなず[くきい]|頷[くきい]|忍び足|忍び[歩あ]|[手掌](?:のひら)?(?:を|で|同士で)?[叩た](?:た[くいけ]|[くきかいけ])|[手掌]を打[ちつっ]|[背頭髪肩中]を[撫な]で|[蹴け]った|[前後回飛横]蹴|縄|ロープ|なわとび|倒立|逆立|逆[さ立](?!ま(?:→|⇒|、))|キャッチ|フラッシュ|ショット|撮影|レンズ|カメラ|走[りっる]|駆け|手拍子|拍手|腕立|しゃが|足踏み|二段|[前後]宙|宙返|サマーソルト|前転|後転|フィギュア|[跳飛]び[蹴げ]|キック|蹴[るりっ]|シュート|投げ|ドリブル|ダンク|パス|ボール|バレー|バスケ|野球|球技|[腕手]を広げ|万歳|バンザイ|ばんざい|星[形型の]|あぐら|足を[組開閉]|体操|弦|指揮|楽器|バイオリン|演奏し|バイバイ|振り返|会釈|お辞儀|挨拶|おじぎ|手を振|頭を[打ぶ]|おはよう|くしゃみ|お礼|ガッツポーズ|寝[転込]|倒れ|崩れ|土下座|ジャンプ台|地団駄|ダンス|踊|噴射|ダッシュ|飛行|空を飛|浮遊|滑空|羽ば|羽[を根]|漂[ういっ]|無重力|スカイ|天井|ぶつけ|ぶつか|ぶっ飛/
const bystander=/(?:友[人達]|家族|親友|友だち|仲間|兄弟|子供|姉|父|母|他人|相手|彼女?|[よ隣]の人|あの[子人]|みんな|[選役]手|[誰だ]か|誰か|周り|観[衆客]|[人君])(?:だけ)?(?:の|が|に|も|は|を)/
const noRole=/(?:相手に|人に|を見て|を見た|を祝|人を|友[人達]に|応援|誰か[をに]|羨まし|拍手|おめでとう|観客席|振ってあげ|ほめ|褒め|やめて|励ま)/
// A video metaphor can describe the actor's timing. Playback controls
// and actual media editing requests stay with the normal request guard.
const mediaAct=/(?:動画|映像|フィルム|ビデオ|テープ)(?:だけ|が|は|の|で|だ|みたいに|のように){0,2}(?=止|固ま|凍|ストップ|一時停止|逆再生|フリーズ|巻き?戻)/g
const control=/漢字でどう|どう書|読み方|教え|作り方|解説|説明|訳[はし]|どういう|って何|何です|どうや[れっ]|いつから|理由|英[訳語]|文章に|単語|[画映]像|動画|ファイル|操作|画面を(?:開|閉|戻|消|出|移動|切り替)|(?<!リトライ|リプレイ|巻き戻し|逆再生|停止)機能(?!付[きの])|ボタン(?:は|の|を押[しせ]|を使)|設定|フィルタ|方法|調べ|を検索|保存して|を再生|再生を停止|[をは]編集/
const suppress=/(?:時間|世界|手|腕|全身|ジャンプ|静止|停止|喜び|感情|気分|興奮|高揚|動き|フリーズ|巻き戻し)(?:を|は|も|が|の)?(?:表に|一切|一度も|あまり|絶対に)?(?:止めな[いく]|止まらな[いく]|止まらず|見せ(?:ず|な[いく])|なしに|しない|出さない|出さず|せず|しなく|しちゃ[ダだ]|禁止に|させない|抑え(?:る|て)|(?:絶対に)?禁止|入れ(?:な[いく]|ず)|しないで)/
const reported=/(?:時|ジャンプ|[着離]地|途中|飛[行び]|動き)[^手首指腕]{0,11}(?:止め|止まら)(?:ず|ない|なく)|(?:いた|た|る)の(?:は|が)(?:自分[じで]|他人|別の|友達|彼女?|相手|みんな|周り|誰か|人違い).{0,13}(?:私は|僕は|俺は|自分は|わたしは)|(?:くじ|抽選|当選|試合|ゲーム|試験|結果|当落|選考|エントリー|注文|申込|発表)(?:の|結果)?(?:待ち|を待|[をがの]?(?:確認|チェック|読む|見守る|見るだけ|確かめるだけ)).{0,20}$|(?:一時停止|時間[をが]?停止|(?:ヒット|タイム)ストップ|フリーズ|静止|停止)(?:させる|する|を|は|が|も|をする)?(?:なし|無し|入れ[ずな]|しない|せず|禁止|させない|させず|不要|抜き)/
const theirAct=/(?:を見て(?:い[るた])?|に向かって|が終えたので|を見た|している間に)(?:私|俺|自分|僕|わたし|こっち)(?:が|は|も|だけ)/
const quoted=/(?:っていう|という)(?:サイン|合図|手話|曲名|標語|文言)|(?:フリ|ふり|真似|演技)(?:を)?してい?る(?:相手|あの子|友人|人|友達)|(?:して|んで|で)(?:いる)?場合(?:では|じゃ)な|(?:感情|喜び|時間|時を止|フリーズ|巻き?戻).{0,15}(?:たり.{0,9})?たり(?:は|を)?しない|(?:コースター|巻き戻[しす]|逆再生|タイムリープ)(?:は|を|が|も)?(?:無し|なし|禁止|抜き|いらな|しない|入れず)/
export const forbiddenPulse=s=>quoted.test(s)||control.test(s.replace(mediaAct,'時間'))||reported.test(s)||theirAct.test(s)||suppress.test(s.replace(footDown,''))||/(?:ジャンプ|時間停止|時止め|[大歓]喜|気持ち|動作|[演気]技|回転)(?:を|は)?(?:やめ|中止して|じゃな|ではな|いらな|しちゃだめ)|喜[ぶび](?:の)?(?:を)?(?:やめ|禁止|なし)|(?:拍手|手を振|踊|映像|撮影|写真|お辞儀|応援).{0,8}(?:だけ|のみ)$/.test(s)||
 bystander.test(s)&&noRole.test(s)&&!/(?:な|いる|だった|い|た)人に(?:も)?(?:舞い込|届い|襲|訪れ|やって|見[えつ]|来た|起こ|突然)/.test(s)&&!/[僕俺私]|自分(?!の)|主人公/.test(s)||
 blocksMotion(s.replace(footDown,'').replace(/(?:[時体身指手]が|時[計間][はが]|(?:手首|手|指|腕)(?:だけ)?しか|一切|微動だに)動かな[いく]|回さ(?:ず|ない)|微動だに(?:しない|するな)/g,''))
const planted=s=>footDown.test(s)
const landing=s=>landingAfter(s.replace(/(?:[手腕指]|手首|グローブ)(?:だけ|は|の|が|から)?(?:力|ちから)(?:が|も)?抜け[るた]?/g,'・'))
const landingAfter=s=>/(?:手を)?[振ふ]ら(?:ない|ず)|照れなし|オチなし/.test(s)?null:/手を[振ふ]|バイバイ|ばいばい|照れ|ごまか|誤魔化|手[をで]振|愛想|平気なふり/.test(s)?'glitch':
 /がっ[かく]|しょ[んぼげ]|うなだれ|肩を落|げんなり|へにゃ|へなへな|しおれ|ぐったり|へとへと|ヘトヘト|脱力|がくり|電池切れ|気力.{0,3}切|しゅん|力[がもを]抜|萎[えれ]|落胆|元気がな/.test(s)?'wilt':
 /普通(?:の|に)|しっかり|受け止め|着地だけ|何もしない|オチなし|照れなし|手を[振ふ]ら(?:な|ず)|振らない/.test(s)?null:undefined

// Null means the user asked to reset. Undefined means they did not
// mention that control. Never reset a neighbouring beat by inference.
export function pulseOptions(s,plan,key){
 const lag=plan==='lag',drop=key==='wilt'
 const out={}
 const set=(k,v)=>{if(v!==undefined)out[k+'1']=v}
 if(!lag&&!drop){
  if(planted(s))set('signal','stay')
  else if(/[跳飛]ぶ|[跳飛]んで|跳ね|ジャンプ|離陸/.test(s))set('signal',null)
 }
 if(lag)set('landing',landing(s))
 const hand=s.match(/([左右])(?:方|側)?の?(?:手|腕|掌|指|グローブ|こぶし|拳)|(?:[手腕掌指]|手首)(?:は|を|が|だけ)?([左右])/)
 if(!drop&&hand)set('hand',(hand[1]||hand[2])==='左'?'left':null)
 const jump=s.replace(/(?:最も|一番|いちばん)高い(?:ところ?|場所|点|所|とき|時)/g,'頂点').replace(/(?:[高低][いめの]|一番高い)(?:とこ(?:ろ)?|気持ち|気分|[テモハ]ン|期待|温度|ところ|場所|所|声|意識|波|壁|空|山)|[手腕指拳](?:は|を|が)?(?:[頭顔目肩](?:の位置)?より)?(?:もっと|少し|さらに|高々と)?高[くめ]|(?:あと|もう)[一1]周(?:あ|だ|残)|[一1]周(?:年|間)|[一1]度目/g,'')
 const spin=turnWords(jump.replace(/([左右])まわり/g,'$1回り')
  .replace(/([左右])(?:に|へ|方向に)?(?:[くク][るル][っッ]?(?:と|て)?|[さサ][っッ]と)(?:回[るっり]|まわ[るっり])/g,'$1に一回転')
  .replace(/([左右])向き(?:に|の)?(?=[一1]回転)/g,'$1に'))
 if(spin===false)return pulseError('空中で時間を止めたり喜んで跳んだりするときは、左右に1周まで回れます。')
 if(lag&&planted(s)||spin&&(planted(s)||drop))return pulseError('足を地面につけたままでは空中で止まったり回ったりできません。回転を外すか、ジャンプを許可してください。')
 if(!drop&&out.signal1!=='stay'){
  set('spin',spin)
  set('size',/(?:[低高]さ|高度|ジャンプ)(?:を|は)?(?:普通|標準|元に)/.test(jump)?null:
   /(?:小さ[くめい]|低[めいく]|軽[くめ]|(?:ジャンプ|跳ぶ|飛ぶ)(?:の)?(?:は|を)?(?:ちょっと|少し|ほんのちょっぴり)(?:だけ)?|(?:ちょっと|少し|ほんのちょっぴり)(?:だけ)?(?:ジャンプ|跳[ぶん]|飛[ぶん]|浮[くかい]))/.test(jump)?'soft':/高[めいく]|ハイジャンプ|[大お]きく(?:[飛跳]|ジャンプ)/.test(jump)?'strong':undefined)
 }
 set('hold',/(?:間|停止|時間|余韻)(?:を|は)?(?:普通|標準|元に)/.test(s)?null:/しばらく|長[めくい]|時間をかけ|じっくり|たっぷり|伸ば[しす]/.test(s)?'long':/ほんの一瞬|一瞬|短[くめい]|わずかの間/.test(s)?'short':undefined)
 set('rate',/(?:速度|速さ|テンポ)(?:を|は)?(?:普通|標準|元に)/.test(s)?null:/ゆっくり|スローで|のんびり|ゆったり|遅[めく]/.test(s)?'slow':/速[くめい]|素早|すばや|急いで|キビキビ|[は早]や?めに/.test(s)?'fast':undefined)
 return out
}
const slowAir=/浮い|浮か[んぶ]|無重力|滞空|ふわ[りふ]|浮遊|降下|漂/
// Classify the original wording. Let constraints change the movement
// without giving an extra negative outcome to the plot ("でも…跳ばずに").
function narrative(s){
 if(footDown.test(s))s=s.replace(footDown,'・').replace(/(?:[、。]|(?:でも|ただし)[^、。.!]{0,15}(?:ので|から)?)・(?:ね|ください|くれ|お願い|ほしい|で|ておく|おく|といて|[たて]まま|おいて|にして)*[。.!]*$/,'')
 return s
  .replace(/(?:負け|敗北|不調)(?:知らず|が?なし|が?ないまま)|無敗/g,'好調')
  .replace(/(?:当たり|当選)(?:券|くじ|通知書)(?=[はのもがをで])/g,'券')
  .replace(/(?:ごきげん|ご機嫌|ゴキゲン)(?!斜め|ななめ|取り)/g,'上機嫌')
  .replace(/[ヘへ]コ(?=[むん])/g,'へこ')
  .replace(/再浮上|盛り返し|息を吹き返[しす]/g,'復活')
  .replace(/(?:電欠|充電切れ|電力切れ|電源が落ち|エネルギー切れ)/g,'電池切れ')
  .replace(/(?<=楽しみ.{0,21}|待ち望.{0,14})がな[くい](?:な[っる])?/g,'が中止')
  .replace(/(?:第[二三23](?:形態|段階)|[別次]の形態|次のフェーズ)(?:[がはも]?(?:あった|ある|来た|登場))?/g,(m,i,t)=>/勝利|大喜び|歓喜|やった|勝っ|倒[しせ]/.test(t.slice(0,i))?'、落胆、':m)
  .replace(/(?<=(?:がっかり|落胆|しょんぼり|逃した|しょげ).{0,15})(?:助け|救い|迎え|救援|援軍|味方|臨時[便列]|予備).{0,5}(?:来た|現れ|届い)/g,'、復活、')
  .replace(/(?:手首|両手|頭|腕|全身)(?:が|も|から|は)?(?:だら[んり]|ダラ[リんン])/g,'力が抜ける')
  .replace(/(?:喜|はしゃ|歓喜|嬉し|気分|元気|感情|心|高揚|テンション)(.{0,8}?)沈(?=[むん])/g,m=>m.slice(0,-1)+'落胆')
}

export function pulseAction(text){
 const words=pulseWords(text)
 if(!words||words.length>80||forbiddenPulse(words))return
 const s=narrative(words)
 if(!s)return
 const c=pulseCues(s)
 const time=explicitFreeze(s,c)
 const arc=explicitEmotion(s,c)
 const other=otherMove.test(s.replace(/声(?:を|が)?[掛か]けて[貰も]ら|声を[掛か]け[てたる]/g,'・').replace(/(?:仲間|親友|友達|[誰だ]か|家族|推し|相手|彼女?|[君僕彼私]|あの[人子])[がもは]手を振ってくれ/g,'・').replace(/(?:胸|心|気持ち)(?:が|を|の)?踊[るりっら]/g,'・'))
 if(other&&!time&&!(arc&&/ガッツポーズ/.test(s)&&!otherMove.test(s.replace(/ガッツポーズ/g,''))))return
 if(time&&/(?:友達|相手|彼女?|仲間|ほかの人|敵)[はが].{0,12}(?:固ま|硬直|石化|フリーズ|止ま|凍)/.test(s)&&!/(?:自分|僕|俺|私)(?:も|が)/.test(s))return
 if(time&&/(?:逆立|倒立|宙返|[前後回跳飛横]蹴|キック|ドリブル|ボール|飛行|浮遊|噴射|二段|翼|星[形型]|シルエット|着地(?:で|後に)?(?:静止|停止|ピタ)|拍手|カメラ|重力操作|操り|人形(?!のよう|みたい)|忍び足|片[足脚]立ち)/.test(s))return
 if(!time&&slowAir.test(s)&&!arc&&!impulse.test(s))return
 const vote=pulseVote(text)
 const path=moodEvents(s)
 const episode=!time&&(!arc||path.length===2&&!inversion.test(s)&&!/ぬか喜/.test(s))&&readEpisode(s,path,vote)
 const events=path.length
 const cues=storyCues(s)
 const erased=/(?:データ|記録|アイテム|ポイント|セーブ|ファイル|進捗)(?:は|が|も)?(?:消え|消失|上書きされ|なくな|ふっ飛|無くな)/.test(s)
 const personal=personalFeeling(s)||erased||impulse.test(s)||/心[がの]折|力が抜ける|空回り/.test(s)||swingCue.test(s)||/(?:しゅん|泣き[たそ]|気力|あーあ|すっからかん|残れな|ため息|意気|[当落]選|外れ|がっくり|夢だ|しおれ|逆転|幸福|幸運|勝利|[希失]望|感激|感動|朗報|悲報|地獄|絶頂|諦め|歓声)/.test(s)
 const context=personal||vote.accepted||events>1&&cues.news.some(Boolean)||events>1&&/(?:まさか|だと思|[一逆]転|当[たり]|間違|夢|ニュース|てた|奈落|絶好|まぼろし|[最一]下位|補欠|ぬか|しおれ|勝|気力|落と|しゅん|ダメ|はず|思っ|雨|満タン|電池|選考|審査|合[否格]|喜|期待|歓|ない|ました|奇跡|人生|無くし|失くし|ゴール|復活|見つ[けか]|[!…])/.test(s)
 const direct=/心が折|空回り|嬉し|喜[びぶん]|ぬか喜|大はしゃ|思いっきりはしゃ|落胆|しゅん|上機嫌|うなだれ|失望|[有絶]頂|[大歓]喜|しおれ|はしゃ|抽選[でにが]?落[ち選]|データ.{0,4}消え/.test(s)
 let key
 if(time&&(c.air||c.hand||/[ぴピ][ょョ][ー〜~っ]*[んン]|空の上|指|時間停止|時止め|時を止|世界|頂上|上昇|タイムストップ/.test(s)||vote.accepted&&lagKey(vote.key)))key=time
 else if(episode)key=episode
 else if(erased&&events===1&&path[0]===-1)key='wilt'
 else if(arc&&context)key=arc
 else if(events===1&&personal&&(!c.reverse||!c.illusion)&&(!c.repeat||direct)&&!(c.low&&c.relief&&c.reverse)){
  if(direct||!vote.accepted||['wilt','thrill'].includes(vote.key))key=path[0]===1?'thrill':'wilt'
 }
 if(!key&&vote.accepted){
  if(lagKey(vote.key)){
   if(!timeSubject.test(s)&&!c.stop&&!backward.test(s)||!c.air&&!c.time&&!c.hand||!c.air&&/休[み憩]時間|作業時間|営業時間|セーブ|[0-9一二三四五六七八九]時間/.test(s))return
  }else if(!impulse.test(s)&&!c.positive&&!c.negative&&!swingCue.test(s)&&!(events&&cues.story&&cues.news.some(Boolean))&&vote.score<.53)return
  key=vote.key
 }
 if(!key&&events===1&&(personal||cues.news.some(Boolean)&&(c.reverse||cues.story)&&vote.score>.19))key=path[0]===1?'thrill':'wilt'
 if(!key)return
 const plan=lagKey(key)?'lag':'pulse'
 const opts=pulseOptions(words,plan,key)
 if(opts.error)return opts
 const role=key!==(plan==='pulse'?'thrill':'thaw')?{role1:key}:{}
 return {motion:'routine',plan,...role,...Object.fromEntries(Object.entries(opts).filter(([,v])=>v!=null))}
}

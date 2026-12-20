// Shared by the trainer and the editor. An outcome can be a verb, an
// interjection or a change of metaphor. Read positive AND negative
// evidence independently, in the order the actor learns it.
export const pulseWords=t=>t.normalize('NFKC').toLowerCase().replace(/\s+/g,'')
 .replace(/うれし/g,'嬉し').replace(/よろこ/g,'喜').replace(/ガッカリ/g,'がっかり')
 .replace(/ヌカ|糠/g,'ぬか').replace(/よっしゃ[ぁあーっ]+/g,'よっしゃ').replace(/やった[あぁー]+/g,'やった')
 .replace(/まきもど|巻きもど|巻戻/g,'巻き戻').replace(/くうちゅう/g,'空中')
 .replace(/ひだり/g,'左').replace(/みぎ/g,'右')

import {events,moodEvents,storyCues} from './pulse-events.mjs'
export function pulseCues(text){
 const s=pulseWords(text)
 const has=re=>re.test(s)
 const arc=events(s)
 const wants=has(/気分|嬉し|喜|テンション|感[情激]|情緒|興奮|[心胸]が|気持|メンタル|やる気|元気|[楽悲]し|やった|上機嫌|はしゃ|祭り|よっしゃ|[!！]{2}/)
 const air=has(/跳|とび|飛[ぶんび]|宙|空[中高へにでを]|上空|浮|ジャンプ|頂点|滞空|着地|空間|空で|地面から/)
 const time=has(/時間|タイム|時[止をがのに空戻]|一時|時計|とき[がを]|秒針|時刻|世界[はがを]|時代/)
 const stop=has(/フリーズ|止[まめ]|停止|固ま|硬直|止め|静止|凍[結りっる]|一枚絵|ヒットストップ|ピタ|ぴた|マネキン|銅像|ストップ|一時|石化|[固かた]め|動かな|彫像/)
 const reset=has(/巻き?戻|逆[向再戻流行走]|さかのぼ|遡[るっ]|やり直|逆に|リワイン|リトライ|undo|アンドゥ|過去|逆さ|リプレイ|繰り返|前[のにへ]|直前|一回戻|後戻|ロード|戻って/)
 const hand=has(/手[袋首先]|[手腕指](?:だけ|[をにがはもから])|指先|掌|[左右片]手|グローブ|片腕|手のひら|片方/)
 const fault=has(/解[除凍]|先に|もぞもぞ|きょろ|だけ動|にぎにぎ|ぴく|故障|不具合|時[間差]|回線|バグ|固ま|同期|通信|遅延|動作確認|[らラ][ぐグ]|カクつ|ずれ/)
 const illusion=has(/ぬか喜|早[と合]|フライング|偽物|うそ|嘘|冗談|夢[オお]チ|目[がを]覚|現実に|違[うっい]|人違|見[直間]|我に返|じゃな|ではな|勘違|やっぱり?だめ|期待[外は]ず?れ?|[ダだ][ブぶ]り|誰も|残業|空に|冷め|無[効し]|なんだ|あれ[?。!]|消えた|水の泡|しらけ/)
 const sudden=has(/急|一気|いきなり|突然|一転|まさか|逆転|なんと|実は|その瞬間|とたん|途端|瞬[時間]|一瞬|ついに|ようやく|やっと|とうとう|ぎりぎり/)
 const reverse=has(/と思|[いう]のに|たら|け[どれ]|しかし|から[はの]?|のち|後|と思いきや|はず|ところが|直後|あと|そしたら|らしく|なのに|ものの|でも|から一転|ところで|した途端|けれど|らしい|じゃなく/)
 const repeat=has(/再び|(?:また|もう|やっぱ|さらに|何回|まだ|結局|もっと|二度|今度は|三段)|ジェットコース|乱高下|一喜一憂|浮き沈|上下|情緒|喜怒哀楽|アップダウン|行ったり|シーソー|ローラーコース|絶叫マシン|感情[がの]|二転三転|忙し/)
 return {
  positive:arc.some(v=>v[1]===1),negative:arc.some(v=>v[1]===-1),
  high:arc[0]?.[1]===1,low:arc[0]?.[1]===-1,
  finishHigh:arc.at(-1)?.[1]===1,finishLow:arc.at(-1)?.[1]===-1,
  shift:arc.length>=2,twice:arc.length>=3,
  wants,air,time,stop,reset,hand,fault,illusion,sudden,reverse,repeat,
  sign:has(/指先|動[いかく]|動き[始だ出]|先に|から[動再復]|効[かい]|[自確復]認|例外|ずれ|故障|通信|だらん|垂れ|ふにゃ|手[元をが]|眺め|解凍|気[付づ]|[見み]て|自由/),
  hold:has(/完全|ピ[タン]|ぴた|一[枚時]|ポーズ|写真|一切|[微静]動|カチ|のみ|ストップ|ヒット|静止|[何微]も|全身|そのまま|銅像|止め絵/),
  again:has(/戻[るろされしっ]|再[開生挑現]|ちょっと前|少し前|逆|行ったり|[さ逆]かのぼ|二度|もう一|やり直|ラバーバンド/),
  excess:has(/はじけ|弾[けむ]|全力|[大最高超]喜|爆発|全身|飛び上が|舞い上が|絶頂|突き[上抜]|マックス|踊る|盛り上|上が[るっ]|昇る|歓声|万歳|両腕|放出/),
  down:has(/下(が|げ|を)|頭を垂|重[さた]|ぐったり|落ち|うなだ|やる気|へな|力が|ため息|どんより|[はあ]ぁ|しゅん|しお|沈|どよん|だら|へにゃ|肩|真顔|ぐにゃ|残念/),
  relief:has(/逆転|[諦あ]き?らめ|[出き]てくれ|よかった|よっしゃ|うまく|救|盛り返|回復|再起|助[けか]|持ち直|間に合|本当|ハッピー|ちゃんと|見つけ|[好い]き|奇跡|希望|まだあ|[正本]夢|セーフ|ないと思/),
  negativeVerb:has(/やめ|禁止|不要|ダメ|だめ|いらな|な[いくし]|[ぬず][にで、]|やめ|[動し]かない|見せず|キャンセル|なし/),
  planted:has(/[跳飛]ば[なず]|[跳飛]びはね[ずな]|ジャンプ.{0,3}(?:なし|せず|しな)|立ったまま|足[をはが]|足元|接地|[足床地]につ|地に|地面|床から/),
  other:has(/相手|友達|友人|親友|彼[がは女]|[娘息兄弟妹姉父母]|あの人|選手|周り|周囲|仲間|[誰皆]か|子供|人の|他人|向こう|隣の|声を|見ている|見つめ|撮影|撮る|眺め|応援|祝福|励ま|手を振/),
  factual:has(/教え|解説|どう[やすい]|意味|とは|理由|何[故秒度]|仕方|したいな|言葉|方法|仕組み|検索|調べ|セリフ|写真|画像|ファイル|英語|英訳|翻訳|使い方|操作|再生位置|どこ|ボタン|サイト|コンテンツ|設定/),
  physical:has(/回転|スピン|回[しっ]|一周|舞う|着地|左腕|右腕|片足|片脚|片膝|すとん|蹴り上げ|膝を上げ|腰を落|踏ん張/),
  skill:has(/シュート|スパイク|走[っるり]|倒立|逆立|逆さ|撮影|人形|カメラ|[撮投]げ?|パス|ボール|キック|泳[ぎぐい]|宙返|浮遊|ふわ[りふ]|空中ダッシュ|噴射|滑空|うつ伏せ|土下座|崩れ落ち|寝転|お辞儀|お礼|ダンス|跳び縄|縄[飛跳]|手[をに]振|地団駄|踊|拍手|楽器|ダンク|逆上がり|会釈|楽曲|ダッシュ|お祝い|飛行|二段|着地失敗|頭を[打ぶ]|急停止/),
  role:has(/本人|自分|わたし|[僕私俺]|自分の番|なりき|主人公|ポーズ|演じ|世界|ゲーム|魔法|映画|役|気分|ように|みたいに/)
 }
}
function literalFeatures(c){
 const v=Object.values(c)
 const axes=[c.positive,c.negative,c.high,c.low,c.shift,c.wants,c.air,c.time,c.stop,c.reset,c.hand,c.fault,c.illusion,c.sudden,c.reverse,c.repeat]
 return [...v,...axes.flatMap(a=>v.map(b=>a&&b))].map(Number)
}

/** The first set describes literal words. This second view describes the
 * actor's changing situation and the scope of stopped time. The two can
 * disagree, e.g. "freezes except for my fingers" and "not even my fingers". */
function sceneFeatures(s,c){
 const {news,fair,foul,prize,story,frame}=storyCues(s)
 const path=moodEvents(s)
 const first=path.at(0),middle=path.length>2?path.at(1):0,last=path.at(-1)
 const clock=/(?:時[間計空]?|世界|一時|タイム|時刻|時計)(?:[がのもはをに]|だけ|ごと){0,3}(?:止|固[まめ]|[凍停]|ストップ|フリーズ|逆|戻|一時)|ヒットストップ|ストップモーション/.test(s)
 const still=/(?:手首|手袋|片手|腕|指|手|頭|全身|体)(?:も|が|だけ|まで|すら)?(?:止[めま]|固定|微動|静止|動かなく|動かず|動かない)|カチカチ|凍りつ|一切|何も|全身を止/.test(s)
 const wrist=/(?:手首|手袋|掌|グローブ|片腕|指先|片手|指|手のひら|[左右]手).{0,7}(?:先[にへ]|だけ|のみ|動[くかいき]|解凍|ずれ|遅|動作確認|投げ出|垂れ|落[ちと]|へな|たれ|力が|例外|効か|気[付づ]|見[るつ]|確かめ|反応|再開|復帰|固ま|自由|ふにゃ|だら|外れ|揺れ|ピク|ぴく|曲げ|開[いく]|にぎ|時)|(?:先|例外|解除|[初最]め|動く|効かない|バグ|動かせ|見|もぞ).{0,6}(?:手|グローブ|腕|指|掌)/.test(s)
 const fault=/回線|[らラ][グぐ]|カクつ|タイミング|バグ|同期|遅延|故障|ロボット|ポーズ[ボ釦]|ずれ|時差|タイムラグ|動作確認/.test(s)
 const rewind=/巻き?戻|リワイン|逆再生|逆行|リプレイ|巻き?直し|逆流|逆走|逆戻り|タイムリープ|逆の時間|さかのぼ|リトライ|引き戻|やり直|戻[しっされる]|ループ|繰り返|もう一[度回]|過去|出直|早戻|undo|アンドゥ|同じ|一部|リドゥ|再演/.test(s)
 const oscillate=/山.{0,6}谷|シーソー|喜怒哀楽|一喜一憂|情緒|感情.{0,6}忙し|乱高下|アップダウン|コースター|絶叫|転々|二転|行ったり|浮き沈|上がったり|上げ下げ|上下/.test(s)
 const surprise=/よく[見み]|まさか|びっくり|サプライズ|でも|けど|のに|だろ|ところが|実[は際]|ながらも|と思|かと思|ぬか|[反逆]転|はず|だって|だけ[でだ]|足りな|たのに|残り|まだ|でも|見直し|あれ[?!.]|よく考え|[まち]がい/.test(s)
 const owner=/(?:[他彼敵人君]|友人|友達|彼女|選手|家族|仲間|観客|みんな|相手|誰か)(?:は|が|に|を|の|から|へ)|見て[るた]|見送|撮る|撮影|手伝|声をかけ|祝福|声援|応援/.test(s)
 const denied=/(?:ない|なかっ|なく|な[しー]|ずに|キャンセル|抜き|禁止|いらな|ありませ)/.test(s)
 const seesaw=path.length>=3,turn=path.length===2,solo=path.length===1
 const y=[first>0,first<0,middle>0,middle<0,last>0,last<0,solo,turn,seesaw,
  news.includes(1),news.includes(-1),fair,foul,prize,story,frame,
  clock,still,wrist,fault,rewind,oscillate,surprise,owner,denied,
  c.negativeVerb,c.factual,c.illusion,c.air,c.hand,c.stop,c.skill,c.other,c.role,c.physical]
 const crosses=[turn,seesaw,solo,clock,wrist,rewind,frame,owner]
 return y.concat(...crosses.map(k=>y.map(v=>k&&v))).map(Number)
}
export function pulseFeatures(text){
 const s=pulseWords(text),c=pulseCues(s)
 return [...literalFeatures(c),...sceneFeatures(s,c)]
}

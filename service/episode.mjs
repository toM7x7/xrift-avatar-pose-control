// Score shorter clauses with a second model trained on independent events.
// Indirect news and an explicit emotion can disagree. Never use the
// fragment model alone to overwrite an explicit ending or a named skill.
import {cueRanker} from './packed-scorer.mjs'
import {episodeFeatures} from './episode-features.mjs'
import model from './episode-model.json' with {type:'json'}
import {moodEvents,personalFeeling} from './pulse-events.mjs'

const score=cueRanker(model,episodeFeatures)
export function episodeScore(text){
 const ranked=score(text),[a,b]=ranked.filter(r=>r.key!=='ground')
 const neutral=ranked.find(r=>r.key==='ground')
 const gap=a.score-b.score
 const outside=neutral.score-model.margin*a.score-model.threshold
 return {sign:a.key==='rise'?1:-1,gap,outside,active:outside<=0&&a.score>=.19}
}
const cuts=/[、。,!?.…→⇒]+|ところが|(?:る|た|だ|な)のに|(?:けど|けれども?|しかし|でも|それが|それなのに|そしたら|と思(?:ってたら|ったら|って|いきや|えば|い込ん)|いざ|直後|のあと|その後|そのあと|とたん|みれば|つもりが|た日[はに]|とこ[でに]|(?:だっ|し)た人に(?=舞い|[突急]|[訪届降])|瞬間|後半|からの|のち|のはずが|まさかの|やっぱり?|見てみたら|いきなり|突然|途端|結局|一転|またもや|さらに|次の瞬間|最後[はに]|その時|今度[こは]|実は|だけど|そして|すぐ[に]?|あんなに|本当は)|(?<=[いしてでっけれめ])たら|(?<=ん)だら|(?<!っ)から(?!かん)|(?<=て|い)たけど|(?<=る|い|た|ん|だ)って(?=[、…な思信喜言])|(?<=る|た|い|て|後|瞬間)(?:と|が)(?=また|余計|急|一気|再び|現実|すぐ|本当|奇跡)|(?:と|って)(?=気[づ付]|聞|思|叫|言)|(?<=っ)て(?=たら|直後)|(?<=[日々心顔元気])に(?=春|光|望み|晴れ|希望|一筋)|(?=一瞬で|歓喜の|チャンス|どん底|[祝乾]杯|[一再]転|[急再]上昇|急降下|明るく|[天突]元?突破|光[がを]|高値|安値|上々|壊滅|全快|全滅|力尽き|[急大]回復|抜擢|[歓復]活)|(?<=[るいらわきたっん])(?:の|ん)?だ(?=と叫)/
const movement=/[足腕手指肩肘膝腰顔首頭脚]|[右左]|拍手|傾|走|伸ば|下[がげ]|[振踊回跳蹴飛][りるっびぶん]|するだけ|してほしい|ジャンプ|ダンス|重力|位置|体型|テンポ|全身|表現|せず|[お挨]じぎ|[長遅速高強早]め|[番枚回秒分]目|角度|お辞儀|演技|軸|全力/
const signal=/運命|夢|[心胸]は|幸[運福]|心[がの]|天[に国]|大[好嫌]|絶[望頂]|人生|気[持分]|心情|感[情激]|気力|テンション|ハッピ|願い|有頂天|涙|元気|自信|やる気|[希絶]望|盛り上|気落ち|情緒|メンタル|賑やか|懸賞|夢中|ウェーイ|気合|[絶有]頂/
const news=/成績|[金銀]賞|当[選た]|運[命勢]|審[査判]|試[合験]|得点|賞金|[一二三特]等|曜日|先着|決[勝定]|予定|[抽落入当]選|特別|一等|選ば|推し|[出発変追]表|大[会賞]|搭乗|バス|くじ|給料|予約|参加|店|通知|データ|更新|演奏会|ゲーム|ゴール|判定|優勝|[合失]格|有効|チケット|財布|収入|臨時|お金|電池|大会|仕事|出演|招待|宿題|レア|ボーナス|メール|回復|希望|記録|ライブ|パーティ|入手|学年|連[絡勝休]|[配返誤]信|目的|[逆反]転|達成|クリア|[対優当]象|成[功果]|[勝敗]利|階級|出番|夏休|休[み日暇]|[実成]績|給与|半額|[会料割]引|初戦|価格|売買|購入|敗退|[有優]勝|チャンピオン|キャッシュ|ポイント|コンボ|クーポン|表彰|応募|期限|発表|大当たり|審判|特価|月曜|没収|開演|番号|人事|募集|当日|落とし物|キャンセル|祝[勝杯福]|ランキング|[取手]に入|大金|景品|[経収支]済|勤務|運賃|税[金額]|特典|中身|進級|[一初]勝|カギ|食事|天気|進出|告白/
const cue=/思[いうっ]|はず|直後|実は|[!?…]|[だた]ら|でも|たのに|だけど|やっぱり|けど|けれど|一転|まさか|一瞬|最後[ので]|今度は|という|急に|聞いた|のち/
const drop=/見ると|実は|ただの|見間違|別の|他の|ほかの|人違い|違[っいう]|偽物|冗談|嘘|うそ|現実|夢(?:見|を見|だっ)|ミス|のも束の間|ではな|署名|誤[送記植]|やり直し|やらかし|じゃな|おもちゃ|だっただけ|勘違い|思い違い|偽[装者]|間違|別人|見落とし|もぬけ|偽り|幻(?:だ|で)|まぼろし/
const switchBack=/間に合っ|見つ[けか]|あった|ここにあ|実は[本合]|譲って|いい[こ事]|セーフ|いたよ|来てくれ|助[けか]|[当追再]選|本当だ|やっぱり?[正合]|戻った|受か|残って|延長|あります|まだある|本物|味方|キャンセル待ち|勝てた|増えた|解決|復[活帰調旧]|抜擢|採用|[選任指]名|選ばれ|[一特]等|[特大金]賞|明るく|幸せ|回復/
const physicalOnly=/しな[いく]|[でに]して|[てに]ほしい|[てし]ください|動[き作]|速度|サイズ|腕を|足を|右に|左に|大きく|ゆっくり|早く|踊り|踊っ|横に|ずに|[なだの]演技/

// A narrator often names a setback without saying "sad". Score
// independent evidence. A promising start can evaporate, a lost
// object can reappear, and a joke can turn that around once more.
const reversalMarker=/はず|でも|けど|けれど|のに|まさか|実は|と思|でしょ|直後|[ち一]転|からの|最後|勘違|発覚|結局|どうやら|だと|信じ|一瞬|あった|よく見/
const protectedAct=/段[上跳]|踏ん|元気を分け|[宙波空]中|ジャンプ|跳[んびねぶべ]|[飛と]び[あ上]|浮く|風に|ゴム|当た[りる]そう|舞(?:う|っ)|[踊泳歩走倒滑蹴振伏逃受打]っ?[いきぐるれっげしす]|蹴[りる]|泳[ぎご]|ぬか喜|[上回前後飛]し?げり|[動姿]作|(?<!リ)アクション|首を|剣|ロー[ルプ]|頭上|大技|掛け声|技を|踊り|転び|転ぶ|こけ|よろけ|きりもみ|拳|両手|硬直|よろよろ|傷|うわっ|後悔|反省|自慢|板|地面|つまず|あぶな|バランス|止っ?て|待って(?=[、。!]|$)|超能力|必殺|魔法|[放着]てる?|着弾|放っ|ストップ(?![高安])|つまづ|おっと|止っ|衝突/
const joy=/やっ[たほ]|万歳|[祝][福勝杯]|優勝|感涙|甲斐|[よっ]しゃ|キマっ|大喜|晴[れ天]|青空|チャンス|最高|[幸喜]せ|味方|入賞|ゲット|この日を|かいがあ|勝ち|うれし|嬉し|ハッピ|胸が|心.{0,2}[踊躍]|[感歓][動喜激]|[希高願]望|待望|夏休|休暇|わっしょい|[ヒひ][ャゃ]っ?[ほホ]|ガッツ|テンション|至福|天にも?|心が|春が|[神大]引|よかっ|復活/
const grief=/がなくな|まみれ|[ボぼ][ロろ][ボぼ][ロろ]|(?:恋|青春|友情)(?:が|も)(?:今)?終わ|救世主|電欠|だらん|心が折|がっか|落胆|ぐったり|しょ[げぼ]|絶望|しおれ|テンション|[悲寂悔辛]し|残念|[落消]ち?込|不幸|心配|げんなり|へろへろ|気力|どん底|泣[きい]|窮地|[つ辛]ら[いかく]|もう終|詰ん|落選|落第|へこ[んむ]|凹|ふさぎ|真っ暗|どよ|お通夜|疲れ|青ざめ|暗い|ガーン|[トと]ホ|とほほ|しくじ/
const actors=/誰か|みんな|[僕俺私自代君]の代わり|周りの|[選役]手が|[人親友]が|応援/
const inferable=/なくし|失くし|ない[、!…]|[まに]ちがい|見つ[かけ]|手応え|成し遂|報われ[るた]|こんな[あに]|[現奇]実|[空快]晴|取れ[たる]|天気|太陽|一筋|[な何]んて[こ事]|暗[闇黒]|光[がを]|疑い|危うく|詰み|ご褒美|望んだ|ほしい|待ちに待|お金|入手|ポジティブ|ネガティブ/
const plainMotion=s=>protectedAct.test(s.replace(/(?:敵|[人彼私君親父母]|相手|仲間|友[人達]|相棒|司会|審[査判員]|先生|ドクター|係員)(?:が|は|も).{0,7}(?:首を|手を|両手|胸を)/g,'・'))&&!/[心胸]が[躍踊]|復活|はしゃ|感情|気[持分]|嬉し|[大歓]喜|人生|[振あ]り回さ|落胆|一喜|落選|[希絶]望|テンション|[大歓]勝利|気力|疲れ|ハイテンション|喜[びぶん]|報わ|回復|力尽き|[希幸]福|幸せ/.test(s)
export const misfortune=s=>grief.test(s)||/期限|失[業効注]|(?:[取途]り?消|消し[ちてた]|おじゃん|延期|忘れ|故障|破損|途切|キャンセル|がなくな|消[えし]|使い切|敗退|なくし|エラー|紛失|台無し|真っ暗|フイ|売[切り]|水の泡|空振り|請求|損失)/.test(s)

// Stems that keep their polarity when the subject, topic and
// politeness suffix change. A counterfactual cancels its predicate.
const goodTurn=/救世主|再浮上|天辺|てっぺん|首席|甲斐があ|かいがあ|なれた|当て[らた]|首位|[大新]記録|優勝|チャンピオン|手[をに]入れた|[晴青]空|大勝利|祝勝|報われ|心が[踊躍]|[早当大]上がり|高気圧|ファンファーレ|歓喜|[ヒひきキ][ゃャ][ッっー]?[ホほぁあ]|[っッ][しシ][ゃャ][あアァっー]|[セせ][ーぇ]?[フふ]/
const setback=/(?:泥|砂|埃|灰|ゴミ)まみれ|[ボぼ][ロろ][ボぼ][ロろ]|(?:恋|青春|友情)(?:が|も)(?:今)?終わ|電欠|(?:使[えっ]|残[らっ]|来[らた]|間に合[わっ]|入れ|戻[らっ]|出られ|もらえ|見つから|買え|選ばれ|会え)な[いくか]|延期|先送り|青ざめ|ふさぎ|塞ぎ|へこみ|途切|有効期限切れ|疲れ|くたくた|クタクタ|どしゃ[降ぶ]|誤り|力尽き|失[速神]|苦[虫痛笑]|どんより|雨雲|嵐|真っ暗|詰ん|やらか|お通夜|[とト]ほほ|お先真っ|[無不]効|落とした|台無し|[見持]失|紛失|もう[無な]い|[課税支請][金出求].{0,5}(?:高|上|増|来|倍)|やる気.{0,6}(?:消|流|無|逃|なく)|遅刻|故障|中断|入[力場]ミス|ミスった|嫌[なだ]|[奪消]われ|喪失|枯れ|おじゃん|パ[アァー]に|定休日|ダメ[だでっ]/
const revoked=/第二[段形]|[次別]の形態|(?:まだ|実は|もう一).{0,5}(?:ボス|ラスボス|敵|フェーズ|形態|本番)|ただの|[仮借]物|[幻偽]の|レンタル|中古|ダミー|品切|見本|サンプル|練習|テスト|[仮暫]定|再[審検]|デモ|冗談|オチ|夢(?:だ|見)|予行|[避防]難?訓練|(?:シュミ|シミュ)レーション|[間勘]違|首を横|[他別]人|反則|やり直|[取持]り上げ|さらわれ|消[えし]|[奪剥]われ/
const result=/(?:自分|私|俺|僕)(?:の(?:分|もの|番号)?)?も(?:あ[るっ]|載[っる]|見つ)|(?:便|バス|列車|電車|助け|味方|援軍|救援|救い)(?:が|も)来た|(?:席|名前|番号|答え|記録|手元|財布|出番|居場所|予約|希望|予備)(?:が|も|に|ちゃんと|まだ|ここに)?(?:あ(?:っ|る)|あった|ある|残っ|見つ|載[っる]|あん)/
// A brief recovery is followed by a drop unless the next clause
// actually says what came after it.
const brief=/(?:ほんの|たった)?(?:一瞬|一時|一度|少しの間|ちょっと)(?:だけ|しか|限り)/
const announcement=/発表[がを]|確認[し中]|審査[中の]|の練習|の試合|[選当入合]格?発表|の時間|ニュースを|会場へ|待ってい|確かめ|面接中|試合を見/
const instruction=/してみて|してほしい|してください|おねがい|お願い|長め|短め|しながら|[速遅]く|動かさ|離さ|ジャンプせず|足を|足は|足裏|つけたまま|跳ね|ジャンプ|飛び上が|跳[んびぶ]|[左右][腕手]だけ|[右左]の指/
const compound=/中止|キャンセル|消滅|白紙|無効|没収|横取り|間に合[わ]|除外|貸し出し|未[完定]|嘘|さらわれ|消えて|取り上げ/

const firstNews=/新(?:発見|生活|記録)|大好[物評]|[当大]当たり|[祝乾]杯|ゴール|祝勝|合格|ごほうび|お宝|大金|初勝利|出番が来|歓喜|当選|声をかけてもら|両思い|わき上が|勝[利っ]|大成功|けた[!ーっ]|見事|復活|[大特一]賞|アゲアゲ|願い|かな[っう]|叶[っう]|天に(?:も)?[昇登の]|元気もりもり|高値|上々|急上昇|限界突破|天元突破|[よっ]しゃ|クリア|春が|プレゼント/
const firstLow=/もうお手上げ|くたくた|ぐったり|力尽き|落胆|限界|不調|悪天候|暗かっ|凍[っえ]|気分.{0,4}沈|どん底|諦め|落ち込|沈ん|最悪|人生の[底闇]|空っぽ|[疲尽]れ|(?:一筋|ひとすじ)の(?:希望|光)|真っ暗|自信.{0,4}(?:な[いく]|ゼロ)/
const nextHigh=/[救味][援方]|回復|抜擢|返却|[快晴]れ|明るく|軽く|復活|幸せ|生き返|天国|[大歓]喜|立ち直|助か|希望|[感逆][動転]|効い|元気にな|チャンス|光[がを]|再[接入]続|[特一二]等|[大特金]賞|[当入]選|受[か賞]|なれた|届け|届く|できた|助け船|全快/
const secondLow=/誤解|失格|絶望|消えて|落胆|奪われ|思い違|残念|消えた|うそ|ミス|不合格|ではな|外れ|落ち込|しおれ|失速|急降下|[冷水]を|効[力果き].{0,5}(?:終|切|消)|電池切|中止|[遅前]かった|まぼろし|幻[だで]|取り消|[時期]限.{0,6}過ぎ/
const afterthought=/水差し|[時期]限.{0,8}過ぎ|[無不]効|ほんの[一少]|ただし|但し|まだ[本前]|[幻偽][も物]|数字.{0,4}(?:逆|違)|誤り|間違|[小ち]さ?な.{0,7}(?:だけ|ひとつ|しか)|[0-9一二三四五六七八九十]+年?前の|見せかけ|もどき|[前予]説|予告|こだま|ひとりごと|お世辞|[口言]だけ|補[習講]|失[効格]|使用済|空気だけ|季節外れ|真冬|定休|効[力果き].{0,4}切|安値/
const missed=/(?:買っ|購入|[払届]っ|注文|申し込|使っ|受け取っ|さっきまで|昨日だ|先月|先週).{0,18}(?:[値割]引|セール|半額|さらに安|価格[低下]|値下げ|無料|割安)|(?:昨日|きのう|先週|先月|前日|午前[中まで]).{0,2}まで(?!に)/
const outsideAction=/(?:自分は|僕は|私は|俺は|相手は|この子が|友人が|見ている|を見て|肩の向き|撮りたい|腕の動き|左に|右に|演じるだけ|見守|待機|拍手)/
function episodeMarks(t){
 const literal=moodEvents(t)
 if(literal.length>=2)return literal
 if(/(?:暗かっ|凍っ|沈ん|どんより|冷え切).{0,4}(?:気持ち|心|気分|顔|表情)/.test(t)&&!nextHigh.test(t))return [-1]
 if(/(?:お宝|特賞|ご褒美|ごほうび|アゲアゲ|ハイテンション|祝勝|両想い)/.test(t)&&!setback.test(t)&&!literal.length)return [1]
 const start=t.match(firstNews),low=t.match(firstLow)
 if(start&&secondLow.test(t.slice(start.index+start[0].length)))return [1,-1]
 if(low&&nextHigh.test(t.slice(low.index+low[0].length)))return [-1,1]
 if(literal.length)return literal
 if(/(?:願い|夢|希望|祈り|悲願).{0,10}(?:かな|叶|届|実[現っ])|天(?:に|へ)も?[昇登]|アゲアゲ|全快|祝杯/.test(t))return [1]
 if(/(?:上昇|最高|突破|ストップ高|株高|高値|元気もりもり|いける|アゲアゲ|空を突き抜け|打ち上げ[花華]火|ぽかぽか|虹)/.test(t))return [1]
 if(/急降下|ストップ安|安値|安[ーぅ]い|[暗寒]かっ|[凍冷][えっ]|にわか雨|あかん|もう終/.test(t))return [-1]
 return literal
}
function cut(s){
 return s.replace(/(ストップ高|ストップ安)/g,'、$1、').split(cuts).map(t=>t.replace(/^(?:って|それで|そこに|のに|んで|もう一発|ほんとに|など)+|(?:みたいに?|のように?|ような|のとき|の時|ところ|役|って|という|する自分|した人|人の動き|の瞬間|だったの|のはず|だって|[とがをへにの])+$|[「」『』"]/g,'')).filter(t=>t.length>=2)
}
export function readEpisode(s,prior,vote){
 if(!s||s.length>80||prior.length>=3)return
 const fragments=cut(s)
 if(!fragments.length||fragments.length>8)return
 const headline=news.test(s)||signal.test(s)||personalFeeling(s)
 const reversal=cue.test(s)
 const expression=joy.test(s)||grief.test(s)||inferable.test(s)
 const supported=headline||expression||vote.accepted||prior.length&&reversalMarker.test(s)||goodTurn.test(s)||setback.test(s)
 if(plainMotion(s)||actors.test(s)&&!/(?:僕|俺|自分|私|気持ち|嬉し)/.test(s))return
 if(/心|気持|気分|感情|情緒|人生|テンション|メンタル/.test(s)){
  const season=Array.from(s.matchAll(/[春夏冬]|[陽日]差し|雪|雨|虹|嵐|晴[れ天]|曇/g),m=>/[春夏陽日虹晴]/.test(m[0])?1:-1)
  if(season.length>=3&&season.at(-1)!==season.at(-2)&&season.at(-2)!==season.at(-3))return season.at(-1)===1?'swing':'dip'
 }
 if(!supported&&!missed.test(s)&&!firstNews.test(s)&&!firstLow.test(s))return
 if(missed.test(s)&&!prior.length&&!outsideAction.test(s)&&!/(?:ダンス|地団駄|走|狙う|ジャンプ|並[ぶん]|待[ちつって]|確認|欲しい|変更)/.test(s))return 'wilt'
 const series=[]
 const push=(v,strong=false)=>{
  if(!v)return
  if(series.at(-1)?.v===v){if(strong)series.at(-1).strong=true}
  else series.push({v,strong})
 }
 let inferred=0
 let named=0
 for(const t of fragments){
  if(/^(?:人生|心|テンション|気分|最初|今日|明日|[祝連]休|新しい[^にがはを、!。]{1,5}|今まで|ずっと|ずーっと)$/.test(t))continue
  if(/^(?:まで|さっき|ぐらい|やばい|とき|最初|まずは|最初は|ふと|なんか|[左両右]手|ゆっくり|その時|最後|続いて|見直す|最後まで|今日は|さすが|もう一度|もっかい|今度|どうぞ|てから|[しお]願い)$/.test(t))continue
  if(/^(?:(?:う|わ)[わぁあーっ]+|え[ぇーっ]+|最終(?:回|戦|面|章|日|ステージ)|[今来先翌]日|張り切って|[一二三四五]日目|明日|最初|途中|あとは)$/.test(t))continue
  if(instruction.test(t)&&!joy.test(t)&&!grief.test(t)&&!firstNews.test(t)&&!firstLow.test(t))continue
  if(announcement.test(t)&&!/(?:喜[びぶん]|歓喜|落胆|絶望|勝っ|あった|なかった|決定|当選|落選|なった|大喜び)/.test(t))continue
  if(series.at(-1)?.v===1&&/(?:日付|曜日|カレンダー|日めくり|時計|時刻|日にち).{0,10}(?:間違|違|ずれ|ズレ|進ん|遅れ)/.test(t)){push(-1,true);continue}
  if(series.at(-1)?.v===1&&revoked.test(t)&&!result.test(t)){push(-1,true);continue}
  if(series.at(-1)?.v===-1&&result.test(t)){push(1,true);continue}
  if(series.at(-1)?.v===1&&afterthought.test(t)){push(-1,true);continue}
  const literal=episodeMarks(t)
  if(literal.length){
   if(!prior.length&&literal.length===1&&literal[0]===1&&firstNews.test(t)){inferred++;named++}
   for(const v of literal)push(v,true)
   if(literal.length===1&&literal[0]===1&&(compound.test(t)||brief.test(t)&&series.length>1))push(-1,true)
   continue
  }
  if(goodTurn.test(t)!==setback.test(t)){
   push(goodTurn.test(t)?1:-1,true)
   inferred++
   named++
   continue
  }
  if(movement.test(t)&&!signal.test(t)&&!news.test(t)&&!joy.test(t)&&!grief.test(t))continue
  if(/^(?:叫ん|言っ|聞い|思っ|見て|みて|見た|叫ぶ|思う|私が|自分が|夢の|今の|その|変化|続け|遊びに来|会いに来|見に来|見に行|確かめに行)/.test(t))continue
  if(series.at(-1)?.v===1&&drop.test(t)){push(-1,true);continue}
  if(series.at(-1)?.v===-1&&switchBack.test(t)){push(1,true);continue}
  if(physicalOnly.test(t)&&!personalFeeling(t)&&!signal.test(t)&&!firstLow.test(t)&&!firstNews.test(t))continue
  const {sign,gap,outside,active}=episodeScore(t)
  const weak=gap>=.18&&outside<.3&&(reversal||headline||expression)
  const strong=gap>=.39&&(active||outside<.29)
  if(weak||strong||gap>.13&&active&&expression||gap>.27&&outside<.37&&misfortune(t)){
   push(sign,strong)
   inferred++
  }
 }
 const path=series.map(r=>r.v)
 if(!path.length)return
 const solid=series.some(t=>t.strong)
 if(prior.length===2&&prior[0]===1&&vote.accepted&&vote.key==='dip'&&vote.score>.67&&/(?:一筋|ひとすじ|わずか|最後|ほのか|たった一つ)の(?:希望|望み|光|チャンス)|まだ[光望]|一縷/.test(s))return 'dip'
 if(prior.length===2&&!(path.length===3&&solid&&(reversal||expression||headline)))return
 if(path.length===1){
  if(prior.length===1&&path[0]===prior[0]&&prior[0]>0&&/(?:連|夏|冬|春|お盆|[祝休])休[暇み]?/.test(s)&&!outsideAction.test(s))return 'thrill'
  if(prior.length||!inferred||!named&&(!(headline||expression)||!solid&&!misfortune(s)&&!vote.accepted&&!(news.test(s)&&vote.score>.26)))return
  if(!named&&path[0]===1&&!solid&&vote.score<.26&&!expression)return
  if(named)return path[0]===1?'thrill':'wilt'
  if(vote.accepted&&vote.score>.45&&['thrill','wilt','swing','dip'].includes(vote.key))return vote.key
  if(!expression&&!news.test(s)&&!vote.accepted&&!misfortune(s))return
  return path[0]===1?'thrill':'wilt'
 }
 if(!solid&&!prior.length&&!reversalMarker.test(s))return
 if(!expression&&!headline&&!vote.accepted&&!named&&!firstNews.test(s)&&!firstLow.test(s))return
 if(!expression&&/(?:後悔|自分のせい|大失態|止め|制止|ストップ(?![高安])|[落合当]選?格発表)/.test(s))return
 if(path.length===2)return path.at(-1)===1?'rescue':'hasty'
 return path.at(-1)===1?'swing':'dip'
}

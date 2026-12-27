// Decide when a reading of the speaker's emotion can take precedence.
// Pure text rules only. No dependency on inference, poses or UI state.
import {blocksMotion} from '../planner/text-guard.mjs'

const skill=/跳[びぶんね]|ジャンプ|着地|空中|無重力|逆立|倒立|宙返|蹴[りるっ]|キック|投げ|スパイク|ダンク|シュート|バット|サーブ|回転|一周|回[りるっ]|スピン|ダンス|踊|ステップ|足踏み|屈伸|スクワット|しゃが|土下座|跪|膝を|寝転|寝る|横たわ|倒れ|崩れ落|振[りるっ]|挨拶|おはよう|こんにちは|こんばんは|ありがと|ごめん|謝[っる]|応援|拍手|お辞儀|会釈|万歳|バンザイ|ガッツ|変身|波動|ビーム|演奏|指揮|楽器|弾[いく]|弓を|銃を|ボールを|写真を|カメラを|抱き|受け取|両[手足腕]|手を|体を|礼を|左右|首を|腕を|背伸び|腰を|頭を|傾け|走[るりっ]|歩[くい]|歩き(?!出)|飛[ぶん]|飛び(?!出)|浮[くかい]|止め[てる]|固ま|動けな|地団駄|逆上がり|瞬間移動|バク転|[0-9一二三四五六七八九十]+[回度発拍秒]|[2-9二三四五六七八九十]歩/
const reject=/やめ[てる]|[はを]パス|(?:今回|今日|今度|次|いま|今|、)パス(?:で|し|だ|$)|見送(?:る|って)ことに|無しにして|しない|せず|キャンセル|取り消|禁止|(?<!見)ないで|したくな|たくない|たくありません|入れず|いらない|不要|抜き[でに]|じゃなく|ではなく|だけは|以外|かわりに|代わりに|ずっと動か|動くな|なしで|[らわかさ]ずに|なくていい|(?:動作|反応|モーション)なし|設定|検索|方法|教えて|作り方|使い方|解説|説明|訳して|翻訳|天気予報|おしえて|どうすれば|なぜ|どこで|って何|ってなに|意味は|できますか|いくら|とは[?。]|^合成|プログラム|ソースコード/
// Share declines across the main reader, the optional reaction, and
// unknown-word suggestions. A declined action must not reappear there.
export function declined(text){
 return blocksMotion(text)||reject.test(text)||/こちら|やめ|なしに|どうして|なくて|やらな|使わず|なくす|意味|やり方|くださいません|動けない|変更|修正|わから|分から|できない|拾わない|書いて|何ですか|立入|よくない|たくな|別の|間違い|間違って|出来ない|止めて|動かすな|中止して|いらな|もういい|遠慮し|ご遠慮|結構です|キャンセル|省いて|やらん|見送りで|今回は無し|やらず/.test(text)
}
// Closed list. New skills are automatically protected even before the
// language router learns what their names mean.
const stock=/^(?:cheer|open|reach|scratch|nod|tilt|turn|proud|sad|shock|dip|sway)$/
const story=/たら|だけど|のに|ところが|でも|けれど|けど|最後|次に|その後|続[きい]|さっき|追加|足して|変えて|変更|修正|からの|と思[っい]|勘違い|早とちり|→|⇒/
const another=/^(?:[私僕俺]|わたし|自分)?(?:の)?(?:友達|親友|同僚|相手|先輩|後輩|あの人|誰か|隣の人|彼女|彼氏|推し|仲間|みんな)[がはも].{0,24}(?:喜[んぶ]|照れ|驚[いく]|怒|泣[いく]|がっかり|落ち込|ほっと|決意|得意|ドヤ|覗|はしゃ|怯え)/
const compound=/[、。]?((?:だった|[しっい]た)けど|けれども?|のに|ところが|だけど|いてから|→|⇒|そのあと|その後|そして|続いて|からの|次に|したあと|してから|ったあと|[、。]でも)[、。]?/
const fixed=/(?:足[はを]?(?:固定|そのまま|止めて|動かさ(?:ない|ず)(?:で|に)?)|足を(?:地面|床)に(?:つけ|付け)(?:たまま|て)|その場で|踏み出さずに?)/

function allowed(s){
 const stripped=s.replace(fixed,'')
  // A device in a story isn't a request for language translation.
  .replace(/翻訳(?:機|装置|アプリ)(?=[がはのにで])/g,'機械').replace(/訳して(?=しま|いた|くれた)/g,'変えて')
  .replace(/楽器の音|[曲音]が(?:流れ|聞こえ)|音楽が(?:流れ|聞こえ)|曲がり角/g,'音')
  .replace(/(?:[がは]|から)(?:急に|いきなり|突然)?飛び出して(?:きた|くる)/g,'が出現').replace(/(?:今は|こっちを?)?見ないで(?:よ|ね)?[!。]*$/,'')
 if(/右[手腕足]|左[手腕足]|そのまま|同時に|を[上下]げ|くるっと|ひね[るっ]|押す|方向|向けて|[1-9]秒|揺[れら]|コマンド|ハイタッチ|ワープ|テレポート|マラソン|だけを|だけで|っとして[いて]|相手の|キャラ|に向かって|を操|操られ|跳ね|上半身|下半身|振動|倒立|待機|滑[っりる]|スケート|忍び足|ピース|指サイン|曲[をにがは]|おまかせ|適当に?|なんでもいい|何でもいい|課題を|宿題を|目撃|観客/.test(stripped))return false
 return !blocksMotion(stripped)&&!reject.test(stripped)&&!skill.test(stripped)&&!another.test(s)&&
  !/(?:嬉し|うれし|楽々し|恥ずかし|悲し|怖|恐ろし|得意げじゃ|興味が|興味は|気になら|覗かな|のぞかな|照れな|驚かな|驚か|喜ば|落ち込ま|がっかりし|決意し|安心し|ほっとし)(?:く?ない|くなく|ず|なく|ません)|(?:全然|別に|少しも).{0,14}ない/.test(stripped)
}

const vague=/^(?:どの気持ち|まだ動きに変換|動きを1つに絞り|動きを特定|どの表現が近い)/
const sceneRole=/^(?:R3[1-9]|R4[047]|R50|R53|R6[26]|R73|R75|A0[12]|A1[2348])$/
const begins=/(?:踏み出[しすそせ]|踏み出した|歩き出|歩み出|一歩[をだ]|[一1]歩(?:前|進)|前[へに][一1]歩)/
// The routine bank also serves as a guesser. A guessed jump after
// "something flew out" is not an instruction to make the actor jump.
// Only reconsider a small set of such guesses, with positive evidence.
const specialist={
 peek:/好奇|興味|気にな|聞いたこと|聞き慣れ|見たこと|見慣れ|不思議|未知|新種|扉の|の奥|の隙間|中身|なに[なこ]|知りた|何だろ|覗き|見せて/,
 recoil:/破裂|突然|轟音|いきなり|飛び出|爆発|悲鳴|耳元|雷[鳴がの]|急に|割れ[たて]|後ずさ|驚いた/,
 relief:/安心|安堵|ほっと|ホッと|[ひ一]と?息|よかった|荷が|助か|無事|ぎりぎり|セーフ|間に合|問題(?:は)?な|見つか|見付か|取り越し|緊張[がもを]|杞憂|ほぐれ|命拾|胸をなで|なんとか|やれやれ|ほどけ|解かれ|解放|探し[たて]|残って|[無な失]くし|戻った/,
 joy:/うれし|嬉し|ご褒美|あふれ|溢れ|幸せ|るんるん|満開|夢が|歓喜|はじけ|お祝い|感激|花火/,
 shy:/照れ|恥|はずか|見ないで|褒め|ほめ|赤[いく]|顔が|気まず|穴が|人前|視線|隠れ|ばれて|はにか|もじもじ|火照|ほっぺ/,
 resolve:/覚悟|決心|決意|決戦|やる[ぞ気]|やってや|勇気|気合|次こそ|もう一度|よし|今こそ|踏み出|諦め|あきらめ|負け[なず]|迷い|立ち上が|背中を押|満を持/,
 loss:/がっかり|しょんぼり|落胆|だめだっ|ダメだっ|不採用|中止|来なかった|[落冷]ち[たて]|誰も|ひとつずつ|失望|期待[外し]|撃沈/,
 pride:/自慢|誇らし|得意げ|見せびらか|自信|どうだ|どうよ|トロフィー|一位|優勝|王者|天才|見て[よこ]|私の|俺の|ドヤ|鼻高|孔雀/
}
const fluid=/^(?:worry|pulse|star|bow|refuse|levitate|flutter)$/
const literal=/踊|飛び跳|タイミング|浮遊|宙|指を|歩幅|左右|右手|左手|ハイタッチ|バク|くるり|振り|ふらふら|頭[をが]|抱え|ホバリング|滞空|手足|ヒトデ|ものまね|モノマネ|パーに|全身|疲れ|パニック|心配で|どうしようも|困って|羽ばた|はばた|断[るっり]|断固|拒否|礼儀|かしげ|配信|ミスして|両方|あたま|キョロ|きょろ|あわて|あたふた/
const reversal=/勝[っ利]|大当たり|大はしゃぎ|大喜び|合[格否]|当選|落選|失格|優勝|逆転|大成功|ぬか喜び|早[と合]|どん底|喜ん|外れ|外した|急落|絶望|悔し|落差|落胆|しょんぼり|歓喜|悔し|くやし|燃え尽|がっかり|疲れ|やる気|ぴょ[んこ]|[上下][がげ]|ジェットコースター/
const fromReaction=(i,s,r)=>{
 if(!fluid.test(i.plan)||literal.test(s)||i.spin1||i.landing1||i.signal1||i.beats1)return false
 if(i.plan==='pulse'){
  // Keep reversal structure, even when its last clause alone makes a
  // good one-word prompt. In particular, preserve disappointment ->
  // recovery and repeated ups and downs in a single pulse performance.
  if(/からの|と思|予想|はず|てたら|たのに|たけど|まさか|に変わ|見せかけ|[っい]たら|急転|夢(?:だ|落ち|オチ)|じつは|実は|ところが|裏切|だめ|ダメ/i.test(s)&&!(/なくし|失くし/.test(s)&&r.key==='relief'))return false
  if(i.role1==='rescue'&&!(r.key==='peek'||r.key==='relief'&&/失くし|なくし|ぎりぎり|助か|ほっと/.test(s)))return false
  if(i.role1==='hasty'&&!['joy','recoil','pride'].includes(r.key))return false
  if(['swing','dip'].includes(i.role1)||reversal.test(s)&&!['pride','peek'].includes(r.key))return false
  if((i.role1==='wilt'&&r.key==='loss')||(!i.role1||i.role1==='thrill')&&r.key==='joy')return false
 }
 if(i.plan==='star')return r.key==='recoil'&&/が.{0,7}(?:飛び出|落ちて)/.test(s)
 if(i.plan==='levitate')return r.key==='relief'||r.key==='recoil'&&r.context&&/爆発|雷|閃光|落雷|稲妻/.test(s)
 if(i.plan==='flutter')return r.key==='pride'
 if(i.plan==='refuse')return r.key==='loss'&&!/ストップ|以上|断|遠慮|待って|お断り|いや|嫌|だって|ダメだよ/.test(s)
 if(i.plan==='bow')return r.key==='relief'
 return true
}
// A report of an event is different from a request to perform a
// specialist movement. Leave quoted speech, edits, reversals, virtual
// forces and intentional contacts with their dedicated readers.
const scenery=/(?:夕[焼日凪]|夜明け|灯[り火]|明かり|嵐|地平線|花びら|落葉|大地|つぼみ|蕾|川底|雪|凍[りっ]|花[が咲]|氷|暗闇|星空|月明かり|夜空|湖面|水面|夕暮れ|風景|王冠|船[がはの]|霧|夕日|一面)/
const report=/(?:帰ってきた|流れた|してくれ|てくれ[るた]|てもら[うっ]|とたん|出てきた|鳴った|気がする|のにな|られた|呼ばれ|驚いた|びっ+くり|気づいた|聞こえ|出現|夢[がの]|叶[っい]|があった|背後|突如|飛び出してき|いきなり|突然|思わず|知らない|見慣れ|気にな|見つかった|初めて|破裂|雷[の鳴]|目が合|約束が|正体|無事|くれた|くれたら)/
const actionRequest=/お願い|したい|ちょうだい|ください|してね|押し|止め|待って|助け|励ま|あや[すし]|させ|慰め|真似|まね|つもり|開く|広げ|役|観客|フリ|叩|よけ|避け|[手腕脚掌]で|壁が|力を|物を|受け止|脱力|フリーズ|ジャンプ|体重|空を|宙|浮|ぷか|引力|重力|質量|飛行|無重|Xの|ポーズ|磁石/
// Recover strong readings even when a specialist guesses a prop or
// athletic skill from a stray noun. Preserve explicit skills and actors,
// and keep both readings if the old scene has a plausible interpretation.
function dominant(old,s,r){
 if(old.editing||old.roles||old.parent||/ワルツ|ペアダンス|切り取|撮影|記録|構図|シャッター|被写体/.test(s)||r.key==='other'||r.cues+r.words<2||r.gap<.39||r.value<.54)return false
 if(actionRequest.test(s)||literal.test(s)||compound.test(s)||/お願い|[せし]たい|してみ|を使|ながら|してください|てほしい|[てで]くれ$|なさい|もっと|ゆっくり|を見て|映し|撮[影るっ]|強調|ポーズ|ふり|まね|浮[いかく]|守[るりっ]|させ|身を|姿勢|空中|ように|〇|挙げ|を閉じ|開[くい]|片方|拳を|両方|バリア|隠し|隠れ[てる]|つま先|足[腰を]|ピアノ|投[げ球]|演技|連続|[0-9]回/.test(s))return false
 if(!old.intent)return !old.choices?.length&&(vague.test(old.error??'')||r.context&&scenery.test(s)&&/^動きを1つずつ/.test(old.error??''))
 if(old.source!=='suggestion')return false
 const i=old.intent
 if(i.motion==='compose')return !i.style
 if(i.motion!=='routine')return false
 if(i.plan==='pulse')return !/終わった|二度|また|繰り返|ジェットコースター|からの/.test(s)&&!reversal.test(s)&&!story.test(s)&&!i.spin1&&!i.landing1&&!i.signal1&&
  r.key==='relief'&&/助か|ほっと|なんとか|やれやれ|無事|安堵|よかった|セーフ|ほどけ|大丈夫|ひと安心|ほぐれ/.test(s)
 if(i.plan==='worry')return r.key==='relief'&&/無事|助か|戻っ|帰っ|元気|解決|大丈夫/.test(s)
 if(i.plan==='dodge')return r.key==='resolve'&&/逃げな|避けな|目をそらさな/.test(s)
 const ids=i.plan.split(/[.-]/)
 if(ids.every(id=>stock.test(id)||['collapse','stomp','dance','wild','shutter'].includes(id))&&
    !/倒[れす]|崩|ドタ|ダン|ふわり|地面|ひざ|がくり|足元|怒|大暴れ|荒ぶ|腹立|泣|絶望|イライラ|パニック|激し|悔し|悔や|シャッター|記念|カメラ|写真/.test(s))return true
 return false
}
function inferEvent(old,s,r){
 if(dominant(old,s,r))return true
 const i=old?.intent
 if(!i||old.source!=='suggestion'||old.roles||old.parent||old.editing||r.key==='other')return false
 if(!r.context&&(!(report.test(s)||scenery.test(s))||r.value<.36||r.gap<.15))return false
 if(r.value<.28||r.gap<.048||literal.test(s)||actionRequest.test(s)||compound.test(s))return false
 if(i.motion==='compose')return !i.style||scenery.test(s)||r.cues>=2
 if(i.motion!=='routine')return false
 if(i.plan==='pulse')return r.key==='relief'&&scenery.test(s)&&!i.spin1&&
   !i.landing1&&!i.signal1&&!reversal.test(s)&&!story.test(s)&&!/あった|感情|気分|いや|違う|じゃない|幸せ|喜び|最後に|立ち直|ってから|ジェット|また|一気に/.test(s)
 if(i.plan==='worry')return scenery.test(s)&&r.key==='loss'&&!/ショック|パニック|絶望|終わった|助けて/.test(s)
 return i.plan.split(/[.-]/).every(id=>stock.test(id)||['bow','wall','levitate','star','collapse'].includes(id))&&
  !/出迎え|またね|見送|バイバイ|一礼|神様|漂[いうっ]|昇天|転[んぶ]|揺[れら]|倒[れす]|流され|ぺこり|あいさつ/.test(s)
}
function canRecast(previous,s,r,anchored){
 if(/(?:手足|体|背中|腕|片手|胸|腰|足|頭|首|膝|右|左|指).{0,4}(?:伸ば|上げ|振|曲げ|開[いく]|回し|回す|横へ|を出)|力を溜め|波動|気功|溜めて|構えて/.test(s))return false
 if(!previous?.intent)return vague.test(previous?.error??'')&&(!previous.choices?.length||anchored&&r.cues>1||/^(?:自慢(?:する)?|のぞき込む|えっ|おや|うわっ|ぎょっ|へえ|どや|ふぅ|わあ|ほっ)[!。?]*$/i.test(s))
 if(previous.editing||previous.roles||previous.parent||previous.mood&&/感じ|そうな|っぽい/.test(s))return false
 if(previous.source!=='suggestion')return previous.intent.plan==='release'&&begins.test(s)&&!/(?:溜め|溜ま|放つ|放ち|ビーム|波|撃|光線|気弾|矢)/.test(s)
 const i=previous.intent
 if(i.motion==='routine'){
  if(r.context&&i.plan==='pulse'&&!i.spin1&&!i.landing1&&!i.signal1&&!literal.test(s)&&!story.test(s)&&
    !reversal.test(s)&&(!i.role1||['wilt','hasty','rescue'].includes(i.role1))&&!['joy','loss'].includes(r.key)&&!/見[たて]ら|だめ|ダメ|と思|間違|やらかし|しまっ/.test(s))return true
  if(fluid.test(i.plan))return anchored&&fromReaction(i,s,r)&&(!r.context||i.plan!=='worry'||!/絶望|困っ|失敗|無駄|終わった|間違|消えちゃ/.test(s))
  if(r.context&&anchored&&!literal.test(s)&&/^(?:knock|wall|brace)$/.test(i.plan)&&
    !/叩|たたい|ノック|とんとん|トントン|ドアを|扉を|扉に|壁|板|受け|邪魔|押[すし]|抑え|押さえ|盾|防|ガード|バリア|避け|よけ|守|受け止|応援|励ま/.test(s))return true
  if(!i.plan.split(/[.-]/).every(id=>stock.test(id)||!previous.directed&&(id==='jump'||r.key==='shy'&&id==='collapse'&&anchored)))return false
  if(i.plan.includes('-')&&(previous.directed||story.test(s)&&(!anchored||reversal.test(s))||compound.test(s)||/目撃|見[てた]い|観客|先輩|同僚|友人|彼女|誰か|相手/.test(s)))return false
 }
 return i.motion==='routine'||sceneRole.test(i.motion)||i.motion==='standing'&&r.context&&r.key==='resolve'&&!/立ち|私[がは]|待機/.test(s)||i.motion==='compose'&&(!i.style||r.context)&&(anchored||/後ずさ|あとずさ|踏み出|一歩前|覗き込/.test(s))
}

export {fixed, compound, story, vague, begins, sceneRole, allowed}

// A narrator reports what happened, whereas an instruction assigns
// actions. Let a reported event compete with an otherwise unrelated
// suggestion. Do not overwrite the requested actor, order or movement.
const reportEnd=/(?:た|たんだ|てる|ていく|てくる|てしまう|ている|てんねん|ったわ|とった|んじゃ|だったよ|だって|たんだよ|やん|たのに)[。、!?…「」〜ー]*$/
const exclaimed=/^(?:[うわぁあーっおふぅはえやれひゃいよしさぇほそも]+[!…?、〜]|[あ-んァ-ヴー]{1,6}[!?])/
const narration=s=>reportEnd.test(s)||exclaimed.test(s)||/[。!…][^。!?…]{4,}/.test(s)||
 s.length>=17&&/[がは].{3,}[、。]/.test(s)
const changeOfMind=/どん底|天国|地獄|ジェットコースター|落差|ぬか喜び|繰り返|その後|逆転|どんでん返し|一転|落選|上がったり|弾[みむ]|気分|まさかの|早とちり/
export function readReport(s,old,read){
 if(old.editing||old.roles||old.parent||old.mood||!narration(s)||compound.test(s)||changeOfMind.test(s))return
 if(literal.test(s)||/(?:[をに]して|お願い|ほしい|下さい|ください|見せて|演じ|振り付|ように|みたいに|のポーズ|ポーズで|真似|なりき|だけ|もら[うっ]|てくれ|立ち直|と思ったら|だけど|直後|次に|最後[には]|友達が|仲間が|親友が|誰かが|相手が|誰も|出迎え|困っ|迷惑|もう一回|やり直)/.test(s))return
 const i=old.intent
 if(!i){
  if(old.choices?.length||!vague.test(old.error??''))return
 }else{
  if(old.source!=='suggestion'||!['routine','compose'].includes(i.motion))return
  if(i.motion==='routine'&&(i.spin1||i.landing1||i.signal1||i.look1||i.turns1||i.hand1||i.beats1))return
  if(i.plan&&i.plan!=='pulse'&&i.plan!=='rebound'&&i.plan!=='wall'&&i.plan!=='beamup'&&
    !i.plan.split(/[.-]/).every(id=>stock.test(id)||id==='stomp'))return
  if(i.plan==='wall'&&/壁|境界|掌|ガラスを|叩[いきく]|ドア|よけ|防[ぐい]|押し返/.test(s))return
  if(i.plan==='beamup'&&/ブラックホール|重力|吸[いわ]|UFO|さらわ|浮き|連れ去/.test(s))return
  if(i.plan==='rebound'&&/弾[けい力]|ボール|役|球|投げ|バウンド|反動|はね[返た]|跳|着地/.test(s))return
 }
 const full=read(s)
 if(full.key==='other'||full.words+full.cues<2)return
 const bits=s.split(/[、。…!?]+/).map(t=>t.trim()).filter(t=>t.length>1)
 // Preserve order. Two independent full statements may suggest different
 // gestures. Count agreement across clauses, never scores from repetition.
 const tail=bits.length>=2?read(bits.at(-1)):null
 const raw=full.raw,agree=tail?.raw.key===raw.key&&tail.raw.gap>.06
 const reliable=raw.score>=.42&&raw.gap>=.14||raw.score>=.31&&raw.gap>=.045&&(agree||full.context||exclaimed.test(s))
 if(raw.key==='other'||!reliable)return
 if(raw.key!==full.key&&(!agree&&raw.gap<.3))return
 const start=bits.length>1?read(bits[0]):null
 const before=start&&start.raw.score>=.42&&start.raw.gap>=.12&&start.raw.key!=='other'&&
   start.raw.key!==raw.key&&agree?start.raw.key:null
 return {key:raw.key,before,aside:i?.plan==='pulse'}
}

export function assessReading(s,previous,r,report){
 if(previous.mood&&/感じ|そうな|っぽい/.test(s))return null
 const plan=previous.intent?.plan
 // Keep the action of the speaker separate from the consequence of
 // receiving someone's help. Keep comparisons with an explicit trajectory.
 if(plan==='bow'&&/(?:て|で)(?:くれ|くださ|もら)|おかげ|感謝|恩返し/.test(s))return null
 if(plan==='star'&&/(?:みたい|になっ|のよう|上が|昇|高[くい]|打ち上|花火|ロケット)/.test(s))return null
 // A positive/negative reversal already has an authored two-phase
 // performance. A noun matching one half must not erase the other.
 if(r.context&&previous.intent?.plan==='pulse'&&/よっしゃ|ファウル|天国|落とし穴|やった|やっと当|幸せ|嫌な予感|期待|喜び|どん底|ウキウキ|わくわく|待ってた|嬉し|うれし/.test(s))return null
 if(plan==='sad'&&r.key==='loss')return null
 if(r.key==='resolve'&&/負け|諦め/.test(s)&&/(?:して|て|が|まだ|でき)ない/.test(s))return null
 if(r.key==='relief'&&/絶体絶命|いよいよピンチ|安[心堵]できな|危機一髪[だで]けどまだ/.test(s))return null
 const anchored=(r.context||specialist[r.key]?.test(s))&&r.value>=.32&&(r.gap>=.045||r.cues>=2)
 const event=!!report||inferEvent(previous,s,r)
 if(!event&&!canRecast(previous,s,r,anchored))return null
 return {event,anchored}
}

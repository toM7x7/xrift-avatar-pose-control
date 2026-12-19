// Preserve Japanese argument order. The actor can switch even inside
// a clause ("跳ぶのは彼で手を鳴らすのが僕"). Mark whole nouns, so that
// the last 子 of 手拍子 cannot become a child and 後輩 does not mean after.
const actor=/パートナー|バレリーナ|来賓|メンバー|推し|孫|知人|おじさん|おばさん|相手|友[人達だち]|親友|知り合い|同僚|後輩|先輩|上司|仲間|相棒|兄|姉|弟|妹|ライバル|チーム|ダンサー|選手|役者|俳優|踊り子|飛行士|親子|子供|こども|子ども|あの子|娘|息子|父|母|犬|猫|鳥|敵|彼女?|先生|師匠|イルカ|あの人|誰か|ロボット|ファン|出演者|皆|みんな|味方|観客|パフォーマー|マジシャン|お客|客席|観衆|(?<![一-龠々])[人子](?=[がにはのをへ])|[人者]たち|他人|赤ちゃん/g
const applause=/拍[手掌]|手拍子|クラ[ッツ]?プ|柏手|(?:両手|手のひら|手を|手は|掌を)(?:[をでは])?(?:[1-3一二三][度回拍発]|高く|大きく|小さく|軽く|二つ|[左右]の手と|互いに)*(?:[叩打鳴]|たた|合わ|パ[ンチ]|なら)|[パぱ][チち][パぱ][チち]|[パぱ][ンん](?=[とッっ!]|$)/g
const attacker=/蹴|キック|[けげ]り|[足脚]技|旋風[足脚]|攻撃|[一直]撃|[空上]段|回る[脚足]|回転する[脚足]|回す[脚足]|[足脚](?=(?:の下)?を(?:くぐ|[避よ]け|かわ|防|受け))|襲って|襲[いうっ]|飛び込んで[くき]|飛んで[くき]る?[足脚]/g
const jump=/ジャン[プピ]|ジャーンプ|跳|[飛と][びぶんぼば]|ぴょ[ーん]|ピョン|はね|ホップ/g
const air=/[JK]|[飛浮宙]|[地床]面に[足脚][がの]?[着つ]か|空[中をにで高の]|空から|無重力|ホバ|竜巻|回し|旋風|スピン|回転|旋回|舞[いうっ]/
const witness=/[のた]を見|[見み](?:て|上げ|物)|見守|見送|見事|見て[いたる]|見た|鑑賞|目撃|見物|たたえ|Cを?[送贈]|迎え|声援|応援|ほめ|褒め|担当|[係役]|に[対応]し|帰[還着っ]|パフォー|観戦|会場|[会現]場|受け手|スタンディング|ショー|演技を|出迎|応える/
const actorClaps=/[JA].{0,16}[技手足KJA人者家鳥物](?:への|に|へ|を|が)[^、,。]{0,12}C|[AKJ](?:への|に|へ|を|が)[^、,。]{0,9}C|C.{0,6}(?:担当|[係役]|贈|迎|送)|(?:[A彼]が|[A主]役が).{0,20}(?:ので|から|せい|ため|のに|[、,。]).{0,7}C|[舞降J飛浮].{0,10}A[はのにがへを、]|Cを?するのは[私僕]|[僕私俺]は.{0,8}C|[技A]に.{0,10}C|[人足K]り?に(?:も|私が|思わず)?C|[J技]を?任せ/
const audienceClaps=/[私僕俺].{0,6}J.{0,16}AC|C[でがを]?[く貰も浴包願聞]|Cください|Cを?お願い|[頂送]いて|[聴聞]こえ|Cを?もら|[僕私俺]が?J.{0,20}C|[A客人][はが].{0,8}Cし|CするのはA|C.{0,6}(?:て[欲ほ]し|ちょうだい)/
const narrator=/僕|私|自分|俺|ぼく|わたし|おれ|こちら|こっち|うちの|[係番担]当?/
const imitate=/なりき|真似|まね|一緒|自分も|みんなで|全員で|同じ|ごっこ/
const award=/自分[でに]|私自身|自画自賛|自分だけが|セルフ|喝采|歓声|Cが(?:沸|起|鳴|降)|C[にの](?:包|嵐|渦|音)|C[をが]?してくれ/
const reaction={
 dodge:/[避よ]け|かわ[しすせ]|躱|回避|身を[引か翻]|[逃逸そ][れげ]|そら[すし]|当たら|いなす|すり抜け|スウェー|ひらり|ひょい|くぐ[るりっ]|もらわ/,
 brace:/防[いぐ御]|[身を]構え|[庇守]る|かば|ガード|耐え|ブロック(?!を)|[受う]け[止と]|[止と]め[るてた]|備え|固め|押しとどめ/,
 fall:/[倒崩]|転[んぶ倒]|力尽|ダウン|[負敗]|うずくま|[へヘ]た|やられ|がっくり|ひざをつ|膝をつ|ko|ころ[ぶん]|[こコ]け|くずれ|っ転|すってん|(?:吹[っき]?|弾き)[飛J](?:ば)?され|ノックアウト|立っていられ|立てない|[尻臀]|しりもち|おしり(?:から|を)|転倒|ゴロン|バタン/,
 back:/後ろ(?!から)|後方(?!から)|[尻臀]|しりもち|おしり|うしろ|ひっくり|[の仰]け反|すってん|ゴロン|ずっこけ|すってん|吹[っき]?[飛J]|弾き[飛J]/,
 dip:/屈[む伸めん]|かが[むみんめ]|しゃが|腰を(?:落|屈|沈|下)|膝を(?:曲げ|折)/,
 shock:/驚|[びビ][っッ]?[くク][りリ]|ビク|びく|どき|ドキ|仰天|のけぞ|ぎょっ|目を丸く/,
 cheer:/嬉|うれし|喜|バンザイ|万歳|ばんざい|歓喜|ガッツ|両手を[挙上]/}
const receive=/[J飛](?:込|[で来く]|[のんでき])|向かって|迫[りるっ]|頭上|目の前|された|来[たる]|くる|きた|当た|もら|[受う]け|[食く]ら|Kられ|Aの|(?:吹[っき]?|弾き)[飛J](?:ば)?され|から[のへ]|くれた|Kを?[受食]|Kしてき|反動|反撃|[撃倒]された/
const ground=/着[地氷]|降り|おりて|[地床]面?に|[足脚]が?.{0,4}[着つ][いく]|戻っ|脚がつ|降りた|戻[るり]/
const impulse=/同時|[瞬直]間|直後|着[地氷](?:の合図|[で時]|に合わせ|した途端)|[たる]ら即|ぴったり|[すス][ぐグ]|一緒に|タイミング|降りたとたん|[たる](?:とたん|途端)|[着つ](?:く|いた)や[否いな]/
const overlap=/JングC|ながら|つつ|[最途]中|滞空|最高|頂点|空中に|空中で|上空|JでC|中の|してる間|[手胸顔目]の前|JC|CJ/
const precedence=/[→⇒]|からの|休んで|一呼吸|[てで]から|後(?!ろ)|あと|直前|次|まず|先に|済[まん]|[ちた]ら|終|合図|(?:[るぶJ]|(?<![目顔胸心頭腰体身腕肩髪足])の)前に|きっかけ|つなぐ|一息|間を|続いて|続けて|一拍|それから|のち|移る/
const drop=/(?<![ぱパ])(?:無し|なし)|なく[すし]|省略|外[すし]|はず[すし]|やらな|やらず|入れな|オフ|やめ|取[り]?消|省[くい]|[要い]らな|し(?:ない|なく|ません)|不要|キャンセル|抜[きい]|中止|代わり|替え|予定|却下|禁止|じゃなく|[わか]な[いく]|[わか]ず|任せ|せず|中断/
const only=/だけ|のみ/
const pause=/休んで|一呼吸|少し待|あとで|後から|一息|一拍|間を|しばらく|終えて|済ませ|終わっ/
const earlier=/直前|(?:J|る|ぶ|(?<![目顔胸心頭腰体身腕肩髪足])の|躍)前[には]|前にまず|手前|する前|先にC|先に.{0,7}C|合図/
const later=/J.{0,7}(?:してから|のあと|後|済|終|たら|のち)|降りてから|着地[後時]|一息|一拍/
const other=/教えて|方法|やり方|写真|動画を|イラスト|音を作|設定|説明|[調検]べ|映画|レシピ|ふりだけ/
const story=/[反無]応|静まり|恥ずかし|照れ|土下座|お辞儀|一礼|会釈|しょんぼり|地団駄|寝転|座って|疲れ|謝る|[挨敬]拶|手を[振ふ]|踊[っるり]|無音|誰も|だれも|失敗|尻もちから|笑う|[物球鐘旗羽]を[叩鳴]|(?:蹴|K)ってから|胸を張|壁に/
const special=/宙返|宙[返転]|バク宙|[前後]宙|[二2]段|大の字|[膝脚]を抱|回転|スピン|ホバ|無重力|浮|空中で|天井|羽ばた|翼|飛行|一周|[123一二三]周|返り|[足脚]を広|両腕を広|膝[をが]胸/
function focus(s){
 // Stop a cancellation at the next event, even without punctuation.
 const tokens=s.split(/(?=[CJ])|[、,。!→]/)
 const cancel=k=>tokens.some(t=>t[0]===k&&drop.test(t.slice(1)))
 const keep=k=>tokens.some(t=>t[0]===k&&only.test(t.slice(1))&&!/[1-9一二三四五六七八九](?:回|度|つ|発|拍)だけ/.test(t))
 return {noJump:cancel('J')||/[と飛跳]ば[ずな]|J(?:ず|ない)|J躍?は?無[し]|浮[くきい].{0,8}(?:やめ|省|(?<!ぱ)なし)/.test(s),
  noClap:cancel('C'),prefer:keep('C'),reverse:keep('J')}
}

export function castSignals(text){
 const raw=text.normalize('NFKC').trim().toLowerCase()
 const s=raw.replace(applause,'C').replace(actor,'A').replace(attacker,'K').replace(jump,'J')
 const j=s.indexOf('J'),k=s.indexOf('K'),p=s.indexOf('C')
 const jumpSeen=j>=0,hit=k>=0,clap=p>=0,both=jumpSeen&&clap
 const d=s.search(reaction.dodge)
 const watching=witness.test(s)||actorClaps.test(s)||s.includes('A')
 const addressed=narrator.test(s)
 const {noJump,noClap,prefer,reverse}=focus(s)
 const syntax=eventOrder(s)
 const arrival=ground.test(s)&&!/(?:着地|降りる)(?:する)?(?:直前|する前|前|まで|寸前)/.test(s)
 const touch=arrival&&impulse.test(s)&&!pause.test(s)
 const ordered=arrival||precedence.test(s.replace(/最[初後]|後[輩頭方]|[午背]後/g,''))
 const acts=Object.fromEntries(Object.entries(reaction).map(([id,re])=>[id,re.test(s)]))
 const {dodge,brace,fall,back,dip,shock,cheer}=acts
 const help=actorClaps.test(s),selfPraise=audienceClaps.test(s),acting=imitate.test(s)
 const flight=air.test(s),applauseFirst=both&&p<j,avoidFirst=dodge&&clap&&d<p
 const inbound=receive.test(s),turn=earlier.test(s),after=later.test(s)
 const hard=story.test(raw)||story.test(s),technique=special.test(s)
 const spectator=clap&&watching&&!acting
 const solo=award.test(s)
 const chosen=only.test(s),cancel=drop.test(s)
 const priority=chosen||cancel||noJump||noClap
 const overlapSeen=overlap.test(s)
 const owners=authors(s)
 const roles=pointOfView(s,raw,{both,clap,hit,watching,inbound,ordered,prefer,reverse,noJump,noClap,solo,acting,technique,arrival,hard,dodge,brace,fall,dip,turn,after})
 const flags=[
  jumpSeen,hit,clap,flight,both,watching,addressed,help,selfPraise,acting,inbound,solo,hard,technique,
  s.includes('A'),witness.test(s),/A.{0,10}[J浮飛K]/.test(s),/[J浮飛K].{0,9}A/.test(s),
  /A.{0,6}C/.test(s),/C.{0,8}A/.test(s),/C.{0,6}(?:送|迎|贈|応援|担当|係)/.test(s),
  /[KJ].{0,9}に.{0,7}C/.test(s),/C.{0,10}J/.test(s),/C.*[のがは]A/.test(s),
  /[僕私俺].{0,6}J/.test(s),/[僕私俺].{0,6}C/.test(s),/自分[はが]/.test(s),
  /[A私僕自]分?.{0,16}[、,。][私僕自A]/.test(s),/自分だけ/.test(s),
  /拍手喝采|空中回|腕を上|[者子人]に/.test(raw),/自分で/.test(s),
  /技|ショー|演技|芸|舞台|スタンド|演舞|役|側/.test(s),/攻撃|旋回|回し|旋風|トルネード|[回転]蹴/.test(raw),
  /任せ|担当|係/.test(s),/対し|受ける|守る|防御|構え/.test(s),/自分自身|自分に/.test(s),
  ordered,overlapSeen,arrival,touch,pause.test(s),turn,after,applauseFirst,both&&j<p,avoidFirst,
  dodge&&clap&&p<d,hit&&clap&&k<p,hit&&clap&&p<k,
  noJump,noClap,prefer,reverse,chosen,cancel,priority,other.test(s),
  /ありがと|迎え|褒め|ほめ|祝福|たたえ/.test(s),/合図/.test(s),/歓声|喝采/.test(s),
  /に(?:合わせ|合わ)|つもり|みたい/.test(s),/場|客席|ショー|空中技/.test(s),
  /けど|けれど|から|ため|ので|のに/.test(s),/[、,。]/.test(s),/[J浮].+C.+[J浮]/.test(s),
  /[目顔胸]の前/.test(s),/横へ|右へ|左へ/.test(s),/攻め|仕掛け|繰り出|放[つち]/.test(raw),
  ...Object.values(acts)
 ]
 const motion=[both,hit,clap,spectator,inbound,ordered]
 const evidence=[dodge,brace,dip,fall,back,shock,cheer,arrival,touch,turn,after,applauseFirst,
  overlapSeen,solo,acting,hard,noJump,noClap,help,selfPraise,technique]
 const combined=[
  hit&&fall&&back,hit&&fall&&!back,hit&&clap&&dodge,hit&&clap&&avoidFirst,hit&&dip&&!dodge,
  flight&&watching&&shock,flight&&watching&&cheer,both&&applauseFirst&&turn,both&&turn&&!after,
  both&&after&&!turn,both&&arrival&&!touch,both&&arrival&&touch,both&&overlapSeen&&!ordered,
  spectator&&!solo&&!selfPraise,spectator&&help&&!selfPraise,spectator&&selfPraise&&!help,
  priority&&clap&&!noClap,noJump&&clap&&!noClap,noClap&&jumpSeen&&!noJump,priority&&prefer,priority&&reverse
 ]
 return {s,roles,owners,syntax,flags:[...flags,...Object.values(syntax),...Object.values(owners),...Object.values(owners).flatMap(x=>[both,hit,ordered].map(y=>x&&y)),...motion.flatMap(x=>evidence.map(y=>x&&y)),...combined,
  ...Object.values(roles),...Object.values(roles).flatMap(x=>[clap,arrival,hit,turn].map(y=>x&&y))],
  ...acts,jump:jumpSeen,hit,clap,both,flight,watching,help,selfPraise,acting,inbound,hard,technique,solo,
  noClap,noJump,prefer,reverse,priority,arrival,touch,ordered,applauseFirst,avoidFirst,turn,after,overlap:overlapSeen,
  blocked:other.test(s),reacting:Object.values(acts).some(Boolean)}
}
export const castFeatures=text=>castSignals(text).flags.map(Number)

// Keep participation ("一緒に") separate from attribution and requests
// directed at an audience. A clap given back after a successful stunt
// is an outcome for the story model, not a movement of the protagonist.
function pointOfView(s,raw,a){
 const partner=/A[はがのに]|A[へを]|[J浮K].{0,10}A|宙.*[人選]|[人技]に|Kり?にC|[KJ]に向|[をが]見|見物|見[上たて]|[舞空]台|観戦|[技芸]に|技を|映像|演技|うまい|担当|応援|声援|迎え|[のも]役|[僕私俺]は|成功した/.test(s)
 const audience=/A(?:たち|達|のみんな)?[がは].{0,5}C|[A客周人]は(?:手|C)|AのC|(?:君|そっち|あなた|きみ|お前)[がは].{0,4}C|[A客人]が?Cする[中役側]|[A人]がC|Cを?(?:お願い|要求|よろしく|もら|頼|ください|してね)|Cをしてもら|Cが聞|手を[叩た]いてもら|C[をのに]?[浴包]|Cして[くも]|C[はが].{0,6}[A君]|C.{0,6}のはA|Cに合わせ|Cください/.test(s)
 const myCue=/(?:僕|私|俺|自分|ぼく|わたし)[はがの][^C、,。]{0,9}J|J[^C、,。]{0,9}の?は[僕私俺]/.test(s)
 const myHands=/[僕俺私]は[^J、,。]{0,8}C|自分[がは][^J、,。]{0,10}C|C係|C.{0,5}担当|C(?:する)?のは[僕俺私自]|AにC|Cで迎|Cを?[贈送]|Cした[僕私]|Cする[僕私]/.test(s)
 const spectator=partner&&!a.acting&&!myCue&&!audience||myHands&&!myCue
 const returned=/[浮J技K].{0,10}(?:たら|だら|たところ).{0,6}A(?:たち|達)?が.{0,5}C|C.{0,14}てくれた|自分に|自分自身|ひとり|自分だけが|大歓声|C喝采|歓声を|みんなから|したら.{0,12}C[をにが]|Cが(?:起|沸|鳴|降)|Cのお返し|気まず/.test(s)
 const mimicked=/A.{0,9}(?:のように|みたい|のような)|真似|まね|なりき|自分も|同じよう|つもりで|と一緒に|みんなと|[僕私]も.{0,4}J/.test(s)
 const moving=/(?:K|J)の(?:せい|反動|おかげ|衝撃)|くる|来[たる]|やられ|[当あ]た|Kられ|直撃|受け|[食く喰]ら|KO|ko|撃たれ|[負敗]|もらい|K[にを](?:備|対)|Kを.{0,8}(?:防|かわ|[よ避]け|ガード)|[A敵]の.{0,10}K/.test(s)
 const target=/(?:K|攻撃|脚|足)[^、。]{0,8}(?:を|に|で|から|が|への|され)|[A敵]が.{0,10}(?:てくる|[押蹴]し)|K(?:れ|られ)|Kして[き来]|Kが|K[でにを]|[敵相]手の|空中から/.test(s)
 const otherBeat=/[足脚]の?(?:裏|下)|見られ|優勝|失敗|勝利|J.*C.*J|C.*J.*C|[→⇒].*[→⇒]|自分[がは]K|横のK|自分でK|受け取り|[蹴K]り?を[出放繰]|自分から|お見舞い|蹴りたい|膝[をが]伸|を振り抜|Kに失敗|起きる|えいや|ジャンプ台|じっと|代わりに会釈|(?:両手|手を)叩かれ/.test(s)
 const prior=/(?:上が|飛|跳|ジャンプ|J)(?:[るぶの]|する)?(?:すぐ)?(?:直前|前に|手前)|移る[直前]|(?:合図|サイン|きっかけ)(?:に|は|で)|先に.{0,7}C|C.{0,14}(?:[てで]から|後|次|続いて|済|終|最初).{0,8}J/.test(s)
 const later=/J.{0,11}(?:終|一拍|後に|あと|た後|一息|てから|[だた]ら)|J(?:躍)?後|降り[たて]|着地(?!前)|地面に|戻った/.test(s)
 const opposite=/(?:戻る|[降お]りる|着地する|つく)(?:直前|前|まで)|着地(?:直前|まで|寸前)|中に|浮いたまま|しながら/.test(raw)
 const signal=a.noClap||a.noJump||a.prefer||a.reverse||/C.*(?:変更|差し替え)|J.*(?:変更|差し替え)/.test(s)
 const imitation=/真似|みたいな|のような|っぽく|と一緒|のように/.test(raw)
 const actorFirst=/[A人]の?.{0,7}(?:J|浮|K)|(?:[J浮K]|少女).{0,7}A[にがへを]|[A人](?:たち)?(?:に|へ)C|技にC/.test(s)
 const actionInside=/J(?:ング)?C|CJ|J.{0,13}(?:ながら|してる間|する間に).{0,9}C|C.{0,9}(?:ながら|してる間).{0,7}J|[宙空]中?で(?:[1-3一二三]回)?C/.test(s)
 const simultaneous=actionInside&&!actorFirst&&!myHands&&!a.noClap&&!a.noJump
 const participates=imitation&&a.clap&&!a.dodge&&!a.brace
 const directive=/手拍子|拍手|手を|クラップ/.test(raw)&&/だけ|ばかり/.test(raw)&&!actionInside
 const sceneChange=/[→⇒]|次[はにの]|始[めま]|先に|の前に|あと[でに]|後[でに]|終え|終わ|終[了わ]|降りて|着地[で後]|[手拍]を?合図/.test(s)
 const intact=!returned&&!otherBeat&&!a.hard&&!mimicked&&!opposite
 const two=a.both&&a.ordered&&!a.noJump&&!a.noClap&&!signal&&intact&&!spectator&&!audience&&!a.hit
 const recipient=a.hit&&!a.hard&&(moving||target||a.inbound)
 const direct=a.hit&&(a.dodge||a.brace||a.dip||a.fall)&&!a.hard&&!otherBeat
 const bystander=a.clap&&spectator&&!returned&&!a.hard&&!mimicked
 const intention=a.both&&(a.noJump||a.noClap||signal)&&!(a.noJump&&a.noClap)
 return {actorFirst,simultaneous,participates,directive,sceneChange,partner,audience,myCue,myHands,spectator,returned,mimicked,moving,target,otherBeat,prior,later,opposite,signal,intact,two,
  recipient,direct,bystander,intention,
  jumpCue:myCue&&audience,clapCue:myHands&&partner,consecutive:a.both&&(prior||later)&&!opposite,
  wish:a.both&&audience&&!returned&&!myHands,overlap:a.both&&!a.ordered&&!a.watching&&!signal,
  applause:a.clap&&!a.hit&&(a.noJump||a.prefer)&&!a.noClap,attack:direct&&recipient,answer:spectator&&!returned&&!a.hard}
}
// Read the subject of each event independently. A name before が owns
// a following verb, while "跳ぶのは私" assigns the subject afterwards.
// A request to the audience is not a report of applause after success.
function authors(s){
 const pattern=/(?:自分|わたし|ぼく|おれ|こっち|こちら|[僕私俺])(?:自身)?(?:は|が|だけ|の番|の担当)/g
 const marks=s.replace(/Aの(?:目の)?前で/g,'人前で').replace(pattern,'M').replace(/(?:君|きみ|あなた|そっち|そちら|お前|みなさん|みなさま)(?:の方)?[のがは]/g,'O').replace(/(?:A(?:さん|達|たち)?|周り|観衆|客席|会場|周囲|客)(?:[がはの]|だけ|から|(?=[JC]))/g,'O')
 function owner(verb){
  const i=marks.indexOf(verb)
  if(i<0)return ''
  const post=marks.slice(i+1).match(/^(?:[すくるぶんてだの動作役がは]|する|して|取る|担当){0,7}(?:のは|のが|担当は|役は|任せるのは)(A|[俺僕私]|自分|ぼく|わたし|こちら)/)
  if(post)return post[1]==='A'?'O':'M'
  const prior=marks.slice(0,i).split(/[、,。!→⇒]/).at(-1)
  const parts=prior.split(/[MO]/),last=parts.at(-1)
  if(last.length>15||parts.length<2)return ''
  if(/[JKC].*(?:ので|から|終わ|たら)|飛んでるのを|(?:[見み]て|見た|対して|向かって)/.test(last))return ''
  return prior.at(-last.length-1)
 }
 const j=owner('J'),p=owner('C')
 const ask=/C.{0,6}(?:いてね|ってね|してね|してよ|てくれ|してください)|C.{0,8}(?:くださ|ちょうだい|お願|よろしく|くれる|くれな|ほしい|欲しい|頼[むみ]|してね|してよ|求め)|(?:お願い|頼む).{0,6}C/.test(s)
 const giving=/Cで(?:称|たた|応援|迎え)|C[をで]?[贈送]|[をが]見て.{0,8}C|[み見]ていた[僕私俺]|C[さしす].{0,5}私|[私僕俺]はC係/.test(s)
 const title=/C(?:担当|係|役|だけ|のみ)|J(?:ぶ|躍)?(?:担当|係|役)/.test(s)
 const observed=/(?:A[がは]|Aの|[一-龠ァ-ヶ]{2,9}が).{0,14}(?:[J飛K浮宙]|空).{0,15}(?:見て|応援|[称褒]|たたえ|びっくり|[驚喜]|仰天|ぎょっ|バンザイ|万歳)|[飛J浮K].{0,10}A[とにへ]/.test(s)
 const witness=observed||giving||j==='O'&&p==='M'
 const audience=(j==='M'||/(?:僕|私|俺|自分|わたし|ぼく)の.{0,7}J/.test(s))&&(p==='O'||ask)||p==='O'&&ask
 return {meJump:j==='M',meClap:p==='M',theirJump:j==='O',theirClap:p==='O',ask,giving,title,observed,witness,audience,
  dual:j+p==='OM'||j+p==='MO',delegate:title&&(p==='M'||j==='O'),otherRole:title&&(j==='M'||p==='O')}
}

// Order is a relation, and need not equal the order of the words.
// Both 「拍手の前に跳ぶ」and 「拍手は跳んだ後で」put the jump first.
function eventOrder(s){
 const lead=/C(?:を?(?:する|鳴らす|叩く|打つ)|の|す[るべ])?(?:より)?(?:も)?(?:先に|直前|前に|手前).{0,10}J|C[^J]{0,14}J.{0,7}(?:してから|のあと|終[われ]|済|[たぶだ]後|後で|からに|の後)/.test(s)
 const trail=/J(?:躍|ぶ|ねる|する|の)?(?:より)?(?:も)?(?:先に|直前|前に|手前).{0,10}C|J[^C]{0,14}C.{0,6}(?:してから|のあと|終わ|済|[たぶだ]後|の後)/.test(s)
 const sequence=/(?:[→⇒]|それから|次に|一拍|続いて|つづいて|続けて|そのあと|その後|その次|順番に|最後に).{0,8}[CJ]/.test(s)
 const other=/(?:[君客A]|そちら|そっち|あなた|きみ|お前|会場|フロア|皆さん|みなさん)(?:方|達|たち|さん)?[はへが、,に!]|客席|[僕俺私]のJ/.test(s)
 const request=/C.{0,6}(?:くれ|ちょうだい|ください|お願い|おねがい|ほしい|よろしく|頼む|頼み|頼ん|してね|いてね|してよ)/.test(s)
 const immediate=ground.test(s)&&impulse.test(s)&&!pause.test(s)
 const attack=/(?:K|[脚足]).{0,8}(?:食ら|くら|受け|浴び|避け|[当あ]た|[吹弾]きJ|吹っJ)/.test(s)
 return {lead,trail,sequence,other,request,invitation:other&&request,soloRequest:sequence&&!other,attack,immediate,
  askJump:/[僕私俺]|わたし|ぼく|自分/.test(s)&&request&&/J.*C/.test(s),
  sequenceCJ:sequence&&/C.*J/.test(s),sequenceJC:sequence&&/J.*C/.test(s)}
}

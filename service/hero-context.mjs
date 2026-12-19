const fiction=/自分が|私[がは]|僕[がは]|[役側]で|演じ|になりき|のつもり|の真似|をまね|のマネ|みたいに|のように/
const actor=/(?:親友|友達|友だち|相手|あの子|誰か|友人|仲間|先輩|ボス|敵|相棒|部下|彼女?|あいつ|兄|姉|王子|勇者|騎士|英雄|ヒーロー|正義の味方|従者)[がはの].{0,24}(?:くれ|された|[たる](?:ので|から|とき|の[をで]|姿)|[てた]きた|見て|祝う|見た(?!い)|拍手|手を[振ふ])/
const spectator=/のを[見み]|(?:姿|人|様子|着地|登場|求婚|[友達彼]|こと|の|決めポーズ)を[見み](?:て|守|送)|(?:現れ|降りてき|降臨し|舞い降り|着地し|あらわれ|誓っ|渡し)た(?:の|こと|姿|様子|せい)に(?:驚|びっくり|感動|呆|圧倒|ドキ|興奮)|を眺め|(?:[たる]人|お相手|アバター|[たる]相手)(?:の|[にへ])|に向かって拍手|(?:ひざま[ずづ]|跪|膝を?つ|ひざを?つ)かれ|(?:求婚|プロポーズ|敬礼|着地|告白)(?:を|は|が|に)?(?:され|して[も貰]ら|してくれ|を祝|を[見み])|の(?:着[地陸]|登場|プロポーズ|求婚)を(?:見|観|祝|待|応援|目撃)|目の前[でに].{0,12}(?:着地|登場|ひざ|膝)/
const deny=/(?:着地|ひざまず|ひざまづ|跪|求婚|プロポーズ|片膝|片ひざ|三点|ヒーロー|忠誠|そのポーズ).{0,7}(?:し?ないで|付けない|つかない|つかず|[かく]代わり|やめ|禁止|キャンセル|いらな|要らな|必要ない|[はを]なし|じゃない|ではない|せず|しない|抜き|不要|省[い略]|カット|削[除っ]|除[い外])/
const visitor=/(?:仲間|友人|相手|友達|後輩|彼女?|推し|相棒|先輩|あの子|あの人|戦士|王子(?:様)?|姫(?:様)?|ヒーロー|家来|従者|勇者|相方|ロボ(?:ット)?|人)/
const receiving=/[をで]眺め|[をに]見とれ|他人が|他人の|(?:言葉|声|話|誓[いっ]).{0,8}聞[きいく]|聞こえ|耳を|叩いて応援|[たる]友[達人]の|[たる]人[にへ]|見送|祝福|[たる]仲間の|して[いき]た仲間|[たる]相手[にへ]|(?:友人|誰か|知人|あの人|相手|彼女?|友達|仲間|相棒)[がは].{0,13}(?:着[地陸]|求婚|膝|跪|誓い|プロポーズ).{0,12}(?:手を振|に向か|よしよし|つらそう|辛そう|さす[るっ]|拍手|喜[ぶん]|驚|大丈夫|に向け)|目撃|見届け|見守|お祝い|を祝|対抗|相づち|出迎|を迎え|して(?:き|来)た(?:と[きこ]|から|ので)|のを[見み]|相手[にが]された|渡された|告白された|言われ|された(?:側|立場|人)|がくれ|(?:求婚|プロポーズ)され|返事を(?:考|す|し|返)/
const arrived=/着[地陸]|求婚|誓[っい]|結婚|指輪|告白|忠[義誠]|敬礼|プロポーズ|(?:ひざ|膝)を?つい|跪|降り立|降りて|降臨|登場|ひざまず/
const passive=s=>receiving.test(s)&&arrived.test(s)||
 s.split(visitor).some((t,i,a)=>i<a.length-1&&
 (arrived.test(t)&&/(?:した|った|いた|する|したばかりの|きた|たばかりの|したあとの|してる|している|ていた|る|た)$/.test(t)&&/^[にがはへのを]/.test(a[i+1])))||
 /(?:告白|忠誠|プロポーズ|求婚|誓[っい]|ひざま[ずづ]い[てた])(?:を|に|は|して|をして)?(?:目撃|見守|きた|くれ|され[てた]|来た|のを聞)/.test(s)
const study=/(?:なんで|なぜ|いくら|何の意味|どの[ぐく]らい|どこで買|どうして|どんな技|誰が考|なのかな|してるのかな|[てい]るのかな|教えて|辞書|[たる]の[?？])/
const elsewhere=/(?:片|[左右])(?:膝|ひざ)(?:だけ)?を?(?:高く|上げ|浮か|引き上げ)|[宙空]で浮|浮か[びぶん]|手足を[伸広]|四方に|[地床]面?[にへ]戻る前|(?:壁|板|ドア|扉|ガラス|看板).{0,5}押[しす]|[宙空]を[左右]|[上あ]げるの?は[左右片]の?(?:膝|ひざ)|[空宙]で.{0,6}(?:止ま|拍手|手拍子|クラップ)|浮き|引[っき]張られ|吸われ|飛び去|飛んでくる|飛び蹴り|蹴りを|(?:空|宙).{0,8}(?:やあ|ヤッホ|おはよう|ハロー|挨拶)|無重力|およ[いぐ]|泳[いぐ]|飛行|滑空|ジェット|バク宙|漂|ふわふわ|(?:宙|空中|空)に(?:い[るてな]|居|浮|留)|空中から.{0,14}(?:打[つちっ]|撃[っちつ])|前に.{0,8}(?:クラップ|パンパン|拍手)|しゃがんで(?:[避か]|逃)|躱[しす]|かわ[しす]|避け|降り注|[両双]手(?:で|から)(?![バ万拍]|手を[ふ振])|防[御ぐぎ]|遮[っる]|[膝ひ]ざ?を?(?:持ち|高く)?[上あ]げ|後輩に|(?:[膝腿]|ひざ).{0,7}(?:たた[むん]|折りたた|くっつけ|引き[つ寄]|抱[いえ]|持ち上げ)|[人子]に(?:手を振|お辞儀)|送り出す/

const incompatible=/四つ[ん足]|[両双][脚足膝]|両ひざ|[膝脚]を?(?:抱|上げ|曲げ|伸ば|浮)|ひざを?[抱上曲伸浮]|[膝脚]立て|あぐら|腕立て|片[足脚]立ち|倒立|エクササイズ|寝(?:て|たまま|そべ)|横たわ|横にな[っり]|靴底|足の裏|足裏|脚[上あ]げ|靴ひも|ストレッチ|回し蹴|宙返り|[前後]宙|キック|ブランコ|空中で(?:ビーム|放[つっ]|撃|魔法)|[立た]ったまま|立ち[姿礼]|ハイタッチ|子供に手を振|爪先立ち|空中ダッシュ|ホバリング|浮遊|浮い[たて]|滑空|[二2]段|空中歩行|空を[飛掻]|[両双]掌|[二2三3](?:回転|周)|[上あ]げたまま|お手玉|指輪を(?:拾|探|失|落)|式場|結婚式|着[地陸]の?音|大きな音|[膝足脚]が痛|(?<!手)(?<!掌)に乗って|ケンケン|(?:ロケット|宇宙船)(?:が|の)着陸|お天気/

// Apply these also before splitting a quote. "友人の着地 → 私が拍手"
// must never turn into the speaker doing the landing.
export function requestsOther(s){
 // The partner's reply to our request is a second event. Only the
 // first clause identifies the person who offered the hand or ring.
 s=s.replace(/((?:プロポーズ|求婚|(?:指輪|リング).{0,8}(?:渡|見せ|出|贈)).{0,6})(?=(?:ノー|だめ|無理|ダメ|お断り|断ら|断[っり]|拒否|ok|返事|うなず|受けて|[振ふ]ら|フラ|いいよ|大丈夫|喜|承諾|イエス)).*$/i,'$1')
 if(/(?:ポーズ|演技|身振り|所作|振る舞い|しぐさ|格好|動き|モーション)(?:を|が)?見たい/.test(s))s=s.replace(/見たい/g,'')
 // An exit gesture by the performer is different from a viewer
 // greeting somebody else's entrance.
 if(/(?:立ち[上あ]が|ポーズ(?:のあと|から)|顔を[上あ]げ).{0,9}(?:観客|会場|客席|客|ファン|みんな)[にへ]/.test(s)){
  s=s.replace(/(?:観客|会場|客席|客|ファン|みんな)[にへ].*$/,'')
 }
 return spectator.test(s)||passive(s)||actor.test(s)&&(!fiction.test(s)||/(?:自分|私|僕|俺)(?:が|は).*(?:手を振|拍手|お辞儀|驚|応援|祝)/.test(s))
}
export function skipHero(s){
 return study.test(s)||requestsOther(s)||deny.test(s)||elsewhere.test(s)||incompatible.test(s)
}

const stepDown=/[三3]点(?:の|[姿支構ポ])|[地床]に|着いた|落下|[降お]り|下り|[飛跳]び(?:[だ込出]|下り)|舞いおり|着弾点|地面[へに]|地[表上]へ|[飛跳と]びおり|地上に降|降り立|舞[いっ]降り|[お降]り[たて]|飛び降|降下|降臨|降って|上[かよ]ら|天から|着陸|着[地弾]|ランディング|空中から|落下|地面に|[地床]を[殴叩割]|接地|地に[つ着]|落ちて|landing/
const low=/[膝ひ]ざ?を?折|[左右片]の?(?:ひざ|膝)|(?:ひざ|膝)を?[つ着突付]|ひざま[ずづ]|跪|かし[ずづ]/
const help=/助け[起上おあ]|[立た]たせ|転[ん倒]|[起お]こ[すそし]|手を[貸か取と]|手を[繋つ]|[捕つ掴]か?ま[るっ]/
const closer=/しゃが|[か屈]がん|屈[んみ]|かがみ|目(?:の高さ|線)|おいで|転ん|[し尻]り?も[ちっ]|倒れ|地面|地べた|床に|ひざま|跪|[膝ひ]ざ?を?つ/
const courting=/求婚|プロポーズ|婚約|結婚|花束|指輪|(?:^|[のをとがに])リング|薬指|エンゲージ|告白|嫁に|お付き合い|返事を待|marry|エスコート/
const guide=/お手を|踊りませんか|一曲|舞踏会|誘[いうおっ]|靴を|王子|プリンス|お姫様|姫君|お嬢|迎えに|お迎え/
const gesture=/お手|[手掌]|花[を束]|馬車|誘[ういっお]|お迎え|どうぞ|贈|案内|送り|差し|迎えに|踊[りろっ]|靴を|一曲|エスコート|しゃが/
const pledge=/任命|拝命|王の|殿の|玉座|司令官|に仕え|謁見|護衛|女帝|服従|叙勲|紋章|[軍将]人|将校|[主王]家|国王|宮廷|臣下|騎士道|皇[帝族]|王に敬|忠[義節誠心]|御意|仰せ|おおせ|誓[いえうっ]|[陛殿]下|王に|主君|臣下|称号|叙任|授爵|叙爵|王命|受勲|爵位|剣[をに].{0,9}(?:捧|誓|託|替)|この身|お仕え|仕えま|(?<!応援)団長|主人[様へ]|我が|わが|戦果/
const injury=/(?:[床地石]面?|岩|大地)(?:の(?:方|ほう)|には|が|に)(?:が|は|に)?(?:強|勝|負け|やられ)|[擦す]りむ|骨に|[ぴピ][りリ]|[泣痛]|壊[れし]|粉[砕々]|破損|故障|爆散|やっぱり無理|相手より自分|自分(?:に|の方|だけ|が先)|効いた|骨折|指[先骨]に|トラップ|[まマ][きキ][びビ][しシ]|罠|釘|[針棘]|[火冷凍熱]傷|[熱冷]さ|アツ|激[痛熱]|[ぶプぷ][るル]|痙攣|やせ我慢|笑え|ひねった|じんじん|冷た|キャラ崩壊|凝固|つめた|固すぎ|硬すぎ|[掌手拳].{0,6}(?:使えな|動かない|言うことを聞|ダメ|だめ|わなわな|いうことを聞)|[首指手](?:を|に|は|が|の[骨爪]).{0,12}(?:変|ポキ|もたな|限界|[引ひ]っか|後悔|[大変悲痛])[。!?…たてりむ]?|[手掌拳].{0,16}(?:やられ|変な|大変|[割壊折]られ|ヒビ|悲鳴|欠け)|(?:指|ゆび|小指|親指|爪|関節)(?:が|は|を)?(?:曲がら|折れ|やっちゃ|しび|動か|割れ|剥|はが|曲げられ)|涙目|涙が出|泣きそう|しくじ|[爪指骨]が[欠折割]|[イい][タたテて][てテったタぁえ]|[泣痛]|びり|[し痺]びれ/
const emits=/(?:前|先|外|相手|敵|地平線|正面|遠く)[へに].{0,7}(?:ビリ|びり|電|力|バーン|光|衝撃|吹き)|[火雷氷]を[出放]|電気を.{0,9}逃|念動力|フォース|電磁波|[光火水]の[粒槍塊]|発光|前[へ方].{0,7}(?:出|向け|かざ)|掌撃|[光魔気][弾力]|リリース|チャージ|放[っつて]|風を[起送]|シールド|盾を|波を|吹[きか]|[光炎火氷電雷風]の(?:[粒壁塊波玉剣渦球矢]|槍|エネルギー)|衝撃を[飛放]|[電空]気を(?:押|逃|放)|放[出射]|吹き飛|弾き|[飛と]んでいく|[魔気]力を|[光風力]の壁|念力|テレキネ|力場|火球|爆発を|光を|掌[底撃]|エネルギー|魔法|撃[てつちっ]|一撃|レーザ|ビーム|発[射動]|[気光火]弾|攻撃|[波砲]動|反撃|光線|気功|[電雷]撃|超能力|必殺|衝撃波|バリア|結界|押[しす]|カウンター|ぶっ放|[正前]面に|[掌手].{0,8}(?:飛ば|放[ちつっ])/
export const noFlair=/痛(?:く|み[はを]?|がら)(?:は?ない|なし|ないで)|(?:ギャグ|オチ|冗談|お笑い|ネタ|失敗)(?:は|を)?(?:なし|無し|抜き|いらな|やめ)|まじめに|真面目に|ふざけな/
export const noBlast=/(?:ビーム|魔法|光線|攻撃|弾).{0,3}(?:なし|[撃打]たない|やめ|不要|いらな|抜き)/
const remove=/(?:両[足脚膝](?:では|じゃ|[はで])(?:ない|なく|なし)(?:て|ぞ)?|[、,]?(?:ギャグ|オチ|冗談|お笑い|ネタ|失敗)(?:は|を)?(?:なし|無し|抜き|いらな)|[、,]?(?:ビーム|魔法|光線|攻撃|弾)(?:は|を)?(?:なし|[撃打]たない|やめ|不要|いらな|抜き))/g

export const normalizeHero=text=>text.normalize('NFKC').trim().toLowerCase().replace(/(?:あまり|あんまり|そんなに)?高く(?:[跳飛と]ば(?:ずに?|ないで)|しないで)/g,'低く跳んで').replace(remove,'')
// These independent properties feed both training and playback. They
// describe what touched the floor and the order of events, not a plan.
const precedes=(s,first,last)=>{
 const m=s.match(first)
 return !!m&&last.test(s.slice(m.index+m[0].length))
}
const hurtObject=/(?:指先?|親指|小指|腕|爪|手首|手の[平ひ甲]|こぶし|にぎりこぶし|拳|グローブ|掌|[左右]手)/
const contactWord=/三点の|着[地弾陸]|接地|[三3]点|地に着|[膝腕掌拳手]を?[つ付]い|床[をに]拳|ランディング|降[っり臨下]|登場|参上|見参/
const hazard=/涙|割れ|曲がら|動か[なず]|ひどい|激しい痛|手の皮|(?:痛|思い知|熱[かいくさ]|[アあ][っッ]?[ちチ]|冷た|硬[いくすか]|固[かいす]|指を|打っ|震え|[振ふ][っり]|損|ひび|泣|代償|負け|失敗|飛び散っ|しび|ヒリ|っ?たた|折れ|故障|壊れ|傷|[グぐ][キき]|ぎゃ|ビリ|し[びじ]れ|刺[しさ]|ダメ|悲鳴|痺れ|欠け|残念|やっぱ無理)/
const offering=/(?:手|掌|前腕).{0,5}(?:差|さし|伸[ばべ]|上[へに]|手渡|取[っる]|貸|つか|見せ|誘)|エスコート|お手を|手をどうぞ|受け取|パカッ|[手掌]に[乗の]|花を|返事を待|一曲|手を取り|[花贈]り物|おいで|つかまって|手を前|お誘い/
const ceremonial=/叙[勲任]|礼|お[辞じ]|胸に|心臓|誓|こうべ|頭を[下垂]|忠[誠実義節]|仕え|御意|拝命|入[団隊]|王命|たたえ|恭し|命令|守[りろっ]|帰還|奏上|気をつけ/
// A name alone may refer to the other actor or to a lost object.
const displaced=/(?:指輪|婚約|求婚|結婚|プロポーズ|告白|リング|花束|剣|任務|忠誠|忠義|信頼|命令|騎士道|王冠|約束|宝石)(?:[心書状式日]|の[証品印])?(?:を|が|は|なんて)?(?:なく[しな]|落と[しす]|落ち|失[いうっく]|紛失|忘れ|破[棄談]|捨て|壊[しれ]|無く[しな]|盗ま|どこ|破れ|見つから|すっぽか|見失|放棄|投げ|隠[すし]|探[しす])|(?:婚約|求婚|プロポーズ|告白|結婚|敬礼|忠誠|叙任|着地)(?:の|を|より|する|に)?(?:前に|準備|後始末|返事を(?:考|迷|悩|決|書|する|しな)|断る側|練習中|練習を見)/
const actorOnly=/(?:万歳|ばんざい|バンザイ|ジャンプ|飛び跳|地団駄|踊り|踊[るれ]|ダンス|拍手|クラップ|手拍子|お辞儀|手を[振ふ]|笑[うっ]|号泣|崩れ落|喜[ぶび]|あくび)/
const incidental=/(?:[頭顔肩服胸腕背脚足]|てのひら|帽子)(?:の上)?に(?:落ち|降っ|飛ん|舞[いっ]|乗[っり])|(?:虫|石|雨|爆弾|球|ボール|紙|雫|雪|氷|花びら|砂|埃|ごみ|ゴミ)(?:が|の|は).{0,8}(?:降っ|飛ん|落ち|乗っ|当た)/
const mishap=/(?:おしり|尻)(?:から|で着地|を打)|足から|[足脚]を滑|ずっ?こけ|ズッ?コケ|コケ|[尻し]り?も[ちっ]|転倒|膝から崩|(?:頭|顔|おでこ|脳天|腰).{0,6}(?:ぶつ|激突|直撃|命中|ガツン|打っ)/
export function contactContext(s,f){
 const hand=offering.test(s)
 const salute=ceremonial.test(s)
 const kneeling=low.test(s)
 const close=closer.test(s)&&/(?:掌|手の[平ひ]|手をどうぞ|おいで|[犬猫]|子[ど供犬猫]|差し伸べ|手を貸|誘[いうっ]|迎え[たて])/.test(s)
 const aid=(f.aid||/[犬猫]|[幼迷]子|[動生]物/.test(s))&&close&&/(?:しゃが|かが|屈|目[線の]|ひざ|膝|[左右]?手|掌)/.test(s)&&!/(?:[励慰]|しゃがんで[か避]|かばう|逃げ)/.test(s)
 const escort=guide.test(s)&&gesture.test(s)&&/(?:姫|お嬢|舞踏|迎えに[参あ]|お迎え|王子|プリン|一曲|手を|お手|靴を.{0,9}(?:差|渡|返|履か)|踊り)/.test(s)&&
  !/(?:皆|みんな|仲間|相手)に|手を[振ふ]|バイバイ/.test(s)
 const asking=courting.test(s)
 const presenting=asking||escort||hand&&/(?:人生|一生|一緒|迎え|座る|つかま|立ち上|手を引)/.test(s)
 const oath=pledge.test(s)||f.knight&&(f.court||f.promise||f.bow)||f.court&&salute
 const descent=stepDown.test(s)
 const punch=f.fist&&f.surface&&(f.send||f.strike||f.hurts||f.hard||f.rock||injury.test(s)||/グーパン|殴|パンチ|げんこつ|拳で/.test(s))
 const entry=f.entry&&(f.damageSite&&f.damage||f.action||f.hard||f.fire||f.sci||f.rock||f.hurts||f.fist||f.sky||f.power)
 const incoming=f.land&&(f.power&&f.strike||f.look&&/低[くい]|構え/.test(s)||/惑星|着地の[技形]|[片左右]腕/.test(s))
 const landMotion=descent&&(kneeling||f.near||f.fist||f.action||f.rock||f.sci||f.shoot||f.payoff||f.hard||f.fire||f.summon||
  /着弾|[空天]からの?着地|(?:上空|真上|超高層|宇宙).{0,16}着[地陸]/.test(s)||emits.test(s)||injury.test(s))
 const impact=f.splash||incoming||punch||/[3三]点(?:の)?(?:姿勢|構え|ポーズ|着地|着弾|支持)/.test(s)||f.action&&f.airborne||f.action&&(injury.test(s)||f.damageSite&&f.hurts)||entry||f.rock&&f.surface&&(f.style||f.sci)||landMotion||
  kneeling&&(f.airborne||f.land||f.fire)&&!presenting&&!oath
 const formal=kneeling&&salute&&!f.land&&!f.airborne||oath&&!f.splash&&!f.entry&&!f.land&&!f.airborne
 const landing=impact&&!formal&&!mishap.test(s)
 const support=kneeling||presenting||oath||aid
 const injuries=precedes(s,hurtObject,hazard)||precedes(s,contactWord,hazard)
 const hurt=(injury.test(s)||injuries||f.hard&&f.reversal)&&!noFlair.test(s)
 const magic=emits.test(s)&&!noBlast.test(s)
 const cast=precedes(s,contactWord,emits)||precedes(s,/拳|掌|手の[平ひ]/,emits)
 const surprise=f.reversal&&(f.damageSite||f.impact||f.hard)
 const lost=displaced.test(s),bystander=incidental.test(s)
 const background=actorOnly.test(s)&&!salute&&!hand&&!kneeling&&!asking&&!escort&&!landing
 const wrong=lost||bystander||background||skipHero(s)||/土下座|両手を(?:振|合)|[約予定画]を?忘れ|練習.{0,9}(?:中止|やめ|止め)|の練習をしてい|[をの]相談|した(?:親友|友人|仲間|兄|弟|姉|妹)を[励祝慰]|する友[人達]に|拍手[をで]贈/.test(s)||f.info||f.question
 const strong=f.splash||entry&&f.action||f.action&&f.sky&&f.sci||descent&&(f.fist||kneeling||f.action||magic||f.shoot||f.payoff||f.rock||f.sci)||
  f.rock&&f.surface&&f.style||punch||kneeling||presenting||oath||aid
 const damage=injuries||hurt||f.hurts
 const force=magic||f.effect
 const direction=/(?:前方?|遠く|相手|敵|外|正面|彼方|空)[にへ]|放[つっち]|撃[つっち]|向け|突き[出だ]|押し[出返]/.test(s)
 const target=/人|子[供猫犬]|相手|友|[猫犬]|小さ|迷子|幼児|手のひら|妖精|小動物|弟|妹|怪我|転[ん倒]|倒れ|助け/.test(s)
 const mild=/(?:優し|そっ|静かに|ゆっくり|なだめ|恐る|柔らかく|おいで|小さな|どうぞ|寄り添)/.test(s)
 const status=/(?:敬意|呼び出|勲章|任官|叙任|王命|従い|仕え|跪礼|お仕え|了承|戴[きく冠]|称[号え]|領主|任せ|仰せ|忠|恩義|栄誉|誇り|爵|授け|剣に|騎士道)/.test(s)
 return {formal,damage,force,direction,target,mild,status,lost,bystander,background,descent,kneeling,close,aid,escort,asking,hand,salute,oath,punch,entry,landMotion,impact,landing,support,
  injuries,hurt,magic,cast,surprise,wrong,strong,
  singleKnee:support&&!landing,airKnee:landing&&kneeling,
  prepare:landing&&!hurt&&!magic&&!f.antic&&!f.hurts&&!f.hard&&!surprise,
  lowHand:hand&&(support||f.aid||asking),ceremony:salute&&(support||f.court||f.knight||kneeling),
  pose:landing||support,cartoon:injuries||surprise||hurt||f.hard||f.antic}
}

// Both are plausible when the partner has fallen. Keep the familiar
// upright response first, except when the prompt explicitly lowers us.
export function helpingChoice(s){
 return (help.test(s)||/(?:助け|転|倒|ひっくり返|こけ|しりもち|尻もち|座り込).{0,16}(?:手|支|[助救])/.test(s))&&!/ひざま|跪|(?:片|[左右])(?:の)?[膝ひ]|[膝ひ]ざ?を?(?:つき|ついて)|しゃが|目の高さ|目線|[お迎]えに|低[いく]|親指|プロポーズ|[励慰]|[名種]前/.test(s)&&!requestsOther(s)
}

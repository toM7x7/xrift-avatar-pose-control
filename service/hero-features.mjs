import {contactContext} from './hero-context.mjs'

// Context for the learned interpretation. These cues describe events,
// roles and relations, never a list of answers for particular sentences.
const cues={
 low:/[膝跪屈]|ひざ|かが[むんみ]|しゃが|低い姿勢|目線|目の高さ/,
 single:/(?:片|かた|[左右])(?:の)?(?:膝|ひざ)|(?:膝|ひざ)を?(?:つ|突|着|地面|地に|床に|折|下|付)|ひざま[ずづ]|跪|かしず|かしづ/,
 palm:/[手掌拳]|こぶし|げんこつ|にぎり|グー|パンチ|腕|グローブ|指先/,
 fist:/拳|こぶし|げんこつ|グー|パンチ|床パン/,
 surface:/床|地面|地[上表中]|[地岩石]に|舗装|アスファルト|コンクリ|地を|着地|着弾|フロア|接地/,
 strike:/パンチ|殴|なぐ|打ち|叩|たた|つい[てた]|接地|突(?:い|く|き)|強打|[ドど][スすカかーぉおんン]/,
 land:/着地|着弾|地に[付つ]|ランディング|降(?:り|下|臨|着|[っるた])|舞[いう]降|おりた[ちつっ]|着陸|落下|落ち|投下|landing|drop|飛びおり|降りたつ|着床|軟着|舞いおり/,
 airborne:/跳|[飛と]ん[だで]|飛び|とび|ジャンプ|舞い|空(?![気腹席耳振])|上から|上より|降|天より|降臨|来たぞ|落[ち下]|高い|ビル|屋根|跳躍|階上|回転|スピン|ひね/,
 action:/ヒーロ|正義の味方|特撮|戦隊|変身|超人|忍[び者]|アメコミ|救世主|英雄|戦士|勇者|ボス|強キャラ|主人公|hero|ライダー|救世|魔王|怪人|強敵|助っ人|ダークヒーロ|正義の[使戦]|主人役|怪盗|エージェント/,
 entry:/デビュー|舞台に立|エントリー|ステージイン|ここにあり|出現|降臨|姿を現|現[れわ]|出番|登場|参上|駆けつけ|助けに来|助太刀|救世主|見参|戦場|降って|着弾|さんじょう|助っ人/,
 splash:/[3三]点(?:式|支|で|降|接|に|着|ラン|ポーズ|$)|hero ?land|ヒーロー?の?(?:ラン|降|着|落|登場|参上|見参)|地面[にを]グー|拳ひとつで|床パン/,
 sci:/人型|ロボ|機[体動]|スーツ|兵器|メカ|鉄|アーマー|鎧|機械|鋼|合金/,
 rock:/[流隕]星|彗星|隕石|いん石|いんせき|流れ星|弾丸|ロケット|砲弾|クレーター|地鳴り|土煙|[砂爆]煙|[砂土]埃|ひび割|地割れ|割れそう|地響き|爆心|めり込|粉塵|地面が[へ凹]|ズド|破壊力/,
 power:/勢い|衝撃|力強|重[たみい厚量]|ズシ|ドシ|どす|豪快|颯爽|派手|強烈|がつん|ガツン|かっこ|カッコ|格好/,
 look:/顔を?[あ上]|[目眼]|[睨見]|にら|視線|向く|構え|決め|キメ|着く|止ま|制動|吸収|ブレーキ/,
 hurts:/痛|傷|激[痛突]|負傷|ダメージ|しびれ|痺れ|ひり|ヒリ|イテ|いてっ|いてぇ|いてえ|あいた|[いイ][たタっッてテ][ァぁてテたタいイえエっッー]|ズキ|ずき|じ(?:ーん|いん|んじ)|ジー?ン|びり|ビリ|しみ[るたて]|強打|ぶつけ|グキ|ぐき|赤い|腫れ|突き指|うず[いく]|痙攣|ヒビ|怪我|けが|負けた|やけど|熱っ|つめたっ|[ヤや]バ|悶絶|限界|悲鳴|やられ|手首が|拳が[壊死泣]|後悔|散々|無傷じゃ|代償|泣きを|手がもた/,
 hard:/硬|固[かいす過]|鉄板|コンクリ|冷[たえ]|熱[いくか]|凍|氷|チク|[アあ][チち]|つめた|大理石|石畳|尖|砂利|トゲ|棘|灼熱|画鋲|虫|[がにを]刺さ|マット|ガム|手袋|素手|ゴツゴツ|でこぼこ|[砂焼]けた|小石|熱々|石の床|鉄の床|真冬|真夏|ざらざら/,
 shake:/ふるふる|ゆす|[ぷプぶブ][らラるル]|振(?:り払|り続|り回|って|る)|ふ[るりっ]|振動|悲鳴|震[えう]|じたばた|さす[るり]|擦[るっ]|気にす|見つめ|確かめ/,
 antic:/情けな|台無し|ネタ|コミカル|ふざけ|ギャグ|面白|おもしろ|笑[えい]|失敗|残念|ドジ|末路|オチ|無理|生身|出落ち|かっこ悪|裏目|[負敗]け|やせ我慢|こらえ|耐え|我に返|見栄|我慢|普通の人|一般人|バレ|負け|カッコ[悪わ]|台なし|しくじ|悲劇|ハプニング|やらか|かっこつけ|笑い|冗談|やっぱ[りし]|嘘|だめ|ダメ|しまった|ひどい/,
 fire:/光[線弾]|レーザ|ビーム|フラッシュ|閃光|光[るを]|光の[粒矢壁拳]|[火風光]球|[砲射]|(?:^|[^着砲])弾(?!丸|[むんみ])|衝撃波|波動|気[功弾]|バリ[アヤ]|結界|シールド|防壁|魔[法術導力]|術式|必殺|奥義|魔弾|電撃|雷|炎|[氷火]の(?:魔|術|技|弾|[玉矢球壁])|呪[文い]|エネルギー|エフェクト|掌底|掌[撃圧]|掌の|技を|ヒット|波紋|風圧|稲妻|大技|カウンター|反撃|いかずち|ビリビリ光|防御壁|気を[放撃]|風を|神通力|超能力|手のひらから|はどう|手から(?=[火光魔ビ気電エ何])|手の平から|から[光火]/,
 send:/放[てつっちし出射]|発[射動]|打ち出|(?:^|[^衝電])撃|解き|開放|解放|繰り出|押[しす]|突き出|出[すし]|出る|吹き飛ば|浴びせ|送[るっ]|打ち込[んむめ]|翔|飛ば|起こ|発動|使[っう]|ズバーン|弾く|かざ[すし]|前[方にへ]へ?/,
 recoil:/反動|リコイル|跳ね返|溜|ため[るてた撃]|チャージ|引[きくい]|蓄え|腕を伸|伸ば|一撃|攻撃|アタック|迎撃|連撃|砲撃|一発/,
 present:/指輪|(?:^|[^ァ-ヴー])リング(?![ァ-ヴ])|エンゲージ|ダイヤ|求婚|婚[約姻]|結婚|プロポーズ|花[束嫁]|薔薇|(?:^|[^ラ])バラ(?![バン])|(?<!拍手)(?<!拍手を)贈[りるっ]|献上|宝石|プレゼント|小箱|告白|薬指|愛[をの]|marry|一生[側そ]|一緒にな[ろっ]|お付き合い|返事を[待ま]|嫁に|僕と|わたしと/,
 offer:/さし[のだ]|差[し出]|差伸|伸べ|[手掌]を?[出あ向前上]|手を伸|手を[取と貸]|お手|手に[乗の]|手を添|[渡わ][しすた]|手渡|取って|つかま|こちら[へに]|つかん|掴[んむ]|掌を|ささげ|手をどうぞ|パカッ|掌に|乗せ|手の[平ひ]|手の上|手に取|つか[んま]|捕ま|[連つ]れ[て出]|返[すし]|迎えに|助け[上起]|受け取/,
 guide:/エスコート|お迎え|王子|プリンス|お嬢|プリンセス|お姫|ダンス|一曲|ワルツ|舞踏|誘[うっいお]|招[くい]|ガラスの靴|馬車|騎士道|迎えに/,
 aid:/助け|支え|手伝|起[こき]|[立た]て[なまるそ]|倒れ|転[倒ん]|ころん|迷子|心配|子[供犬猫ど]|幼[い児]|小さ[いな]|ちび|おいで|しゃが|大丈夫|座[っり]|一緒に|こけた|お友[だ達]|しりもち|尻[餅も]|復活|救[うい]|うずくま/,
 promise:/忠[誠義節実心]|誓|宣[誓言]|服従|恭順|降[参伏]|跪[礼拝]|帰参|謁見|恭し|おじぎ|奏上|報告|臣下|献身|永遠の|おおせ|任務|御前|拝[しす]|従い|臣服|仕える|[敬拝]礼|御意|光栄|仰せ|[命任]を?[捧か懸賭]|お仕え|尽く|我が剣|拝命|命に|捧[げぐ]|ささげ|入[隊団]|叙任|位を|忠臣|称号|契約の儀|敬意|献[上身]|御心|剣[をに]|この身|騎士道|あなたの[盾剣]/,
 knight:/騎士|侍従|近衛|従者|勇者|勇士|家臣|家来|臣下|主従|戦士|執事|衛兵|側近|武士|臣[下民]|王宮|武人|暗[黒殺]|召喚|配下|騎士団|軍人|兵士|騎兵|ナイト|護衛|配下|護[る衛]|戦[士果]|騎[馬士]|ボディガード/,
 court:/わが|我が|主君|主人|主[のにを様]|王[座国族妃様女]|女王|陛下|[大神殿]下|命令|お守り|守り[抜ま]|殿[にの]|宮[殿廷]|玉座|国王|皇帝|女帝|殿様|敵将|王家|王妃|我[らが]|ご主人|戴冠|戴冠式|(?<!応援)団長|将軍|領主|姫|[王君][、のに]|命[をじ]|かしこま|配下/,
 bow:/頭を?[下垂た]|こうべ|礼|辞儀|じぎ|会[見釈]|うやうや|挨拶|あいさつ|ぺこ|胸[元にのを]|心臓|伏せ|姿勢|見上げ|儀式|報告|拝謁|一礼/,
 style:/みたい|風|よう[なに]|っぽ|らし[くい]|イメージ|なりき|気[持分]|ごっこ|つもり|のまね|の真似|自分が|私が|なって|演じ|ふり/,
 late:/あと|後に|後で|たら|して|から|瞬間|続け|ついで|たあと|そこ[でか]|流れ|と同時|→|次に/,
 reversal:/のに|けど|ところが|はず|思った|オチ|[然意]外|予想|結局|だけ[がは]|しか[しも]|だが|やっぱり|つもり|残念/,
 person:/相[棒手]|あの[子人]|誰か|友[だ人達]|味方|仲間|[王姫]様|子供|主人|[君人]に|君と|あなた|一緒|[私僕]と|お前/,
 witness:/見て|見守|眺め|出迎|迎え[るた]|に向かって|が主役|応援|観[戦客]|を見[送た]|[く見]れ[たる]|され[たてる]|してもら|ていただ|こっちに|のを見/,
 other:/[友人姉兄敵姫王彼親猫犬弟妹](?:[達人女様])?[がはに]|(?:相[手棒]|友だち|仲間|従者|誰か|ヒーロー|先輩|あの子|先生|ボス|勇者|家来|主人公|マシン|ロボ|宇宙船)[がは]|[たる]人に/,
 incompatible:/逆立ち|倒立|両[膝脚足]|地団駄|土下座|崩れ|立った|着地失敗|キック|体操|運動|ストレッチ|宙返り|[前後]宙|宙に浮|羽ばた|仰向|尻もち|しりもち|抱え|大の字|ダンス|回し蹴|寝[こ転]|ブレイク|両手|踏み鳴ら|反復|拍[子手]|手拍子|ハイタッチ|地震/,
 negative:/じゃな|ではな|ない|なし|抜き|せず|[かしけらがたわま]ず|な[しけい]|禁止|やめ|いらな|要らな|無し|断る|除[きく]|しなく|代わり|された|やめて/,
 info:/知り|調べ|説明|英[語訳]|文字|意味|やり方|方法|作り方|削除|変更|消し|由来|違い|画像|イラスト|写真|入力|調整|ボタン|データ|保存|ファイル|URL|リンク|場[所面]を探/
}
// Name the contact and who it belongs to before ranking the ending.
// An invitation or a vow can be delivered without an airborne entry.
const relations={
 near:/片[手ひ膝]|[左右]の?(?:ひざ|膝|拳|こぶし|げんこつ|手)|[膝拳手]を?(?:突|つい|つき|付|着|地|床|支|ドン|添)|低[いくめ]姿勢|片[腕掌]|ひざ[とでを]|手の[平ひ]|掌|グー|土下|地[上面表]に手/,
 catch:/受け止め|沈[めまむみ]|吸収|止ま|着地|着弾|めり[こ込]|打ちつけ|叩きつけ|激突|落[ち下]|[お降]り立|地面に|降下|地上|ズ[シド]|ド[スカンー]|ど[すかーん]|ブレーキ|衝突|地面[がを]|衝撃|支え/,
 sky:/[空宙](?:か|中|高|へ|を|に|の上)|[屋頭]上|上空|真上|空より|天[井上空よか]|[高上]い[場と所ビ]|高所|ビル|[飛跳]び[お降出]|遥か|空を|宙に|飛来|降[っ下]|舞[いっ]降|降臨|空高/,
 summon:/奇襲|見せ場|正義|必殺|ポーズを?決|初登場|オープニング|最強|参上|見参|救[援世]|増援|颯爽|変身|大見得|戦闘|登場|帰還|助太刀|戦場|ヒーロー|主役|ボス|モンスター|キャラ|主人公|プレイヤー/,
 damageSite:/[手拳指](?:首|の[ひ平甲指]|が|を|に|は|だけ|の方|の痛|痛|首だけ)|こぶし|グローブ|[左片右利]手|[ゆ指]び|げんこつ|掌|小指|軍手|中指|肘|[腕肩]が|拳骨/,
 otherSite:/[頭首足腰尻顔背鼻顎腹頬膝脳](?:[をに]?[打ぶ痛]|が[折痛]|から[転落崩])|膝から|ひざ(?:をぶ|を打|が痛)|おでこ|おしり|ハゲ|脳天|転[ぶびん倒落]|[尻し]り?も[ちっ]|こけ|コケ|ずっこけ|バランスを崩|でんぐり|台から落/,
 source:/目の高さ|目線|子[供ど犬猫]|助け(?:起|上)|救い上|迎えに|お迎え|一緒に踊|踊[っり]て|踊[ろり]|舞踏会|誘[いうおっ]|エスコート|手をどうぞ|お手[をに]|一曲|手に[の乗]|手を[取と貸]|手を[つ繋]な|片[ひ膝].{0,3}つ|おいで|返事|招待|お嬢|プリンス|一生|花を|お姫様|プロポー|求婚|告白|王子/,
 oath:/忠[誠節義心]|王[妃国座家様]|御意|仰せ|おおせ|服[従属]|王に|騎士団|誓|主君|女王|臣下|姫|[陛殿]下|仕え|叙任|剣を|騎士|我[がら]|軍団|侍従|敬礼|領主|近衛|主[人様]|玉座|主の|[御み]前|この身|わが|任務|忠臣|降伏|ご命令|命に/,
 bystander:/(?:誰か|あいつ|仲間|友達|あの[子人]|目の前|知人|親友|友人|向こう|友だち|相棒|相手|彼女?|味方|敵|推し|ボス|姉|弟|兄|妹|ライバル)[がはのに]|を[見み]|のを|[も貰]ら[っう]|された|されて|される|られて|に向かって[手拍声]|の真似をした人|[手拍]を振り返|を祝|[がは].{0,10}(?:たら|から|ので)/,
 conflict:/立[っち]た?まま|立ち姿|[両片][ひ膝足手].{0,3}(?:上げ|上が|浮|抱|曲げ|隠|持ち)|[両片][足脚]で|足[だし]|両[膝手足]|腕立て|[歩走座寝蹴踏]|かがみ|式場|横向き|着地.{0,6}(?:拍手|地団駄)|手拍子|エクササイズ|ホバ|浮遊|ふわふわ|滑空|助走|回し蹴り|飛び蹴り|[後前]転|逆立|空中技|羽[ば根]|二段|着陸音|動画|[空宙]中のまま|ひざ[をが][曲抱]/,
 question:/とは|教え|由来|いくら|値段|相場|誰の|どこで売|どこの|の仕方|どういう意味|書き方|文字|音だけ|ソフト|やりかた|のやり方|難しい[の?？]|動画|イラスト|保存|ファイル|変更|消し|確[か認]め方|危険/
}
const test=(src,text)=>Object.fromEntries(Object.entries(src).map(([k,r])=>[k,r.test(text)]))
export function heroCues(text){
 const f={...test(cues,text),...test(relations,text)}
 f.impact=f.splash||f.land&&(f.single||f.fist||f.action||f.power||f.sci||f.strike||f.rock)||f.fist&&f.strike&&f.surface
 f.arrival=f.entry&&(f.airborne||f.action||f.sci||f.rock||f.power)||f.action&&f.airborne
 f.damage=f.hurts||f.hard||f.shake||f.antic
 f.effect=f.fire||f.recoil&&f.send||f.palm&&f.send&&f.impact
 f.kind=f.present||f.offer||f.guide||f.aid
 f.duty=f.promise||f.knight||f.court||f.bow
 f.hit=(f.land||f.catch||f.strike||f.entry)&&(f.near||f.fist||f.single||f.splash)
 f.drop=(f.catch||f.entry||f.land||f.splash)&&(f.sci||f.rock||f.summon||f.action||f.sky)
 f.feat=f.hit||f.drop||f.splash||f.impact||f.arrival
 f.payoff=f.damageSite&&(f.hurts||f.hard||f.antic||f.reversal||f.shake)
 f.shoot=f.fire&&(f.feat||f.land||f.single||f.summon)||f.recoil&&f.send&&(f.near||f.feat)
 f.give=(f.offer||f.present)&&(f.single||f.guide||f.source||f.aid||f.present)
 f.swear=(f.promise||f.oath||f.court||f.knight)&&(f.single||f.promise||f.bow||f.court||f.knight)
 f.counter=f.bystander||f.witness||f.other||f.negative||f.incompatible||f.conflict||f.info||f.question
 f.base=f.feat&&!f.shoot&&!f.payoff&&!f.hurts&&!f.hard&&!f.fire
 f.reason=f.feat||f.give||f.swear||f.single||f.present||f.guide
 return f
}

export function heroFeatures(text){
 const f=heroCues(text)
 const e=contactContext(text,f)
 const form=[f.feat,f.land,f.splash,f.drop,f.hit,f.single,f.entry,f.damageSite,f.fire,f.source,f.oath]
 const outcome=[f.give,f.swear,f.look,f.hurts,f.hard,f.shake,f.antic,f.fire,f.send,f.present,f.guide,f.aid,f.offer,f.promise,f.bow]
 const context=[f.style,f.reversal,f.otherSite,f.witness,f.bystander,f.conflict,f.incompatible,f.negative,f.info||f.question,f.late]
 const setting=[e.hurt,e.injuries,e.magic,e.cast,e.surprise,e.cartoon,e.hand,e.salute,e.aid,e.oath,e.escort,e.asking,f.look]
 const evidence=[e.pose,e.landing,e.support,e.lowHand,e.ceremony,e.prepare,e.hurt,e.magic,e.strong]
 const effects=[e.injuries,e.surprise,e.damage,e.force,e.direction,e.strong,e.hand,f.hard,f.fist,f.antic,f.shake,f.sci]
 const relationships=[e.formal,e.hand,e.status,e.target,e.mild,e.aid,e.salute,e.escort,e.kneeling,e.asking]
 const exclusions=[e.wrong,f.bystander,f.negative,f.witness,f.otherSite,f.conflict,f.incompatible]
 return [...Object.values(f),...Object.values(e),
  ...[e.impact,e.descent,e.magic,e.hurt].flatMap(v=>effects.map(w=>v&&w)),
  ...[e.support,e.kneeling,e.salute,e.oath,e.formal].flatMap(v=>relationships.map(w=>v&&w)),
  e.force&&e.direction,e.hurt&&!e.direction,e.hurt&&e.direction,e.status&&e.kneeling,e.strong&&!e.wrong,
  ...[e.landing,e.support,e.singleKnee,e.impact,e.descent].flatMap(v=>setting.map(w=>v&&w)),
  ...evidence.flatMap(v=>exclusions.map(w=>v&&w)),...evidence.map(v=>v&&!e.wrong),
  e.airKnee&&e.magic,e.impact&&e.hurt,e.cast&&e.hurt,e.magic&&!e.hurt,e.hurt&&!e.magic,e.prepare&&f.summon,
  e.singleKnee&&e.salute,e.asking&&e.salute,e.hand&&e.kneeling,e.escort&&e.salute,e.strong&&!f.counter,
  ...form.flatMap(v=>outcome.map(w=>v&&w)),
  ...[f.base,f.feat,f.payoff,f.shoot,f.single,f.give,f.swear,f.reason].flatMap(v=>context.map(w=>v&&w)),
  f.promise&&f.knight,f.court&&f.knight,f.court&&f.promise,f.aid&&f.offer,f.guide&&f.offer,
  f.rock&&f.style,f.late&&f.fire,f.effect&&f.damage,f.single&&!f.airborne,
  f.hard&&f.antic,f.action&&f.power,f.other&&f.witness,f.late&&f.reversal,
  f.feat&&f.payoff,f.give&&!f.duty,f.swear&&!f.offer,f.feat&&!f.single,
  f.hit&&!f.land,f.single&&!f.land&&!f.airborne,f.shoot&&!f.hurts,
  ...[f.feat,f.base,f.give,f.swear,f.single,f.payoff,f.shoot,f.reason].map(v=>v&&!f.counter)].map(Number)
}

// Cues shared by the offline scorer and the training packet. Distinguish
// the axis of a turn, a side dodge, propulsion and the intended consequence.
const air=/空中|空[をにでのへダ飛翔]|中空|[飛と跳][びぶんべば]|足場|ジャンプ|宙[へでにとを]|横切|[宙空]間|浮[かきい遊]|重力|宇宙|真空|ふわ|フワ|大気|成層圏|雲|空気|異次元|機動|エア|床.{0,3}離|リフト|空想/
const glide=/滑空|グライ(?:ダ|ド)|グライディング|クルージング|クルーズ|遊覧|紙(?:飛行機|ひこうき)(?=に|のよう|みたい|気分)|飛行(?![機場士])|航行|巡航|(?:[空雲](?:の上)?[をへにで]?|空中を|空高く)[飛翔駆]|[空雲天]を?(?:貫|突|駆|かけ)|[飛と]び回|空を(?:とぶ|とん|かけ)|飛び抜|飛び出し.{0,3}飛|[飛翔](?:ぶ|んで)(?:時|行く|進|い[くけ])|空[へに]飛び出|[宙空](?:を|に|で).{0,6}[翔飛][んびぶべ]|[雲風空]に乗[っる]|飛び(?:抜|去|方)|飛びたい|飛[べぶ]る?ポーズ|飛[んべ]で?い[くけ]|飛び立|飛ぶ夢/
const flat=/水平|[体身]を?横|横にな|腹ば[いう]|うつ[伏ぶ]|[寝ね]た(?:まま|状態)|寝そべ|寝返り|[脚足]を?(?:後[方ろ]|背後)|[前まえ]のめり|全身を?まっすぐ|伸び切[るっ]|つま先まで|平ら|平行|まっすぐ|真っ直ぐ|直線|直進|頭から|低空|背面/
const speed=/光速|飛[びぶ]抜|かっ飛|高速|速[さくい]|前進|推進|貫|突き抜|突っ切|飛んで行|飛び去|音速|[風空]を?切|ビュ[ンー]|びゅ[んー]|ビューン|進[むん]|急(?:速|加速|に)|抜け|飛び[込出]|[特突]攻|[特突]進|[稲雷]妻?|弾丸|大砲|流れ星|流星|一瞬|瞬間|すっ?と|すー[っと]|スー[ット]|彗星/
const pilot=/マント|ヒーロー|特撮|飛行機|ジェット|戦闘機|宇宙船|スーパーヒロイン|超[人能]|ロケット|人間大砲|ミサイル|シューティング|スカイ|ダイビング|魚雷|矢のよう|弾[丸道]|流れ星|流星|人工衛星|翼(?:なし|を)|雲海|矢に|矢の|矢みたい|つばめ|ツバメ|カモメ|鳥の|ワシ|光に|弾のよう|彗星|正義|機体|流星|滑走|怪盗|鳥のよう|紙ひこうき|超特急|変身|変形|カモメ|隼|はやぶさ|ハヤブサ|鳥[にの]/
const fist=/手|拳|こぶし|片腕|片[方側]|右腕|左腕|パンチ|突き出|先頭|前[にへ]伸ば/
const roll=/ロール(?!ケーキ|キャベツ|紙|プレイ)|きり[も揉]み|キリモミ|錐[揉も]|エルロン|バレル|ローリング|コークスクリュー|ドリル|[螺ら]旋|らせん|スクリュー|コルク|横転|[機長]軸|[上裏]返|樽|体の芯|長手|飛行中の横回転|胴体の軸|つま先.{0,4}軸|曲技|アクロバット|エアロバティック/
const revolve=/[廻回][り転るっすし]|スピン|捻|ひね|[ま回]わ(?:[っるし]|って)|一周|逆さ|裏返|ぐる|くる|クル|グル|ねじ|転が|転[がげ]|逆さ|ひっくり|仰向け|腹ばい|上を向|[腹なか]を上|さかさ|天井を見|反転|[逆上下]向き|逆さ|入れ替|横転|転がる/
const turnAxis=/前[宙転方]|後宙|バック宙|バク宙|後転|後方(?:回|宙)|[宙空]返|[軸直]跳|縦|バックフリップ|サルト|バック転|バク転|体操|ジャンプ.{0,6}(?:回転|ひね)|回転ジャンプ|立った|軸足|踊|曲芸ジャンプ|二段|[段度]ジャンプ|折り[曲畳]|丸(?:め|ま)|団子|抱え(?:た|てる)|蹴り|ジャンプ|抱え[込こ]|でんぐり|垂直|膝から/
const side=/左右|真?横|[右左](?!の?[腕手足脚膝拳ひこ])|サイド|側[面方]|スライド|スライディング|平行移動|斜め|真横/
const dodge=/回避|[よ避除躱]け|かわ[すしせ]|躱[すしせ]|逃[げが]|反対側|紙一重|緊急|危な|あぶな|ドッジ|[横飛]び退|[移退]動|起動|間合い|素早|飛び[つ付掛]|すり抜|すれすれ|飛び[離込]|身をずら|跳び退|かいくぐ|フェイント|連続移動|飛び[越移]|飛びの[くけ]/
const boost=/ダッシュ|ブースト|瞬間移動|シフト|一閃|スライド|横滑り|加速|急停止|制動|ブレーキ|ブレ[イー]ク|疾走|滑[るりっ]|すべ[るりっ]|前進|[勢急]い|近づ|詰め|ひとっ飛び|ビタッ|ビタ止|急旋回|方向を?変|緊急停|飛び[退込]|矢|突[進撃]|抜け|[壁床]を?蹴|方向転換|進路変更|飛び抜け/
const swimmer=/競泳|泳[ぎぐがげごい法]|[蛙]泳|泳[いげ]|水かき|ストローク|カエルキック|水泳|スイミング|スイマー|遊泳|ひと泳|およ[ぎぐげいが]|犬[か掻]き|カエル[泳足]|平[おオ]よぎ?|蛙[足泳]|プールを|空.{0,4}プール|プールで(?:[一二三]|平[泳お])|プカプカ.{0,6}(?:かい|かく)|水かき/
const paddle=/漕[ぐいがぎ]|こ(?:ぐ|いで|いだ|ぎ出)|水を押|[空気手腕海宙中水面波力]を?(?:両手で)?(?:[か掻](?:い[だて]|く|き)|こいで)|[か掻]き[分わ]け|[1-3一二三][か掻]き|オール|バタ足|ひと[か掻]き|ふた[か掻]き|み[か掻]き|水を?[蹴け]|スイスイ|すいすい|もが[いくき]/
const fluid=/水|銀河|宇宙空間|真空|川|[海湖]|プール|真空|無重力|空気|泡|[魚鰭]|[蛙]|カエル|クラゲ|宇宙|手足|両腕|足ひれ|ペンギン|スイム|かえる/
const stuck=/進(?:[めま](?:な|ず)|んで(?:い)?な|まん|めん|める.{0,3}ない)|前に行[かけ](?:な|ず)|遠ざか|その場(?:のまま|から|で空回り)|同じ|変わら|[浮止留]い?たまま|びくとも|ビクとも|動[けか](?:な|ず)|空回|空振|抜け出せ|意味[がも]?な|0(?:m|メートル|センチ)|(?:出発|スタート)(?:点|地点)|スタートのまま|前進(?:なし|せず|でき|[しめ]な)|足踏み状態|[水空気]が?[はも]?な[いか]|何も変わら|微動|(?:漕いで|こいで)も.{0,4}(?:こい|漕い)|進[んむ].{0,3}(?:0|ゼロ)|[動進][かま]ん|動いてな|効か|通用せず|思い出|失敗|静止|のに|ても|でも全然|不発|逆効果|メートル|ゼロ|むなし|[自分私]だけ|ないと気|空だった|ずじまい|その場を動|できず|わけがない|着かな|だったら|同じ位置|一ミリ|ミリも|空っぽ|違和感|気づ|無駄|ダメ|だめ|[駄効]目|無効|効果|ムリ|無理|全然|進歩|なかった|うまくいか|行けない|移動でき|一歩も|止まる|スカ[ッっ]|お手上げ|溺れ|置き去り|流され|泳げ[ずな]|[壁床]がな|届かない|とどかない/
const shrug=/肩を?[竦す]|肩が上|手の?ひら[がはを]上|両手を?広げて終|[呆困諦]|あきらめ|きょとん|キョトン|うろたえ|途方|オチ|おかしい|ぽつん|ポツン|違[うっ]|[気き][付づ]|おどけ|降参|[無不][理発]|[笑爆]い|あれれ|気まずい|どうしよう|間ぬけ|バカバカ|首[をが]?[傾ひか]|お[手て][上あ]|え[っえ?]|は[てぁ?]|あれ[?っ、。]?|落ちが|おち|落ちで|オチ|やれやれ|がっくり|ばかばか|ギャグ|一発芸|おとぼけ|コント|おどけ|失敗|ふざけ|滑稽|間抜け|まぬけ/
const other=/(?:仲間|味方|相手|友[達人]|友だち|親友|相方|同僚|敵|彼女?|誰か|犬|ペット|猫|目の前の人|隣の人|選手|チームメイト|相棒|鳥|子ども|家族|車|ボール|仲良し)(?:は|が|の)|人[をが]見|飛んで(?:きた|くる)|を見て|のを[み見]|姿[にを]|応援|[見み]送|見上げ|あこがれ|憧れ|ショーに|夢を見/
const floor=/立っ[てた]|[床地面](?:の上|に足|で|を走|に着)|地上|走[るりっ]|動かさず|上半身|腕だけ|振る舞|準備|飛行機(?:の|に|が|で)|乗[客遅]|搭乗|操縦|着陸後|見学|飛んで来|飛び道具|飛ばす|水泳大会|遊び場|[見教]せてもら|レバー|食べ|ロール紙|キャベツ|ケーキ|飛行場|船内放送/
const avoid=/しない|しなく|ならない|せず|さず|(?:の|じゃ|では|で)なく|[をは]やめ|[てで]ほしくな|たくない|[がは]無[しき]|(?:を|は|飛行|ロール|ぎ)なし|(?:遠慮|禁止|不要)|[飛跳と]ばな|泳が[ずな]|漕が[ずな]|かかずに|(?:空を|空に)飛べな/
const info=/教え|おしえ|何[年でをと]|知りたい|とは[?。]|意味[をなで]|説明|どう[やし]|理由|の違い|方法|言葉|ですか$|でしょうか$|コマンド|一覧/
const mime=/体操|競泳の後|水を飲|飲み|目[がをは]泳|視線|目線|泳(?:ぎ終|いだ[あ後]|ぎ[終疲])|を[投打]げ|を動か|投げる|差し伸|手を振|拍手|撃[つっ]|エネルギー|光線を?放|立ち[去姿]|バドミントン|飛行機[をのにへ]|折り紙|スイムウェア|手品|飛び去る[人鳥]/
// Include a positive witness for each potential new action as well
// as evidence for a competing action. An aerial setting alone is weak.
const dart=/横っ?[跳飛][びぶん]|[空宙]ダ(?!ン)|エア(?:ダ|ドッジ)|空中(?:回避|シフト|ドッジ|移動|ステップ|スライド|推進|加速|制動|ブレーキ|ダッシュ)|サイド(?:ジャンプ|ダッシュ)|横.{0,5}(?:飛び|跳び|スライド)|キーパー|エアブレーキ|緊急回避|飛び移[るれ]|[壁空]を?蹴.{0,10}(?:横|反対|詰|飛び移|逃|ずら)|[加急]速|ダッシュ|ブレーキ|急制動|急停止|[右左横]に一閃|飛び[つ付]|横滑り|横移動/
const cross=/[横左右].{0,9}(?:へ|に|飛|ジャンプ|向|抜|流|滑|逃|ステップ)|真横|[移滑]動|空中戦|瞬間移動|飛びの|高速回避|紙一重|壁を?蹴|身をずら|飛び退|隣の|飛び込|飛び出|矢|レーザー/
const straight=/水平飛行|滑空|グライド|クルージング|一直線|前に飛|風を切|胸を張.{0,3}飛|翼を(?:畳|閉)|空(?:を|に)?(?:飛|翔|と)[ぶんべ]|飛行中|低空飛行|勢いよく飛|空[をに]かけ|飛び[抜去]|雲(?:を|間)|光速|横切|空を?貫/
const spear=/[腕手拳]を?(?:ぐんと)?(?:突|伸|先)|こぶし|前[へに]出し|頭から|前へ|まっすぐ|真っ[直す]|先頭|飛び出す|前方に|水平|直線|横たわ|水平|横にな|腹[ば這]|うつ[伏ぶ]|前のめり|槍|矢の|[空宙]を進/
const bank=/きり[も揉]|[錐桐]揉|キリモミ|ロール(?!紙|ケーキ|キャベツ|プレイ)|エルロン|機軸|樽|コーク|体の芯|[胴頭足]体?.{0,6}軸|長[手軸]|スクリュー|[螺ら]旋|らせん|ドリル|横転|[上下]が[入い]|曲技/
const stroke=/[泳潜]|水泳|スイム|スイマー|スイミング|およ[いぎぐ]|[犬蛙][掻か]|エア平|水を?[蹴け]|ひと[か掻]き|ふた[か掻]き|み[か掻]き|カエル足|平およぎ|[ひふみ一二三123]と?掻き|ストローク|水を押|[か掻]き[分わ]け/
const abrupt=/キック|蹴[っりる]|[ひ膝腕脚]を?抱|[二2]段|宙返|サルト|再点火|[ダジ]ャンプキック|[回ス]ピン|一回転|バウンド|反発|[天頭]井|空中で(?:手を|拍手)|頭を?[か掻]|着[地氷]|縦|足先を持|後ろ[へに回]|[両腕手足]を広げ|くる(?:り|っ)|ふらふら|[上下]降|バタバタ|ジタバタ|たじたじ|膝|腕だけ|脚だけ|足元/
// A vehicle can be a costume, a metaphor for the performer, or a prop.
// Distinguish those roles before using the name as evidence for a move.
function readRoles(s){
 const image=/(?:に|のように|っぽく|みたいに|つもりで|の気分で)(?:な[りるっ]|変身|変形|飛|突|進|滑|すべ|向か)|(?:身|自分|全身|私|俺|ぼく|僕|体)(?:[がはを]|そのもの).{0,12}(?:機|艇|船|星|光|弾|槍|矢)|擬人化|見立て|なりき|になった気分|気分で|の真似/.test(s)
 const axis=/(?:腹|お腹|胸|顔|天|頭|地|空|上|下|背中|背面|表|裏|上下).{0,7}(?:裏|表|入れ替|ひっくり|反転|横回転|逆[転さ]|天井|地面|背面|一周|[仰上]向)|背面|仰向け|裏返|上下が逆|[胸腹]を上|空中で寝返/.test(s)
 const push=/(?:床|壁|地[上面]|足場|足裏|両足|地を).{0,6}(?:[蹴け]っ|[蹴け]る|離[れし]|キック)|ジャンプ中|踏み[切き]っ|跳[んね]だ/.test(s)
 const water=/(?:プール|水中|水の中|海中|深海|海底|池|泳|スイム|スイミング|[手水]かき|カエル|犬かき)/.test(s)
 const space=/(?:宇宙|空[気中]|[無低反]重力|真空|宙[にをで]|空[でをに]|ふわふわ|雲[のをと海]|成層圏|大気[中圏])/.test(s)
 const result=/(?:思っ|み|試し|頑張っ|がんばっ|し|い)(?:た|て)(?:ら|が|ものの|ところ|けれど|けど|も)|けど|なのに|というのに|つもりが|はずが|ふと|そういえば|ここ[はっ]|まさか|[気き][付づ]|今さら|徒労|もが|取り残さ|いけない|むなしい|無駄|わけもな|失敗|尽き|空[振回]|全然|実は|どうして|なんで|戸惑|だったよう|[空水]が無[いか]|しかない|誰もいない|[覚悟]った/.test(s)
 const arrive=/着地|降り[てる]|降りた|降下|ストップ|制動|減速|止ま|静止|停止|止め|ブレーキ|ゴール/.test(s)
 const observer=/(?:のを|のが|姿[にを]|相手[がに]|人[をが]|[目首顔]だけ|仲間[がに]|くれた|友達[がに]).{0,12}(?:[見み]|手を|拍手|応援|合図|[お辞]礼|笑|指|顔|目|追い|お[辞じ]儀|驚|[お御]礼)|頭上を|見上げ|見送|見守|目が泳/.test(s)
 const played=/フリ|つもり|真似|マネ|ふり|演技|動き|ポーズ|みたい|のよう|してみ|やってみ|したい|ごっこ|なりき|技を|お願い|ください|披露|ゲーム|ヒーロー|決めて|映画|必殺|演じ|感じ|空想|イメージ/.test(s)
 return {image,axis,push,water,space,result,arrive,observer,played}
}

// A family of cues makes scope (who acts, who watches) independent
// of the object and of the motion verb. A child who needs rescuing
// and the rescuer are separate roles.
const witnesses=/(?:た|る|中の|好きな|得意な|[でに]いる)(?:[人子猫犬鳥]|相手|仲間|友達|友だち|友人|先輩|味方|相棒|選手|彼女?)(?:に|の|を|から|へ|が|は)|くれた(?:人|仲間|味方)|(?:仲間|先輩|友達|親友|あの子|彼女?|誰か|選手)(?:が|は|の)(?:.*?)(?:飛|泳|回避|ロール|滑空|跳|ロケット)|[指ゆび][差さ]|見上げ|見送|[向む]かって手を[振ふ]|見[つ送]め|のを眺|上空にいる|通り過ぎる.{0,3}を|に手を貸|応援|慰め|ガンバレ|がんばれ|拍手を送|泳[部法]の/
const displaced=/(?:[てに]みせかけ|見せかけ|[なに]ったふりを[しす]て実|ように見えて)|でき[なず]|[飛と]べ(?:ず|な[いかく])|飛ば[なず]|(?:泳[がぎ]|[漕こ]が)(?:な[いく]|ず)|(?:ロール|回転|泳ぎ|スイム|ダッシュ|飛行|泳|横[飛跳]び|空ダ|滑空|回避)(?:を|は|が|[せし]たく)?(?:しな[いく]|せず|やめ|不要|なし|しません|したくな|の代わり|じゃな|はやめ)|使わ[ずな]|拒否|しません|やら(?:ず|ない)/
const occasion=/(?:練習|体操|競技|準備|記念|放送|ドラマ|映画|映像|プール開き|レース|祝賀|水泳[後前部]|運動会|大会|部活|ウエア|ウェア|入門|授業|教室|レッスン|タイム|[帰登]り|泳ぎ[終切き]|航空ショー|空港|体験会|予約)/
const stays=/(?:寝返り|寝たまま|寝転ん|[地床]面?|地上|足は|着地後|椅子|シート|ベッド|車|乗[られっり]|操縦|乗船|[顔目首腕腰]だけ|[手首]を回|立っ[てた]|座[っりる]|しゃが|歩きながら|[目視]線|ダンス|ステップ|踊[るっり])/
const joke=/(?:進め|進ま|徒労|無駄|届[かき]|行けず|空回り|動か[なず]|動け[ずな]|つかめな|泳げ[ずな]|空[振切]|無効|途方|虚無|無意味|滑稽|失敗|情け|肩を(?:ひょ|[す竦])|[肩手]すかし|お[手て]上げ|空気しか|立ち往生|降参|溺|おぼれ|困|違う|むなし|[恥気]ずかしい|何して|わけ[なが]|[たつ]けど|反応[もが]?な|手[応ご]た?え|より後|スタート|停止したまま|取り残|ゼロ|逆効果|通用|静止したまま|だったの[かに]|インチも|メートルも|一歩も|動いてない|[水空]中じゃない|コント|ギャグ|おとぼけ)/
export function jetContext(s){
 const spectator=witnesses.test(s)
 const denial=displaced.test(s)
 const event=occasion.test(s)
 const rooted=stays.test(s)
 const failure=joke.test(s)
 const sideDash=/(?:横|右|左).{0,12}(?:跳[べびぶん躍]|[飛跳]ん|ジャンプ|シフト|移動|急[停止]|一瞬|弾|飛び|離脱|レーン|ずれ|突き|移り|回避|かわ|急に|ダッシュ|スライド)|[跳飛]び.{0,4}(?:隣|横|真横)|回避|ドッジ|エアダ|[宙空]ダ|[横左右]方向|キーパー|間合い|ブレーキ|急制動|回り込む|飛び退/.test(s)
 const oneWay=/滑空|[航飛]行(?!場|機|士)|巡航|グライド|滑るように[飛と]|[手拳腕]を.{0,9}(?:突き|[飛と]ぶ|伸ば|先頭)|滑翔|[空雲風].{0,4}(?:滑って|直進|つか|一直線|飛[びぶん]|駆け)|鳥のよう|滑空|[低高]空|グライダー|ダイバ|ウイング|風を切|まっすぐ飛|風に乗|空へ|飛翔|弾丸|流星|カッ飛|かっ飛|体ごと風|ロケット|トランスフォーム|翼をたため/.test(s)
 const longAxis=/ロール|バレル|螺旋|スクリュー|エルロン|長軸|機軸|軸に回|ひねり|ひねる|ねじり|捻り|ドリル|錐|きりもみ|キリモミ|コルク|横転|横回転|ぐる[りっ]|体を[回ひ]|前進.{0,5}回転/.test(s)
 const reachWater=/[水宇空真大海宙気泳腕手足][をで]?(?:ぐい|ぐっ|[0-9一二三]回)?[か掻漕こ]い|泳|スイ[ムマミ]|[漕こ]いで|[蛙犬水]かき|水[中面]|蛙|カエル|[漕こ]ぐ|[浮ふ][遊よわ].{0,5}[腕手]|オール|[ひふみ]と?掻|[一二三123](?:回)?[か掻]き|かいて|おぼれ|溺|プール|[腕手]を回し/.test(s)
 const tangible=/空中|水中|銀河|大気|真空|[無低反]重力|空想|風に乗|格闘|空に|[飛浮][んぶい遊かび]|ジャンプ|ロビー|宇宙|雲|[空宙][をでに]|空気|海の|[夢技]|必殺|攻撃|超能力|大空|雲の|変身|光速|空高|高速/.test(s)
 return {spectator,denial,event,rooted,failure,sideDash,oneWay,longAxis,reachWater,tangible}
}
export function flightCues(s){
 const context=jetContext(s)
 const roles=readRoles(s)
 const {image,axis,push,water,space,result,observer}=roles
 const a=air.test(s)||push||space,l=side.test(s),quick=speed.test(s)
 const fast=boost.test(s),avoidance=dodge.test(s),alt=abrupt.test(s)
 const f=glide.test(s),p=pilot.test(s),h=flat.test(s),hand=fist.test(s)
 const r=roll.test(s),spin=revolve.test(s)
 const b1=dart.test(s)||context.sideDash&&a||l&&push&&(fast||quick||avoidance||/ジャンプ|飛|跳/.test(s)),b2=l&&a&&cross.test(s),b3=a&&(fast||avoidance)
 const g1=f||straight.test(s)||context.oneWay&&h||h&&/寝そべ|腹ばい|寝たまま|うつ伏せ/.test(s)&&a||p&&image||/空を?[飛と]べる|雲.{0,8}(?:飛[んびぶ]|滑|すべ)|[飛翔]び続け|空中.{0,5}突き進/.test(s)
 const g2=(h||p||hand)&&spear.test(s)&&(a||p||f)
 const g3=p&&(quick||a)||/変形|特撮|光速|スカイダイビング|飛行モード|風に乗/.test(s)
 const r1=bank.test(s)||axis&&(f||h||p||a&&spin),r2=(r||spin)&&(h||p||f||spear.test(s))
 const r3=/背面|ひっくり|裏返|逆さ|寝返|一周|螺旋|捻|ねじ|ひね|転が/.test(s)&&(f||h||p)
 const w=swimmer.test(s)||/スイム/.test(s),k=paddle.test(s)||context.reachWater&&/掻い|かい[たて]|おぼれ/.test(s),o=fluid.test(s)
 const s1=w&&!/目[がをは]泳|視線|目線/.test(s)
 const s2=k&&(a||o||/両手|手足|水中/.test(s))
 const s3=stroke.test(s)&&(a||o||w||k)||/空中の?プール|水の中|水を蹴|競泳|蛙足|オール|[真宇無]空?宙?で.{0,6}(?:か[くい]|溺)/.test(s)
 const swim=s1||s2||s3
 const stopped=stuck.test(s),joke=shrug.test(s)
 const d1=swim&&(stopped||context.failure),d2=swim&&joke
 const d3=(o||a)&&(stopped||joke)&&/バタ|ばた|泳|[漕こ][いぐ]|プール(?!サイド)|手を?[か掻][いくき]|溺れ|肩をすく|水の中|もが[いく]|お手上げ/.test(s)
 const raw=[a,l,quick,fast,avoidance,f,p,h,hand,r,spin,w,k,o,stopped,joke]
 const wings=/羽[ば根翼]|はばた|[翼羽].{0,6}(?:上下|動か|閉|伸ば|[はばパバぱ])|パタ|バサ|ばさ|ぱた|鳥|[竜龍]|ドラゴン|[蝶鳩鷹梟鷲雛雀鶴烏]|ペンギン|妖精|ヒヨコ|ひよこ/.test(s)
 const grounded=/飛[べば]な|浮(?:かな|かず|けな|き上が[られ]な)|(?:床|地[面上]|離陸|靴|足[元裏]).{0,10}(?:剥がれ|つけ|離れ|しがみ|できな)|地上|飛行.{0,6}失敗/.test(s)
 const actor=/[他だ誰]の|隣の子|あの子|仲間|相手|友[達人]|親友|同僚|ペット|子ども|[動生]物|航空機/.test(s)
 const competing=/守[っる]|ガード|[防か]ば|盾|衝突|ぶつか|ぶつけ|打ち返|飛んで[くき]|泳がせ|焦[るっ]|慌て|パニック|ひやり|遮る|受け[と止]|泳ぎ終/.test(s)
 const obstacle=/浮遊|空中静止|漂[いうっ]|ホバ|ふわふわ|足を地|立ったまま|その場[でに]|びっくり|お[辞じ]儀|挨拶|拍手|驚[きいく]/.test(s)
 const extra=[wings,grounded,actor,competing,obstacle,alt,stroke.test(s),bank.test(s),dart.test(s),straight.test(s),spear.test(s),cross.test(s)]
 const groups=[[b1,b2,b3],[g1,g2,g3],[r1,r2,r3],[s1,s2,s3],[d1,d2,d3]]
 const flags=[other,floor,avoid,info,mime,turnAxis].map(re=>re.test(s))
 const proof=[b1||b2||b3&&cross.test(s),g1||g2||g3&&(!alt||spear.test(s)),r1||r2||r3,swim&&!d1&&!d2,d1||d2||d3]
 const collision=alt||flags.some(Boolean)||observer
 return {raw,groups,flags,proof,collision,extra,roles,context}
}
export function jetFeatures(s){
 const {raw,groups,flags,proof,collision,extra,roles,context}=flightCues(s)
 const categories=groups.map(g=>g.some(Boolean))
 const any=categories.some(Boolean)
 const claim=any&&!flags.some(Boolean)
 const {image,axis,push,water,space,result,arrive,observer,played}=roles
 const [air,side,fast,burst,dodge,flight,pilot,flat,hand,roll,turn,swim,paddle,,stuck,shrug]=raw
 const {spectator,denial,event,rooted,failure,sideDash,oneWay,longAxis,reachWater,tangible}=context
 const restricted=spectator||denial||event||rooted||flags[3]
 const reason=[sideDash,oneWay,longAxis,reachWater,reachWater&&failure]
 const own=reason.map(v=>v&&!restricted)
 const meaning=[
  side&&(air||push),side&&(fast||dodge||burst),air&&(dodge||burst),
  push&&side&&!turn,pilot&&image,hand&&(flight||flat&&space),flight&&flat,
  (axis||turn||roll)&&(flight||flat||image&&pilot),axis&&air,turn&&pilot,roll&&!flat,
  (space||air)&&(swim||water||paddle),(swim||paddle)&&(result||stuck||shrug),
  space&&(result||shrug),space&&water&&result,(space||water)&&paddle,
  observer&&!image,played&&!observer,arrive&&side,arrive&&flight
 ]
 return [...raw,...proof,collision,...extra,...Object.values(roles),...meaning,...Object.values(context),...own,
  ...reason.flatMap(v=>[failure,air,tangible,spectator,event,rooted,denial,flat,turn,stuck,played,space,arrive].map(w=>v&&w)),
  ...proof.flatMap(v=>[...Object.values(context),restricted,!restricted&&air].map(w=>v&&w)),
  ...meaning.flatMap(v=>[v&&played,v&&collision,v&&observer]),
  ...Object.values(roles).flatMap(v=>proof.map(w=>w&&v)),
  ...extra.flatMap(v=>[...proof,any,...flags].map(x=>x&&v)),
  ...proof.flatMap((v,i)=>[v&&!collision,v&&collision,v&&!flags.some(Boolean),v&&!proof.some((w,j)=>w&&j!==i),
   ...raw.map(x=>v&&x),...flags.map(x=>v&&x)]),
  ...groups.flat(),...categories,...flags,any,claim,
  ...groups.flat().map(v=>v&&claim),...categories.map(v=>v&&claim),
  ...flags.flatMap(flag=>[flag&&any,...groups.flat().map(v=>v&&flag)]),
  ...categories.flatMap((v,i)=>categories.slice(i+1).flatMap(w=>[v&&w,v&&w&&claim])),
  ...groups.slice(0,3).flat().flatMap(v=>[v&&raw[0],v&&raw[7],v&&raw[9],v&&raw[11]]),
  ...groups[3].flatMap(v=>[v&&raw[14],v&&raw[15]])].map(Number)
}

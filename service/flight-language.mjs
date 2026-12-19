// Distinguish what the airborne performer does with their arms from
// the cause of the flight and any characters or objects they watch.
const wall=/(?:結界|障壁|シールド|(?:バリ[アヤ]|ばり[あや])ー?|防[護衛御]?(?:壁|膜)|反射膜|防護|[防反]射フィールド|ダメージ(?:無効|.*軽減)|防護フィールド|力場|盾|ガード|防御|防衛|防戦|無敵|防波堤|ブロック)/
const stop=/(?:守[るりれっ]|護[るりれっ]|かば[いうっ]|庇[いうっ]|遮[っりる]|さえぎ|足止め|食い止[めま]|せき止め|防[いぐげぎ]|阻[みむん]|しの[いぐ]|耐え|身構え|通せんぼ|通さな|[遮阻]断|受け止め|受けとめ|受け切|受け流|いな[しす]|まぶし|眩し|守備|吸収|セーブ|(?:一発|攻撃|パンチ|手で|掌で|手をずらして)受ける|受け(?:の構え|流|止め)|支え[るて]|を?押さえ|を固定|(?<!呼び|時を|音を|息を|時間を)止め[るて]|手をずら|通さない|防護|(?:手で|掌で|両手|掌|手のひら|腕で).{0,6}(?:止め|支え|押さえ|ふさ[ぎぐい])|ガード|備え)/
const incoming=/(?:襲[いうっ]|迫[るっり]|突進|向かって[き来]|倒れ[てる]|飛来|落ちて|降[りっ]|当た[るら]|ぶつか[るっ]|衝撃|攻撃|砲火|隕石|障害|破片|打撃|斬撃|飛び道具|光線|弾[丸幕]|シュート|キーパー|嵐|雨|突風|風圧|波|パンチ|突風|正面|前方|壁|頭上|石|ボール|熱線|体当たり|火の粉|炎|眩|まぶし|窓|閉じる|日差し|日射し|雷|吹雪|飛んで[きく来])/
const support=/(?:身を|自分を|仲間[がを]|仲間の|味方|親友の|誰かを|みんな|友達|街|町|村|人を|門|後ろ|背後|顔|ダメージ|ヒーロー|地球|ゴール|前面|反射|無効|両掌|守護|掌|手の[ひ平]|両手|両腕|騎士|受け[るの])/
const wings=/(?:羽[ば搏]|はばた|ハバタ|羽[根をでに]|羽が|翼|つばさ|両翼|(?<!千)鳥|鶏|ひな|小鳥|雀|白鳥|ワシ|鷲|鷹|カラス|コウモリ|こうもり|蝙蝠|蝶|ちょうちょ|フェアリー|妖精|カモメ|インコ|フクロウ|梟|ヒヨコ|ダチョウ|ニワトリ|にわとり|ペンギン|わしの|トンボ|雛|ひな|飛竜|ドラゴン|(?:竜|龍)(?!巻|まき)|天使|海鳥|ミミズク|オウム|ハチドリ|つばめ|渡り鳥|翼竜|ひよこ)/
const beat=/(?:[は羽翅]ばた|羽搏|ハバタ|ぱたぱた|ぱったぱた|パタパタ|[ばバ]っ?[さサ][っッ]?|バッサ|ばっさ|はため|バタつ|ばたつ|上下|上げ下げ|振り(?:下ろ|おろ)|ふり[お下]|一緒に動|[あ仰]お[ぎぐい]|扇[いぐぎ]|羽.{0,5}(?:動か|開[閉いく]|広げ)|翼.{0,5}(?:動か|開[閉いく]|広げ)|開閉|振りぬく|はたく|下[へにを](?:押|振|送)|あお[ぎぐい]|(?:腕|肘|手).{0,6}か[いくき]|風を切|空気を)/
// 〜で飛ぶ associates lift with the arms. A mere comparison to
// a feather's weight or a bird sitting on the ground doesn't.
const lift=/(?:飛(?:[びぶべ行ん]|んで|ばな)|舞い上が|舞[うっい]|大空|ホバ[ーリ]|浮上|浮き上が|浮[かいく]|上昇|滞空|飛翔|宙で|空中|空を|浮遊|離陸|宙に|空へ|空の|浮き|漂|雲[の間を]|軌道|天空|空高く|羽ばた|はばた|ハバタ|羽搏|空に)/
const paddle=/(?:手[動で]|手のひら|両耳|耳を|両うで|両手|ひじ|肘|ヒジ|肩|腕|両側|両方|両うで|人力|うちわ|団扇|扇(?!風機)|風を|空気|あおい|左右の|手だけ|翼|羽)/
const rest=/(?:羽休め|羽(?:根)?を休|休息|動かさ[ずな]|静止|閉じたまま|開かない|広げない|振らない|羽ばたか[ずな]|閉じ[てる]|たた[んむ]|畳[むん]|持っ[てた]|失っ|もげ|羽毛|羽根?みたいに軽|風に(?:任せ|まかせ)|滑空|安定した|直立|だけでいい|何もしない|助けて|立て直|忘れ|墜落|バランス|羽を失|失速|焦[るっ]|パニック|あわて|慌|うろたえ|もが[きくい])/
const observer=/(?:^地上|見上げ|見[て送守]|を見[つる]|うらやま|違い|撮影したい|の写真|写真|にある(?:防|盾|壁|シールド|バリア)|上空を飛ぶ.{0,6}を|飛んでくる(?:鳥|生き物)|教え|の説明|客席で|を見守|が飛んで|見物|眺め|観客[とので]|応援|様子|(?:鳥|友人|仲間|誰か|敵).{0,4}(?:のを|を見|を眺)|地面(?:に(?:立|い|降|着|つ)|で)|地上[にで]|足を(?:つけ|動か)|床の上|地面の上|床[をにで]|仲間の羽|空に投げ|荷物|(?:防壁|バリア|盾|シールド)[にへ]|敵(?:を|に向)|上空からの|立っ[てた]|(?:成り|やり|飛び)方|意味|方法|仕組み|原理|防御を破|シールドを(?:撃|蹴|壊)|盾を(?:撃|蹴|狙)|バリアを(?:撃|蹴|壊))/
export function flightRole(s){
 const flags=[wall,stop,incoming,support,wings,beat,lift,paddle,rest,observer].map(re=>re.test(s))
 const [screen,block,hazard,protect,wing,stroke,flight,arm,passive,spectate]=flags
 const pushing=/(?:突き出|放[ちつっ]|押し[の出返開]|押す|ぐっと前|吹き飛ば|撃ち|撃つ|弾[いく]|打ち出|送る|起こす|照らす|撃[つちっ]|魔法をかけ|光を[浴届け広]|念力|術を唱|魔[術法]師|魔法使[い]|魔法を発|霊力を|解放|放出|癒し|射出|発射|召喚|生み出|ぶつけ|ドン|一撃|迎え撃)/.test(s)
 const powerWing=/(?:[羽翅は]ばた|ハバタ|[ばバ][っッ]?[さサ]|腕で.{0,4}飛|手だけで|翼(?:を|で|が)|羽根?(?:を|で|が)|風を切|翼に|羽(?:に|のよう)|うちわ|扇(?!風機)|耳(?:で|を)|下[にへを](?:あお|送|押|振)|押し下げ|空気を|あおぐ|団扇|ひじ|肘)/.test(s)
 const act=/(?:動か|持ち上げ|上げ下げ|動き|下ろ|おろす|ばたつ|パタパタ|ぱたぱた|振り下|広げ|はばた|羽ばた|あおい|あおぐ|振りぬ|はたく|切る|パタッ|ばっさ|泳|人力|手動|かく|バサ|翼に|羽のよう|押し下げ|押す|かき|羽根みたい|力で|羽根の)/.test(s)
 const wallCast=/(?:膜|結界|シールド|バリ[アヤ]|盾|防|障壁|力場|ガード|守護壁|シェルを|カーテン|スクリーン|食い止|無敵)/.test(s)
 const defend=screen||wallCast||block&&(hazard||protect||/(?:受け止め|食い止め|遮[るっり]|さえぎ|防[ぐぎい]|護[りるっ]|守[るりっ]|身をかば|通せんぼ|まぶし|眩し|防衛|支え|押さえ|動く壁|立ちふさが|受けの|迫って|攻撃|庇[っいう])/.test(s))
 const powerFly=arm&&/(?:手[で動]|手だけ|人力|腕|翼|うで|両手)(?:力|の力|のひらの力|だけ|で|を|と|自力|ぱたぱた|広げて|動かし|はためかせ|て|空[をへ]|でも|使っ|あおい|扇い|動かせば){1,5}(?:飛(?:ぶ|べ[たる]|び(?:た[いか]|上))|浮|宙|上昇)/.test(s)
 const fly=flight&&(wing||stroke&&arm||powerFly||powerWing)
 const struggle=/(?:制御|交互|もが|大慌|必死|姿勢を崩|荒れ|ばたばた|パニック|慌て|おたおた|バランス|回りすぎ|回転しすぎ|踏み外|不安定|あわて|失敗|失速|悲鳴|ジタバタ|混乱|なれな|もげ|バタつ|焦[っる]|バタバタ|あたふた|空回り|流され|うろた|飛び方を忘れ|墜落|あがく|苦手|落ちそう|なれない|羽虫)/.test(s)
 const quiet=/(?:たた[みむん]|閉じ|休め|羽毛|羽休め|滑空|背に|足場の盾|乗って|足をつけ|立ち止ま|つかむ|防壁に|物を受け|持った|持っている)/.test(s)
 const notHere=/(?:してから|たあと|終えて|(?:の)?前に(?:両手|振|挨拶|羽)|離陸の前|降りて|地上|空中に投げ|空[へに]放った|空中に放った|の[人姿]|人を|見る役|に対して|物に|に向けて|狙って|に弾を|(?:空飛ぶ|飛ぶ)(?:鳥|ペンギン|怪物|竜|ドラゴン).*(?:見|応援|うらやま))/.test(s)
 flags.push(pushing,powerWing,act,wallCast,powerFly,struggle,quiet,notHere)
 return {flags,defend,fly,passive,spectate}
}
export function flightFeatures(s,ok){
 const {flags,defend,fly,passive,spectate}=flightRole(s)
 const [screen,block,hazard,protect,wing,stroke,flight,arm,,,pushing,powerWing,act,wallCast,powerFly,struggle,quiet,notHere]=flags
 const decline=/(?:撮影|写真|指[をさ]|撮る|映像|意味|違い|地面|[足床]をつけ|着地|の前に|応援(?:す|し)|見(?:つめ|守|上げ|送)|拒否|徒歩|歩[くい]|立っ|不要|やめ|動かさ[なず]|広げな|[要い]らな|[をの]代わりに|(翼|羽根?)を閉|足さず|下ろしたまま|[しさ]ない|(?:空中|上空).{0,4}(?:バリア|防壁|盾|結界|シールド)[をにへ](?:狙|弾|撃|向)|跳び蹴り|蹴[るりっ]|キック)/.test(s)
 const front=/(?:自分を|我々を|僕を|仲間を|味方を|みんなを|皆を|地球を|背後の|自分の顔|故郷を|背にして|身を|かば|守[るりっ]|盾になる|光を防ぐ|押さえ|を遮|を庇|を食い止め|身構え|防壁|防御|シールド|ガード|結界|バリ[アヤ]|魔除け|無敵|防護|防衛|防戦)/.test(s)
 const wide=/(?:両方|両手|両腕|左右の|両方の手|両の|大きく|ダブル|盛大|みんな)/.test(s)
 const hail=/(?:バイバイ|ばいばい|やっほ|あいさつ|挨拶|振りま|手を振|手で合図|ふりま|呼[びぶ]|サービス|応え|歓迎|カメラ|ありがとう|どうも|はじめ[てま]|さよう?なら|手をぱた|[振ふ]って|お別れ|見送|やあ|ハーイ|出迎|交信|[手腕]を?(?:だけ)?[揺振]|[手腕](?:片方|[だの]け)?を?(?:小さく)?[振ふ]る|連絡|おはよ|アピール|合図|挨拶|お礼)/.test(s)
 const active=ok&&!spectate&&!quiet&&!notHere
 const interactions=[decline,front,hail,wide&&hail,hail&&!wide,hail&&flight,
  decline&&fly,decline&&defend,!decline&&fly&&!hail,!decline&&defend&&!pushing,
  front&&flight,defend&&front&&!pushing,powerWing&&!struggle&&!decline&&!hail,
  powerWing&&flight&&!struggle&&!decline&&!hail,pushing&&flight&&!front,quiet&&wing,
  defend,fly,screen&&block,block&&hazard,protect&&block,stroke&&wing,wing&&flight,arm&&stroke, powerWing&&flight,act&&arm,act&&wing,powerFly&&!struggle,
  !struggle&&flight&&wing,arm&&stroke&&!struggle,defend&&!pushing,block&&!pushing,block&&arm,wallCast&&flight,
  defend&&flight,wing&&struggle,stroke&&struggle,stroke&&powerWing,act&&powerWing,
  pushing&&!wallCast,hazard&&!block,wing&&quiet,flight&&!quiet&&!notHere&&!spectate,
  arm&&powerWing&&flight,wing&&!struggle&&!pushing,fly&&!struggle&&!pushing&&act,defend&&pushing]
 return [...flags,...interactions,...interactions.map(x=>x&&active),...flags.map(x=>x&&ok),
  defend&&spectate,fly&&spectate,fly&&passive,defend&&passive].map(Number)
}

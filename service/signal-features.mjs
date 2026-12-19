import {flightFeatures} from './flight-language.mjs'
// The suspended performer, the addressee and the object in the air can
// have different actions. These flags are shared by Colab and the local
// scorer. The motion director still resolves sides and explicit order.
const aerial=/(?:浮[いかくき上遊]|ふわ|ぷか|プカ|滞空|空|宙|重力|漂|ホバ|気球|風に乗|飛[行ぶび]|高い所|高いところ|魔法のじゅうたん|重さ[がを]|水面|雲[のか]|屋根の上|軌道|空を舞|足が床から離|天まで|舞い上が|天高|大空|空飛|雲間|風船|上昇|離陸|飛んで|飛べ|飛翔|羽が|雲の上|[羽は]ばた|ハバタ|翼|空へ|上空|雲の|空高|機上|空で)/
const actor=/(?:自分|僕|私|こちら|こっち|うち|わたし|おれ|俺)(?:は|が|も|だけ)/
const recipient=/(?:友達|親友|相手|客席|観客|みんな|友人|誰か|仲間|(?<![一-龠])人|選手|彼女?|先輩|敵|その子|アナウンサー|観衆|先生)(?:が|は|から|の(?:姿|様子))|(?:誰か|相手|人|親友|友人|友達|仲間|ロボット|子|選手|先生)(?:を見(?!つけ)|を眺|に向かって)|されな[がい]|くれる|きたの|のを見(?!つけ)|(?:拍手|歓声)を?もら[ういっ]|見上げ|(?:[振ふ]る|空[飛中])人を|(?:ロボット|飛行機|物体)に向[けか]|見る側|へ浮いてきた|を撃ち落|のを目で追/
const later=/(?:の?次に|(?:飛ぶ|浮く|浮遊する)前|(?<!構え)てから|たら地|→|あと(?:で|に)|そのあと|後で|(?<!最)後[にの]|[うたの]後(?!ろ)|終了後|着地|(?:地面|床|地上)に(?:着|つ)[いく]|降りた|終え|地上(?:から|で|に[着つ])|地面で|地面に立|立って|足をつい|見物)/
const avoid=/(?:しない|せず|(?:振る|言|使|行)わず|(?:降り|上げ|振ら|動かさ)ずに|(?:振|放|撃|跳|飛|上げ|慌て|バタつ|動か|出)[らかつさた]?ない|なし|抜き|やめ|不要|抵抗しない|禁止|そのままに|しなく|だけに|いらない|ならない|動かしたくな|怖そうな|と言う言葉|意味|教えて|動き方の|写真の(?:撮|作)|動画の)/
const object=/(?:浮かべ|[にを]置[いく]|浮遊(?:してい)?る|浮遊中の|空中で(?:旋回|回転|上下)している|空中に放った|浮遊(?=キャラ)|浮か(?:ぶ|んだ|んでい?る)|浮(?:く|いた|いてい?る)|空中の|(?:宙|空|空中|上空|頭上)に(?:あ[るっ]|い[るた]|見え[るた])|漂(?:う|ってきた|っている|ってる|い来る)|飛んで(?:きた|いる|る))(?:.{0,3})(?:相手|(?<![一-龠])人|(?<![一-龠])子|敵|選手|ロボ|旗|ブーメラン|お?財布|紙|ロボット|目標物|標的|的|光|物|仕掛け|キャラ|仲間|友達|友人|風船|飛行船|円盤|ゴール|目標|ドローン|岩|看板|看板の文字|敵機|相棒|リンゴ|ボール)(?:を|に|へ|が|で|から)|(?:宙に|空を).{0,12}(?:が|を)(?:飛ば|打ち上|浮かべ)/
export function signalScope(s){
 const fly=aerial.test(s)
 // A spectator who notices *me* can be a reason to greet them.
 const noticed=/(?:誰か|客|観衆|観客|みんな|皆|人|先輩|彼女?|子|相手|仲間|友達|友人)(?:から|が)(?:こっち|僕|自分|私|おれ|こちら|俺)(?:を見|に気[づ付]い|に視線)/.test(s)
 const other=recipient.test(s)&&!actor.test(s)&&!noticed
 const after=later.test(s),denial=avoid.test(s),target=object.test(s)
 return {fly,other,after,denial,target}
}
const cues=[
 /挨拶|あいさつ|ごきげん|ハロー|はろー|こんにちは|こんち|おはよ|おやす|やあ|やっほ|ちわ|ちーっす|ただいま|おかえり|よろしく|ハーイ|はーい|ようこそ|ちゃお|チャオ|グッドモーニング|こんばんは|こんちわ|ちわー|おひさ|ごきげん|久しぶり|ハイサイ|どもー|よっ[！!、]|おーい|お疲れ|おつかれ|おっす|オッス|よろしく|ヤッホ|いらっしゃい|ハロ[ーウ]|ハイ$|初めまして|はじめまして|はい[！!]|また[来明]|おつー/,
 /見送|バイバイ|ばいばい|おやすみ|お別れ|お見送|さらば|じゃ[あー]な|達者で|見送り|行ってら|さよ[うー]?なら|またね|また[会明]|ほな|じゃあね|お達者|アディオス|グッバイ|別れ|いってき|行ってき|旅立|出発/,
 /歓迎|迎え|ファン|応え|合図|交信|呼びか|呼ぶ|居場所|知らせ|気[付づ]|ありがとう|お礼|ここ[にだよ]|こっち|友好|知り合|同級生|クラスメート|親し|サービス|レンズ|撮影者|初対面|どうも|信号|救助|目印|待ち合わせ|おいで|呼ん|呼ぶ|見つけ|会えて|帰ってき|顔見知り|顔なじみ|旧友|再会|懐かし|知ってる|知った顔|見覚え|見つけてもら|呼び止め|声をかけ|目が合|見かけ|反応を返す|アピール|注意を引|自分の場所|位置を伝|交流|見えるか|存在を伝|声を返|通信|返事|伝え|見つか|送信|見せつけ|元気を|会釈(?:の)?代わり|伝えたい|お返し|お出迎え|いってら|行ってら|片手で反応|片方だけ|応答|エール|応援|熱狂|声援|ファンサ|愛想|アピール|ライブ|客席へ|なじみ|知り合い|常連|昔の友|再会|顔を出|ごあいさつ|お迎え|人懐|見知った|反応する|歓喜|笑顔を|合った|交流|再会|返礼|呼んで|サイン/,
 /(?:腕|手)(?:を|で|が)?(?:振|ふ[りるっ]|揺)|(?:振|ふ)って|お手振|おてて|振る手|振る腕|目印|手招き|ひらひら|ヒラヒラ|ぶんぶん|ふりふり|ぱたぱた|ふりまく|片[方側]|(?:片方|片っぽ)だけ振/,
 /腕|手|てて/,/ひとり|一人|片手|片側|片腕|片方|片っぽ|片側|左手|右手|左腕|右腕/,
 /両(?:方|の|側)?(?:の)?(?:手|腕)|両方|左右の|ダブル|ふたつ|二つ|二本|両側|両の|どっちも|どっちの手|どちらの手|全身で/,
 /左右|右も左|右にも左|右手左手|左も右|左手右手|交互/,
 /大勢|会場|みんな|皆|全員|盛大|元気|皆さん|みなさん|みんなへ|サービス|いっぱい|大きく|全力|総出|派手|にぎやか|興奮|パレード|観衆|観客|大歓迎/,
 /(?<!重|引|推)力[をでの]|魔力|気功|気弾|掌|念力|超能力|念動|衝撃|ビーム|光線|電撃|火の|炎|風圧|最終奥義|術を|レーザー|魔法|プラズマ|波動|気の[玉球]|砲|必殺|雷|カミナリ|詠唱|反動|防御|一発|召喚|エネルギー|光[がをの]|光子|まほう|魔術|魔導|魔道|魔法陣|術師|魔女|秘術|術式|守護|異能|霊力|オーラ|光弾|電磁|稲妻|閃光|氷柱|念波|かめはめ|ショックウェーブ|サイキック|フォース|決め技|超人|光芒|奇跡|火炎|雪|嵐|術$|バリヤ|守護者|癒し|春風|聖なる|天使|呪術|防御膜|超常|浄化|氷|竜巻|吹雪|天候|天変|風を|旋風を|竜巻を|爆風を|氷の|波を/,
 /発射|放[ちつっし出射と]|解放|押[しすせ]|弾く|迎え撃|両手で一撃|撃[つちてっ]|打[ちつっ]|弾[くき]|突き出|発動|炸裂|パワー|砲撃|発砲|撃つ|前進を止める|ぶっ放|弾を|打ち出|魔法陣|吹き飛|繰り出|バリ[アヤ]|盾|結界|シールド|反射|パス|飛ば|射出|発[しす]|送[っりる]|生み出|届け|呼び出|現れろ|張[りるっ]|吐[くき]|巻き起こ|呼び起こ|起こ[しす]|展開|吹き出|浴びせ|ブッ放|吹っ飛ば|跳ね返|はじき返|砕[くき]|突き放|発生させ|前に出|突き出|解き放|送り出|水[鉄流]|ぶつけ/,
 /溜め|集め|貯め|ためて|チャージ|反動|送[りるっ]|一撃|正面|壁|掌|手の[ひ平]|両手から|前[にへ方]|壁を作|結界|掌|飛び道具|大技|一閃|かざ|爆発|一気に|手から|前に張|見えない|撃つ|手の間に|手で弾く|迎え撃|電撃|ショック|衝撃波|解き放|大砲|召喚|必殺技|気功|結界|術を|超能力|突風|ビーム|光の|攻撃|動力|魔力|レーザー|プラズマ|雷|衝突|エネルギー/,
 /わたわた|あたふた|おろおろ|おたおた|うろうろ|おたつ|ばたばた|バタ|じたばた|ジタバタ|わちゃわちゃ|おっと|慌|あわて|焦|怖|もが|必死|パニック|うろた|大騒|動転|暴れ|あせ|高すぎ|こわ|悪あが|ドタバタ|めちゃくちゃ|戸惑|どうしよう|あわあわ|動揺|うまくいか|恐怖|てんやわんや|あたふた|取り乱|取りみだ|助けて|狼狽|ビビ|びび|悲鳴|不慣れ|泣き|飛べな|あっぷ|仰天|じたばた|大暴れ|わーっ|大慌|泣きそう|慌てふため|ジタ|あせ[るっ]|めちゃめちゃ|身の危険|慌ただ|わちゃ|バタつ|混乱|大混乱|困惑|死に物狂い|あっぷあっぷ|あがい|あがく|パニク|たすけ|あわわ|わーっ|うわあ|うわぁ|うひゃ|暴れ|乱心|不意に|大ピンチ|必死に|混乱/,
 /制御|故障|崩|風に[煽流吹]|横風|操り人形|絡[みむん]|持ち直|バランス|ふら[つふ]|ぐら|不安定|揺|傾|落(?:っこ)?ちそう|墜落|取っかかり|つまず|持ってかれ|危ない|やばい|バタつ|ばたつ|ブレ|真っすぐに|足が床から|落下しそう|失速|転びそう|バグ|空回り|空振り|漂流|あおられ|支えを|つかむもの|足が届|床[がをの].{0,6}(?:抜け|消|なく|離れ)|[軸足]が定まら|ひっくり|失敗|ひっくり|よろけ|苦手|平衡|溺|おぼれ|つかま|足場|床が消|踏み外|暴走|振り回さ|姿勢が|落ちそう|ぐら[ぐり]|踏ん張|交互|上下|酔っ|立て直|ぶん回|回りすぎ|ひっくり返|あっちこっち|ゆらぐ|ガクガク/,
 /わから|でき[ずな]|られ[ずな]|慣れ|忘れ|暴走|戻れ|降り方|助け|言うことを|[足手]が[つと]|[足手]元|失う|困[るりっ惑]|戻して|おろして|助け|こま[るりっ]|迷子|心細|必死|不安|許して|お手上げ|帰りたい|降ろ[しせ]|しまっ|予想外|怖が|振り落と|逃げ|右往左往|コントロール|使い方が|わけがわから|落ちない|上手く[いで]|おろおろ|動けな|降りられ|止まら|思い通りに|うまく[いで]|苦手|心配|ガタガタ/,
 /続け|ながら|まま|つつ|状態|中に|中の|中で|と同時|間に/,
 /静[止か]|のんびり|静寂|待機|だけ|何も|そのまま|ゆったり|何もし|ただ|単に|リラックス|くつろ|脱力|静か|冷静|堂々/,
 /ポーズ|演技|気分|真似|みたい|ように|つもり|ふり|仕草/
]
// Katakana onomatopoeia and hiragana describe the same gesture.
// Leave the subword and character paths untouched, including phonetic emphasis.
export function signalCues(text){
 const kana=text.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
 return cues.map(re=>Number(re.test(text)||re.test(kana)))
}
// Words about force, agitation and attention can name either a setting
// or the performer's gesture. Share evidence with the precision guard.
export function signalRoles(s,raw=signalCues(s)){
 const [greet,bye,reply,wave,hand,single,pair,lr,crowd,power,release,energy,panic,wobble,worry]=raw
 const competing=/(?:宙返|前宙|後宙|回転ジャンプ|キック|蹴[りるっ]|ジャンプ|弾[みむん]|[一二]段目|大の字|手足.{0,4}(?:広|開|伸ば)|足が上|逆立ち|[xX](?:の字|字|の形|のポーズ)|足裏|ブーツ|靴|両脚|小さくなる|丸ま|(?:膝|ひざ|足|脚).{0,9}(?:胸|あご|抱え|たた[みむ]|畳|引き付|引きつ)|足から|ひっくり返|頭から|真っ逆さま|逆さにな|一周して着地)/.test(s)
 const thrust=/(?:噴射|押し[上返]げ?られ|押し返され|吹き飛ばされ|着火|点火|浮遊[の]?魔法|浮遊術|飛行術|(?:魔法|術|魔術)(?:で|の力で)(?:そのまま|ふわっと)?(?:空[に中]|浮|漂|上[が昇])|魔法の(?:絨毯|じゅうたん))/.test(s)
 const visible=/(?:カメラ|見つけ|発見|目が合|姿を見|声をかけ|見かけ|注意を引|見える|手[でを]|腕[でを])/.test(s)
 const outgoing=/(?:義手|隕石|春風|嵐|吹雪|風を|[風炎氷雷光]の|出[すし]|呼び出|吹き飛|届け|強風|せき止め|金縛り|封じ|最終奥義|迎え撃|弾[いく]|防御|両手で(?:前に|出す|押す|押し|反撃|止め|魔)|炎|創造|癒やし|掌|ビーム|光線|発[射動]|送り|送る|打ち出|迎え撃|防ぐ|防衛|撃ち返|撃[つちっ]|放[っつち]|押[すし]|反動|壁|盾|結界|障壁|砲|雷撃|念力|魔法陣|カミナリ|衝撃|魔術|魔法をかけ|魔法使い|秘術|術を|魔力|(?<!推|重|磁|引)力を|放出|奇跡|一撃|構え|パワー|決め技|大技|チャージ|稲妻|雷|癒し|エネルギー|陣を|前に|正面|展開|パス|バリ[アヤ]|シールド|風圧|攻撃|魔導|魔道|守護|波動|気[弾功]|サイキック|かざ|手から)/.test(s)
 const distress=/(?:バグ|制御|暴走|足が届|戻して|空[回振]|落(?:っこ)?ちそう|墜落|(?:煽|あお)られ|強風|初心者|故障|身動き|降り[た方られ]|降ろ|失速|溺れ|振り回さ|困[るりっ惑]|グラ|慌|パニ[クッ]|戸惑|不安|助けて|悲鳴|うわ|落ち着か|ぐら|グラグラ|右往左往|どうやって|左右に(?:ばた|バタ)|ばたつ|取っかかり|空振り|持ってかれ|よろけ|立て直|[虫蜂]|言うことを|つまず|目が回|ふらつ|失敗|危ない|酔|バランス|逃げよう|足元|足が(?:届|つか|空|浮)|帰りたい)/.test(s)
 const faint=/(?:静か|穏やか|ほんの|軽く|そっと|さりげなく|控えめ|小さく|ひっそり|こっそり|おやすみ|眠る|そろっと)/.test(s)
 const spectator=/(?:見る|見ている|見学|見守る|見物)(?:側|方|役)|(?:人|仲間|友達|相手|子供|お客|先生)(?:の前|の隣|の反応|の様子)|飛んできた.{0,9}(?:を|が)|(?:から|に)(?:名前|声|挨拶|手|ビーム|合図).{0,6}(?:くれ|もら|受け)|(?:を大事に|を両手で)(?:持|かか)|(?:地面|地上)から/.test(s)
 const neutral=/(?:静止|とどま|待機|だけ|じっと|静か|安定|冷静|穏やか|何も|空中散歩|景色|ただよう|立ち尽く|静かに|見るだけ|だけの|無表情|硬直|脱力|のまま|リラックス|そのまま|ぶらり|自然に|演出なし|止まる|止まって)/.test(s)
 const respond=/(?:挨拶|あいさつ|サービス|愛想|やっほ|おはよ|さよなら|バイバイ|手を振|ふりふり|お手[振ふ]り|初めまして|元気を|気づいて|おーい|合図|出迎|応答|誰かに|交信|お礼|救助|久しぶり|返事|ようこそ|返礼|拍手に応え|どうも|歓迎|こんにちは|応え|コミュニケーション|合図|呼びかけ|感謝|再会|久々)/.test(s)
 const prop=/(?:見る|眺める|目で追|手を伸ば|両手で受け|物を受け|地上で|腕に抱|[をが]飛ば|風で揺|荷物|持っている|飛んできた[物玉球]|空中へ|上空の|合図を受け|手[でを]つか|ロボット[へに]|相手が|の方を|誰かが|人を見|人の前で|知り合いの前で|体を支え|お礼に|傍観|見物|相手の|見ている人|観客の役|観客として)/.test(s)
 const negated=/(?:手振り|手の動き|挨拶|攻撃|腕の動き|パニック|合図|光線|魔法|手|慌てる)(?:は|を|も|だけ)?(?:なし|いらない|しない|外|止め|やめ|せず|不要|禁止|にならない)|(?:手|腕).{0,2}(?:振ら|動かさ|ふら)ない|何もせず|(?:単に|ただ|静かに).{0,6}(?:浮|漂)|(?:浮遊|浮く|浮き上がる)だけ/.test(s)
 const social=greet||bye||reply||wave
 const projecting=(power||release||energy)&&outgoing&&!thrust&&!competing
 const worried=!!(panic||distress||worry&&wobble)&&!competing&&(!thrust||!!(panic||wobble))
 const pairWave=pair||lr&&hand||crowd&&!single&&!faint
 return {competing,thrust,visible,outgoing,distress,faint,social,projecting,worried,pairWave,spectator,negated,neutral,respond,prop}
}
export function signalFeatures(text){
 const raw=signalCues(text)
 const {fly,other,after,denial,target}=signalScope(text)
 const [greet,bye,reply,wave,hand,single,pair,lr,crowd,power,release,energy,panic,wobble,worry,during,quiet]=raw
 const hello=Number(!!(greet||bye||reply||wave))
 const cast=Number(!!(power||release||energy))
 const rush=Number(!!(panic||wobble||worry))
 const both=Number(!!(pair||lr))
 const active=Number(!!(hello||rush||cast))
 const broad=Number(!!(both||crowd&&!single))
 const ok=Number(fly&&!other&&!after&&!denial&&!target)
 const roles=signalRoles(text,raw)
 const releaseMagic=/(?:魔法|魔術|魔力|光|力|術|呪文|気功|念力|波動).{0,5}(?:放つ|放っ|撃つ|打つ|発動|解放|かける|唱え|出す|送り|届け|飛ば|発射)|(?:広げ|輝かせ|届け|出す|おくる|放つ|起こす).{0,6}(?:魔術|魔法|術師|魔女|魔力|念力)|(?:魔法|妖術|魔術|魔力|魔女|魔道|魔導).{0,12}(?:投げ|届け|広げ|吹き|かけ|照ら[すし])/.test(text)
 const broadcast=/(?:盛大|歓迎|ファンサ|手を振|ふりふり|ごあいさつ|ぶんぶん|ご挨拶|大歓声|全員|みんなに|サービス|やっほ|いっぱいに|お手振|ふって|左右の手|ワーッ|大勢)/.test(text)
 const dizzy=/(?:途方に|制御|慌て|おたおた|オタオタ|バタつ|ばたつ|から回り|不安定|パニック|じたばた|焦|流され|左右の腕を交互|くらつ|グラグラ|よろけ|異変|目が回|戸惑|おぼれ|足元|足場|支え|踏み外|狼狽|うろた|空振り|立て直|失速|墜落|まっすぐになれ|暴走|高すぎ|飛び方を忘れ)/.test(text)
 const unsupported=/(?:地上|床の上|地面で|地面に[居降い立]|説明|見[物守]|写真|のを見|撮影したい|終了後|離陸前|空中の敵|キャッチ|観客の|空中の的|目で追|的を狙|手を伸ば|の意味|着地して|のをまね|足だけ|歩く|地上の|ダンス|片足|キック|蹴る|卍|回転ジャンプ|見上げ|立ったまま)/.test(text)
 const {competing,thrust,visible,outgoing,distress,faint,social,projecting,worried,pairWave}=roles
 const actorAction=ok*(1-roles.spectator)*(1-roles.negated)*(1-competing)
 return [...raw,...[fly,other,after,denial,target].map(Number),ok,active,active*ok,
  hello,hello*both,hello*single,hello*crowd,wave*hand,power*release,power*energy,energy*release,
  panic*wobble,panic*worry,wobble*worry,hand*panic,hand*release,during*fly,quiet*fly,
  ...[hello,cast,rush].flatMap(x=>[x*ok,x*after,x*quiet,x*other,x*during,x*fly]),
  ...[power,release,panic,wobble,reply,greet,wave,bye].flatMap(x=>[x*ok,x*both]),
  hello*(1-both)*ok,hello*both*ok,hello*broad*ok,hello*(1-broad)*ok,
  Number(!active&&fly),Number(!ok&&active),
  ...Object.values(roles).map(Number),...Object.values(roles).map(r=>r*ok),
  social*pairWave*ok, social*(1-pairWave)*ok, visible*social*ok, social*faint, crowd*faint,
  cast*thrust, rush*thrust, release*competing, rush*competing, social*competing,
  worried*social, worried*projecting, worried*wobble*ok, projecting*hand*ok,
  power*(1-outgoing), energy*release*outgoing,actorAction,
  roles.respond*actorAction,roles.respond*pairWave*actorAction,roles.respond*social*actorAction,
  ...[social,cast,rush].flatMap(a=>[a*roles.prop,a*roles.neutral]),
  ...[social,projecting,worried,hand*wave,social*pairWave,social*(1-pairWave),panic,power*release]
    .map(value=>value*actorAction),...flightFeatures(text,ok),
  ...[releaseMagic,broadcast,dizzy].flatMap(a=>[Number(a),Number(a&&ok),Number(a&&actorAction),Number(a&&unsupported)]),
  Number(unsupported),Number(ok&&!unsupported),Number(dizzy&&!unsupported),
  Number(broadcast&&pairWave&&ok),Number(releaseMagic&&!unsupported)]
}

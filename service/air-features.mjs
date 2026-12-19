// Physical cues shared by the caption export and the browser. These
// overlapping features never select a motion by themselves. A wheel,
// for example, can spin, turn over or simply stay on the ground.
const features={
 kick:/キック|前蹴|飛び蹴|跳び蹴|とびげり|飛びげり|足技|ハイキック|フロントキック|一蹴|空手|カンフー|蹴り(?:出|上げ|込)|足を振り|脚を振り/,
 shoe:/靴|くつ|スニーカー|シューズ|サンダル|草履|足の裏|ソール|かかと|踵|つま先|足先|カカト/,
 reach:/正面|カメラ|突[くきい]|前方|前[にへ]|遠く|水平|平行|壁|スイッチ|ボタン|扉|ドア|高く上げ|蹴破/,
 extend:/伸|のば|ピーン|突き出|突き上|振り出|振り抜|振り上|踏み出|まっすぐ|真っ直ぐ/,
 oneLeg:/(?:片|左|右|一方の)(?:足|脚|ひざ|膝)|片方の|片側|片っぽ|足だけ|脚だけ/,
 performance:/ヒーロー|変身|舞台|戦隊|漫画|映画|決め技|キメ技|アクション|ゲーム|踊|バレエ/,
 air:/宙|空[をへでに中の]|上空|雲|空飛|空間|空気を(?:蹴|踏)|雲の上/,
 takeoff:/着地|着氷|離陸|打ち上げ|(?:地面|リンク|氷|台|床)を(?:蹴|離れ)|踏み切|浮き上|飛び上|舞い上|発射/,
 float:/浮[遊上力いくかき]|引力|低重力|重力|高度を保|宇宙(?:船|飛行士|ステーション)|月(?:面|の表面|の上)|(?:宇宙|軌道|衛星)遊泳|海[底中]|深海|潜水|(?:クラゲ|海月)|重さが消|無重|軽くな|ホバー|ホバリング|漂[いうっ]|滞空|浮揚|吊|(?:重さ|質量|体重).{0,3}(?:消え|ゼロ|なく)|磁(?:石|力).{0,7}反発|(?:床|地面).{0,8}反発する/,
 drift:/ふわ|フワ|ふんわり|ぷか|プカ|ふよ|漂|羽毛|水の中|水面|綿毛|水中|ひらひら|そよ風/,
 thrust:/ロケット|エンジン|噴射|ブース|点火|推進|推力|加速|ジェット|増速/,
 rise:/上昇|上が|せりあが|昇る|せり上|高く|上へ|上に|上空|上まで|高[さめい]|頭上|高み|高度|高所/,
 extra:/(?:もう一|もうひと|さらに[高上]|また上|もっと上|足し|二度目|再[点加ジ]|追加|二段|2段|二歩|二階|段目|さらなる|再び|続けて上|もうひと|追い[ジ跳])|足場|踏み台|踏み石|階段|二つの段/,
 jump:/跳[ぶびべん躍]|飛[ぶびん]|ジャンプ|ぴょ|ピョ|ホップ/,
 surprise:/急に|驚|ビックリ|びっくり|サプライズ|パニック|あわて|慌て|もが[いく]|マンガ|漫画|感電|電撃|熱[いっ]|突然/,
 burst:/弾け|はじけ|広が|炸裂|散[らりるっ]|突き破|爆[発竹]|破[裂壊]|弾[けく]|飛び出|飛び散|吹き飛|花[火び]|ぱあ|ぱっ|パッ/,
 spread:/開[脚きいく]|開く|大の字|全開|四方|放射|斜め上|星|[xX]字|五[体芒]|手足|両手両足|広[げが]|万歳|パー/,
 bounce:/跳ね返|跳ね続|跳ね[るて]|弾[性力みめむん]|はず[みむん]|反[発動]|ばね|バネ|スプリング|バウンド|バウンス/,
 elastic:/[ポぼぽボぴビび][ょョよヨー][んンょよヨーポぽボぼ]|ぷる|卓球|ピンポン|スーパーボール|ゴム|ふかふか|トランポリン|スライム|クッション|もちもち|ゼリー|弾力/,
 ball:/ゴムまり|手まり|毬|(?<!段)[ボぼ]ール|ピンポン|[玉球]|ドリブル|バスケ|ゴム|テニス/,
 repeat:/小さく|だんだん|段々|次第|徐々|減衰|勢いがなく|弱く|繰り返|勢いを失|跳ね続|はずみ続|弾み続|リズム|何度か|何回か|何度も|たびに|連続/,
 fold:/かかえ|抱え|引[いきっ](?!越)|引っ込|折[りっ]|畳[むんみ]|たた[むみん]|縮[みむめんこ]|丸[いくめま]|まん丸|コンパクト|タック|球にな|小さく|お団子|団子|だんご|ちぢめ|(?:膝|ひざ|脚|両足).{0,7}(?:しま[っうい]|短く|縮め|収納)|折りたた/,
 avoid:/避け|よけ|越[えす]|跨|また[がぐ]|回避|やり[過す]ご|すり抜け|かわす|段差|こえる|ハードル|障害[物を]/,
 knees:/膝|ひざ|かかと|つま先|足[首先裏]|靴|もも|腿|お腹|おなか|太腿|胸まで|胸に|お?へそ|ヘソ|おでこ/,
 feet:/足|脚|蹴|踏|靴|あし/,
 turn:/[一二三0-9]周|回転|回[りっるれ]|まわ[りっるれ]|ひね|旋回|ねじ|ターン|スピン|くる[りんくっ]|ぐる(?!み)|ぎゅる|ギュル|クル[リックン]|ひと回|一巡|自転(?!車)|回る/,
 many:/高速|速度|速く|連続|何度も|何周|ずっと|続ける|二重|[2二]回|[2二]度|[2二]周|二つ|ダブル|720|くるくる|ぐるぐる/,
 once:/[1一]周|[1一]回|ひと[つま]|ひと[跳飛]|360|一度|一瞬|シングル/,
 axis:/縦軸|正面|コマ|独楽|プロペラ|ドリル|風車|ピルエット|軸[はをが]縦|ドライバー|タービン|うずまき|渦巻|螺旋|らせん|スケート|フィギュア選手|渦|旋風|竜巻|つむじ|竹とんぼ|旋回|スピン|ターン|くるり/,
 back:/後[転方ろ頭背]|背中[側か]|背後|上を向|仰[いぐ]|バック|バク|うしろ|背面|反り|反ら|見上げ/,
 front:/前[転方へに向側回ま宙]|フロント|お辞儀|頭から|前に頭/,
 roll:/宙返|とんぼ返|サマーソルト|フリップ|ばくちゅう|(?<!振り|寝)返り|アクロバット|後転|前転|でんぐり|縦[方回一]|縦に.{0,5}(?:一周|回|転)/,
 invert:/逆[さ転]|ひっくり|裏返|入れ替|裏表|表裏|上下逆|天地|頭を下(?:に|へ|から)|頭と[足脚]|頭上を越/,
 floor:/床|地面|地上|足元|フロア|台の|マット|着地|下から/,
 limb:/(?:腕|首|手|肩|腰|指|足首)(?:だけ|を|で|は|が|の)|ストレッチ|手振り|両腕|上半身/,
 ground:/[寝横倒]|座[るっ]|お辞儀|会釈|あいさつ|挨拶|土下座|立っ|踊|ダンス|屈伸|拍手|歩く|散歩|ステップ|構え/,
 watch:/見[てるた]|眺め|目で|観[てるた]|視線|見上げ|応援|相手|友達|話|曲|意味|動画|教えて|調べ|写真|見守|見つめ|見詰|見上げ|指差|見送|見学/,
 image:/みたい|気分|のよう|感じ|変身|気持ち|つもり|なって|にな[るっ]|ように|真似|ごっこ|なりき|(?:役|担当)を|自分(?:は|が)|(?:中身|自分)が|想像|イメージ|ような|同じように/,
 story:/変化|最初|最後|してから|途中|けど|たら|と思|すると|瞬間|のに/
}
export function motionCues(text){
 return Object.fromEntries(Object.entries(features).map(([k,re])=>[k,re.test(text)]))
}
// The same noun can be an instruction, an object of attention, or a
// comparison with the actor. Keep these signals distinct for the ranker
// and the detector. Fit the weights on the same scene split as before.
function contextCues(s,c,launch,spin){
 const stay=/保[つちっ]|とどま|留ま|止ま|静止|続け|そのまま|まま|滞空|降りてこ|降りな|降りず|降下しない|止め|気流|高さ一定|床から離れ|空を漂|上にい[るて]|中にい[るて]/.test(s)
 const weightless=/浮[遊上力かきいく]|重力|引力|反重|宇宙|軌道|天体|星の上|宇宙服|小惑星|月面|無重|質量|体重|浮き輪|浮き袋|気球|風船|シャボン|イオン|瞑想|魔法陣|超能力/.test(s)
 const suspend=/吊|つられ|ワイヤ|糸|水中|水の中|深海|海[底中]|凧|たこあげ|羽[毛根]|羽ばた|持ち上げら|吸い上げ|飛ばされ|反発|舞い|引っぱ[らり]|引っ張[らり]|気流|風を受け|揚力|上昇運動|さらわれ/.test(s)
 const bail=/柵|ロープ|バーを|縄|なわ|水たまり|足[元下]|すね|跳び箱|ブロック|地雷|レーザ|ビーム|板|穴|飛び越|跳び越|隙間|くぐ|足の下|ギリギリ|くっつけ|[か隠]く?す|体育座り|正座|猫|ネコ|収納|身を縮|しゃが/.test(s)
 const near=/胸|顎|あご|アゴ|額|おでこ|へそ|お腹|おなか|腰|顔/.test(s)
 const joint=/膝|ひざ|脚|足先|両足|もも|腿|足の裏|足を/.test(s)
 const compress=c.fold||/縮|ちぢ|短[いく]|丸[まくい]|寄せ|ぎゅ|ギュ|抱[きえ]|折れ|折った|収納|隠[すれ]|ひっこ|曲げ|たぐ|狭い/.test(s)
 const decay=/たびに|度に|二度|毎に|収ま|おさま|小刻み|だんだん|減速|弱[まりく]|縮[んみむ]|減[らりる少衰]|小さ[くな]|少しずつ|段々|次第|最後は|跳ね幅|勢いが|勢いを/.test(s)
 const rebound=/はね[てたる返続]|跳ね|跳び返|はず[むんみ]|弾ん|弾[むみ力]|弾性|反動|トランポリン|ヨーヨー|バネ|ばね|サス[ペが]|スプリング|ばいん|ボイン|ビヨ|びよ|ぽん[ぽっ]|ぴょこ|ピョコ|跳躍台|バウンド|水切り/.test(s)
 const body=/体ごと|身体|体を|体が|体の|全身|自分|足[先がをで首]|頭[をが]|靴|中身|両[足脚]|人間|私[はが]|ぼく|なりき|一緒に/.test(s)
 const exclusion=/意味|効果音|音楽|曲を|動画|歌詞|調べ|見[たてる]|眺め|目で|目が|観客|相手が|人[をに]|友[達人]|写真|挨拶|応援|観[戦客]|教えて|見送|指さ|指差|背景|知りたい|何です/.test(s)
 const contact=/地面|地上|床|フロア|マット|ステージ|台|ステップ|片足|片脚|背伸び|片手|手の[ひ平]|右手|左手|転が|座る|ついたまま|離さず|動かさず|つけたまま/.test(s)
 const affect=/顔|頭の中|気持ち|かなしい|うれし|感情|空元気|気が|気持[ちが]|心[がをは]|想像|考え|気分|胸[がは]/.test(s)
 const negative=/[べばられわかがしみま]な[いく]|[いさかがれわろせ]ず|[はがを]なし|だけ|不要|しません|禁止/.test(s)
 const prop=/物を|ボールを|風船を|物体が|球を|玉を|まりを|投げ|投球|受け取|キャッチ|トス|運ぶ|打ち返|持った|手の[平ひ]|頭上[のをに]|指[では]|眺め|目で追|見送|見上げ|おもちゃ/.test(s)
 const motion=c.air||c.takeoff||c.jump||c.float||c.roll||c.invert||c.bounce||c.turn
 return [
  stay,weightless,suspend,bail,near,joint,compress,decay,rebound,body,exclusion,contact,affect,negative,prop,
  stay&&(c.float||c.air||suspend||c.rise),weightless&&!affect,weightless&&!c.ground&&!spin,
  suspend&&(c.image||stay||c.drift||c.air),c.drift&&!c.ground&&!affect,
  c.float&&c.image&&!c.watch,bail&&(launch||joint||c.avoid),near&&joint,
  launch&&compress,joint&&compress,(c.knees||compress)&&c.avoid,
  (rebound||c.bounce||c.ball)&&decay,c.elastic&&!prop,rebound&&!affect,rebound&&(c.floor||c.repeat),
  c.ball&&(c.image||decay)&&!prop, c.repeat&&(c.elastic||c.ball||rebound),
  c.image&&!c.watch, c.image&&motion, exclusion&&!c.image, prop&&!c.image,
  contact&&c.limb,contact&&!launch&&!c.float,contact&&!body&&c.limb,
  negative&&(c.ground||c.limb||contact), affect&&!launch, c.ground&&!c.image,
  motion&&!c.ground&&!exclusion&&!negative,body&&(launch||c.float||c.roll),c.watch&&c.air
 ]
}

export function motionFeatures(text){
 const c=motionCues(text)
 // Conjunctions distinguish the same body part during flight and while
 // standing. They are weighted in the fit like any other input.
 const launch=c.jump||c.air||c.takeoff,spin=c.axis||c.turn
 const feet=c.oneLeg||c.shoe||c.feet
 const flags=[...Object.values(c),...contextCues(text,c,launch,spin),
  launch,launch&&c.fold,launch&&c.knees,launch&&c.spread,launch&&spin,
  c.axis&&c.many,c.turn&&c.many,spin&&c.front,spin&&c.back,
  c.roll&&c.back,c.invert&&c.back,c.bounce&&c.repeat,c.ball&&c.elastic,
  c.knees&&c.fold,c.image&&c.float,c.burst&&c.spread,
  launch&&feet&&(c.extend||c.reach),launch&&c.kick,
  c.extra&&(launch||c.thrust||c.rise),c.float&&c.drift,
  c.watch&&!c.image,c.ground&&!launch,feet&&!launch&&!c.float,
  !launch&&!c.float&&!c.roll&&!spin&&!c.bounce&&!c.invert
 ].map(Number)
 const length=Math.sqrt(flags.reduce((a,b)=>a+b))||1
 return flags.map(v=>v/length)
}

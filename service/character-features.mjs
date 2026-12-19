// Separate the protagonist from the cause of a reaction. The same noun
// (a head, a door, a fall) can be the prop, witness or outcome.
const victim=/友人|友達|友だち|ペット|猫|犬|ねこ|わんこ|同僚|先輩|後輩|親友|仲間|相方|相棒|子供|子ども|子猫|相手|誰か|周り|目の前の|味方|彼女?|君|あなた|あの子|小さな|困った人|ライバル|妹|弟|チームメイト|ぬいぐるみ|仔犬|家族/
const distress=/辛[いくそ]|つら[いくそ]|疲れ|悲し|泣[くきい]|震え|怯え|おびえ|痛[いがそか]|けが|怪我|具合|落ち[込こ]|へこ|ヘコ|ダウン|転[ん倒]|[こコ][けケ]|失敗|負け|迷子|困[るっり]|元気[がので]*(?:な|出)|しょんぼり|倒れ|ひとり|寂し|さみし|しんど|動けな|涙|ぶつけ/
const aid=/慰め|なぐさめ|励ま|はげま|元気[づ付]|気遣|気づか[いうっ]|気[をに]使|いたわ|労わ|ねぎら|心配|気にかけ|安心させ|寄り[添そ]|[な宥]だめ|あやす|救い|救助|助け[てよるた起]|助けを?に|救う|救[い出え]|回復|フォロー|応急/
const helpingHand=/(?:手|掌).{0,6}(?:差し[出の伸延だ]|さし[のだ]|貸|かす|[の伸]ば|添[えう]|[つ掴]か|つか|受け止)|この手を|つかま[っれ]|掴ま[っれ]|腕を伸ば|支え[てる]|受け止め/
const solace=/大丈[夫ぶ]|だいじょ[うー]?ぶ|元気[をに]?出し|げんきだして|どうした(?:の|[んい?])|どうかした|(?:相談|よければ|話|愚痴|事情).{0,6}(?:聞|き)[くいこ]|話し相手|気にしない|泣かない|無理[をは]?し|がんばりすぎ|頑張りすぎ|休んで|怖くない|どんまい|ドンマイ|いいんだよ|話を?聞|そばにい|一人じゃな|落ち着(?:いてね|かせる)|力になる|なんとかなる|よしよし|こわくない|(?<!あ)おいで|平気[か?]/
const receiver=/助け[らても].{0,3}(?:らっ|くれ|欲|ほし|求め|てと)|[めまさし]て(?:くれ|もら)|られて|[とっ]聞かれ|救われ|応援[団歌]|言われ|言ってくれ|自分[をに]/
const observer=/(?:た|る|む|の|す|い)(?:人|子|コ|相手|友|犬|味方|仲間|後輩|親友|君|あなた|相棒|彼女?)(?:の|へ|を|が|に)|のを見|見守|目撃|他人|誰かが|向こうから/
const pain=/尻[も餅モ]|おしり.{0,4}(?:[床地着]|[つツ]|[どド]ん?)|しりから|しりもち|しり餅|シリモチ|尻から|尻着地/
const seat=/尻|しり(?!とり)|おしり|ヒップ|尾てい|尾骶|ケツ|腰(?:を?抜|が抜|から)/
const behind=/後[ろ方]|うしろ|背中側|背後|のけぞ|仰け反|後ろ手|両足を?前/
const slip=/滑[るりっ]|すべ[るりっ]|ずっ?こけ|ズッ?コケ|転[ぶびん倒]|ころ[んぶ]|[すス][っッ]?[てテ][んン]|[ズずツつ][るル][っとッンん]|足.{0,3}(?:[取と]られ|すくわ|滑|抜け|もつれ|縺れ)|バランス[をが]?崩|バナナ|氷の上|スケート/
const landing=/落[ちと下っ]|打[つっ]|[着つ]地|[あ当ぶ]た|つく|つ[いき]|[着つ]いた|座|すわ|へたり|[どドずズ][しシっッ]|ごっつん|くっつ|ぺ[たちし]|ペタ|ど[すて]|ド[スッテ]|[すス][とト][んン]|[こコ][てテ]|床|地[面べ]|地球|大地|沈[むみん]|重力/
const chair=/椅子|いす(?:を|が|は|に|の|だ|$)|イス|ソファ|腰[掛か]け|座ろう|腰(?:が?抜|掛け|から)|座り|座る|座面|スツール|腰かけ|腰掛|座布団|ベンチ|クッション/
const error=/間違|なくな|はず|空振り|読み違|思ったら|消え|姿を消|すっぽ抜|抜かれ|潰れ|つぶれ|外され|どけられ|引[っく]|ひっぱ|倒れた|[引ひ]っ[こ込]|見当たら|見失|ない|なかった|逃[げ亡]|ずれ|抜け|すかし|[引ひ][いか]|反動|つもり|[失消]わ|失敗|逸れ|外し|そびれ|しまっ|落とし|びっくり|驚|負け/
const overruled=/[らわさ]れ[たて]|[をが]回避|せず|な[いく][でて]|そう[にでだ]|寸前|[ふ踏]ん[張ば]|踏みとど|なんとか|ぎりぎり|こらえ|耐え|転[ばび]な|する代わり|代わりに|しな[いく]|(?:な|ぬ)よう|禁止|避け[らたて]|[けか]け[たて]/
const door=/扉|ドア|戸(?!惑)|ガラス|窓|壁|玄関|門(?:を|に|へ|の|番)|ふすま|襖|チャイム|呼び鈴|インタ[ーホ]|部屋|入室|訪問|校長室|職員室|会議室|社長室|面接|板|室内|お届け|宅配|モニター|エアロック|受付|門[扉前]|金庫|洞窟|容器|段ボール|空洞|ノブ|間仕切り|ガラス/
const tap=/ノック|のっく|knock/
const sound=/[こコとト][んン][こコとト]|(?<![ァ-ヶー])(?:こっ?つん|コッ?ツン|コツコツ|こつこつ)|[どドごゴ][んン][どドごゴ][んン]|(?:(?<![ゃゅょ])こん|(?<![ァ-ヶー])コン)(?:と|を|っ|$)|(?<![ァ-ヶー])[ごゴ][んン](?![ァ-ヶー])/
const beat=/叩[いくきけ]|たた[いくきけ]|鳴ら|[小こ]突|[こ拳]ぶし|拳|指の節|ノッカー|拳骨|手の甲|呼びかけ|手で知らせ|失礼し|失礼い|返事|伺う|合図|調べ|暗号|符号|リズム|刻[みむ]|ノッカー/
const bodyHit=/手を[た叩]|拍手|頭で|額|頭突|頭[をがに]|たんこぶ|おでこ|ぶつけ|頭頂|肩|胸を|膝を|バット|ノック(?:バッ|アウト|ダウン)|音[がに]|聞こえ|され[たて]|壁を押|壁に[両手]/
const shake=/(?<![手足])首(?!筋|飾)|かぶり|頭を振|顔を左右|顔を横/
const side=/横|左右|振[るっり]|ふ[るりっ]|イヤ|いや|ふるふる|往復/
const reject=/お断り|おことわり|断[るっり]|拒[む絶否]|辞退|遠慮|[や嫌]だ|いやいや|イヤイヤ|いいえ|(?:ごめんだ|こりごり|御免|真っ平|要らない)|ううん|イエイエ|いえいえ|あかん|無理[無む]|[むム][りリ][むム][りリ]|ないない|(?<![ァ-ヶー])ノー(?![ァ-ヶー])|ノンノン|\bno\b|いやです|嫌です|いやだ|いやよ|いやが|イヤで|嫌が|ダメダメ|だめだ|よして|結構です|反対(?!側|の|向き|から|方向|に)|却下|否定|謙遜|間に合ってます|パスする|いらない/
const halt=/制[止す]|待て|待[っち]|やめ[てろ]|止め[るて]|ストップ|入[っる]ちゃ|しないで|[来こ]ないで|行っちゃ|近[づ寄]|通行止|[いイ]ヤ|いけません|[だダ][めメ](?!ー)|入[場室]禁止|進入禁止|無理[でだと]|それは無理/
const deny=/違[ういっ]|ちが[ういっ]|誤解|そうじゃ|じゃない|勘違い|まちがって|弁解|うそ|とんでもない/
const palms=/両手|てのひら|手の[ひ平]|手を出|手を[かざ振]|[掌手]で|手を前/
const agree=/縦|うな[ずづ]|頷|傾[けげ]|かしげ|[こ凝]り|探[しす]|伸ば|確認|同意|首を[ま回]|笑[っう]|じゃな[いく]|そう[だで]ね|[揺ゆ]ら/
const head=/頭(?!上|突|頂|の?上|より[上高])|あたま|髪|こめかみ|脳[内みが]|頭の中|メンタル|精神|記憶|アタマ/
const clutch=/抱[えき]|かかえ|[掻か]きむし|わしづか|つか[みむ]|[押お]さえ|ぐしゃ|[両双]手|手を[当や置]/
const despair=/絶望|最悪|後悔|悔[やい]|や[っら]ち?ま|やらか|やってしま|[あア]あもう|[何な]んてこっ|悶[絶え]|(?:^|[、!?])しまった|大[ミポ混]|大失態|痛恨|失態|[詰つ]んだ|[お終]しまい|終わった|[青あ]ざめ|嘆[いく]|なげく|ガーン|もう[だダ][めメ]|お先真っ暗|取り返し|この世の終|人生終了|万策|八方|パンク|四苦八苦|熱暴走|沸騰|煮え[そる]/
const anxious=/悩|どうしよう|どうすれ|どうしたら|困り[果は]|途方|焦[るっ]|めちゃくちゃ|思考|混乱|思い[付つ]か|出ない|苦し|ぐるぐる|ショック|悔し|難問|頭が痛/
const loss=/消[えし滅]|なく[なし]|[失な]くし|失った|紛失|[忘わす][れた]|間違|誤[爆送]|台無|全消去|しちゃ[っい]|押し間違|ミス|違う|[ま間]違|うっかり|ミュート|白紙|[失な]くし|送[っり]ちゃ|やり直し|台無し|終[了わ]|失敗|フリーズ|パーに|飛ん[でだ]|[な無]かった|全滅|遅刻|すっぽ|壊|こわ[れし]|落とし|過ぎ[たて]|切れ|切り忘|切って|燃え尽き|思い出|明日|ないと気|[勘見]違|[お押]し[たて]|黒歴史/
const stake=/セーブ|送信|メッセージ|チャット|発言|送[るっ]|誤爆|保存|上書|データ|録音|メール|作業|ファイル|原稿|締[め切]|試験|受験|宿題|受け[つ付]|約束|明細|財布|パスポート|ミュート|録画|マイク|提出|期限|配信|全員に|力作|携帯|レポート|記録|ゲーム|課金|ガチャ|自爆|取り返|いまさら|貴重|大事|立場|恥ずかし|大[切遅]|手作り|せっかく|一生懸命|頑張って|大切に|苦労して/
const interrupted=/[のを]代わりに|(?:ずに|ないで|ないよう|なしで|禁止|ではなく|じゃなく)|意味|説明|英語|名前|何のこと|やり方/
const cues=[victim,distress,aid,helpingHand,solace,receiver,observer,pain,seat,behind,slip,landing,chair,error,overruled,
 door,tap,sound,beat,bodyHit,shake,side,reject,halt,deny,palms,agree,head,clutch,despair,anxious,loss,stake,interrupted]

const otherCue=[
 /歩[いきく]|歩行|待機|中腰|体操|待つ|しゃが|構え|ストレッチ|背筋|腰を落と|屈伸|呼吸|バランスと|乗[るっ]|リズムに/,
 /頭(?:の?上|より|上[へにま])|背伸び|高く|上まで|掲げ|持ち上げ|伸びを|両手を上/,
 /(?:腕|手|足|膝|脚|頭|顔|こし|腰|右|左)(?:だけ|の[方ほ]う?|を?前に)|反対[のに]|やり直し|取り消|禁止|キャンセル|無し|やめて$|調べて|教え/,
 /相[槌づず]|[う頷]な?[ずづ]|首.{0,5}(?:[傾か]し?げ|[こコ]てん|回)|手を振[っる]|拍子|敬礼|拍手|お辞儀/,
 /復活|本当は|と思ったら|助か|結果|予定|実は|直った|逆転|元気に|手[のに]あった|見つか|解決|のに.{1,6}(?:した|喜|成功|いた|あった|だった)|万歳|ガッツポーズ|ポーズで終わ/,
 /[どド]んどん|(?:とん|トン|こん|コン|こつ|コツ){2}/,
 /もらえ|してくれ|手伝って|[にが]励ま[さし]|仲間[がは]|救われ|助けて[!！]/
]
export function characterFeatures(s){
 const bits=cues.map(r=>+r.test(s))
 const [who,sad,help,hand,warm,me,witness,butt,hip,back,fall,ground,sit,fault,near,
  prop,knock,noise,hit,body,neck,cross,no,stop,wrong,hands,yes,mind,hold,ruin,stuck,lost,work,cancel]=bits
 const other=+(who||witness)
 const care=+(warm||hand||help)
 const welcome=+(who||sad||witness)
 const collision=+(body&&/頭で|頭[をがに]|おでこ|額|頭突/.test(s))
 const slide=+(fall||back||hip)
 const negative=+(no||stop||wrong)
 const headache=mind*hold
 const advice=+(sad&&/声|[慰励]|[覗の]ぞ|[見み]守|[気け]に|手を|近[づ寄]|任せ|頼っ|呼びかけ/.test(s))
 const onFloor=+(ground||fall||fault)
 const draw=+(knock||noise||hit)
 const destination=+/床|[大地]面|地べた|[石畳氷]|ぺたん|ずしん|[ドど][すス][んン]|スッテン/.test(s)
 const misunderstanding=+/違[いっう]|誤|ミス|やらか|しまった|[しち]ちゃった|[前昨]の自分|[わウ]わ/.test(s)
 const sent=+/送[る信っ]|メッセージ|チャット|宛先|メール|投稿|録画|公開|チャンネル/.test(s)
 const incident=+/しくじ|失態|ありゃ|[あわう]っ|失[敗念]|いざ|はず|急に|どか|抜かれ|すっぽ抜け|消え|裏切|引[っか]|引っぱ|いたずら/.test(s)
 const shock=+/(?:床|地べた|おしり|尻|いす|ベンチ|腰掛|椅子|イス).{0,10}(?:[どド][すスんン]|ぺた|ペタ|すとん|ストン|衝突|激突|着地)/.test(s)
 const competition=otherCue.map(r=>+r.test(s))
 const support=sceneEvidence(s)
 return [...competition,...competition.flatMap(n=>support.slice(15,20).map(k=>n*k)),...bits,...support,incident*sit,sent*misunderstanding,shock,
  destination*hip,destination*back,hip*incident,sit*destination,fault*sit*(1-other),
  sent*lost,sent*ruin,sent*stuck,hand*sad*who,misunderstanding*work,who*sad,who*hand,sad*hand,other*warm,advice,welcome*care,welcome*advice,me*care,me*negative,
  other*help,sad*help,warm*(1-me),hand*welcome*(1-me),other*collision*care,other*fall*care,
  hip*ground,hip*fall,hip*fault,back*ground,back*fall,sit*fault,fall*ground,sit*fall,
  (1-other)*slide*onFloor,other*slide,near*slide,butt*(1-near)*(1-other),butt*cancel,
  prop*noise,prop*knock,prop*hit,hit*noise,knock*(1-body),noise*(1-body),body*draw,prop*collision,knock*cancel,noise*who,
  neck*cross,neck*yes,neck*negative,wrong*no,stop*hands,stop*neck,negative*hands,no*(1-cancel),stop*(1-yes),
  headache,headache*(1-body),headache*cancel,mind*stuck,mind*ruin,stuck*hold,work*lost,work*ruin,ruin*stuck,
  ruin*other,ruin*care,ruin*lost,other*headache,other*lost,
  ...[care,slide,draw,negative,headache,ruin].map(x=>x*cancel)]
}

// Factor a scene into evidence for an action, evidence for the actor,
// and what actually happened. These are training features, not labels.
// A request can supply evidence for several different roles.
const bystander=/(?:友人|友達|友だち|仲間|相棒|相方|彼女?|敵|相手|誰か|他人|あの子|人|知り合い|同僚|親友|猫|犬|隣)(?:が|は|の(?:転倒|失敗|表情))|(?:た|る|でいる)(?:のを見|人を見|のは(?:別|友|相手))|(?:られ|められ|まされ|てもらっ|てくれ)た|と言われ|と聞かれ|助けを?求|ほしくて|欲しくて|自分[にを]|[音声](?:に|が|で).{0,7}(?:気[付づ]|驚|聞こえ|振り向)/
const skip=/しない|せず|[のる]代わり|しな[いく]|やめ[てた]|[な無]しで|ないで|断られ|拒[ま否]され|[をが]禁止|ていない|決して|[すつ]かず|つかない|たくない|[とる]ころだった|しそう|ずに|免れ|こらえ|踏み[止と]|耐え[たるてき]|尻[餅も]ち?.{0,8}(?:避け|寸前|そう|かけ)|[をは]説明|意味|動物|英語|[のを]調べ/
const floorEnd=/土下座|膝[かを]|膝を?つ|[ひ膝]ざ?まず|[倒寝]れ[込ころ]|寝[そ転]|横たわ|仰向け|壁に[手両]|しゃが|地団駄|ひれ伏|のまま|[起立]ち直|持ち[直こ]/
const different=/応援|拍手|お辞儀|会釈|一礼|おじぎ|挨拶|手を[振ふ]|お手振|ガッツ|パンチ|キック|蹴|踊|ダンス|[跳飛]び[上跳]|バリア|唱え|[い言]われ|驚[いくき]|びっくり|喜[んぶ]|照れ|ありがとう|感謝|頷|うなず|笑[ういっ]|見て|お礼|黙[っる]|落ち込|守る|かば[っいう]|[振ふ]り返/
const struck=/頭を?[打うぶた]|頭[をがに].{0,4}(?:ゴ|ゲ|ガ|当た|当て|ぶつ|突|コツ|[打叩])|頭で|頭[上突]|後頭部|強打|おでこ|額|たんこぶ|身を低|避け|かば[いうっ]|守[っる]|隠[しす]|頭が痛いので/
const motionPast=/[たる]ら|対[すし]|[をに]見|[のた]後|してから|次に|たので|からの|[いし]て、?|ので|[けだ]ど|のに|しかし/
const handsOut=s=>/(?:[手掌]|危ない|相手).{0,10}(?:止め|制止|ストップ)|来ないで|待って|許さない/.test(s)
export function sceneEvidence(s){
 const seeing=bystander.test(s),avoid=skip.test(s),floor=floorEnd.test(s)
 const other=different.test(s),protect=struck.test(s)
 const p1=seat.test(s)&&landing.test(s)&&!/お尻[をが]?.{0,4}(?:振|フリ|ふり|揺|突き出)/.test(s)
 const p2=/(?:すってん|スッテン|尻[も餅]|しり[も餅]|シリモチ|[ズず][ッっ]?[コこ][ケけ].{0,4}(?:後|地|座)|[バば][ナな][ナな]|[へヘ][たタ]り[こ込]|腰が?抜|後[ろ方].{0,6}(?:転|ころ|どて|ドテ)|(?:力|足).{0,8}(?:ぺた|ストン|ペタ))/.test(s)
 const p3=chair.test(s)&&(error.test(s)||/[ドど][スす][ンん]|[すス][とト][んン]|すっぽ抜|罠/.test(s))||slip.test(s)&&(behind.test(s)||/地べた|[座尻]|[ぺペ][たタ]|[すス][てテ]|[どド][てテ]/.test(s))
 const k1=tap.test(s)&&!/ノック(?:バッ|アウト|ダウン|バット)|野球|球場|千本|素振り/.test(s)
 const k2=door.test(s)&&(beat.test(s)||sound.test(s)||/訪ね|挨拶|伺い|お伺|入[るれり]|許可|開か|故障|いない|ごめんください|居る|いるか|ないこと/.test(s))
 const k3=sound.test(s)&&!/(?:雪|[咳狐]|せき|頑張|きつね|キツネ|肩|手拍子|[叩た]た?かれ|鳴った|聞こ|[頭額]|おでこ)/.test(s)
 const c1=aid.test(s)||solace.test(s)
 const c2=helpingHand.test(s)&&/貸|[さ差]し[だ出伸の]|[伸の]ば.{0,6}あげ|つかま|救|伸ば.{0,3}(?:あげ|相手|仲間)|助/.test(s)
 const c3=(victim.test(s)||distress.test(s))&&/手を[の伸]|目線|[の覗]ぞ|気遣|気づか[いうっ]|救|ねぎら|声を[か掛]|招|(?<!あ)おいで|受け[止と]|[つ掴]か[まめ]|分け|[寄よ]り[添そ]|[温暖]め|ぬくもり|あたため|あっため|なぐさ|和らげ|凍え|[落お]ち着かせ|相談|愚痴|かが[んむ]|[や優]さし|[や優]しく|安心|包[みむ]|そば|あや|話[をし]|[助支]|頼っ|親身|いたわ|なだめ|泣かない|応え|どうした|寄り[添そ]/.test(s)
 const r1=shake.test(s)&&side.test(s)&&!agree.test(s)
 const r2=reject.test(s)&&!/(?:ながら|だが|はず|なのに|けれ?ど|だけど|[らま]れ)/.test(s)
 const r3=/(?:い?やめて|こないで|待て|ダメ[だよデ]|だめだ|近づかない|近寄らない|[く来]るな|違うよ|ちがうよ|無理[だで]|無理[む無]|違う違う|だめ[でよ]|できないと|誤解|弁解|いりません|無理なお願|両手で[止制]|[い行]っちゃ|僕じゃ|私じゃ|[間勘]違い[だで]|(?:じゃ|く)ないよ(?!う)|間違って|そうじゃ|ちがうちがう|謙遜|反対だ|ストップ|制[止す]|もう結構|嫌[だで]|遠慮します)/.test(s)
 const w1=head.test(s)&&clutch.test(s)&&!protect
 const w2=despair.test(s)||anxious.test(s)&&!/ぐるぐる|悔し|頭が痛いので/.test(s)
 const w3=stake.test(s)&&loss.test(s)||head.test(s)&&/フリーズ|容量|限界|回らない|爆発|[一い][杯っ]|動かない|オーバー|痛[いく]/.test(s)||/誤爆|誤送信|大遅刻|黒歴史|大事な.{0,6}忘れ|寝坊して|全員に.{0,5}公開|オウンゴール|[今い]ま気[づ付]いた|[つ詰]んだ|思考停止|昨日の(?:私|僕|俺|自分)|タイムマシン|昔の(?:私|僕|俺|自分)|時間を巻き戻|あの日に戻|頭.{0,4}真っ白|困り[果は]|寝過ご/.test(s)
 const groups=[[p1,p2,p3],[k1,k2,k3],[c1,c2,c3],[r1,r2,r3],[w1,w2,w3]]
 const supported=groups.map(g=>+g.some(Boolean))
 const any=+supported.some(Boolean)
 const actor=[!seeing&&!avoid&&!floor,!seeing&&!avoid&&!protect,(!receiver.test(s)||/(?:やられ|された).{0,8}(?:助け|手を|[慰励])/.test(s))&&!avoid,
              !(seeing&&!handsOut(s))&&!agree.test(s),!seeing&&!avoid&&!protect&&!floor].map(Number)
 const inRole=supported.map((x,i)=>x*actor[i])
 const played=+inRole.some(Boolean)
 return [...groups.flat().map(Number),...supported,...actor,...inRole,any,played,
  ...[seeing,avoid,floor,other,protect,motionPast.test(s)].flatMap(v=>[+v,any*v,played*v,...supported.map(x=>x*v)])]
}

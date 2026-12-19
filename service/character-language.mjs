import model from './character-model.json' with {type:'json'}
import {cueRanker} from './packed-scorer.mjs'
import {characterFeatures,sceneEvidence} from './character-features.mjs'
import {characterSettings} from './character-controls.mjs'

export const rankCharacter=cueRanker(model,characterFeatures)

const elsewhere=/(?:知人|友達|友だち|友人|親友|仲間|相方|相棒|同僚|先輩|後輩|彼女?|子ども|敵|味方|誰か|目の前の人|相手|隣の人)(?:が|は)|(?:相手|友達|味方|彼女?|仲間|敵|相棒|先輩|他の人)の(?:頭|転倒|反応)|のを[見み聞]|た人(?:を|に|が)|たのは(?:他|別|相手|友|知り合い)|ていた人|のを目撃/
const recipient=/手を?貸して(?:ほし|欲し|もら|くれ)|(?:され|られ)(?:た|て)|(?:助け|慰め|励まし|気[遣づ使]っ|手伝っ|救っ)て(?:もら|欲し|ほし|くれ)|(?:助け|救助)を?求め|大丈夫.{0,4}(?:聞かれ|答え|自分|頷|うなず)|(?:自分|私|僕)(?:に|を)(?:向かって|言い聞かせ)/
const deny=/(?:で|じゃ)(?:は)?なく|せず|さず|しない(?:で|よう)|は[な無]し|[をは]やめ(?!ろと)|やめて(?:から|代わりに)|(?:し|つか|なら|しな|ら)ず(?:に|、|$)|[しつ]ないで|じゃなく|代わりに|の意味|(?:とは|って何)[?。]*$/
const secondPerson=/(?:私|僕|俺|自分|ぼく|わたし)[はが]/
const savedFall=/(?:しりもち|尻餅|尻もち|シリモチ|すってん|転[倒び]|落下).{0,10}(?:回避|しな[いく]|避け|免れ|寸前|つかず|つきそう)|[こ堪]らえ|持ち[直な]|[踏ふ]み(?:止|とど)|転ばず|ぎりぎりセーフ|ギリギリセーフ/
const veto={
 plop:/弧を描|一周して戻|地面を離れ|歩行|歩[いくき]|中腰|バランスを?と|(?:腰|重心)を?落とし(?!て.{0,8}(?:尻|しり|倒|座り))|尻[餅も]ち?.{0,10}(?:かけ|つきそう|避け|寸前|そうにな|しな[いく]|つかな|やめ|せず)|(?:[踏ふ]み(?:止|とど)|転ばない|ぎりぎりセーフ|[こ堪]らえ|[耐た]え[きたるて]|尻[をが](?:[ふ振揺]|突き出)|おしり[をが]?[ふ振]|あぐら|正座|腰[掛か]けて|椅子に座[っる]|転びそう|膝から|ひざから|ひざまず|仰向け|寝転)/,
 knock:/太鼓|ドラム|シンバル|木琴|タンバリン|打楽器|打球|ノック.{0,8}(?:投げ|ボール|打ち返|飛んで|打つ練習)|諦め|あきらめ|断念|やめた|時計|[足脚]音|[踏ふ][むみん]|足踏み|机|テーブル|デスク|練習|修[業行]|鍛錬|努力|続け|積み重ね|首を.{0,6}(?:傾|かし)|頭[でを突]|[おオ][でデ][こコ]|額[でを]|[手肩胸膝]を(?!戸|扉|ドア).{0,4}(?:叩[いく]|たた[いく])|(?:ノック|叩|こんこん).{0,6}(?:音[がにを]|聞こえ|[かさ]れ|され)|ノック(?:バッ|アウト|ダウン)|野球|雪が|狐|キツネ|せき[こ込]|咳|拍手/,
 comfort:/頷|うな[づず]|合[い]?の?手|(?:手を)?[さ差]し(?:伸べ|出し|のべ|だし)て(?:くれ|もら|ほし)|握手|手を(?:[床地]|地面)に|回復(?:薬|アイテム|[しす]る|した)|(?:重心|顔|頭|視線|[手腕])だけ.{1,8}(?:[左右後上下前]|向け)|相[づ槌ず]|(?:励まさ|慰めら|なぐさめら|はげまさ)れ|応援[団歌]|ガッツポーズ|手を[ふ振]|(?:私|僕|自分)[をが](?:助け|[励慰])|自分[にを].{0,9}(?:言い聞か|[慰励])/,
 refuse:/(?:嫌々|いやいや|イヤイヤ)(?:し|やり)?ながら|渋々|手首|足首|首を?縦|[う頷]な?[ずづ]|首を(?:かしげ|回|傾)|イヤイヤ(?:ながら|だけど)|(?:拒否|お断り|拒絶|否定)され|断られ|違う(?:人|友|相手|場所|方向)|ダメージ|止まる|振り向[いく]/,
 worry:/画[面角]から|映り?こ|映る前|頭(?:の?上|より高)|背伸び|[高持]く?ち?上げ|呼吸|伸び[をる]|頭を?[打うぶ]|頭[上突]|[守庇]る|かば[うっ]|頭を[掻な撫]|おでこ|こぶを|たんこぶ|頭[をが].{0,6}(?:ぶつけ|当た|打っ|強打|[ゴガ]ツ)|額[をに]|頭[をが](?:痛|クラクラ|くらくら)|頭を下[げさ]|[お一]礼|ひれ伏|地団駄|寝転|押さえ[ずな]/
}
function classify(s,context=s){
 if(!s||deny.test(s)||deny.test(context)||s.length>80)return
 const ranked=rankCharacter(s)
 const first=ranked.find(r=>r.key!=='ground')
 const ground=ranked.find(r=>r.key==='ground').score
 const {key,score}=first
 if(score<.19)return
 // Trust a small margin only with independent evidence for both the
 // action and its role. Keep the full vetoes even when the score is high.
 if(ground-model.margin*score>model.threshold){
  const index=['plop','knock','comfort','refuse','worry'].indexOf(key)
  if(ground>score-.05||score<.44||!sceneEvidence(s)[25+index]||!literal[key].test(s))return
 }
 if(!compatible(context,key)||veto[key].test(context)||key==='plop'&&savedFall.test(context))return
 if(elsewhere.test(context)&&secondPerson.test(context)&&key!=='comfort'){
  const actor=context.split(secondPerson).at(-1)
  if(!literal[key].test(actor))return
 }
 if(key==='comfort'){
  if(/手を?貸して(?:ほし|欲し|もら|くれ)/.test(context))return
  if(recipient.test(context)&&!/(?:友|仲間|相棒|人|味方|誰か).{0,8}(?:を助け|に手を|[慰励]|に声)|(?:転んだ|[打う]った|ぶつけた|助けてと).{0,16}(?:手を|[助救慰励]|声を|寄り添|[か駆]け[よ寄])/.test(context))return
 }else if(elsewhere.test(context)&&!secondPerson.test(context)&&!(key==='refuse'&&/制止|ストップ|止め[るて]/.test(context)))return
 return key
}


// When a different skill is explicit, require evidence for the additional
// action. A description of fear, friction, propulsion or a sound effect
// alone should not overwrite a named jump or collision.
const literal={
 plop:/腰から|[ぺペ][たタ][ー〜～っッ]*[んン].{0,4}座|尻[も餅着がをかでにと]|しりもち|しり餅|おしり|シリモチ|[ぺペ][たタ].{0,3}座|[座腰].{0,5}[抜落消]|[すス][っッ][てテ][んン]|椅子.{0,5}(?:消|引|抜|逃|[ドど][すス])|後[ろ方]に[転こ]/,
 knock:/(?:ノック|のっく|knock)|(?:戸|ドア|窓|壁|門|扉|板|ガラス|画面|箱|装甲|部屋).{0,16}(?:手で|叩|たた|拳|[こコ][つツ][んン]|トントン|とんとん|コンコン|こんこん|コツコツ|こつこつ|訪ね|合図)|入室|(?:コツ|こつ|コン|こん|トン|とん){2}/,
 comfort:/介抱|[慰励]|なぐさめ|はげま|元気[出づ付]|気遣|気づか[いうっ]|(?:助け|起こし)てあげ|助け起こ|助け[るたよ]|手.{0,4}(?:[さ差]し[延伸の出だ]|貸|かす)|[寄よ]り[そ添]|元気を?出し|大丈夫|だいじょ|救[助い]|[心気]配|安心させ|(?:人|仲間|友|相手|子|味方).{0,12}(?:助け|手を|いたわ|[な宥]だめ|声を[掛か]|寄りそ|[温暖]め)/,
 refuse:/(?<![手足])首を?横に?[ふ振]|かぶりを|勘弁|お断り|断[っりる]|拒[絶否む]|ごめんだ|御免[だこ]|遠慮|[や嫌]だ|やめて|ストップ|いやいや|イヤイヤ|いいえ|ノーノー|ダメダメ|否定|制止|ちがう|違う[よ違]|首.{0,6}(?:左右|往復)/,
 worry:/(?:考えすぎ|悩[みん]|考え[込こ]|頭を抱|やらか|苦悩|脳内|思考|混乱|後悔).{0,21}(?:頭|こめかみ|[押お]さ|うずくま)|(?:思考|脳|頭).{0,6}(?:[爆破]発|暴走|限界|沸騰|パンク)|頭を?両(?:手|側).{0,6}[押お]さえ|頭(?!上).{0,4}(?:抱え|かかえ)|髪.{0,6}むし|両手.{0,7}(?:こめかみ|頭(?!上))|絶望|大後悔|やらかし|詰んだ|データ.{0,5}(?:消|飛)|セーブ|頭を?.{0,3}悩|苦悩/
}
const reserved=/[跳飛]び[上跳蹴]|ジャンプ|キック|[前後]宙|宙返|[跳は]ね[返か]|パチパチ|よろめ|かすめ|[壁板]が|(?:ソファ|椅子|イス|壁|扉|箱|岩|ガラス|ドア|もの|板)を.{0,5}押|[引押]し[動出]|進めな|行けない|へたり|バク宙|後ろ宙|空[中へにでを]|空で|バネ|スタミナ|ガス欠|ふよふよ|姿勢を維持|歓声|手品|応援|見せ[終お]わ|怖[いくか]|おそろし|お客さん|上空|宙[にへでを]|回転|ホバ|滞空|[浮漂][遊力いうかき]|飛翔|飛行|無重力|重力|羽ばた|はばた|飛べ|翼|ボール|まり|風船|ドリブル|弾[むま力]|バウンド|電池|バッテリ|電力|エネルギー|電源|歓声|観客|客席|拍手|会場|視線|照[れ明]|恥ずかし|開演|お辞儀|一礼|会釈|敬礼|着地|転びそう|よろけ|寝[転そ]|横にな|崩れ|土下座|地団駄|避[け難]|よけ[てる]|かわ[すし]|かが[んむ]|身を低|しゃが|危険|迫[っる]|防[御いぐ]|守[るりっ]|ガード|盾|押し[返戻]|攻撃|魔法|天井|腰を[低落]|飛[来ん]|離れ[たる]|頭[をにへ]|頭上|おでこ|額[をに]|こめかみ|たんこぶ|ぶつ[かけ]|[衝激]突|[鳥蝶]|[こコ]ぶし|声援|[頭腹]痛/
const resolved=/(?:戻っ|立ち直|復[活旧]|治[っる]|直[っる]|助か|取り戻|見つか|間に合|成功|解決|再会).{0,7}(?:喜|安心|一息|ほっ|ホッ|お礼|ビックリ|驚|嬉|[やヤ][っッ]|バンザイ|万歳|踊|跳ね|ジャンプ|ガッツ)|(?:お礼|感謝|ありがとう|土下座|万歳|ガッツポーズ)で(?:締め|[終お]わ)/
export function compatible(s,key){
 if(resolved.test(s))return false
 if(reserved.test(s)&&!literal[key].test(s))return false
 if(key==='refuse'&&/制す|制し/.test(s)&&!/(?:両手|断|やめ|[待ま]て|いや|近づくのを)/.test(s))return false
 if(key==='worry'&&/(?:頭|こめかみ).{0,7}(?:さす|さわ|[押お]さ|当て|手を[当や])/.test(s)&&!literal.worry.test(s))return false
 if(key==='comfort'&&/^(?:助けて|たすけて|助けが|助けを)|救助を待|救助され|応援[団歌]|求[めむ]|[たる]のを心配/.test(s))return false
 if(key==='refuse'&&/(?:避[け難]|飛来|向かってくる|飛んで|勢い|防[御ぐい]|危険|迫って|てくる|ぶつか).{0,14}(?:制止|止め)|(?:いや|無理|ダメ).{0,4}(?:けど|けれど|ながら|でも|だけど)\S/.test(s))return false
 if(key==='knock'&&/千本|野球|素振り|アウト|ダウン|球場|[頭額]で/.test(s))return false
 if(key==='plop'&&/お?尻もち.{0,7}(?:無[し理]|なし|つ[かき]そ|つく[直寸]前)|(?:人|子)の尻もち/.test(s))return false
 return true
}

// In "since X is forbidden, I do Y" and "the door that makes a loud
// noise", scope the cause or modifier before scoring the action itself.
export function identifyCharacter(s){
 if(/(?:とき|時|前|後)の(?:映像|写真|動画|様子)|(?:映像|動画|写真|リプレイ)を[見み]/.test(s))return
 // Normalize sound repeats and slang inside this detector only. The
 // director still sees the original clause breaks for the order of events.
 const idiom=s.replace(/(?<![バブ])(ケツ|けつ)(?=から|を[打う]|で着地|が床|で[転こ])/g,'お尻')
  .replace(/((?:椅子|イス|いす|ベンチ))(?:は|が)?どこ(?:に?いった|[?？]|へ行っ).*/,'$1がなくなった')
  .replace(/([どドこコとト][んン])[、,。](?=\1)/g,'$1')
  .replace(/手を?かして(?=あげ|やる|くれる)/,'手を貸して')
  .replace(/(仲間|後輩|相方|相棒|友達|人|子)(?:たち)?[にへ](?=.{0,20}(?:エール|声援))[^、。]{0,20}(?:エール|声援)(?:を送[っる]|で励ま[しす])?/,'$1を励ます')
  .replace(/介抱|看病する/,'助け起こす')
  .replace(/(?:泣か(?:なくていい|ないで)|涙を拭い).*/,'泣かないでね、元気を出して')
  .replace(/[ぺペ][たタ][ー〜～っッ]*[んン]と?座り[込こ]/,'お尻から座り込')
  .replace(/(?:思考回路|頭のなか|脳[内み])が(?:爆発|ショート|破裂)しそう/,'脳内がパンク')
 if(idiom!==s){
  const normalized=classify(idiom)
  if(normalized)return normalized
 }
 const value=classify(s)
 if(value)return value
 if(/手を?[貸か]してあげ/.test(s)&&classify('手を貸してあげる',s)==='comfort')return 'comfort'
 const focus=s.replace(/^.*?(?:禁止(?:され|になっ)た|できなかった|[すし]ぎた|断られた|してしまった)(?:から|ので|ため|せいで)/,'')
  .replace(/^.*(?:音[がの](?:する|鳴る)|音を立てる|音の大きい)(?=扉|ドア|板|壁|戸|窓)/,'')
 if(s!==focus&&focus.length>2)return classify(focus)
 // A long lead-in can mask the explicit instruction in the last clause.
 // A named action and a count can get lost under a long modifier.
 const name=s.match(/(?:ノック|のっく)(?:を)?(?:[0-9一二三四五六七八九十]+(?:回|度|発|べん))?(?:して|する|お願い|ください|ね)?[!。]*$/)
 if(name&&classify('ノック',s)==='knock')return 'knock'
 const ending=s.replace(/[。!?！…]+$/,'').split(/[、。!?,]/).at(-1).replace(/(?:ってば|ったら|くれよ|ください)$/,'')
 if(ending&&ending!==s&&/(?:両手|両腕|手のひら|手の平|てのひら)/.test(s)&&/(?:お断り|遠慮|勘弁|やめて)/.test(ending)){
  if(classify(ending,s)==='refuse')return 'refuse'
 }
 const final=s.match(/(?:^|[でに、。!はもとら])((?:両手で)?(?:頭|あたま|アタマ)を?(?:抱え|かかえ)[^、。]{0,5})$/)
 if(final&&classify(final[1],s)==='worry')return 'worry'
 if(/(?:通しません|通さない|通行止め|通せんぼ)/.test(s)&&/(?:[だダ][めメ]|お断り|制止|[手腕])/.test(s)){
  if(classify('手で制止する',s)==='refuse')return 'refuse'
 }
 // Re-score the protagonist's reply rather than the accident that
 // prompted it. Preserve the subject veto when the first person isn't
 // explicitly the speaker.
 const replyByMe=s.match(/(?:[、。!?,]|見て)(?:自分|僕|私|俺|わたし|ぼく)は(.+)$/)
 if(replyByMe&&elsewhere.test(s)&&!deny.test(s)){
  const selected=classify(replyByMe[1])
  if(selected)return selected
 }
 // Rephrase concrete ways a character helps someone stand; also handle
 // an implied mistake before a deadline and non-literal self-reproach.
 if(/(?:立[てたちっ]|起き[上あ]が).{0,7}(?:助け|手伝|支え)|(?:立たせ|抱き起こ).{0,5}(?:あげ|手を)/.test(s)&&!recipient.test(s)){
  if(classify('倒れた人を助け起こす',s)==='comfort')return 'comfort'
 }
 if(/(?:手|指|腕|自分|ぼく|私).{0,7}髪を.{0,3}(?:つか|掴|かきむし)|髪を(?:つか|掴).{0,10}(?:うなだれ|悩|嘆)|(?:発表|提出|応募|送信|返信|レポート).{0,12}(?:下書き|未送信|未提出).{0,5}(?:まま|だった|気づ)|(?:昨日|昔|あの時|過去)の(?:自分|私|僕|俺)を(?:止め|とめ)/.test(s)){
  if(classify('後悔して頭を抱える',s)==='worry')return 'worry'
 }
 // Strip the relative clause describing the person, never the role
 // markers in the veto. "A player who failed X" is not an order to do X.
 const person=s.match(/(?:味方|仲間|相方|友人|友達|友だち|相棒|相手|親友|先輩|後輩|子供|子ども|人|子|君|あなた)(?:[をにへ](?:向かって|向けて)?|が.{1,16}?のを)(.{1,25})$/)
 if(person&&/(?:[励慰]|元気|助け|なぐさめ|手|心配|寄り[添そ]|気遣|安心|止め|制止|ストップ|はげま|大丈)/.test(person[1])){
  const short=person[0].replace(/が.+?のを/,'を')
  const proposal=classify(short,s)
  if(proposal)return proposal
 }
 const reply=s.match(/(?:ので|から|ため|とき|その場で|[、,。]).{0,10}?((?:[左右両]の?)?手を(?:差し|さし|貸|か[すし]).+)$/)
 if(reply&&/(?:人|友[達人]|相手|仲間|親友|みんな|君|味方|誰か|相棒)/.test(s)&&!recipient.test(s)){
  const proposal=classify(reply[1],s)
  if(proposal==='comfort')return proposal
 }
 // A support point stays informative even when the cause of a fall varies.
 const contact=s.match(/(?:お?しり|お?尻|シリ)(?:から|を|で|が|に)?(?:餅|もち|モチ|着地|転[倒ん]|[落お]ち|[打う]っ|地[面べ]|[床地]|[すスどドぺペ])/)
 if(contact&&!savedFall.test(s)&&!elsewhere.test(s)){
  const action=s.slice(contact.index).replace(/^おしり/,'尻').replace('転倒','転ぶ')
  const choice=classify(action,s)
  if(choice==='plop')return choice
 }
 // Rephrase ellipsis around an impact for the learned detector.
 if(/椅子|ベンチ|ソファ|イス|腰掛け|スツール/.test(s)&&/[どド][すス][んン]|[すス][とト][んン]/.test(s)&&!deny.test(s)&&!elsewhere.test(s))return classify('座りそびれて'+s.slice(-4),s)
}
export function characterIntent(s){
 const plan=identifyCharacter(s)
 if(!plan)return
 const {changes}=characterSettings(plan,s)
 if(changes)return {motion:'routine',plan,...changes}
}

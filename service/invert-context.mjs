// Interpret the support, target and end state before resolving the
// learned pose. These constraints stay outside the learned feature vector.
const exchange=/(?:[脚足]と[手腕掌]|[手腕掌]と[脚足]).{0,5}(?:入れ[替変か]|交[代替換])|(?:掌|手|腕)(?:が|は|こそ)(?:両)?[足脚](?:だ(?:と|った)|にな(?:る|っ)|に相当|です|の世界)/
const plumb=/(?:[掌手腕](?:の上|を支え|の先|だけ)).{0,6}(?:すっと|ぴん|ピン|まっすぐ|真っすぐ|すらり|直立|立[つっち])/
const poles=/(?:地球|地面|床).{0,6}[掌手腕](?:で|だけ)|[掌手腕].{0,6}(?:地球|大地|床)/
export const invertedEarth=s=>poles.test(s)&&limb.test(s)&&/(?:宇宙|上空|天|空[にへ]).{0,8}(?:靴|踵|足|脚|つま先)|(?:靴|脚|踵|足|つま先).{0,8}(?:宇宙|天|空)/.test(s)
const columns=/(?:両[腕手]|[腕手](?:二本|2本)|(?:二|2)本の[腕手]).{0,5}(?:塔|柱|土台|台座|支柱|幹)/
const sky=/(?:天(?:に|の|へ|井)|空[側へに]|上空|天辺|雲)/
const limb=/(?:[脚足膝靴踵]|つま先|ふくらはぎ|すね|スネ|ブーツ)/
const object=/(?:(?:倒立|逆立ち)(?:マーク|の(?:印|ロゴ|絵柄|刺繍|図案|模様))|(?:マーク|絵柄|イラスト|シール|ステッカー)(?:が|のある|入り|付き|つき|を見))/
const courtesy=/(?:[にを]見せて(?:もら|くれ|いただ)|[をに]披露して(?:くれ|いただ)|[をが]見られて|鑑賞|観戦|の見物)/
const advice=/(?:種類|ブランド|おすすめ|向いて(?:いる|る)|練習用の|選び方|の用具).{0,10}(?:[?？]|だろう|かな|どれ|どんな|何|なに|ありますか)|(?:どの|何の|オススメ).{0,7}(?:靴|用具|道具|マット)/
export const invertedBase=s=>plumb.test(s)||invertedEarth(s)||exchange.test(s)&&/直立|[立た][ってちつ]|[地床面]で|さかさ|[腕手]で支え/.test(s)||
  columns.test(s)&&limb.test(s)&&sky.test(s)
export const stillPicture=s=>/(?:絵|動画|写真|映像)(?:の|で見た)?(?:[人選手]+)?(?:そっくり|みた[いく]|のよう|のまね|の再現)/.test(s)
const notSelf=/(?:[先後]輩|[父母兄姉弟妹]|先生|選手|友人|子供|子ども|相手|仲間|友達|曲芸師)(?:の(?:体|身体|手|背中|腰|脚|足|肩|膝))?[をに].{0,8}(?:補助|支え|[助手]伝|つか|掴|手を(?:添え|貸|差し)|サポート|助け)|(?:倒立|逆立ち).{0,8}(?:静電気|毛髪|髪[をが]|前髪|毛を)/
export const refersToAct=s=>notSelf.test(s)||object.test(s)||courtesy.test(s)||advice.test(s)

const helping=/(?:倒立|逆立ち)(?:中の|の|を?する|を?してい?る|した|しそうな)(?:[家親友][族友達人]?|[先後]輩|[兄弟姉妹]|子ども|子供|仲間|選手|[あ彼]の人|相手|人).{0,18}(?:支え|補助|手伝|手を(?:添え|貸|差し)|助け|守[ろる]|サポート)/
export const supportsPartner=s=>helping.test(s)
const alternate=/(?:かわるがわる|入れかわ|交互|代わりばんこ|順番に|踏み替え|駆け|走[るっり]|疾走|急[ぐいぎ]|遅刻|ジョグ)/
const lateral=/(?:真横|両脇|両サイド).{0,8}(?:ひら|開|広げ|張[るっ])|右上.{0,6}左上|左上.{0,6}右上|[vy](?:で|に|の形|ポーズ|の?字|サイン)|扇状|[ワブ]イ(?:字|の?形|の?マーク)|横一文字|勝利(?:のサイン|の印|ポーズ|のマーク)/
const depth=/(?:縦|横から|側面|前[後と]|手前|向こう).{0,10}(?:[vy]|ピース|はさみ|開脚|チョキ)|表と裏|前後|奥行|客席.{0,10}背中|歩幅|大股|大また|大き[なめ]の?一歩|[腹胸].{0,9}背中|背中.{0,9}[腹胸]/
export function legPicture(s){
 if(!limb.test(s)&&!/(?:歩幅|大股|大また|大き[なめ]の?一歩)/.test(s))return
 if(depth.test(s)&&!/(?:左右|横向き)に(?:開|広)/.test(s))return 'split'
 if(/側面の壁|左右の壁|両側の壁/.test(s))return 'straddle'
 if(lateral.test(s)&&!/横から|側面|縦割/.test(s))return 'straddle'
 if(alternate.test(s)&&!/(?:[手腕]を交互|右手と左手|左右の手|[歩走]き?ながら|走り出した後|足を[揃そ]|走らず|こが[なず])/.test(s))return 'pedal'
}

// "Pedal in the air" describes the legs. "The mat no longer
// touches my palms" supplies independent evidence of a release.
const gap=/(?:[手掌腕].{0,6}(?:[床地]|マット)|(?:地面|床|マット).{0,6}[手掌腕]).{0,8}(?:[付着つ]い(?:てい?|てるわけじゃ)な|離[れすし]|間が?空|距離|[隙すき]間|[触ふ]れ(?:てい?)?な|離したまま)/
const airspace=/(?:(?:空中|宙)[に](?:い[るて]|浮|とどま)|(?:空中|宙|空)[にでをの].{0,6}(?:留め|低い|固定|刺さ|浮|漂|静止|[止と]ま))|(?:無重力|反重力).{0,8}(?:倒立|逆立ち)/
// A fixed upside-down axis and an accidental release can both
// mention floating. Resolve the last supporting limb independently.
const finishOnHand=/(?:[掌手腕](?:から|で|でまた|で再び|を先に|の方から|を下にして))(?:再び|また|しっかり|ふたたび|そっと)?(?:[降下]り|着(?:地|床|陸)|床に着|マットに着)/
const finishOnFeet=/(?:両?[脚足]|つま先|靴)(?:から|で|の方から).{0,5}(?:降|着|接地|下[りろ]|帰還)|立[ってち].{0,6}(?:復活|再開|動き出|我に)|[羽翼].{0,10}(?:帰|戻|降|着)|(?:地球|地上)に(?:帰|戻)/
const surfaceLost=/(?:地面|床|足場|マット|大地|地球).{0,6}(?:だけ)?(?:[がは]?(?:下が[っる]|抜け[るた]|逃[げ走]|消[え失]|落ち|遠[ざの]|なくな|無くな))/
const blown=/(?:[放撃打う]ち?上げられ|吹き飛ば|上に飛[ばび]|[宙空]に[放投]げ|飛ばさ|[宙空]にさらわ|浮き上が)/
const suspendedOrSpinning=/(?:[無反]重力|空中|ホバ[ーリ]|宙に).{0,14}(?:一周|1周|旋回|回転|逆さ|上下逆|固ま|漂)|(?:逆さ|頭が?下).{0,22}(?:空中に|[無反]重力|宙に)/
const anchoredInSpace=/(?:無重力|反重力|空中).{0,4}(?:を?維持|固定|保つ|キープ|操[作縦]|回転|(?<!駆け|かけ|走り|足で)回[るっ]|スピン|旋回)|(?:逆さ[吊づつ]り|[足靴]首.{0,6}ぶらぶら)|(?:逆さ|頭.{0,3}下[にの]).{0,7}空中|空中(?:の)?(?:スプリット|ハンドスタンド)/
const suspend=/[浮空宙].{0,9}(?:固定|待機|とどま|キープ)|待機|[掌手].{0,5}(?:に|へ)戻|(?:[掌手腕]を.{0,4}(?:離|はな)|浮[くい]).{0,12}時間[がを].{0,4}(?:凍|止)/
export function flightPicture(s){
 const actual=s.replace(/(?:落ち|消え|逃げ|抜け|離れ|下がら|浮か|飛ばされ)(?:な[いく]|ず|ません|そうになるのを[防止])/g,'')
 const release=surfaceLost.test(actual)||blown.test(actual)
 const hands=finishOnHand.test(s),feet=finishOnFeet.test(s)
 return {lift:gap.test(s)||airspace.test(s)||anchoredInSpace.test(s)||suspendedOrSpinning.test(s),
  hold:suspend.test(s),hands,feet:feet&&!hands,release,
  ejected:/(?:上空|宙|空中).{0,8}(?:大[慌騒]|パニック|必死|取り残|恐怖|もが|じたばた)/.test(s)}
}

import model from './balance-model.json' with {type:'json'}
import {cueRanker} from './packed-scorer.mjs'
import {balanceFeatures,balanceWords,balanceSignals} from './balance-features.mjs'

export const rankBalance=cueRanker(model,balanceFeatures)

// "Almost", a cancelled instruction and a denied result have different
// time scopes. Resolve them before inferring the style of the recovery.
const refuse=/(?:よろ[けめ]|ふら|ぐら|傾[くかい]|立て[直な]|つまず|踏ん張|踏みとど|急[停制]|[ブぶ]レーキ|おっとっと|持ち直|転び(?:かけ|そう)|転倒しかけ|バランスを崩).{0,14}(?:削除|入れ[ずな]|加え[ずな]|含め[ずな]|つけ[ずな]|除[いきく]|無し|なし|[抜外][いしきす]|カット|しなくて|やめ|やらな|なく[すし]|要ら|いらな|しない|かず|せず|不要|禁止|省[きくい]|るな$|ないで)/
const failed=/(?:[持立]ち直|制動|急停止|踏ん張|踏みとど|こらえ|支え|ブレーキ|耐え|逃げ|姿勢|バランス|立て直|止ま|止め).{0,10}(?:[れらせめえか]ず|きれ[ずな]|でき[なず]|間に合わ|[れらせめえか]な[いか]|失敗|だめ|ダメ|無理|(?:暇|間|余裕|時間)(?:さえ|すら|も|は)?(?:な[くいか]|無[くいか]))|(?:そのまま|結局|失敗して|間に合わなくて|のに|ものの|挙げ句|まま|本当に|実際に|最後は|けど|ても|けれど|つもりが|はずが|間もなく|暇もな|間に合わず).{0,8}(?:転ん|こけ[たてる]|倒れ[てたる込伏]|尻[餅も]|しりもち|崩れ落|吹っ飛|転倒(?:した|し[てた]|する|して|[。!、]|$))/
const save=/(?:[おオ]っとっと|[倒崩]れかけ|[転こ]けかけ|転びかけ|おっと(?:[、,!。ぁ]|$)|[左右]へ?よろ[めっけ]|よろけかけ|転び(?:そこ|損)ね|滑りかけ|つまずきかけ|危うく[落転]|踏みとど|踏ん張|持ち直|立て直|建て直|転倒.{0,4}回避|こらえ|(?:バランス|体勢|姿勢)[をが](?:崩しかけ|取り戻|取り[直な])|着地.{0,8}立ち直|(?:よた|ヨタ|ふら|ぐら).{0,14}持ち[こ堪]た|リカバリ|手が泳|転ばず|バランス.{0,4}崩しそう|着地.{0,6}(?:ミス|失敗)しかけ)/
const hard=/(?:急(?:[停制]|ブレーキ|減速)|姿勢制御|緊急(?:停止|制動)|制動|ハードブレーキ|フルブレーキ|逆噴射|逆向きに噴|(?:勢い|慣性|速度|スピード).{0,8}(?:[消殺止逃抑]|キャンセル|ブレーキ|カット|ゼロ))/
const other=/(?:友人|友達|友だち|親友|観客|先輩|後輩|仲間|相手|家族|彼女?|お[爺婆兄姉]|誰か|あの人|あの子|お客|同僚|知人|見物人|通行人|子ども|子供|皆|みんな|[姉妹兄弟父母甥姪娘]|息子|親戚|先輩|相棒|隣の人|他の人|知り合い)(?:さん|ちゃん|たち)?(?:は|が|の足が).{0,22}(?:おっと|よろ|転|倒|こけ|[滑崩]|ふら|落ち|踏ん|踏み|急停止)|(?:立て直|踏みとど|持ち直|リカバリ|おっとっと|転[びぶ]|こけ|[倒崩]れ|滑り|落ち|よろ[けめ]|つまず).{0,15}(?:子|親友|友人|[姉妹兄弟父母甥姪娘]|息子|親戚|[友人親彼]|相[手棒]|仲間|選手|競技者|ランナー|ダンサー|演者|役者|お[爺婆兄姉]|先輩|後輩)(?:達|だち|さん|ちゃん|たち)?[にをがは]|(?:手を貸|助け起こ|支えてあげ|差し伸べ)/
const witness=/(?:転|よろ|こけ|倒れ|おっと|急停止|踏[んみ]|落ち|体勢).{0,15}(?:のを|姿を|様子を|人に|相手に|がいたので|[ただ]ので|ところを|のが).{0,10}(?:見|眺め|驚|心配|怖|拍手|声|手を|誉め|褒め|応援|助け|笑|喜)/
const abstract=/(?:夕食|心の(?:[健康平]|バランス|安定)|心を|心理[的の]|メンタル|撮[影像]機|カメラ[のをはが](?:自動|制御|傾[けき]|止|急)|再生[はをが]|動画[がは]|システム[がの]|心が揺れ|精神|相場|冗談|体調|企画|プロジェクト|人気|投資|計画|収入|為替|家計|天気|経営|関係|人生|予定|機嫌|給料|景気|成績|会社|仕事|株[式がはを]|[株物]価|会計|収支|ゲームバランス|音量|赤字|食事|辞[職め]|決心|退職|衝動買い|予算|会話|話を立て直|気持ちを立て直)/
const vehicle=/(?:車|バイク|バス|乗り物|列車|電車|自転車|船|飛行機|ロケット|ドローン)(?:の|[がは]|を).{0,7}(?:急[停減制]|ブレーキ|減速|逆噴射)|(?:急[停制減]|ブレーキ|減速|逆噴射).{0,8}(?:車|バス|電車|バイク|飛行機|列車|ロケット)|(?:ロケット|飛行機|機体|自動車)の(?:逆噴射|制動|慣性|ブレーキ)/
const nonLanding=/空中|浮[いか遊]|ホバ|滞空|上空|宙で|空の上|宙に|飛行中/
const safe=/(?:倒れ|転[びば倒]|こけ|落[ち下]|すっ転[びば])(?:はしな|もしな|る?ことはな|る?のを(?:回避|防)|を(?:[防避]|回避)|[をはが]?[免逃]れ|から(?:生還|復活)|[ずぬ])/
const precarious=/(?:ギリ|ぎり|膝|ひざ).{0,12}(?:膝|ひざ|床|地[面べ]).{0,5}(?:つか[ずな]|ついてな)|(?:危[なう]|あぶな).{0,5}(?:転ぶ|こける|倒れる|落[ちっ]|滑る).{0,7}(?:ところ|所|手前)|[落転]っ?こ?ちそう|[転こ]ける(?:直前|寸前)|[崩倒]れかか|[足脚]を取られそう/
const footing=/(?:重心|平衡|均衡|つりあい|釣り合い?|バランス|体勢|態勢|姿勢)(?:が|は|を)?(?:[取と]っ|取[りる]|と[りる]|保[つっち]|戻[せすし]|立て直|整え|取り戻)/
const pressure=/(?:[大高荒波]波|揺れる船|嵐|暴風|強風|突風|横風|風圧|大揺れ|足元.{0,4}揺|[波風]に[煽振揺あ])/
const wind=/(?:風車|扇風機|プロペラ|クロール|羽根車).{0,8}(?:腕|両手)|(?:腕|肩|両手|手先|掌).{0,15}(?:風車|プロペラ|扇風機|水車|ぐるぐる|ぐるん|[くぐ]るり|回[しすり転そ]|まわ[しす]|輪|円|ヘリ|泳|ばた|バタ|ぶん|エンジン|スクリュー|[水宙空]を?[掻か][くいき])|(?:腕|手)が.{0,4}(?:くる|グル|ぶる)|(?:両手|両腕|手|空[気中])を?.{0,5}[掻か][いきく]|クロール|立ち泳ぎ/
export const noCircles=/(?:[腕手]|肩|風車|プロペラ)(?:[をがはもの]?(?:ぐるぐる|ぶんぶん|回転[はを]?|回すのは|回し[はを]?)?(?:回さ|まわさ|回しは|回すのは|にし|の動きは)?)(?:な[いく]|ないで|ず|無し|なし|不要|止め|やめ)/
export const noBrake=/(?:ブレーキ|急停止|制動)(?:[はを]|の動作|のポーズ)?(?:じゃな|ではな|なし|いらな|無し|せず|しな|かけず)/
export const cueForBalance=s=>precarious.test(s)||save.test(s)||hard.test(s)||safe.test(s)||pressure.test(s)||/止ま[りれ]|揺り戻|傾|踏[みん]|こぼし|小法師|土俵|[堪耐]え|よろ|[ぐふグフ][らラ]|転[けびぶ倒ば]|倒れ|こけ|崖|間一髪|勢い|ブレーキ|制[動御]|慣性|噴射|バランス|復[活帰]|滑|身を立て|踏ま|助か|重心|つまず|力場|ぎりぎり|[体姿態]勢|姿勢|落っ?こ?ち[かそ]|落ちる[直寸]|もつれ|セーフ|持ちこた|足を取|風車|プロペラ|持ち[堪残]|押(?:し[出戻]|され)|失敗しかけ|足場|両足で残|粘[っる]|とどま|すべり|ずるっ|減速|振り子|つりあい|釣り合|平衡|均衡|ヨロ|落ちるの|転倒から/.test(s)

// If the thing at risk is the object that the speaker is catching,
// the speaker's own centre of gravity need not move.
const bystander=/(?:[持立]ち直|取り[戻直]|踏み[と止]|立て直|よろ[けめ]|つまず|転び|急停|止ま).{0,10}(?:人|[彼友]|選手|演者|相手|観客|仲間|同僚)(?:の[前後横側隣そ]|のすぐ|の近[く所]|を[見眺]|の姿を|を応援|を心配)/
const caughtObject=/(?:落ち|[転倒崩]れ|転び|滑り|こけ)(?:かけ[たてのる]|そう[にな]|そ[うな])[^、。]{1,12}を[^、。]{0,10}(?:[拾支掴受取]|ひろ|キャッチ|つか|抱え|ささえ|押さ|おさえ|持[ちつっ](?!こた|直|堪))/
export function notPerformer(s){
 // A fixed one-foot pose and riding a cloud have their own contact rules.
 const fixed=/筋[斗頭]雲|雲(?:の上|に乗|乗り|のボード)|[片左右]の?[足脚](?:のみ|だけ|一本|1本)?(?:で|を軸に)(?:立|静止|止ま|バランス|[両左右]腕でバランス)|[片左右]の?[足脚]立ち/
 return fixed.test(s)||bystander.test(s)||other.test(s)||witness.test(s)||abstract.test(s)||caughtObject.test(s)||
  vehicle.test(s)&&!/(?:自分|僕|私|身体|体[がを]|乗客の気分|揺れ[てで]|みたいに|ように)/.test(s)
}

export function balanceStyle(s){
 if(!noCircles.test(s)&&wind.test(s))return 'wheel'
 if(!noBrake.test(s)&&hard.test(s))return 'brake'
 if(/普通|自然|両手を広げ|片[手腕]を伸ば|何事もな|そのまま踏ん張|シンプル/.test(s))return 'catch'
}
export function balanceSide(s){
 const clean=s.replace(/左右|右[とや]左|左[とや]右/g,'')
 const match=clean.match(/([左右])(?![手腕脚足回旋]|の?[手腕足脚])(?:(?:側|方向|肩|半身)?(?:[へにがはを]|から|寄り|[、,。]|$)|の(?:崖|端|斜面|方|壁|手すり|欄干))/)
 return match&&(match[1]==='左'?'left':'right')
}
export function balanceOptions(s){
 const look=balanceSide(s)
 const size=/わずか|ちょっ?と|少し|控えめ|小さ[くな]|軽[くめ]|かすか|小幅/.test(s)?'soft':
  /大き[くな]|深[くめ]|大幅|大げさ|激し|豪快|派手|思い[切き]|ぐんと|強[くめ]|いっぱい/.test(s)?'strong':null
 const rate=/ゆっくり|ゆったり|じわ|そろり|のろ|遅く|スロー/.test(s)?'slow':
  /素早|すばや|さっと|速[めく]|早め|すぐに|機敏|キビキビ|高速/.test(s)?'fast':null
 return {look,size,rate}
}

export function balanceAction(text){
 const s=balanceWords(text)
 const positive=s.replace(/今の[はも]?(?:なし|無し)/,'').replace(noCircles,'').replace(noBrake,'').replace(safe,'')
 if(!cueForBalance(s)||notPerformer(s)||failed.test(s)||refuse.test(positive))return
 if(/酔[いっ]|酔っぱ|飲みすぎ|千鳥足/.test(s)&&!/(?:[持立]ち直|持ち[こ堪]た|踏ん張|立て直|踏みとど|こらえ|耐え|転ばず)/.test(s))return
 const c=balanceSignals(s)
 if(c.question||/体操|ヨガ|片足立|ストレッチ|筋トレ|片足で立|綺麗に止|そのままの姿勢|片膝|膝をつ|膝立ち|地面に[両片]?[手腕]/.test(s))return
 if(/着[地陸](?:は|を)?(?:しな|せず|なし|抜き|禁止)|(?:浮い|浮かん)[てだ].{0,3}まま/.test(s))return
 if(nonLanding.test(s)&&!/(?:着[地陸]|地[上面]|降り|接地|地に|戻ったら|足がつ)/.test(s)&&!save.test(s))return
 const stay=/(?:[足脚地]|[地床]面).{0,8}(?:残|踏|離さ|つけ[たる])/.test(s)
 const movingBack=/(?:傾|揺り|振り子|揺れ|よろ[りけめっ]|ふら|ぐら|ヨロ|グラ|フラ).{0,21}(?:戻[っるせしす]|起き[直上]|安定|元の姿勢|[収納]ま[るりっ]|[保と取]っ|[立直]て直し)/.test(s)||
  /(?:バランス|均衡|体勢|釣り合い?)(?:を|が)?崩.{0,26}(?:戻[っるすし]|回復|安定|復帰)/.test(s)
 const near=precarious.test(s)||c.near&&/(?:足を取られ|こけ|落ち|転[びぶば倒]|倒れ|つまず|滑[りっ])/.test(s)
 const recovered=near||movingBack||(c.wobble||/ヨロ/.test(s))&&(stay||/(?:生還|無事|生き残|しの[いぐ]|難を逃れ)/.test(s))||save.test(s)||safe.test(s)||footing.test(s)||c.avoid||c.correct||c.hold||/(?:なんとか|何とか|かろうじて|ぎりぎり).{0,9}残[っるり]/.test(s)||/免れ|セーフ|助か|回避|立って[るい]|しの[いぐ]/.test(s)
 if(pressure.test(s)&&!hard.test(s)&&/(?:[胸腕手盾]で(?:耐え|受け|防|こら)|壁を|支え[てる]|押し返)/.test(s)&&!/(?:転[ばび]|よろ|倒れ|立て直|戻|おっと)/.test(s))return
 if(c.wobble&&c.hand&&footing.test(s)&&!/(?:戻|取り直|立て直|転[び倒]|踏ん|落ち|よろけて|足元|傾[くい]|[回掻]し|おっと|耐え)/.test(s)&&/よろけながら/.test(s))return
 const explicit=balanceStyle(s)
 const savingArms=(c.windmill||c.flail||explicit==='wheel')&&c.hand&&recovered
 const loss=savingArms||near||explicit==='wheel'&&/セーフ|免れ|間に合|生還/.test(s)||footing.test(s)&&/(?:傾|揺れ|吊り橋|ぶらんこ|ブランコ|[波板]の上)/.test(s)||movingBack||pressure.test(s)||safe.test(s)||/倒れかか|[体軸]を.{0,5}崩[すし]|[平均]衡|[傾斜].{0,9}崩|ヨロ/.test(s)||c.near||c.threat||c.wobble||c.slip||/(?:崩|傾|揺れ|荒れ|乱れ|乗り出|動[いき]|流れ).{0,14}(?:そう|立て|戻|回復|持ち[直堪こ]|抑え|耐え)/.test(s)||/揺り戻|押さ[れえ]|揺れ|よた|ヨタ|こぼし|小法師|釣り合|反動|着地.{0,4}乱れ/.test(s)
 const brake=(explicit==='brake'||c.slowdown)&&!noBrake.test(s)
 if(!loss&&!brake&&!save.test(s)&&!(c.balance&&c.correct&&/バランス|体勢|重心/.test(s)))return
 if(!recovered&&!brake&&!c.near&&!/崩れそう|バランスを崩しそう|よろけて戻|倒れそう|落ちそう|[揺傾].{0,14}戻/.test(s)&&
    !((c.wobble||c.slip)&&(explicit==='wheel'||c.windmill||c.funny||c.flail)))return
 if(!recovered&&!c.near&&!c.wobble&&c.rival&&!brake)return
 if(/(?:目|景色|天井|世界|頭|視界).{0,9}(?:ぐるぐる|回|ふら|酔)|めまい|酔っぱら/.test(s)&&!recovered)return
 return readStyle(s,c,explicit,brake,loss,recovered)
}
function readStyle(s,c,explicit,brake,loss,recovered){
 const ranked=rankBalance(s)
 const top=ranked.find(r=>r.key!=='ground')
 const ground=ranked.find(r=>r.key==='ground').score
 const accepted=top.score>=.19&&ground-(model.margin??0)*top.score<=model.threshold
 if(!accepted&&!save.test(s)&&!(loss&&recovered)&&!(brake&&explicit)&&!(loss&&explicit==='wheel'))return
 const {size,rate,look}=balanceOptions(s)
 let role=explicit??top.key
 if(role==='wheel'&&(!explicit&&!c.windmill&&!c.motor&&!c.flail&&!/漫画|コミカル|ギャグ|道化|面白|ピエロ|コント|笑[えい]|おどけ|ヘンテコ|ドジ|おもしろ|クロール|喜劇|おかし|滑稽|へんてこ/.test(s)||noCircles.test(s))||role==='brake'&&!brake&&!c.sci||noBrake.test(s)&&role==='brake')role='catch'
 return {motion:'routine',plan:'balance',...role!=='catch'&&{role1:role},...look&&{look1:look},...size&&{size1:size},...rate&&{rate1:rate}}
}

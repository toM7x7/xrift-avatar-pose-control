import model from './mime-model.json' with {type:'json'}
import {cueRanker} from './packed-scorer.mjs'
import {mimeFeatures,mimeContext} from './mime-features.mjs'
import {mimeSettings} from './mime-controls.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

export const rankMime=cueRanker(model,mimeFeatures)
export const mimeAliases=[
 ['brace',/^(?:バリア[ー]?|ガード|防御|盾|シールド|結界|防壁|防ぐ|ブロック|ブロッキング|防御姿勢)$/],
 ['dodge',/^(?:回避|ダッキング|よけ[るて]|避け[るて]|かわ[すし]|スウェー)$/],
 ['wall',/^(?:壁押し|壁(?:を)?押[すし]|見えない壁|パントマイム|マイム)$/],
 ['flutter',/^(?:羽ばた[くき]|はばた[くき]|地上の羽ばたき|飛べない鳥|鳥の(?:真似|まね))$/]
]
// A prop may move in the air even when the actor remains on the floor.
// Contact constraints belong to the scene, independent of the classifier.
// Keep an explicit effort that failed separate from an effort never made.
const abandoned=/(?:回避|防[御ぐ]|護[るり]|避け|くぐ|かわす|守[るり]|押[すし]|ガード|ブロック|羽ばたき|よけ|ダッキング).{0,10}(?:忘[れり]|諦め|あきらめ|(?:なんて|のは|は)無理|断念|しそこね|やめた)/
const failedLift=/(?:羽ばた|はばた|飛[行翔]|飛び[た上立]|空気を[漕こ]|浮か|離陸|羽根|翼|テイクオフ).{0,20}(?:[浮飛][かけべば][なずぬ]|[上あ]が[られ]な|離れな|[剝剥は]がれな|浮きもしな|空振り|地[面上]のまま|びくともしな)/
const staying=/(?:その場|地上|同じ場所|足をつけ|足は固定).{0,15}(?:翼|羽|はばた|[ぱばパバ][ッっ]?[たタサさ])/
const offCamera=/(?:撮影|配信|カメラ|フレーム|画角|映像|写真).{0,15}(?:隠れ|映らな|外[にへ].{0,3}(?:しゃが|屈|伏せ|かが|顔))/
const obstacle=/(?:低[いく]|頭上|当たりそう|ぶつかりそう|の下を).{0,12}(?:(?:首|頭|身|体|顔).{0,3}(?:引|縮|屈|潜|かが|すく)|屈[みむめ]|かが[みんむめ])/
const intercept=/(?:両手|[左右]手|両腕|掌|手の[ひ平]ら?|腕|前腕).{0,9}(?:盾|[遮防]|ガード|受け[と止]|かば|守|ブロック)/
export const pressingPanel=/(?:画面|ガラス|透明な板|スクリーン|モニター|液晶|パネル|壁|扉|板戸|岩).{0,15}押[しす]/
const passingOverhead=s=>obstacle.test(s)&&!/(?:ジャンプ|スピン|空中で|飛んだまま|浮き|回転)/.test(s)
export function stageFact(s){
 if(abandoned.test(s))return 'cancel'
 if(failedLift.test(s))return 'flutter'
 if(offCamera.test(s)||passingOverhead(s))return 'dodge'
 if(intercept.test(s)||/(?:ブロッキング|ガーディング)(?:を|の構え|ポーズ|する|して|$)/.test(s))return 'brace'
}
const otherActor=/(?:ガード|回避|防御|羽ばたき|壁押し|ブロック|よけ|避け|かわし|防い|押し|守っ|飛ん|飛ぶ|羽ばた[いく])(?:し?[ただくる]?)(?:相手|味方|仲間|先輩|[兄姉弟妹彼人子友鳥]|選手|役者|姿|のを)|(?:して|って|いて|けて|で)(?:くれ[たて]|もら)|(?:友人|相手|親友|観客|仲間|味方|鳥|子供|彼女?|友達|先輩)(?:が|は).{0,15}(?:のを|のに|姿を|ところを|様子を)|(?:目で追|眺め|見送|見惚|見とれ|見守|褒め|応援|を見つめ|見上げ|を見ている)/
const negative=/(?:避け|よけ|受け|かわさ|防が|守ら|押さ|押してほしく|飛びたく|羽ばたか)(?:ず|な[いく])|(?:押し|ガード|回避|防御|バリア|ブロック|かばい|羽ばたき|動作|まね)(?:を|は|も)?(?:し?な[いくし]|なし|せず|不要|禁止|抜き|いらな|要らな|やめ)|じゃなく|(?:ガード|防御|回避|盾|壁押し|羽ばたき)の代わりに|させない|使わない|作らない|やめて|キャンセル|動くな/
const background=/ビン|瓶|瓶詰|ふたを|蓋[をの]|ダイヤル|ペットボトル|おすすめ|お勧め|オススメ|ランキング|[曲歌]名|紹介して|(?:正面|顔)に(?:向かって)?(?:力強く|ぐっと|ずんっと)?押し出|(?:構え|ため|溜め|腰|横|かめは|波動).{0,15}(?:押[しす]|前[へに]出)|(?:ストレッチ|準備運動|体操|手を[振ふ][るりっ]|頭を[か掻][きくい]|千鳥足|よろ[っけ]|かめは|波動拳)|(?:力を|エネルギー|球|必殺|ビーム).{0,14}(?:発射|放[つちっ]|出す|撃[つちっ])|(?:頭上|空高く|真上|高く).{0,5}[掲上]げ|(?:結界|盾|壁|バリア).{0,5}(?:壊|破|切り|消え|点検)|額.{0,6}当た|おでこ.{0,5}押さえ|手を頭|ガードマン|壁紙|ブロック(?:遊び|崩し|塀)|日よけ|虫よけ|写真を撮|(?:押し|押す|押して)?ボタン|スイッチ|ハンコ|翻訳|お願いを断|壁[をに]蹴|壁に(?:もたれ|寄りかか)|[座寝]っ?たまま|座って|片足(?:で|立ち)|歩き|腕を組|(?:片手|片腕|[左右]手)だけで|足踏み|頭をぶつけ(?!な|ず|そう|たく)|壁を登|手を振り返|缶[蹴け]り/
export const groundedMime=/(?:飛[べば]|とべ)(?:ず|ぬ|な[いく])|(?:浮[かけ]|飛び[立上]て)(?:ず|な[いく])|離れ(?:な|ず|ませ)|飛ぼう|離陸.{0,6}(?:失敗|ミス|できな)|(?<!び)立っ(?:たまま|て)|飛ぶには|飛んだつもり|飛[行翔].{0,12}失敗|(?:飛行|飛翔|離陸).{0,6}(?:叶わず|でき[なず]|断念)|浮かせず|重力が強|飛行訓練中の|飛べると思|飛べる.{0,8}(?:気|つもり)|翼.{0,5}(?:飾|折れ|故障)|[羽翼]が飾|空[にを](?:行きたい|目指)|(?:足|靴).{0,9}(?:固定|つけたまま)|地上で|地上の|地面で|地に足|[掌手].{0,7}空中の一点|宙[にの].{0,16}(?:[掌手].{0,8}(?:止めたまま|固定|動かさ))|空中(?:[のに][手掌壁]|で両?[手掌].{0,9}(?:止めたまま|固定))|(?:[手腕]|翼|羽)を(?:上下させる|動かす|羽ばたかせる)だけ/
const airborne=/空中|浮遊|浮[いきく]|浮か[ぶんびせ]|宙[にへでを]|上空|飛び[立上あ跳]|(?:高く|空へ|空を|空に)飛|飛(?:行中|びながら|んだまま)|宙返り|ジャンプ|跳(?!ね返)[ね躍ぶびん]|滑空|ホバ|旋回|回転|無重力|滞空|[一二12]周|スピン|飛翔|テイクオフ/
// Decide contact for the sentence before looking for independent beats.
// A comma can join simultaneous cues ("浮き、左手で防御").
// Preserve the established airborne reading of a bare wing gesture.
export function inFlight(s,context=mimeContext(s)){
 if(/(?:浮い|浮き|浮か[んび]|浮遊|滞空|ホバ|宙で|ジャンプ|上昇中|無重力|スピン|回転).{0,22}(?:地面で|地上で|着地|床で)/.test(s))return true
 if(/空気(?:が|の|を)(?:抜|入)|跳ね返[るりっろ]|はね返[るりっろ]|跳ね[たてる]|飛ん(?:だら|だあと|だ後|でる)|飛び出|弾[むみん力]|バウンド|ぽよ[よん]/.test(s)&&!/(?:飛べ|飛ばず|ふり|真似|まね)/.test(s))return true
 if(/跳び|ひとっ飛び|膝.{0,8}引き[寄上]|脚.{0,8}引っ込|ひととび|足[をが].{0,8}離[しれ][たるて]/.test(s))return true
 if(failedLift.test(s)||passingOverhead(s)||groundedMime.test(s)||context.imminent&&!/(?:ジャンプ|回転|浮遊|ホバ|飛んだら|宙[でへに])/.test(s))return false
 if(/(?:空から|空の|空で|天空|空飛ぶ).{0,16}(?:守護|守[る護]|シールド|防御|かばう|騎士|戦士)/.test(s))return true
 if(/(?:低空飛行|飛ぶ).{0,7}(?:かわ|避|よけ)/.test(s))return false
 if(/(?:空中|上空|空)から.{1,14}(?:攻撃|飛ん|降|落ち|迫|来る)/.test(s)&&!/(?:こちら|自分).{0,6}浮/.test(s))return false
 if(context.travelling||airborne.test(s))return true
 if(/(?:足[元首裏]|足の下|地面|床|膝を[引曲]|かかと|靴).{0,12}(?:引い|避|かわ|やり[過すご]|よけ|縮|ひき)|(?:縄|ロープ|足元|足首|床|地面).{0,12}(?:団子|小さく|畳ん|まとめ|丸め|しゃが)|(?:蹴|[く靴]つ?底).{0,8}(?:押|攻|防|避|跳)|(?:上がっ|ぶつ|打[っちつ]|直撃|ゴ[チツ]|ごつ|痛[みい]).{0,13}(?:かば|庇|手を当て)|(?:頭|おでこ).{0,8}(?:打[っちつ]|ぶつけ(?!な|ず|そう|たく)|ごつ|ゴ[チツ])/.test(s))return true
 if(context.credible.flutter&&staying.test(s))return false
 if(context.credible.flutter&&!/(?:真似|まね|マネ|ごっこ|ふり|フリ|見立て|なりき|上下|地上|床|地面|のみ|だけ|つもり|練習|飛べな|離れな|離れませ|試[すし]|人力)/.test(s))
  return /^(?:はばたき|羽ばたき)$|飛行|空[をへ]|気流|ふわ|に変身|に[なか]って|になった|授か/.test(s)||/(?:蝙蝠|コウモリ|ツバメ|ワシ|カラス|ドラゴン).{0,11}(?:飛|演じ|上手|変わ)/.test(s)
 return false
}
// Flags used by the trained model keep a fixed order. Additional support
// constraints are applied here without changing those model inputs.
export function mimeRoles(s,ctx=mimeContext(s)){
 const fact=stageFact(s)
 const credible={...ctx.credible}
 if(fact==='cancel')return {credible:{brace:false,dodge:false,wall:false,flutter:false},visible:false}
 if(fact)credible[fact]=true
 credible.brace||=ctx.cover&&/風|眩|まぶし|顔|盾|光|圧|襲|防/.test(s)||ctx.ward&&/制止|遮断|阻止|静止を求|来ないで|身を守|しのぐ/.test(s)
 credible.dodge||=ctx.lower&&ctx.under&&/くぐ|かが|よけ|避|通[りる過]|潜[りる]|かわ[すし]|引っ込|外し|隠れ/.test(s)||/(?:撮影|配信|カメラ|写真|画角).{0,14}(?:引っ込|ひっこ|入らな|逃げ|外れ|映る前|隠れ)/.test(s)
 credible.wall||=ctx.surface&&ctx.pressure&&/貼り|つけ|押[しす]|力を|前傾|体重|当て|探[すり]|固定|止めた/.test(s)||/(?:モニター|画面|ガラス|ディスプレイ).{0,16}(?:出て|出る|もが|向こうへ|そこから出|抜ける)/.test(s)
 return {credible,visible:Object.values(credible).some(Boolean)}
}

// Test the role and contact regime before allowing a text score to
// borrow a grounded movement. "Fly past my ear" can describe the prop.
export function identifyMime(s){
 if(!s||s.length>80||negative.test(s)||background.test(s))return
 // The open palms of the absorbing guard cannot show a closed-fist pose.
 if(/(?:握[りっる]|グー).{0,4}(?:拳|こぶし|手)|(?:拳|こぶし|手).{0,6}(?:握[りっる]|グー)/.test(s)&&
    !/(?:敵|相手|殴|かば|ガード|回避|避け|よけ|防御|防[いぐ]|かわす|ダッキング)/.test(s))return
 if(/(?:光線|ビーム|衝撃波|波動|レーザー|火球|魔法弾|電撃|稲妻|気弾)を(?:飛ば[すし]|撃[つちっ]|放[つちっ]|発射)(?!され)/.test(s)&&
    !/(?:防御|ガード|かば|回避|避け|よけ|防[いぐ]|かわす|受け[と止])/.test(s))return
 // Source of a projectile, opening a container and seeing a reflection
 // can all mention a hand or a flat surface without any contact.
 if(/(?:手の[ひ平]ら?|掌|[両左右]手|拳|体|指先)(?:の先)?から.{0,8}(?:衝撃波|波動|ビーム|光線|火球|エネルギー|魔法|レーザー)|(?:鏡|ガラス|窓|水面|[画鏡]面)[がには].{0,5}映[っるり]|(?:箱|引き出し|窓|扉|戸|ドア)(?:が|を|のふたを).{0,14}開(?:け(?:[たてる]|$)|い[たて])/.test(s)&&
    !/(?:ガード|防御|回避|避け|よけ|押[すし]|こじ開け|閉じ込|びくとも)/.test(s))return
 if(!pressingPanel.test(s)&&/(?:体操|ストレッチ|スクワット|反復横跳び|筋[力ト]|前屈|屈伸|膝を伸ばしたまま|足の先|つま先を触|足を取ら|転倒|よろめ|つま[ずづ]|押し出[すし]|押[すし].{0,8}交[互替]|拍手|[ぱパ][ちチ][ぱパ][ちチ]|両手両足|びっくり箱|袖が)/.test(s)&&!/(?:壁|家具|岩|車|クルマ|バリア|ガード|防御|避け|よけ|回避|かわす|押し返|地上で羽ばた)/.test(s))return
 if(otherActor.test(s)&&!/(?:まね|真似|マネ|ごっこ|再現|なりき|のふり|のフリ)/.test(s))return
 if(blocksMotion(s.replace(/(?:飛ば|跳ば)(?:ず|ないで)|(?:押しても)?(?:動か|開か)(?:ない|ず)/g,'')))return
 if(/(?:かが|屈|低く|しゃが).{0,12}(?:移動|歩|進[むみん])|(?:移動|歩き|進む).{0,12}(?:かが|屈|しゃが)|(?:交互|片方ずつ|右[、,]左|左[、,]右).{0,9}押|どのくらい|どれくらい|(?:頭|顔|胸|頬|額|腹|肩)に[左右両]?(?:手|掌)を当て|腰から|頭を(?:さげ|下げ)|上下に揺れ/.test(s)&&!/(?:危険|回避|よけ|避け|くぐ|隙間|トンネル|梁|低い天井|敵|身を守)/.test(s))return
 if(/(?:ビート|リズム|\dbpm)|(?:顔|腰|[左右両]腕).{0,12}(?:横|上下|向|左右に).{0,15}(?:揺ら|揺れ|伸ば|リズム|縦)|(?:天井|空)に(?:向けて|向かって).{0,8}(?:伸[ばび]|上げ)|両腕は?.{0,10}水平/i.test(s)&&!/(?:防御|回避|ガード|かわす|よけ|避け|壁押し|パントマイム|羽ばた|はばた)/.test(s))return
 const label=s.replace(/(?:する|して|のポーズ|したい|お願いします|やって|してください)$/,'')
 if(/(?:立っ|座っ)たまま.{1,10}(?:髪|帽子|小物|袖|マント)|(?:地団駄|怒って|ダンス|踊り|土下座|お辞儀|寝[転そ]|手を振|拍手|バイバイ|首を(?:傾[げけ]|かしげ|かたむけ)|うなず|喜び|会釈|地[だ団]|ばんざい|万歳)/.test(s))return
 if(/(?:のは|のが)(?:対戦相手|味方|[彼兄妹姉弟鳥]|友達|仲間|あの人|相手)|(?:服|[面絵]|髪型|髪飾り|柄|模様|写真)を見(?:て|る)|鳥肌|押さ[なず]|(?:門|扉|ドア).{0,6}引[っいくき]|(?:髪型|シール|絵柄|落書き)を/.test(s))return
 const alias=mimeAliases.find(([,p])=>p.test(label))
 if(alias&&!inFlight(s))return alias[0]
 const ctx=mimeContext(s)
 const {flightless,imitation,bird,flapping,imminent,load,push,stuck,resisting,threat,pretend}=ctx
 const {visible,credible}=mimeRoles(s,ctx)
 if(!visible||inFlight(s,ctx))return
 if(/(?:空中の一点|空中に).{0,8}(?:手|掌|止め)|手の位置を.{0,8}(?:固定|ずらさ|動かさ)|(?:扉|ドア|壁).{0,4}(?:押し|押す)|(?:掌|両手).{0,4}正面を押/.test(s))return 'wall'
 const fact=stageFact(s)
 if(fact==='brace'&&/飛んで|飛ぶ/.test(s)&&!/自分|自ら|飛んでいく|空へ|空に|浮かんで/.test(s))return fact
 if(/飛んで|飛ぶ/.test(s)&&!(flightless||imitation||/飛ぶもの|飛ぶには|飛んで[来くき]|飛んでいく.{0,5}を/.test(s)))return
 if(/(?:手|掌).{0,10}(?:ぴた|止めたまま|固定).{0,12}(?:肘|ひじ|前傾|体重)|(?:壁|バリア|シールド|結界).{0,14}(?:進めな|手を当て|触れ|通れな|押して|行けな)/.test(s))return 'wall'
 const shield=/ガード(?!下|レール|マン)|防御|シールド|バリア|結界|防壁|盾|防[いがぐ]|かば|庇|[護守]る|ブロック/.test(s)
 const avoid=/回避|避け|よけ|躱|かわ[すし]|潜[るっり]|くぐ|ダッキング|ウィービング/.test(s)
 const wall=/壁押し|壁を押|壁(?:の|を)?マイム|見えない壁|パントマイム/.test(s)
 const wing=/はばた|羽ばた|羽搏|[パぱバば][ッっ]?[たタサさ]|翼を|飛べな|飛ぼう|飛びた|腕を上下/.test(s)
 // Apply explicit instructions before guessing. Preserve the learned
 // choice on ambiguous descriptions ("ガード下", "透明な板").
 if(fact==='flutter'||fact==='dodge'&&offCamera.test(s))return fact
 if(fact==='brace'&&/ブロッキング/.test(s))return fact
 if(avoid)return 'dodge'
 if(imminent&&!shield&&!/(?:受け|阻止|止め|両腕|構え)/.test(s))return 'dodge'
 if(/(?:[掌手]で|掌を).{0,5}(?:制止|静止を求|制[しす])/.test(s))return 'brace'
 if(resisting&&load&&(push&&/押|支え|動か|開け|脱出|貼り|くっつ/.test(s)||stuck&&!/張|展開/.test(s))&&!/(?:かば|防御|構え|盾を|攻撃|押し寄|飛んで|敵|ガード)/.test(s))return 'wall'
 if(fact==='brace'&&intercept.test(s))return fact
 if(shield)return 'brace'
 if(wall&&!(bird||wing))return 'wall'
 if(/(?:壁|扉|ドア|棚|ガラス).{0,6}(?:[腕手脚足]を[上広]|手を振|ポーズ|踊[っる]|お辞儀)/.test(s))return
 if(flapping&&wing&&(groundedMime.test(s)||imitation||bird||/羽ばた|はばた/.test(s)))return 'flutter'
 const scores=rankMime(s),ground=scores.find(x=>x.key==='ground')
 const first=scores.find(x=>x.key!=='ground')
 if(!credible[first.key])return
 if(first.score>=.19&&ground.score-model.margin*first.score<=model.threshold)return first.key
 // A single, strongly supported physical role can survive a conservative
 // general rejection. Do not pick a runner-up merely to fill the slot.
 const evidence={brace:threat||ctx.cover,dodge:ctx.hiding||ctx.lower,wall:resisting||ctx.surface,flutter:pretend}
 if(evidence[first.key]&&first.score>.28&&ground.score<.65)return first.key
 if(Object.values(credible).filter(Boolean).length===1&&first.score>=.21&&ground.score<.65&&
  /画角|モニター|画面の外|スクリーン|カメラ|配信中/.test(s))return first.key
}
export function mimeIntent(s){
 const plan=identifyMime(s)
 if(!plan)return
 const {patch}=mimeSettings(plan,s)
 if(patch)return {motion:'routine',plan,...patch}
}

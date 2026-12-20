import {actingOut,relations} from './strings-context.mjs'
import model from './strings-model.json' with {type:'json'}
import {cueRanker} from './packed-scorer.mjs'
import {stringSignals,stringFeatures,stringWords} from './strings-features.mjs'
import {courtPace,courtHold,turnWords,spinOff} from './court-language.mjs'

const rank=cueRanker(model,stringFeatures)
const photo=new Set(['shutter','up','low'])
const puppet=new Set(['puller','limp','puppet','tangle'])
const actor=/(?:相手|[友仲]人|友達|仲間|先生|[他隣]の人|あいつ|あの[人子]|相方|彼女?|みんな|他人|うちの子|親友|向こう|推し)(?:が|は|に)/
const watcher=/を見(?:た|て|つけ|送|守)|(?:私|自分|僕|俺|こっち|わたし|ぼく)(?:は|が)|に向かって|を指さ|に[挨拍手]|に向けて|くれ(?:た|る)/
const cameraVerb=/(?:写真|相手|風景|姿|友達|仲間|星空|選手|モデル|花火|猫|空|[一二三123]枚|決定的瞬間|被写体|記念|瞬間).{0,14}(?:撮[るりっろ影]|と[るりっろ]|パシャ|パチリ|カシャ)|撮影(?:す|し|中|係|者)|カメラ(?:マン|を.{0,3}構え)|レンズを.{0,4}向け|連写|激写|シャッターを?(?:押|切|き[るりっ])/
const avoid=/(?:撮り方|入門|解説|やり方|どうすれば|どこに|調べ|保存|(?:画像|写真|動画)を.{0,5}(?:作|変|出力|欲し|探|生成|書き出|加工|修正|削除)|意味|何[がで]|英語|解説|どんな|どれが|値段|価格|アングルを変|撮影ボタン|を撮ってください[!。]*$|撮らない|撮影しない|撮影は?せず|撮影禁止|撮らず|(?:カメラ|シャッター|レンズ)(?:は|を).{0,6}(?:押さず|構えず|いらない|なし|しまう|下ろす|閉[じめ]|開け))/
// Image editing requests remain outside the director. The one ambiguous
// exception is a request to act out a photographer's movements.
export const mimingShot=s=>cameraVerb.test(s)&&!avoid.test(s)&&
 !/足(?:の裏|先)|[両片]手で支え/.test(s)&&!/(?:撮って|撮影して)(?:くだ|下)さい/.test(s)

export function stringVote(text){
 const ranked=rank(stringWords(text))
 const best=ranked.find(x=>x.key!=='ground')
 const other=ranked.find(x=>x.key==='ground').score
 return {...best,passed:best.score>=.19&&other-model.margin*best.score<=model.threshold,ranked}
}
// A counter only means a photo in a framing instruction. Two plates,
// cards and the two blockers of a volleyball team also use 枚.
const countedPhoto=(s,c)=>c.click&&/[一二三123]枚/.test(s)&&
 (c.up||c.lower||/写[しす]|撮|レンズ|アングル|仰[いぎぐ]|見[上下]げ/.test(s))&&
 !/ブロック|皿|札|カード|チケット|切符|紙|コイン|硬貨|金貨|羽根|翼/.test(s)
const articulated=s=>/(?:木|金属|ブリキ).{0,8}(?:踊り子|兵隊|ダンサー).{0,8}(?:ぎく|ギク|カク|かく|カタ|固[いく]|硬い)/.test(s)
export function stringHint(s){
 if(!s||s.length>80)return false
 const c=stringSignals(s)
 if(Object.values(relations(s,c)).some(Boolean))return true
 if(c.shot||c.image||c.works||c.returning||c.lounge||c.whisk||c.hung||c.revolt)return true
 // Two copies or a smile alone do not place a camera in the scene.
 if(articulated(s)||countedPhoto(s,c))return true
 if(!c.camera&&!c.photo&&!c.strings&&!c.doll&&!c.actor&&!c.saucer&&!c.suction&&!c.drift&&!/撮[るろ影っり]|[パカ]シ[ャュ]|ぱちり|パチリ|チーズ|目線|[一二三123]枚(?:だけ|で|撮|と)|シャッタ|スクープ|撮影|被写体/.test(s)&&
  (c.operator||c.click)&&!c.frame)return false
 return c.lifting||c.frame||c.floater||c.artisan||c.turnaround||c.collecting&&c.ray||c.camera||c.photo||c.click||c.operator||c.strings||c.doll||c.actor||c.control||c.passive||
  c.suspended||c.line&&c.wrist||c.abduction||c.saucer||c.suction||c.drift||c.floats&&(c.relax||c.water||c.chair||c.line||c.space)||
  c.space&&(c.relax||c.chair||/重力|無重|0g|重さ|くつろ|スイッチ|出勤/.test(s))||/一生の一枚|シャッタ|手足.{0,4}勝手に|天井|空の.{0,4}椅子/.test(s)
}

// The newer floating pose bends both knees and leaves the hands free.
// Keep the earlier flight vocabulary for one-knee poses, gestures,
// swimming and upside-down movement, even if the prompt says zero g.
function drifting(s,c){
 if(/待機|制止|直立|姿勢を保|その場で停止/.test(s)&&!c.chair)return false
 if(/(?:空気|宙|空間|水|両手).{0,9}(?:かき|掻き|かく|かい|掻い|ひとかき|こぐ|こぎ|漕[いぐぎ]|泳)/.test(s)||c.floatWork&&!/宇宙飛行士/.test(s)||/後頭部|逆落とし|翻[っり]|旋風脚|[蹴飛]り|宙返り/.test(s)||c.upside&&!/足場/.test(s)||/座り込|尻[も餅]|[丸小]さ?く(?:なって)?[飛跳]|ホバリング|静か(?:に|な)|動かさ[ずな]|保[ちつっ]|電[池力]|(?:充電|魔力|電源).{0,6}(?:失|切|尽)|左右の?膝|空中停止|ぶつか|さかさ|衝撃波|気弾|ヒーロー|[手足]を?ばた|バタバタ|足をしま|両脚を.{0,6}しま|飛び込|空を飛/.test(s))return false
 const rest=/座[りるっ]|腰掛|座席|いす|椅子|ハンモック|ソファ|ゆりかご|(?:膝|ひざ).{0,5}(?:曲|ゆる|抜|楽|抱)|丸く|丸め|休[憩んむ]|昼寝|浮き寝|おやすみなさい|一休み|ひと[休や]|居眠り|ひるね|リラックス|くつろ|脱力|力[をが]抜|身を任せ|預け|手足.{0,6}ゆら|寝落ち/.test(s)
 const aboard=/(?:船[内室]|船の中|軌道上).*(?:漂|ただよ)|(?:漂|ただよ).*(?:船[内室]|船の中|軌道上)/.test(s)
 const absent=/(?:重さ|重力).{0,6}(?:出勤|欠勤|休み|有給|お休|寝坊|帰宅|家出|お出かけ|退勤|遅刻|仮病|行方不明)/.test(s)
 const ambient=/(?:^無重力(?:空間)?(?:から|を|の中)?$|無重力空間.{0,9}回転)|(?:宇宙|船[内室]|0g|無重力).{0,8}(?:漂|ゆる|ふわふわ|ただよ|休|のんびり|浮かぶ)/.test(s)
 return c.lounge||(rest||absent||ambient||aboard||c.inert&&c.chair)&&(c.space||c.drift||c.floats)
}
function lifting(s,c){
 if(c.upside||!c.collection&&/(?:体|胴|胸|お腹|足|膝|脚).{0,6}回収/.test(s)||/竜巻|つむじ|台風|風[にで]さらわ|抜け出|磁石|マグネット|吸い付|呼吸|空気を吸|鼻から|[膝足靴]を吸/.test(s))return false
 if(/光線を|ビームを|旋風脚|パルスを|腕から発射/.test(s)&&!c.whisk)return false
 return c.whisk||c.abduction||c.collection&&c.ray&&c.self||c.collecting&&c.ray&&c.floats||c.saucer&&(!c.observe||c.suction)||c.suction&&(c.ray||c.sky||c.self||c.passive||c.resist||c.line||/吸[い引]上|吸われ|上空|吸引/.test(s))
}
// Resolve role constraints *within* the learned puppet family. Raising
// a knee in free flight is an active motion, unlike a passive wrist lift.
function puppetRole(s,c,vote,key,ground){
 if(/(?:操ら?|動かさ|踊らせ|吊ら|つら)(?:ない|ず|なくて)|見るだけ|見てるだけ|見ているだけ/.test(s))return
 if(!c.doll&&!c.strings&&/指揮|オーケストラ|楽器|タクト|音楽家|操縦|[弓弦]|バイオリ|ヴァイオリ|ジャンプ/.test(s))return
 const realRole=/(?:人形[師使遣]|黒[幕子]|(?:糸|紐|ひも)使い|操り手|操演|操る[側方役人]|操っていた人)/.test(s)
 const operator=c.works||c.activeDoll||c.artisan||c.assistant&&(c.actor||c.misfire||c.attached||c.wrist&&c.control)
 const pulledArm=c.wrist&&c.line&&/持ち上げられ|腕|手首|袖|手が|手袋|肩|指だけ|ひじ/.test(s)
 if(!c.returning&&!c.doll&&!c.strings&&!realRole&&!c.lifting&&!c.suspended&&!c.suspendedBy&&!operator&&!c.passive&&!c.bring&&!pulledArm)return
 const roleShift=(c.attached||c.activeDoll||c.actor)&&(c.misfire||c.returnPath||c.attached&&c.passive&&c.assistant)
 const directed=c.revolt||c.returning||c.hung||c.passive&&ground||realRole||operator||c.suspendedBy||c.turnaround||c.lifting||c.bring||
  c.doll&&(c.assistant||c.limp||c.backfire||c.reversed||c.puppetAct)||pulledArm
 if(!vote.passed&&!c.cut&&!(directed&&vote.score>.28))return
 if(!ground&&(c.revolt||c.returning))return 'tangle'
 if(/(?:操っ|動かし|踊らせ)てもら/.test(s)&&!c.reversed)return c.hung&&!ground?'puppet':'limp'
 if(!ground&&!c.activeDoll&&(c.suspended||c.hung)&&c.passive&&!c.reversed&&!realRole&&!c.turnaround&&!c.self)return 'puppet'
 const twist=roleShift||key==='tangle'&&realRole&&(c.suspended||c.floats||c.self&&c.reversed)||
  c.turnaround||c.backfire&&!/反対[側の]|と反対|左右逆/.test(s)||c.activeDoll&&c.passive
 if(twist&&(c.doll||c.control||c.actor||c.strings)&&!ground)return 'tangle'
 if(!twist&&!c.passive&&!c.suspended&&!c.passiveDoll&&/(?:操る|引く|引っ張る|動かす)(?:人|側|方|係|役)|(?:人形|マリオネット).{0,6}(?:名人|職人|扱う)|(?:糸|ひも)を(?:手繰|たぐ)|(?:手|指)の下で/.test(s))return 'puller'
 const inAir=c.suspendedBy&&!/床を歩|靴をつけ|地面を歩/.test(s)
 if(!twist&&(c.hung||c.suspended||c.lifting||inAir&&(c.passive||c.strings||c.doll))&&!ground&&!c.activeDoll)return 'puppet'
 if(ground&&(key!=='puller'||!c.activeDoll&&!realRole&&!c.artisan))return 'limp'
 if(key==='puppet'&&!c.cut&&!c.suspended&&!c.floats&&!c.line&&!c.lifting&&!/空中|宙で/.test(s))return 'limp'
 if(key==='tangle'&&!twist&&c.doll&&!c.reversed&&!c.self)return 'limp'
 return key
}

export function stringRole(s){
 if(!stringHint(s)||avoid.test(s)||/使い方/.test(s)&&!actingOut(s))return
 const c=stringSignals(s),vote=stringVote(s)
 let key=vote.key
 const cancel=/(?:浮きたくない|(?:浮[かい]|跳[ばね]|飛[ばび]|離れ).{0,2}(?:ない|ず|なし)|地上で|ジャンプなし|飛ぶな|地に足)/
 const photoAct=c.shot||c.image||countedPhoto(s,c)||c.photo||c.frame||c.camera&&(!/フラッシュ/.test(s)||c.take)||
  /[パカ]シャ|ぱちり|パチリ|チーズ|カチリ|目線.{0,4}(?:くださ|こっち)|撮影|フォト|写真家|スクープ/.test(s)
 if(/(?:シャッター(?:街|通り|の前|の横|に合わせて|の合図|を上げ|を開け|と同時に)|(?:機材|カメラ|レンズ).{0,9}(?:しまう|しまっ|片[づ付]|戻[すそし]|収納|返[しす]|梱包|運[ぶん]|箱に入))/.test(s))return
 if(c.lensCare&&!c.composing||c.posing&&!subjectPhoto(s)&&!c.take&&!c.composing)return
 if(c.request&&!subjectPhoto(s)&&!/(?:景色|姿|瞬間|友達|友人|絶景|仲間).{0,8}(?:収め|切り取|マネ|カメラ|パシャ|フィルム|撮[るりっ])/.test(s))return
 if(c.held&&!c.passive&&!c.reversed&&!c.activeDoll)return
 if(c.origin&&!c.subject&&!c.backfire&&!subjectPhoto(s)&&!(mimingShot(s)&&/(?:[私僕俺]|自分)[がは].{0,9}(?:撮|連写|構え)/.test(s)))return
 if(actor.test(s)&&watcher.test(s)&&!mimingShot(s)&&!c.reversed)return
 if(/撮[ら影]れ|撮って(?:もら|くれ)|撮影され|写[りるっ]|(?:カメラ|レンズ)を向けられ|ポーズを[決き]め[たる]側/.test(s))return
 // A grip, a raised wrist or a camera in the room alone cannot
 // transfer control of an arm to another actor. Require the instrument,
 // an action on a second body, or an external pull.
 if(puppet.has(key)&&!c.doll&&!c.strings&&!c.suspended&&!articulated(s)&&
    !/(?:操[らるり演っ]|あやつ|つり上|ぶら下|黒幕|引[っきかい]|ひっぱ|持って[行いか]|持ち上げられ|つまま|つまみ|フック|クレーン|ワイヤ|ドローン|引っかか|動かされ|踊らさ|動かしてもら|(?:手下|部下|相手).{0,6}(?:命じ|支配)|(?:人|指|支配|命じ|命令|相手|僕|私|巨人|誰か).{0,15}(?:踊らせ|支配|させる|動かし|命じ|命令|浮[くいき]|蹴る|通り))/.test(s))return
 // The older joint-by-joint robot dance is a better match for
 // clockwork. A visible operator, a snag or a weary toy can still
 // change that deliberate rhythm into a limp, involuntary one.
 if(c.doll&&/(?:からくり|ゼンマイ|ぜんまい|機械仕[掛か]け|ロボット)/.test(s)&&
    /カク|かく|踊[るっり]|ダンス|おど[るりっ]/.test(s)&&
    !c.strings&&!c.suspended&&!c.passive&&!/操|(?:持|引)ち?上げられ|くたびれ|力[がを]|疲れ|ぐったり|だら[っだ]|ダラ[ッダ]|ぎこちな|不器用|ふらふら|ガクガク|動かす|支配|命じ|命令|指示|させる/.test(s))return
 if(key==='drifter'&&!c.drift&&!c.floats&&!/(?:宇宙|0g|無重|重さ|重力|月[の面]|真空|ゼロ[ジg]|船内|銀河|軌道|引力)/.test(s))return
 const r=relations(s,c)
 if(r.playerCaught&&puppet.has(key)&&!cancel.test(s)&&!/吊られ(?:ず|な)|操られ(?:ず|な)/.test(s))return 'tangle'
 if(/(?:操られ|吊られ|吸[いわ]|持っていか|さらわれ).{0,5}(?:ない|ずに)|(?:人形|操り|カメラ|撮影|浮遊|無重力|糸|ufo|吸引).{0,4}(?:なしで|はやめ|をやめ|[いら]らない|抜きで|じゃなく)|(?:上空|空中|空|宇宙|異星人|円盤|ufo).{0,8}(?:を指[さ差]|に手を振|にお辞儀|を見(?:つけ|かけ|て)|を追い払)/.test(s))return
 if(c.image)return 'shutter'
 if(r.memory&&photo.has(key)&&vote.score>.24)return cameraAngle(s)??key
 if(phantom(s,c))return
 const floor=r.floor||c.ground||cancel.test(s)
 // Negated roles and explicit floor contact outrank a loose association
 // with a prop. Keep these constraints local to the current clause.
 if((c.doll||c.control)&&/(?:操る|動かす|引く)(?:方|側|役)?.{0,4}(?:じゃ|で[はも])なく.{0,9}(?:操られ|動かされ|引かれ)/.test(s))return floor?'limp':c.suspended||c.hung?'puppet':'limp'
 if((c.doll||c.passive)&&floor&&!c.activeDoll&&!c.artisan&&!c.actor)return 'limp'
 if(r.takesOrders&&!c.backfire&&!c.hung&&!c.suspended&&!c.activeDoll&&!c.turnaround&&!c.reversed&&puppet.has(key))return 'limp'
 if(c.suspended&&c.floats&&/(?:宙|空中)(?:へ|に)(?:吊(?:っ|るさ|り)|つるさ|つり[あ上])/.test(s)&&!c.misfire&&!c.returning&&!c.backfire&&!floor&&!c.actor&&!c.activeDoll&&key==='puppet'&&vote.score>.38)return 'puppet'
 if(r.switchback&&!floor&&(puppet.has(key)||c.doll||c.strings))return 'tangle'
 if(r.draws&&!floor&&!c.saucer&&!c.ray&&!c.backfire&&!c.reversed&&!c.returning&&!c.turnaround&&
  !/磁石|吸[いわ引]|ジャンプ|飛[ぶび]|ダンク/.test(s))return 'puppet'
 if(r.suspend&&!floor&&!r.playerCaught&&!c.returnPath&&!/ダンク|[投蹴]げ|シュート|スパイク|スマッシュ|得点|バスケ/.test(s)&&!c.misfire&&!c.backfire&&!c.returning&&!c.activeDoll&&!c.artisan&&vote.score>.25)return 'puppet'
 if(r.driven&&!c.actor&&!c.activeDoll&&!c.reversed&&!c.artisan)return !floor&&(r.suspend||c.hung)?'puppet':'limp'
 if(r.owned&&!c.returnPath&&!c.returning&&!c.turnaround&&!c.revolt&&puppet.has(key)&&vote.score>.23&&!c.passive&&!c.backfire&&!c.suspended)return 'puller'
 if(r.resting&&!floor&&key==='drifter'&&vote.score>.46&&drifting(s,{...c,lounge:true}))return 'drifter'
 if(r.summon&&!floor&&key==='beamup'&&vote.score>.13&&lifting(s,{...c,whisk:true}))return 'beamup'
 if((c.shot||r.focus&&vote.score>.3)&&photo.has(key))return cameraAngle(s)??key
 if(c.cut&&(c.strings||c.doll)&&!c.activeDoll&&!c.ground&&!c.backfire)key='puppet'
 if(photoAct&&mimingShot(s)&&!photo.has(key))key='shutter'
 if(photo.has(key)){
  const controlsLens=countedPhoto(s,c)||c.composing||c.wrist&&/撮影/.test(s)||c.take||c.operator||c.frame||c.click&&(c.photo||c.camera)||subjectPhoto(s)
  if(!photoAct||!vote.passed&&!mimingShot(s)&&!(controlsLens&&vote.score>=.35))return
  if(!controlsLens&&/カシャカシャ|カチャカチャ/.test(s)&&!/[一二三123]枚/.test(s))return
  if(!c.take&&!c.operator&&!c.frame&&!c.click&&/フラッシュ|フレーム|眩し|隠れ|飛び込|記念写真に/.test(s))return
  if(!mimingShot(s)&&/撮影会|[光音]に驚|フラッシュ[をでに]|眩し|まぶし|シャッター音|シャカシャカ/.test(s))return
  if(/(?:店|窓|倉庫|ガレージ|車庫|鉄).{0,6}シャッター|スクショ|[画視]角|撮影方法|カメラ目線|カメラに向|写真(?:が|を)欲/.test(s))return
  return cameraAngle(s)??key
 }
 if(c.observe&&(c.other||/(?:観客|見物人?|(?:客席|お客)(?:の|から)|見ている|見学)/.test(s))&&!c.self&&!c.reversed)return
 if(articulated(s)&&key==='limp')return key
 if(puppet.has(key))return puppetRole(s,c,vote,key,c.ground||cancel.test(s))
 const hasPose=key==='drifter'&&(c.lounge||c.floats&&c.space||c.floats&&c.chair||c.floater||c.inert&&c.chair||c.drift&&c.space)
 const taken=key==='beamup'&&(c.whisk||c.suction&&c.ray||c.abduction&&c.saucer||c.saucer&&(c.resist||c.specimen||c.collection||c.ray||c.suction)||c.collection&&c.self||c.collecting&&c.floats)
 if(cancel.test(s)||!vote.passed&&!((hasPose||taken)&&vote.score>(c.lounge||c.whisk?.24:/無重力空間/.test(s)?.27:.36)))return
 if(key==='drifter'&&!drifting(s,c))return
 if(key==='beamup'&&!lifting(s,c))return
 return key
}
export const subjectPhoto=s=>/(?:してる|している|していた|ている|してくれた|した|[るたぶうむぐ])(?:の|人|ところ|姿|様子|場面|子|瞬間|友[達人]の姿)を.{0,14}(?:撮|パシャ|激写|写す|カシャ|レンズ|ファインダ)/.test(s)
function phantom(s,c){
 if(c.shot||subjectPhoto(s)||c.photo&&mimingShot(s)||c.operator&&!c.beingShot)return false
 if(/^(?:.*[、。])?(?:[前後]の)?(?:とうりつ|倒立|逆立ち)|(?:ばね|バネ|スプリング).{0,10}(?:跳|おもちゃ|ぴょ|ぼよ)|振り子|ワイパー|(?:よけ|避け|かわせ)|(?:空中|無重力).{0,6}(?:防御|ガード|防ぐ)|(?:空|架空)の(?:タクト|指揮棒)|円舞|ブロック|タクト|楽弓/.test(s))return true
 if(/吊り橋|つり橋|吊橋|ヴァイオリン|バイオリン|ギター|張り[詰つ]め|手拍子/.test(s)||!c.suction&&!c.abduction&&/(?:手足|両手|足).{0,4}(?:ばたつ|バタつ|じたばた)/.test(s))return true
 if(c.upside&&!/つま先.{0,5}離|足場/.test(s)||/頭.{0,4}下|[逆さ]かさ|両足が上|足が[、は]?(?:天|上)(?!から)|足[先首].{0,3}(?:引|つら|吊)|両脚を体にしま|(?:オーケストラ|バンド|楽団)|椅子を.{0,4}引|王座を|[二2ふ]人で|舞踏会|踊り相手|お相手|ふたつが踊|手拍子|手を鳴|膝をつく|[後前]ろ?宙|バク宙|飛び込|コウモリ|交互に動か|浴びたフラッシュ|フレーム外/.test(s))return true
 if(/三点倒立|倒立|逆立[ちつ]|さかだち|ハンドスタンド|仰向け|ブレイクダンス|泳|バタフライ|飛行ポーズ|(?<!コント)ロール|[前後]宙|飛び蹴り|空中キック|スピンキック|ワルツ|バイオリン|指揮棒/.test(s))return true
 if(/クレーンゲーム|ufoキャッ?チャ/.test(s)&&!c.line&&!c.suspended&&!c.suction)return true
 if(/空気椅子|空気いす/.test(s)&&!c.floats&&!c.drift||/撮影[会日]|カメラの前|糸電話|糸を通|釣り[竿糸]|手編|張り詰め|緊張の糸|(?:赤い|小指の)糸|ユニフォーム|シャッター(?:が|の|を開)|気持ちよく決|装備|からくり時計/.test(s))return true
 if(/無重力|空中|宇宙/.test(s)&&/クラップ|拍手|羽ばた|バタ足|水平|ホバリング|飛び回|飛行(?!士)|踊りながら|手を振|ぶつか|激突|挨拶|ひねり|平泳ぎ/.test(s)&&!c.abduction&&!c.suspended&&!c.doll)return true
 return false
}
export function cameraAngle(s){
 if(/低い?(?:位置|構え|姿勢|体勢|目線|アングル|視点)|低く|低め|中腰|ロー[アポ]|腰を(?:落|下|低)|かが[むんみ]|屈[みむん]|しゃが|両?膝を(?:折|曲)|地面すれすれ/.test(s))return 'low'
 if(/天を仰|仰(?:い|ぎ|ぐ)|見[上あ]げ|真上|上向き|上(?:へ|に|を向|方向)|頭上/.test(s))return 'up'
 if(/正面|水平|眼の高さ|目の高さ|まっすぐ/.test(s))return 'shutter'
}
export const stands=id=>['shutter','puller','limp'].includes(id)
export function stringSettings(id,s){
 const rate=courtPace(s)
 const patch={...rate&&{rate}}
 const bed=s.match(/(左|右)(?:の?手|腕)?(?:で|を).{0,7}(?:支え|添え)/)
 const rotation=!stands(id)&&s.match(/(回転|[一1]周|くる[りっ]|スピン)[、,.。]?\s*(左|右)(?:で|向きで|向き|へ|に)(?:ね|お願い|頼む|頼みます)?[!。]*$/)
 const handed=rotation?s.slice(0,rotation.index):s
 const side=handed.match(/(左|右)(?:側の?|の)?(?:手|腕|袖|人差し指|指|利き|から|で|の糸)|(?:押す手|引く手|シャッター|先に|利き手)(?:は|が|を)?(左|右)/)
 const first=side?.[1]??side?.[2]
 if(bed&&id==='shutter')patch.hand=bed[1]==='左'?'right':'left'
 else if(first)patch.hand=first==='左'?'left':'right'
 if(stands(id)){
  const n=s.replace(/二度と|一度も/g,'').match(/([0-9]+|[一二三四五六七八九十]+)(?:枚|回(?!転)|連(?:続|写)|コマ|度|セット|往復)/)
  const count=n?(Number(n[1])||' 一二三'.indexOf(n[1])):id==='shutter'&&/連写|立て続け|何枚も|何度も|撮りまく/.test(s)?3:null
  if(n&&!(count>=1&&count<=3))return {error:id==='shutter'?'一度に撮れるのは1〜3枚です。':'一つの場面で1〜3回くり返せます。'}
  if(count)patch.beats=String(count)
  if(id==='shutter'){
   const angle=cameraAngle(s)
   if(angle)patch.look=angle==='shutter'?'front':angle
  }
 }else{
  const spin=turnWords((rotation?handed+rotation[2]+rotation[1]:s).replace(/(右|左)向き(?:に|で)?回転/g,'$1回転'))
  if(spin===false)return {error:'空中の回転は右か左に1周ずつ試せます。'}
  if(spinOff.test(s))patch.spin=null
  else if(spin)patch.spin=spin
  const hold=courtHold(s)
  if(hold)patch.hold=hold
  if(/低[めくいさ]|低空|少しだけ(?:浮|吸|上)|床の近く|高さを下げ/.test(s))patch.size='soft'
  if(/高[めくい]|高さを上げ/.test(s))patch.size='strong'
 }
 return patch
}
export function stringAction(text){
 const s=stringWords(text)
 const key=stringRole(s)
 if(!key)return
 const plan=photo.has(key)?'shutter':key
 const patch=stringSettings(plan,s)
 if(patch.error)return {error:patch.error,choices:[]}
 if(plan==='shutter'&&key!==plan)patch.look=key
 const intent={motion:'routine',plan}
 for(const [k,v] of Object.entries(patch))if(v&&v!==({hand:'right',beats:'1',look:'front'})[k])intent[k+'1']=v
 return intent
}

// Recognize how to move through the air. A roll is part of flight,
// a shrug is an outcome of swimming. Do not turn props into actors.
import model from './jet-model.json' with {type:'json'}
import {cueRanker} from './packed-scorer.mjs'
import {flightCues,jetFeatures} from './jet-features.mjs'
import {noRoll,noShrug,removeSource} from './jet-controls.mjs'
import {namedAerial,airOptions} from './air-directives.mjs'

export const rankJet=cueRanker(model,jetFeatures)
const other=/(?:友人|友[だ達]ち?|親友|相棒|同僚|先輩|後輩|相手|敵|ライバル|彼女?|子供|子ども|家族|誰か|仲間|隣の(?:人|子)|[男女]の子|向こうの人|目の前の人|あの子|相方|味方|ペット|猫|犬|ねこ|[船球]|(?<![飛行魔宝])石|飛行船|ロケット|小鳥|動物|ボール|[紙]?飛行機|鳥|車)(?:が|は)|のを[見み聞追]|飛(?:んでき|来し|んでく)た?(?:[物人者球石]|もの|相手|やつ)|飛んで[くき]|[のが]を?[見み]ながら|(?:[てで]いる|した|る|った|た)(?:人|仲間|友達|相手|味方|選手|友人|相棒|先輩)(?:の|を|に|へ)|[見み]送る|を(?:[見み]て|応援|助け)|に向かって(?:挨拶|手を)/
const veto=/[泳跳飛]が?ず|(?:[飛跳と]ば|泳が|[漕こ]が)[ずな]|空を?飛べ[なず]|やめ|(?:で(?:は)?|じゃ)なく|[をはが]?(?:しな[いく]|(?<!前進|成功|反応|移動|変化)せず|[さし]ないで|しないで)|禁止|不要|(?:[泳飛跳]ぐ?|ダッシュ|[泳ぎ飛行回避滑空]|ロール)(?:の)?代わり|目が泳|[目視]線|目を泳|片足立ち|ロール(?:ケーキ|パン|紙|キャベツ|プレイ)|ひねる手|地上|立ったまま|足を(?:つけ|着け)|腕だけ|(?:[床地]面?|ベッド|布団)(?:で|の上で|を転が|を転ん)|(?:真上|垂直)に(?:跳|ジャンプ)|プールサイド|泳ぎ終|競泳の|水泳[後前]|飛行機(?:の|が|は|に乗|を[作折])|コントローラ|顔を守|飛び道具|水泳大会(?:で|の)|(?:機体|拳|手首|指|肩)だけ|手の(?:平|ひら)に浮|(?:飛行機|ジェット|機体|[物鳥人])(?:に|を).{0,12}(?:手を振|バイバイ|手をふ|眺め|見[つて上送]|指[さ差]|拍手|応援)|(?:動か|回し|回ら)(?:ず|ないで)|検索|調べ|教えて|説明|方法|できますか|って何|[のを]意味|なぜ(?!か)|意味は|とは[?。]*$/
const vivid={
 airdash:/空中ダッシュ|空ダ(?!ン)|エア(?:ダ|ドッジ)|横っ?[跳飛][びぶん]|[空宙](?:中)?(?:で|に|を)?(?:横|[急加]速|ブレーキ|回避|移動|ダッシュ|ドッジ|シフト)|横(?:に|へ|方向).{0,5}(?:急|飛|跳|逃|抜|スライド)|[跳飛]び退|壁を?蹴|空中回避|キーパー|[左右横].{0,5}(?:飛び[移つ付]|跳[んぶ]|ジャンプ|[突猛]進)|エアブレーキ/,
 glide:/滑空|グライド|グライダー|飛行(?!機|場|士)|空を(?:翔|飛|とぶ|かけ|駆|貫)|巡航|クルージング|紙(?:飛行機|ひこうき)|脚.{0,5}後[方ろ]|のように飛|飛び方|飛びたい|雲を?抜け|飛び抜け|飛ぶポーズ|飛ぶ夢|飛[ぶんび].{0,6}(?:ヒーロー|超人|マント)/,
 roll:/ねじ[るりっ]|エルロン|ロール|横転|きり[も揉]み|錐[揉も]|キリモミ|スクリュー|コルク|らせん|螺旋|ドリル|機軸|裏返/,
 airswim:/泳|およ[ぎぐげい]|水を[掻か]|[犬蛙]かき|エア水泳|[一二三123ひふみ]と?[か掻]き|[漕こ]いで|空気を[漕こ掻か]|[宇空]宙で.{0,6}(?:か[くい]|漕[いぐ])|カエル足|スイマー/,
 flounder:/泳|漕|水かき|かい[てた]|無重力.{0,9}(?:進[めま]|肩をすくめ|お手上げ|もが)/
}
const keyOrder=['airdash','glide','roll','airswim','flounder']
// The same object (a bird, a dart, a ship) can be flying, teaching or
// hitting the speaker. Keep such constraints when we shorten a long phrase.
const jump=/二段|[2二]度[目め]|もう(?:ひと|一)(?:度|段|伸)|再(?:点火|加速)|[真更]上|真上|垂直|片[脚足]|足(?:先)?[でを](?:前|横|突)|[脚膝ひざ]を.{0,7}(?:上げ|伸ば|たた|体に|引|しま|畳)|スター[跳飛ジ]|大の字|[五☆★]芒?星|回し蹴|[蹴キ]ッ?ク|ジャンプ|膝を?抱|体に[脚足]を|スピン|独楽|でんぐり|高飛び込み|逆さま|前方回転|後ろに|前に[ぐく]る|空中回転|[前後]宙|宙返り/
const protect=/飛行訓練.{0,6}失敗|離陸失敗|飛び立て[ずな]|練習中.{0,6}失敗|飛べ[ずな]|浮か[ずな]|翼|羽[をが根ば]|はばた|[鳥蝶梟鷲竜龍]|ドラゴン|グリフォン|ばさ|ぱた|パタ|バサ|フクロウ|アヒル|ひよこ|はと|ハト|カラス|ペンギン|パニック|慌て|あたふた|あわて|アタフタ|防[御ぐ]|守[っるり]|盾|ガード|壁にぶつ|手足を泳が|左右の腕|[首膝]を|[頭顔目]を?(?:掻|か(?!ら))|[両片]?手を振|見[つ送]|何かに掴|[動回]かす|[音映]像|効果音/
const sky=/滑空|水平[を飛]|飛行(?!機|士|場)|グライ[ドダ]|空を飛[びぶ]|低空|雲海|[腕拳]を.{0,6}(?:突|出|前|先)|前[にへ]飛|頭から(?:突|飛)|戦闘機|飛行機みたい|クルージング|巡航|後ろに?(?:[脚足]|伸)|空[でを].{0,5}(?:寝転|寝返)/
const lateral=/[左右横](?:[へに]|側|方向)|真横|水平移動|エアダ|サイド|ドッジ|横っ?[跳飛]/
// The rider keeps their feet on a moving surface. A take-off would
// move the avatar off the prop, including when the prop itself flies.
export const rider=/(?:筋[斗頭]雲|きんとうん|キントウン|(?:雲|くも|絨毯|じゅうたん|ホバーボード|スケボー)(?:の上)?に(?:乗|の[るっ])|空飛ぶ(?:絨毯|じゅうたん))/
// Use the classifier's vocabulary for implied physical actions. Only
// change the text used to recognize the move, never the controls or
// the displayed prompt. A direction of approach is not a destination.
function actionPhrase(s){
 const air=/(?:宙|空中|空戦|滞空|浮いた|空を|飛行|飛んで|飛びながら|機体|翼|滑空|ジャンプ(?:中|の途中))/.test(s)
 const shift=/(?:[左右横](?:側)?[へに])|緊急|サイド/.test(s)
 if(air&&shift&&/(?:回避|かわ[しす]|躱[しす]|よけ[てる]|避け[てる]|[ふ吹](?:っ|き)[飛と][ぶんば]|弾かれ|スライド|[跳飛]び[の退])/.test(s)&&
    !/(?:ロール|滑空|急降下|飛行機|振り向|守る|受け止|に向け|しな[いく]|せず|やめ)/.test(s))
  return removeSource(s)+' 空中回避'
 if(air&&/(?:背中と(?:おなか|お腹|腹)|(?:おなか|お腹|腹)と背中|上下(?:を)?(?:逆|反転)|(?:あおむけ|仰向け).{0,15}(?:戻|地面|うつ[ぶ伏])|翼を傾け.{0,10}(?:回|くる|一周))/.test(s)&&
    !/(?:宙返|前宙|バク宙|後方回転|ロール|体操|倒立|上下に|ジャンプ|[前後](?:から|方に)|[縦前後]回転|でんぐり)/.test(s))
  return s+' 飛行中にロール'
 if(/(?:街|町|市街|ビル|海|山|湖|森|都市|草原|景色|屋根)(?:の上(?:空)?|の頭上|の間)を(?:[ひと一]っ?)?[飛翔][んぶびけ]/.test(s)&&!/飛び(?:降り|越|こえ)|ジャンプ|跳/.test(s))return s+' 水平飛行'
 if(/(?:手|腕|拳)を(?:前|先)/.test(s)&&/ように飛[びぶん]|風に乗って飛|ように翔/.test(s)&&
    !/ジャンプ|跳|回転|空中回避|飛び込/.test(s))return s+' 水平飛行'
 return s
}
export function identifyJet(s){
 if(!s||s.length>80||rider.test(s)||other.test(s))return
 if(/泳げな[いく]|泳げず|泳ぐのが苦手|夢から(?:目を)?[さ覚]ま/.test(s))return
 // A comparison can rule out a manner of falling or flapping, while
 // still explicitly asking for a stroke or glide.
 s=s.replace(/自由落下(?:を)?しない(?=感じ|ように|で|の)/,'').replace(/(?:はばた|羽ばた)かず(?:に)?(?=.{0,10}滑空)/,'')
 if(/水泳(?:帽|用|ゴーグル|着|部|の授業|の選手)|ゴーグル(?:の|を)|泳いでいる人/.test(s)&&!/自分が|私が|自ら/.test(s))return
 if(veto.test(s)&&!noRoll.test(s)&&!noShrug.test(s))return
 s=actionPhrase(s)
 const {raw,groups,proof,roles,context,flags:[,ground,,info,,vertical],extra}=flightCues(s)
 if(info&&(!/どうやら/.test(s)||/教え|おしえ|ですか|知りたい|説明|一覧/.test(s))||context.spectator||/見せかけ|準備(?:体操|運動)|飛べ(?:ない|なく|ず)/.test(s))return
 const [air,side,quick,burst,dodge,flight,machine,flat,hand,roll,turn,swim,paddle,water]=raw
 const [,grounded,,competing,obstacle]=extra
 const coasting=/(?:腹ばい|寝そべ|うつ伏せ|寝たまま|横たわ).{0,12}(?:空中|飛行|浮[いか]|滑空|宙)|(?:両|左右の)?(?:足|脚)を?(?:後方|後ろ|背後)(?:へ|に)?(?:[伸の]ば|なが|流)|[翼羽]を休め/.test(s)
 const crossing=/(?:天空|空|宙|風|雲|星空|夜空|天の川|雲海).{0,10}(?:駆け[抜ぬ]|駆け[てる]|翔け|突き[抜ぬ]|くぐり抜け)/.test(s)
 const slipped=/(?:進|距離|着|[手歯]応え|出発|スタート|最初|水は|水[がを]|景色|まだ|星|徒労|むな|遠い|遠く|届).{0,10}(?:[なず]|変わら|抜か|引[かけ]|[止戻]|まま|失敗|[残遠]い)|[漕掻]い[でて]も|漕いだのに|どうやら水/.test(s)
 if(!proof.some(Boolean)&&!coasting&&!crossing&&!(slipped&&paddle))return
 const projectile=/(?:弾丸|[矢槍]|ミサイル|ロケット|魚雷|ネジ|ドリル|弾)[のにみと].{0,10}(?:突|進|飛|貫|一直線)|(?:弾丸|[矢槍]|ミサイル|ロケット|魚雷|弾)(?:そのもの|本体)/.test(s)
 const self=machine&&roles.image&&!extra[0]
 const named=crossing||sky.test(s)||coasting||projectile||self||groups[1][0]&&/雲.+飛|飛べる|空中を?突き進/.test(s)
 const stroke=slipped&&paddle||swim||vivid.airswim.test(s)||paddle&&water
 const sideSkill=proof[0]&&air&&side&&(context.sideDash||dodge||burst)&&
  /スライド|かわ[すし]|弾かれ|飛び[の退]|跳び[の退]|風に.{0,6}飛|飛び移|踏み切|回避/.test(s)||/[左右横](?:へ|に)(?:すぐ|さっと|一気に)?と[ぶびん]|(?:空中|宙で|滞空).{0,12}ステップ|[左右横].{0,6}(?:[ふ吹]っ)?飛ばされ/.test(s)||context.sideDash&&air&&side&&/離脱|レーン|回避|移[るり]|退避|急停止/.test(s)||vivid.airdash.test(s)||groups[0][0]&&roles.push&&side||side&&/飛び[つ付]|突進/.test(s)
 // A tossed object overturns end over end, while an airplane banks about
 // its nose. Rotation alone does not imply a horizontal flight posture.
 const flying=flight||named||/飛びながら|飛びつつ|水[平面]飛行|横[向寝]|滑空|ロール|飛行|胴体|[腹お]と?背中/.test(s)
 if(/低空/.test(s)&&!flight&&!sideSkill&&!stroke&&!/ロール|飛[んぶび]|巡航|[前進]進/.test(s))return
 if(!sideSkill&&/(?:片|[左右])(?:の)?[脚足膝]|膝[をに]|脚を矢|ブーツ|ひざ/.test(s)&&!flight&&!coasting&&!stroke)return
 if(!flight&&!stroke&&!/回避|壁キック|横へジャンプ|横ジャンプ|サイド|空中ダッシュ|[左横右]へ跳|エアダッシュ/.test(s)&&
    /回転ジャンプ|ジャンプ(?:回転|キック|ターン)|[0-9一二三]回転|度の?ジャンプ|空中(?:で)?(?:スピン|キック)|スピンジャンプ|飛び蹴り|回りながらジャンプ/.test(s))return
 if(/跳[んぶび]|ジャンプ/.test(s)&&!sideSkill&&!named&&!vivid.roll.test(s)&&!stroke)return
 if(/花火|打ち[上あ]げ|[空天]へ[昇上の]|[天真]上に|上昇/.test(s)&&!flight&&!vivid.roll.test(s)&&!sideSkill&&!stroke)return
 if(roles.axis&&!flying&&!machine)return
 if(/(?:ダブル|二段|2段).{0,3}ジャンプ/.test(s)&&!dodge&&!burst||/独楽|コマにな/.test(s)||/[一二三123]周/.test(s)&&!flying&&!vivid.roll.test(s))return
 if(/壁.{0,4}蹴.{0,10}(?:上|もうひと|高|さらに)|(?:ブレーキ|制動).{0,7}(?:効か|きかな|失敗|壊)|(?:浮か|浮い|漂い).{0,13}(?:[電燃]池|せき止|防|浮かんだ|ふら)|飛び込んで[き来]|飛んで来|回避[せし]ず/.test(s))return
 if(!/ロール|水平飛行|滑空|空中ダッシュ|横っ?跳び|キックのように/.test(s)&&/(?:片|[右左])(?:の)?[脚足](?:を|で)|(?:ドリル|コルク|栓|独楽|うずまき).{0,10}(?:ぐる|くる|クル|回)(?!りながら飛)|(?:飛[ぶび]つもり|つもりで浮)/.test(s)&&!named&&!projectile)return
 const bank=turn&&machine&&quick||flight&&/寝返|[上下]に向け/.test(s)||projectile&&turn||groups[2][0]||vivid.roll.test(s)&&!/(?:裏返|横転)/.test(s)
 if(grounded&&!sideSkill&&!named||/首を.{0,5}向け|のを[み見]て|空飛ぶ(?:船|椅子|イス|番人)|(?:漂|宙に浮)[いうか].{0,20}(?:守|塞|せき止)|飛行機[にを].{0,14}(?:眺め|バイバイ|手を振|見て)|(?:来た|くる)(?:玉|球|物|荷物)/.test(s))return
 if(/(?:手足|[腕足])を?(?:[ばバ][たタ]){1,2}|(?:立ち|[手足]を)泳ぎ/.test(s)&&!paddle&&!roles.result)return
 const alt=namedAerial(s)
 const verticalMove=jump.test(s)||vertical&&!named||['boost','flip','airkick','star','tuck','rebound'].includes(alt)
 const waterAct=stroke&&context.reachWater&&
  /[1-3一二三ひふ]と?(?:回)?[か掻]|[0-9一二三]ストローク|手で[水空]気?を[か掻]|スイム/.test(s)
 const keep=protect.test(s)||competing||extra[0]
 if(keep&&!waterAct&&!bank&&!sideSkill&&!self&&!(roles.result&&stroke&&roles.space&&!/慌て|あわて|焦っ|パニック/.test(s))&&!/滑空|水平飛行|平泳ぎ|空を泳|水泳|[一二三123]かき/.test(s))return
 const admits=[
  sideSkill||side&&air&&(quick||dodge||burst)&&!turn&&!roll||burst&&air&&groups[0][2]&&!obstacle,
  named||!verticalMove&&(flight||machine&&(quick||air||flat)||flat&&hand||vivid.glide.test(s)),
  bank||turn&&(named||flight||machine&&flat||flat&&air),
  stroke,stroke
 ]
 // A rotating jump has a vertical axis until flight posture, travel or a
 // roll is stated. Failure to take off belongs to the grounded pantomime.
 if(verticalMove&&!sideSkill&&!named&&!stroke)return
 if(alt==='airspin'&&!/滑空|飛行|ロール|水[平泳]|[翼横]|ドリル飛び|空を飛び[なつつ]|螺旋|スクリュー/.test(s)&&/くるくる|ぐるぐる|クルクル|グルグル/.test(s))return
 if(alt==='airspin'&&!bank&&!named&&!lateral.test(s)&&!flight&&!/ロール|錐|きりもみ|水平|飛行|飛[びぶん]|[前頭]へ|突っ込/.test(s))return
 if(alt==='levitate'&&!sideSkill&&!bank&&!named&&!stroke)return
 const scores=rankJet(s),none=scores.find(r=>r.key==='ground').score
 for(const {key,score} of scores){
  if(key==='ground')continue
  if(score<.19)return
  const family=keyOrder.indexOf(key)
  if(!admits[family])continue
  if(family===0&&coasting&&!side)continue
  if(family===1&&sideSkill&&/空中回避/.test(s)&&!named)continue
  if(family===0&&!sideSkill&&(turn||verticalMove||obstacle||projectile&&!side))continue
  if(family<=2&&!sideSkill&&verticalMove&&!named&&!bank)continue
  if(family>=3&&!swim&&!vivid.airswim.test(s)&&(!paddle||keep))continue
  const strong=vivid[key].test(s)||family===0&&sideSkill||family===1&&named||family===2&&(projectile||roles.axis)||key==='roll'&&named&&turn||family>=3&&stroke&&(swim||paddle)
  if(ground&&!strong&&score<.72)continue
  // Independent evidence can resolve an ambiguous training label, but
  // must pass the subject, negation and axis checks above.
  const definite=(family===0&&sideSkill&&(/空ダ(?!ン)|空中ダッシュ|エアダッシュ/.test(s)||side&&/キーパー|ジャンプ|空中|離脱/.test(s))||
    family===1&&(coasting||/滑空/.test(s))||
    family===2&&(flight||projectile||context.oneWay)&&bank||
    family>=3&&(waterAct&&roles.water||stroke&&slipped))&&!context.denial&&!context.spectator
  if(!definite&&none-model.margin*score>model.threshold){
   if(!strong||score<.37||score<none-.035&&!(coasting&&hand&&score>.48))continue
  }
  if(key==='flounder'&&(roles.arrive||!proof[4]&&!roles.result)&&!raw[14]&&!raw[15]&&!context.failure&&!/進まない|無理|失敗/.test(s))return 'airswim'
  if(family>=3&&slipped&&!noShrug.test(s)&&/距離|スタート|出発|最初|[水海]は?[抜消]|水は抜/.test(s))return 'flounder'
  return key==='roll'&&noRoll.test(s)?'glide':key==='flounder'&&noShrug.test(s)?'airswim':key
 }
}
export function jetAction(text){
 const s=text.normalize('NFKC').toLowerCase()
 const key=identifyJet(s)
 if(key)return airOptions(key==='roll'?'glide':key==='flounder'?'airswim':key,s,undefined,key)
}

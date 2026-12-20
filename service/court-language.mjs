import {courtPath} from './court-path.mjs'
// Distinguish the motion being performed, the flight of the object,
// and the response. A ball can return without another jump.
import model from './court-model.json' with {type:'json'}
import {cueRanker} from './packed-scorer.mjs'
import {courtSignals,courtWords,courtFeatures,owner as attribution,courtRelations} from './court-features.mjs'
import {courtDomain,isBasket,isNet,propelled,highThrow,isTipIn,isSmash} from './court-context.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

const rank=cueRanker(model,courtFeatures)
const observe=/(?:目で追|見届|眺め|称え|見(?:て|ながら|守|たら|つめ)|観客|応援|観戦|目撃|(?:した|決めた|外した|放った)(?:ので|から)|くれた|ところに|姿に)/
const respond=/(?:指[さ差]|拍手|手を(?:[振ふ]|[叩た]た?)|一礼|会釈|お[辞じ][儀ぎ]|ピース|大喜び|驚|びっくり|喜[ぶんび]|落ち込|土下座|謝|バイバイ|万歳|ガッツポーズ|しょんぼり|飛び跳ね|ぴょん|挨拶|ジャンプ)/
const cancel=/(?:な[し]|無[し]|禁止|封印|お休み|お預け|断念|不要|省[いく]|抜[きい]|せず|しな(?:い|く)|やらな|入れ[なず]|キャンセル|[や辞]め|(?<!受け|受|で)止め|取り消[すし]|じゃなく|ではなく|いらな|抜かし|やらず|かわりに|代わりに)/
const scoreKey=/フリースロー|ダンク|スラム|[3三]ポイント|スリー|シュート|3p|[三3]点(?:弾|投)|ジャンパー|ブザービー|スパイク|アタック|メテオ|スパイカー|ボール|球|玉|隕石|光弾/
const result=/避け|よけ|躱|かわ[しす]|受け[取と止るた]|掴[むん]|つか[んむ]|[捕取][っりるれ]|キャッチ|つか[みま]|[顔頭]で|[額顔]に|こめかみ[をに]|[顔頭]の|やりすご|通り過|受けて|抱え込|当た|直撃|命中|ぶつ|額[へにを]|眉間|見送|回避|しゃが|かが[みむん]|顔面|食ら|くらっ|すり抜|引っ込|抱[えき]|胸で|やり過ご|かすめ|セーフ|スルー|吸収|止め/
const finish=/こめかみ(?:に|を|で)|ゴツン|ぶつ|ゴ[ンツ]|どすん|ご[んつ]|顔に|顔面|眉間|額|[頭顔]で受け|命中|直撃|当た|一発|痛|仰け反|のけぞ|食ら|くら[いうっ]/
const decideCatch=/受け[と取り止るた]|つか[むんみま]|掴[むんみま]|取り込|捕[っるり球れ]|[両手胸腕]{1,3}(?:の[中前])?で(?:と[るっ]|止め|[抱取]|受け)|キャッチ|確保|[抱か]か?え|抱き[と止]|抱[きく]し|吸収|ゲット|しまうまね/
const decideEvade=/避け|よけ|回避|かわ[すし]|躱|しゃが|潜[るっ]|かが[むみん]|見送|もぐ[るっ]|屈[むん]|身を[引か]|頭を(?:下げ|引)|くぐ[るっ]|通[過りっ]|スルー|やり[過す]ご|かすめ|セーフ|逃[げが]|すり抜け/
const refusal=/(?:打た|きめな|決めな|投げ|取ら|受け(?:取ら|止め)?|捕ら|避け|よけ|かわせ|浴び|放た|撃た|回ら|跳ば|飛ば)(?:ないで|ずに?|なくて|ない$)|(?:しない|しなくて|禁止|やめて|せず|要らない|キャンセル|カット|抜きで)/
const object={test:propelled}
const both=/両手|両腕|ダブルハンド|2ハンド|ツーハンド|左右の腕|twohand/
const off=/投げない|シュート(?:せず|はしない)|頭に来て怒|キャッチ(?:コピー|フレーズ|ー)|バレエ|顔[にを].{0,3}(?:[風汗雨光]|触れ)|[風汗雨光日]が.{0,5}(?:当た|触れ)|電気|[球玉]体の|掌?で地球を支|倒立|逆立ち|拳[にを]|弓(?:を引[きくい]|矢)|[矢銃]を|(?:空中|雲)を泳|魔法陣|靴(?!下|で(?:[跳飛]|ジャンプ))|通信|タイヤ|恋愛|片思い|告白|ニュース|歌詞|英訳|言葉|読み方|ルール|原理|方法|やり方|練習法|解説|紹介|教え[てる]|何点|名前の|という名|ポスター|プリント|履[くいたて]|(?<!足を|足が|足の|脚を|脚が|地面に|床に|地に)着[くいたてる](?![地席])|脱[ぐい]|着替|ファッション|服装|サッカー|ボレー|を蹴|フットボール|ゴルフ|バット|バッター|(?:ピッチャー|投手)(?!の.{0,8}(?:球|ボール))|ドリブル|目を合わ|話をかわ|[心愛想]を受け止め|キャッチボールの投げ|(?:手渡|渡さ|丁寧に受け|手元の|手[にの]持)|トスを(?:高く|両手で)?[あ上]げ(?!てもら|て貰|てくれ|て頂)|地[面上](?:に|から)[転落]|拾[うっい](?!よう|真似|みたい)|贈り物を[も受]|見上げるだけ|ボールを持つだけ/
const gameNeg=/(?:サッカー|野球|テニス|足で|キック|バレエ|振り子|スイング|ベースボール|パスを出|ブロックに跳|[両片]手でトス|投[げ球]る側|地上で|地面に立|立ったまま|[足脚]を[地床])/
const spec=/(?:背[のが]|練習|打ち方|仕方|名前|英語|何|どれ|どっち|なぜ|どうや|ですか|ですけど|できるか|って何|どんな|写真|イラスト|スケッチ|(?:動画|映像)(?:に|を)|保存(?:でき|方法))/

export function courtVote(s){
 const ranked=rank(s)
 const best=ranked.find(r=>r.key!=='ground')
 const other=ranked.find(r=>r.key==='ground').score
 const passed=best.score>=.19&&other-model.margin*best.score<=model.threshold
 return {key:best.key,passed,score:best.score,ranked}
}
export function courtHint(s){
 if(!s||s.length>80)return false
 return courtDomain(s)
}
const incoming=s=>{
 const m=s.match(attribution)
 if(m&&m.index<25&&object.test(s.slice(m.index))&&result.test(s.slice(m.index))&&
    !/自分(?:の|で|が).*(?:放っ|決め|打[っち])|自分(?:で|が)|(?:私|僕|俺)[がは].{0,8}(?:シュート|ダンク|打つ|アタック|投げる)|(?:の顔|の額|の頭|の眉間|のほう|の方)に/.test(s))return true
 return /(?:放たれ|投げられ|打たれ|撃たれ|飛んで[来き]|飛んでくる|向かって[来き]|こちらへ|投げ込まれ|向かってくる|の流れ弾|味方のパス|を浴び|見舞われ)/.test(s)
}
export function courtSubject(s){
 if(!courtHint(s))return
 // Explicit location next to the player sets the narrator's role.
 const praise=/(?:を|に)(?:ほめ|褒め|拍手で[た称]たえ|喝采を送)/.exec(s)
 if(praise&&/(?:した|する|た|上手な)(?:人|子|選手|友達|先輩)$/.test(s.slice(0,praise.index)))return {only:'拍手'}
 const nearby=/(?:トス|ダンク|スパイク|シュート|メテオ|アタック).{0,12}(?:する|した|打[つっ]|放[つっ]|決め[るた])(?:た)?(?:友達|選手|人|相手|仲間|先輩|[弟妹兄姉])の(?:横|隣|そば|近く)で(.+)$/.exec(s)
 if(nearby&&respond.test(nearby[1]))return {only:nearby[1]}
 // Do not let the subject of a photograph or an unchosen play
 // become the performer's action. Keep the actual reaction if given.
 const spectator=/(?:チャンス|機会|番)(?:だった)?(?:なのに|でも|で|だが).{0,14}(?:選ばれ|見送|パスされ|外され|奪われ)(?:た|て|たら)(.+)/.exec(s)
 if(spectator&&/(?:崩れ|悲し|悔し|喜|[飛跳]び|拍手|驚)/.test(spectator[1]))return {only:spectator[1]}
 const m=scoreKey.exec(s)
 if(!m)return
 const before=s.slice(0,m.index),action=s.slice(m.index)
 const role=courtRelations(s),path=courtPath(s)
 if(!path.sidelines&&(role.incoming||incoming(s))&&decideEvade.test(action)&&/(?:人|相手|[選奏]手|友人|子)を見(?:ながら|つつ)/.test(before))return
 if(/(?:ブロッカー|ブロック|マーク|ディフェンス)を/.test(before)&&!role.rider&&!role.notified)return
 if(!path.sidelines&&(path.vsBlocker&&!role.notified||path.ricochet&&role.release&&!role.rider&&!role.second))return
 const player='(?:[選奏]手|友(?:達|人)?|仲間|親友|人|子|先輩|後輩|お?[兄姉]|[弟妹]|先生|メンバー|相棒)'
 const address=new RegExp('(?:[がの]決まった|[がの]できる|が出来る|が得意な|が上手な|したばかりの|(?:決め|成功し|打っ|放っ|受け止め|つかん|捕っ|かわし|よけ|し)た)'+player+'(?:さん|ちゃん|たち)?(?:に|へ|を)').test(action)
 if(/セッター|トス/.test(before)&&/(?:[跳飛]ん|ジャンプ|打ち込|スパイク|叩|強打)/.test(action)&&!role.rider)return
 if((incoming(s)||role.second&&role.incoming)&&(result.test(s)||role.took)&&!address&&!role.notified&&!/(?:人|子|彼|彼女|友達|友人|後輩|相手|選手)(?:[にを]|の方)/.test(action))return
 const stop=cancel.exec(action)
 let own,other=false
 if(stop&&stop.index<=9&&!/(?:球|ボール|シュート|パス|打球)を(?:[両片]手で|胸で|[がし]っかり)?止め/.test(action)&&!/代わりに.{0,12}(?:ダンク|スパイク|シュート|メテオ)/.test(action)&&!/(?:回転|spin|キャッチ[でが]き|よけ|避け|意思|投げた|失敗|戻|無重力)/.test(action.slice(0,stop.index))){
  own=action.slice(stop.index+stop[0].length)
 }else{
  other=address||/(?:[がは](?:うまく|見事に|きれいに)?(?:決め|打っ|放っ|撃っ|やっ)た|による)$/.test(before)&&!/(?:自分|[私僕俺]|わたし)[がは]/.test(before)||path.sidelines||role.notified||attribution.test(before)&&!/(?:相手の(?:頭|真)?上から|魔王の(?:隕石)?魔法を|のように|のつもりで|[をが]真似|を再現|になりき|になって|に向け|を狙|へのパス|自分(?:が|は|で)|声援|応援|友達と|一緒)/.test(s)||
   /(?:見(?:て|た|守)|を観|のを見[たて])/.test(action)&&!/(?:見てもら|見てほし|見て欲|見てく|見せ|見ていな|見てな|誰も|客席|観客が|見ていたら|見てたら|見てから)/.test(action)
  if(!other||!address&&!role.notified&&result.test(action)&&!observe.test(action)&&!/(?:の顔|の額|の頭|の眉間|が直撃した人|に[当ぶ]|[をに]見て|人に|選手に)/.test(s))return
  own=action.replace(/^ジャンプ/,'')
 }
 const r=respond.exec(own)
 if(r)return {only:own.slice(r.index)}
 return {error:other?'演じる人はどんな反応をしますか？　「拍手する」「びっくりする」などを足せます。':'その動作を外します。ほかに入れたい動きを教えてください。',choices:[]}
}

function last(pattern,s){
 return [...s.matchAll(new RegExp(pattern.source,'g'))].at(-1)?.index??-1
}
// A failed attempt is evidence for what happened afterwards. Keep a
// near miss separate from an actual blow. A face can be the target of
// a ball that the actor ultimately caught.
export function incomingRole(s,defaultKey){
 const a=s.replace(/(?:飛び|振り)抜け/g,'')
  .replace(/(?:よけ|避け|受け(?:止め)?|キャッチ|つか|取|捕|回避|かわ|躱)(?:[むんるりれしっがすたで]?){0,3}(?:[ずな]|はず|つもり|でき[ずな]|損|[そし]こ|失敗|られず|たのに|しな|せず|[遅おく]れ|よう[とに]|きれ[ずな]|切れ[ずな]|てな|たけ[どれ]|る前|と見せ)/g,'')
  .replace(/(?:顔|額|頭|眉間|鼻)(?:面|先)?(?:[にをがで])?(?:当た[りる]|直撃(?:し|する)?|ぶつか[るり]|命中|食ら[いう]|受け|止め|キャッチし)(?:かけ|まえ|前|そう|寸前|直前|手前|らな|そうに|かと思|ると思)/g,'')
 const caught=last(decideCatch,a),duck=last(decideEvade,a),hit=last(finish,a)
 if(/(?:[顔頭額]|眉間)(?:面)?で(?:受|ヘッド|止|キャッチ)|顔面(?:レシーブ|キャッチ|ブロック|セーブ)/.test(a)&&!/(?:する[つふ]|する[手瞬]|しそう|する前|と(?:思|見せ)|寸前|直前)/.test(a)&&hit>=duck)return 'face'
 if(duck>=0&&duck>hit&&duck>caught)return 'evade'
 if(/顔面(?:レシーブ|ガード|キャッチ|ブロック)|(?:顔|頭|額)(?:面|部)?で(?:受|ヘッド|止|キャッチ)|(?:[額顔頭]|眉間).{0,5}(?:さす|押さえ)|(?:避け|回避|よけ)(?:きれず|きれな|切れな|失敗|損ね|られず)/.test(s)&&caught<0)return 'face'
 if(caught>=0&&caught>duck&&(caught>hit||/(?:受け|キャッチ|捕|取|つか|掴).{0,6}(?:胸|成功|しっかり)/.test(a.slice(caught))))return 'catch'
 if(hit>=0&&hit>=Math.max(caught,duck))return 'face'
 if(defaultKey&&['catch','face','evade'].includes(defaultKey))return defaultKey
}
export const turning=/回転|[ま回]わ?[りっる]|スピン|周|ひね[っりる]|捻[っりる]|旋回|360|くるり|ぐるり|くるっ/
export const spinOff=/(?:回転|ひねり|スピン|旋回)(?:とか|など)?(?:は|を)?(?:なし|無し|抜き|しない|禁止|やめ|不要|せず|を外|しなく)|(?:回[らさ]|ひねら)(?:ない|ず|なく)/
export function turnWords(t){
 const s=t.replace(/ひと(?:回り|回転|まわり|周)/g,'一周').replace(/(?:[一二三四五六七八九0-9]+)周(?:年|間)/g,'')
 if(spinOff.test(s))return null
 if(!turning.test(s))return
 const right=/(?:右|時計)(?:回[転り]|[方周]|[へにを]?[向曲]?か?[っい]?て?(?:[一1]回|[一1]周|回[りるっ転]|周[りるっ]|スピン|ひね|くる|ぐる|360))|(?:回転|スピン|回るの|回り方|回すの)(?:は|を)?右/
 const left=/左(?:回[転り]|[方周]|[へにを]?[向曲]?か?[っい]?て?(?:[一1]回|[一1]周|回[りるっ転]|周[りるっ]|スピン|ひね|くる|ぐる|360))|(?:回転|スピン|回るの|回り方|回すの)(?:は|を)?左|反時計/
 if(/(?:[2-9二三四五六七八九]|10)(?:回転|周)|[47]20度|180度|半回転|半周/.test(s))return false
 if(left.test(s))return 'left1'
 if(right.test(s))return 'right1'
 if(/回転|スピン|[一1]周|360|ひねり|くる[りっ]|ぐるり/.test(s))return 'right1'
}
export function shotSide(s){
 if(both.test(s)&&!/両手(?:で)?(?:受け|つか|掴|キャッチ|抱え|[取止]る)|両手(?:で|を)?(?:手を)?振/.test(s))return 'both'
 if(/(?:利き[手腕]|打つ手|決める手)(?:は|が|を)?左|サウスポー|左(?:の)?(?:ダンク|(?:ジャンプ)?シュート|スパイク|アタック|手首)|左(?:利き|腕|の[手掌]|掌|手|で|から(?:の|打|投))|レフティ/.test(s))return 'left'
 if(/右(?:利き|腕|手|の手|で|から(?:の|打|投))|片手|ワンハンド/.test(s))return 'right'
}
export function courtPace(s){
 if(/速[くいめ]|急いで|素早|すばや|早[くめい]|機敏|俊敏|一瞬で|さっと|ぱっと|パッと|すぐに[飛跳]|キビキビ|きびきび/.test(s)&&!/球が速い|とても速い球|速い球|球の速さ|速いパス/.test(s))return 'fast'
 if(/ゆっくり|のんびり|(?<!フリー)スロー(?:で|に|モーション)?(?!イング)|じっくり|遅[くいめ]|ゆったり/.test(s))return 'slow'
}
export function courtHeight(s){
 if(/(?:低[めいく]|小さ[くめい]|控えめ|軽[いくめ])/.test(s))return 'soft'
 if(/(?:[空天]高く|ハイジャンプ|高[めいく]|[大お]きく(?:[飛跳]|ジャンプ)|できる限り高|高さのある|一番高)/.test(s))return 'strong'
}
export function courtHold(s){
 if(/長[めいく]|しばらく|長時間|たっぷり|留ま|とどま|じっくり[浮た]|いつまでも|長居|ずっと/.test(s))return 'long'
 if(/短[めくい]|ちょっとだけ|少しだけ|一瞬|一拍|すぐ(?:に)?[降下放投]/.test(s))return 'short'
}
export const gentle=/(?:そ[っう]と|柔らか|やわらか|ソフト|ふわ[っり]|静か|音(?:もなく|を立てず|を出さず)|しずか).{0,6}(?:降|着地|足|おり)|(?:着地|降りる|降り方|下り方|[足脚][がを]着[くい]).{0,6}(?:[や柔]わ?らか|そっと|ソフト|静か|ふわ)/
export function replySide(s){
 if(/左(?:手|の手|[がをにへ]|側|方向|の方|下)/.test(s))return 'left'
 if(/右(?:手|の手|[がをにへ]|側|方向|の方|下)/.test(s))return 'right'
}

export function courtAction(text){
 const s=courtWords(text)
 if(!courtHint(s)||off.test(s)||/着地条件|飛べる|ロゴ|ステッカー|イラスト|ボールペン|どうやって|ゴールデン|着て|(?:の|を)撮(?:[っる]|影)|カメラ(?:マン|で狙う)|(?:動画|映像|写真)に[収お残撮]|やってみた人|見せてくれ/.test(s))return
 if(blocksMotion(s)&&!spinOff.test(s))return
 const c=courtSignals(s),path=courtPath(s)
 if(c.printed||c.symbolic&&!(c.projected&&c.release||highThrow(s)))return
 const {key,score,passed}=courtVote(s)
 const slam=c.dunkShot||isTipIn(s)||/スラム(?!街|映画|の話)/.test(s)
 const net=isNet(s)
 const over=c.overNet&&!slam&&!c.basket&&!c.shoot&&(!c.targetBall||c.smash)
 const sport=c.hardBall||slam||isSmash(s)||over||net&&(!/アタック/.test(s)||c.volleyball||c.leap||c.windup||c.smash||/速攻|アタック[!。]*$/.test(s))||c.netGame
 const spell=highThrow(s)
 const acted=/(?:を|で)?(?:打った|放った|投げた|決めた|投げて|撃った|シュートした|スパイクした|ダンクした|攻撃した|叩きつけた)/.test(s)
 const back=path.ricochet||/(?:フリースロー|ジャンパー|スリーポイント|アタック|隕石|光の玉).{0,28}(?:返[っさり]|戻[っり]|反射|弾かれ)/.test(s)||/(?:メテオ|隕石|光[球玉]).{0,23}(?:返され|返って|戻って|跳ね返|反射)/.test(s)||/(?:ダンク|スパイク|シュート|アタック|スリー).{0,7}(?:外[しれ]|弾かれ)/.test(s)||c.returnBall&&/(?:跳ね?返|戻[っるり]|返[っるり]|リバウンド|反射|[帰か]って|弾[かい]|ブーメラン|跳弾)/.test(s)||
  /(?:ダンク|スパイク|投げ|放っ|[打撃]っ|決め|アタック|シュート).{0,19}(?:した|[ただ]ら|自分(?!に向かって)|のに|後|あと|落ち|失敗|からの|着地|跳ね|ブロック|球が|壁|まさか)/.test(s)
 const final=incomingRole(s,key)
 const response=path.dipsUnder||path.onFace||path.airborneGift||object.test(s)&&(result.test(s)||c.took)||c.comes&&(c.retreat||c.gather||c.hitPoint)
 const reply=['catch','face','evade'].includes(key)
 const source=incoming(s)||/(?:キーパー|こぼれ球|敵|のパス|の[方前]に来|頭を狙|味方|ゴール前|スパイクを(?:避|か|つか|捕|受|よ)|シュートを(?:避|か|つか|受|よ|取|[抱捕]))/.test(s)
 const ownerAction=slam||/スパイク(?:を)?(?:打|決|放)|アタック(?:を)?(?:決|打|仕掛)|トス.{0,14}(?:打|強打|たた|叩)|シュートを放|シュート(?:する|した)/.test(s)
 // Resolve attribution before treating a named sport as an owner's
 // action. An opponent's throw can serve as the cue to react.
 const sentByOther=c.second&&final&&!c.rider&&!(c.volleyball&&isSmash(s)&&!/(?:顔で|直撃|キャッチ|当た|[避よ]け)/.test(s))
 const receiver=!path.ricochet&&!(back&&(isBasket(s)||spell)&&!sentByOther)&&(sentByOther||!isSmash(s)&&(c.otherReturns&&!ownerAction||source&&!back||!(sport||spell||c.longBall||isBasket(s)||c.triple)||reply&&passed&&!acted&&!back&&!(ownerAction||spell)))
 if(receiver&&final&&(response||reply&&passed&&object.test(s))){
  if(!propelled(s)&&!c.hitPoint&&!c.face&&!(c.gather&&c.comes))return
  if(!passed&&!(object.test(s)||c.comes)&&(score<.38||!c.hitPoint))return
  return receive(s,final)
 }
 if(gameNeg.test(s)||spec.test(s)&&!sport&&!spell||refusal.test(s.slice(Math.max(0,s.search(scoreKey))))&&!spinOff.test(s)&&!back)return
 const launch={twin:'dunk',dunk:'dunk',spike:'spike',shot:'shot',comet:'comet'}[key]
 let id=launch
 if(slam)id='dunk'
 else if((net||over||isSmash(s))&&(!c.magic||c.volleyball))id='spike'
 // Releasing a ball toward the basket and pushing it through the rim
 // have different end effectors even when both start high in the air.
 else if((isBasket(s)||c.basket&&/放[つっちて]|投げ|山なり|放物線/.test(s))&&!spell)id='shot'
 else if(spell)id='comet'
 if(id==='comet'&&!spell)return
 if(id==='shot'&&!isBasket(s)&&!c.basket&&!c.target&&!c.triple&&!c.shoot)return
 const named=sport||spell||c.longBall||c.triple||isBasket(s)||!c.other&&net&&passed&&key==='spike'||/^(?:スリー|ジャンパー|スパイク|[三3]点シュート|フリースロー|シュート|ダンク|速攻|アタック)[!。]*$/.test(s)
 if(!id||!named&&!passed||!named&&!c.basket&&!c.target&&!c.volleyball&&!c.magic&&!c.summon&&!c.comet&&!c.arc)return
 if(!named&&(c.note||c.fixed||c.veto||c.other||!c.throw&&!c.smash&&!c.closeBall&&!c.shoot&&!c.distant))return
 if(!named&&id==='comet'&&!c.skyBall&&!c.flying)return
 const head=s.split(/(?:外した球|外れた|外したボール|返され|反射され|がボードから|が壁から|[がを]反射|が[跳は]ね|自分(?:に|の)|に当たっ|たら|なのに|戻っ|返っ|が跳ね|が落ち|[、。]からの|したあと)/)[0]
 const side=shotSide(head)
 const spin=turnWords(head)
 if(spin===false||spin&&!['comet','dunk'].includes(id))
  return {error:'空中で回るときは、ダンクか光の玉で左または右に1周を選べます。',choices:[]}
 if(side==='both'&&id==='spike')return {error:'スパイクは片手で打つ動きです。右手か左手を選べます。',choices:[]}
 const hand=id==='dunk'?(side??(key==='twin'&&passed&&both.test(head)?'both':null)):id!=='comet'&&side==='left'?'left':null
 const rate=courtPace(head),height=courtHeight(head),hold=id==='comet'&&courtHold(head)
 const recoil=final&&(back||acted&&response)&&!/(?:[見目]で追|見送るだけ|顔を上げ|スパイクが決ま|キャッチしてから|受け取って(?:から)?[投打]|手首|片手を[下さ]げ)/.test(s)?final:null
 const boundary=s.search(/(?:[返戻]|跳ね|はね|反射|[頭顔額]に|直撃|[避よ]け|ゴールから|リムから|[左右](?:に|へ|側に|の方に)(?:しゃが|かが|[避よ]け|かわ)|[左右]手で[額頭])/)
 const suffix=s.slice(head.length)||(boundary>=0?s.slice(boundary):'')
 const look=recoil&&recoil!=='catch'&&replySide(suffix.replace(/(?:左|右)(?:手|の手|腕)で(?:ダンク|スパイク|ジャンプシュート|シュート|放|投|決|打)/g,''))
 return {motion:'routine',plan:id,...look&&{look1:look},...hand&&hand!=='right'&&{hand1:hand},...rate&&{rate1:rate},...spin&&{spin1:spin},...height&&{size1:height},...hold&&{hold1:hold},...gentle.test(s)&&{landing1:'soft'},...recoil&&{recoil1:recoil}}
}

function receive(s,role){
 const rate=courtPace(s)
 return {motion:'routine',plan:'receive',...role!=='catch'&&{recoil1:role},...role!=='catch'&&replySide(s)==='left'&&{look1:'left'},...rate&&{rate1:rate}}
}

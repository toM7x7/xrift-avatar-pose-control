// What moves in the sentence? A flying prop is often the *object* of
// the performer's action. A simile, on the other hand, casts the performer
// as the prop. Preserve the target of the request when the roles are clear.
const role=/(?:役|側|の方|みたい|なりき|気分|つもり|のよう|変身|になっ|になる|に生まれ変わ)/
const prop=/(?:ボール|ヨーヨー|気球|風船|飛行機|ドローン|ロケット|紙(?:飛行機|ひこうき)|輪っか|鳥|帽子|石|おもちゃ|羽根|雲|火の玉|炎|球体|物体|玉|人形|ぬいぐるみ|スーパーボール|花びら|ホログラム|アイコン|ウィンドウ|ウインドウ|メニュー|コントローラー?|リモコン|スイッチ|ボタン|パネル|表示板|モニター|画面|オーブ|シャボン玉)/
const aerial=/(?:バウンド|跳ね|はねる|弾[むんま]|浮い|浮[遊上か]|ホバ|漂[うっい]|飛[ぶびん]|空中|回転|スピン)/
const actOnProp=/(?:目(?:だけ)?で追|見つめ|見上げ|見送|見守|見ながら|観察|受け止め|キャッチ|(?:指|ゆび)(?:を|で)?[さ差指]|タッチ|タップ|撮影|眺め|手を振|手を伸ば|包[むみん]|掴|つか[みむん]|振り回|投げ|(?:弾ま|跳ね|バウンド|空中で回転|スピン|飛ば|浮遊)させ)/
const grip=/(?:[手掌]の[ひ平]ら?|手のひら|両手|右手|左手|片手|手|片[腕]|腕)?(?:で|を)?(?:受け止め|受け取|つか[みむん]|掴[むん]|キャッチ)/
const indicate=/(?:(?:の|を)?(?:人差し指|指(?:先)?|ゆび)(?:を|で)?[さ指差][すしせ]|指[しさ差]|タッチ|(?:ボタン|スイッチ|キー)を?押|タップ)/
// A floating object is a target. Preserve the actor's hand side and
// offer an editable reach. Finger articulation is not part of this pose.
export function interaction(s){
 const object=prop.exec(s)
 if(!object||!aerial.test(s)||role.test(s.slice(object.index+object[0].length))||
    /(?:してから|ジャンプして|蹴|飛びつ|次に|そしたら|最後|を持って|離れたく|片足|撮影|てから|渡し|回し|落と)/.test(s))return
 const command=s.slice(object.index+object[0].length)
 if(!/(?:を|へ|に)/.test(command))return
 const point=indicate.test(command)
 if(!point&&!grip.test(command))return
 if(/(?:しな|せず|やめ|禁止|しない|なくて|振[りるっ]|拍手|お辞儀|踊|腕立て)/.test(command))return
 const side=s.match(/([左右両])(?:の)?(?:手|腕|人差し指|指先)/)
 return side?({左:'left',右:'right',両:'both'})[side[1]]:point?'right':'both'
}


export function propulsion(s){
 return /(?:背中|両足|両脚|靴|足[元下]|[足靴]の裏)(?:に|には|の)(?:小さな|小型の?)?(?:ロケット|ドローン|ジェット|ブースター|エンジン|羽|翼)/.test(s)&&
  !/(?:を(?:見|眺め)|に(?:手を|乗)|が(?:飛|跳|降|落|止ま)|を(?:飛|浮か)|見[えつ]|見送|眺め)/.test(s)
}

// Physical synonyms are canonicalized only before classifying a motion.
// Preserve the original wording for the user's text and story.
export function airVocabulary(s){
 return s.replace(/ブーツ|長靴|くつぞこ|革靴|バレエシューズ/g,'靴')
  .replace(/([左右])の靴/g,'$1足の靴')
  .replace(/マグネット/g,'磁石')
  .replace(/(?:同じ|同種の|同じ磁)[極](?:どうし|同士)/g,'同極の反発')
}

// "A spinning thing" can be the requested role when the motion is
// described through to its end with no other action or observer present.
export function asObject(s){
 // A person shaped like a star is the performer. A star that the
 // performer merely watches is scenery.
 if(/(?:人[型形]|人間|人の形)の?星/.test(s)&&/(?:手足|両手|腕|両脚)/.test(s)&&!actOnProp.test(s))return true
 return /(?:空中|ジャンプ|跳躍|飛行|浮遊|回転|上昇|落下|飛び出し)(?:中|している|する|した)?の?(?:ボール|硬貨|コイン|輪|玉|風船|気球|人形|羽根|ドローン)(?:が|は)/.test(s)&&
  /(?:[一二12]周|回転|上下逆|後ろ宙|前宙|スピン|静止)/.test(s)&&
  !actOnProp.test(s)&&!/(?:見|眺|受け|驚|感動|応援|自分|みんな|ぼく|僕|私|どう|なぜ|理由|何度|何回|調べ)/.test(s)
}

// An altitude is not always the performer's location. A case particle
// can point to a target, a destination or an addressee instead.
export function hasAirborneActor(s){
 // The speaker may be ahead of a recipient, in contrast with an airborne
 // recipient: 浮いている自分から友達に vs 浮いている友達に.
 return /(?:自分|こちら|僕|私|ぼく|わたし|俺)(?:から|は|が|も)|(?:浮い|浮かん|浮き(?:上がっ)?|浮遊し|滞空し|漂っ|ホバリングし)(?:ながら|たまま|て(?!い?る)|つつ)|(?:飛び|ジャンプ)ながら/.test(s)
}
export function otherFlight(s){
 const follows=/(?:地上に|地面に|空中で|宙に|上空|重力|ホバ|浮[い遊か]|空から|滞空|空に)/
 if(!follows.test(s))return false
 // Something arriving from the air can be the stimulus. A return shot,
 // a named airborne response, and an impersonation need the next pass.
 if(/(?:お返し|やり返|撃ち返|返し|たふり|気分で|つもりで|なりき|のように|自分も|私も|僕も)/.test(s))return false
 const victim=/(?:上空|空中|空|宙)から.{0,15}(?:撃たれ|放たれ|打たれ|発射され|狙われ|降って[きく]|落ちて[きく]|飛んで[きく]|投げられ|(?:の)?(?:ビーム|光線|弾丸|ミサイル|レーザー)(?:で|に|を)|矢が|弾が)/
 // A leading location can be shared. Seeing someone in the air
 // doesn't assign the motion to them unless they also act on us.
 const other=/(?:[子人客友]|友達|友だち|先輩|先生|だれか|誰か|ペット|相棒|仲間|敵|彼女?|ロボット|動物|相手)(?:が|は|に(?=呼ばれ|挨拶され|手を振られ))/
 const subject=other.exec(s)
 const arrival=/(?:手を(?:振|ふ)|合図|挨拶|声をかけ|呼びかけ).{0,5}(?:くれた|くれる|もらった)/
 const addressed=subject&&/(?:手を[振ふ]|挨拶|合図|声をかけ).{0,5}(?:ので|から|たら|けど)/.test(s.slice(subject.index))
 const incoming=addressed||arrival.test(s)||!!subject&&/(?:私|こちら|こっち|僕|自分|俺)(?:に|へ|を(?=狙|撃|呼|攻撃))|呼ばれ|手を振られ|挨拶され/.test(s.slice(subject.index))
 if(incoming&&subject&&!hasAirborneActor(s.slice(0,subject.index))&&
    !/(?:自分|こちら|僕|私|こっち|ぼく|わたし|俺)(?:は|が|も).*(?:跳|浮|空中|ホバ|滞空)/.test(s))return true
 if(hasAirborneActor(s))return false
 const thing=/(?:[紙玉球物船]|ボール|風船|ドローン|飛行機|ひこうき|オブジェクト|靴|杖|指輪|帽子|傘|財布|スマホ|ケータイ|ピザ|ぬいぐるみ|人形|ロケット)(?:だけ|のみ)?(?:が|は)(?:無重力|反重力|浮遊|空に飛|宙に浮|上空|飛び去)/
 return victim.test(s)||incoming||thing.test(s)
}
export function airborneTarget(s){
 const actor=/(?:自分|こちら|僕|私|わたし|俺)(?:が|は|も)(?:.{0,7})(?:滞空|浮|飛び|ホバリング|空中で)|(?:浮[きいか]|浮遊し|漂い)(?:てい?|び)?ながら/
 if(actor.test(s))return false
 if(/(?:滞空|ホバリング|浮遊)(?:中の|してい?る|した).{0,6}(?:人|方|仲間|先生|選手|相手|敵|子|お客さん|キャラ)(?:に|へ)(?:向かって|めがけて)/.test(s))return true
 if(/(?:飛行機|宇宙船|ロケット|円盤|気球)(?:に|へ)(?:乗る|乗り込む|入る)(?:前|直前)/.test(s)&&
    !/(?:上空|浮遊|ホバ|滞空|空中|飛び|ジャンプ|跳)/.test(s))return true
 return /(?:空|空中|上空|天|宇宙|頭上)(?:に|へ)(?:向かって|向けて|目掛け|めがけ|狙い)(?=.{0,12}(?:[腕手]|合図|挨拶|撃|打|投|放|光|弾|ビーム|攻撃|術|技|波|叫|呼|射))|(?:上空|空中|空|宙)(?:を|に)(?:通過す|通|進|飛|浮か|飛んでい|流れ|漂)(?:んでい|ってい)?[ぶるぐ](?:飛行機|機体|船|人|子|鳥|ロケット|光|星|風船|ドローン)(?:に|を|へ)|(?:浮遊|滞空|ホバリング)(?:してい?る|中の).{0,6}(?:に|を|へ)(?:地上|地面|床)から/.test(s)
}
export function propInMotion(s){
 if(/(?:腕|指|手|ペン)(?:一本|[一1]本|だけ|先|の動き|を使って|で).{0,14}(?:[輪円丸字線星]|図形|ハート|文字).{0,6}(?:描|か[いく]|作)/.test(s))return true
 if(/(?:立ち止ま|止まったまま|じっとして|形のまま立|ポーズのまま立|立ち姿|ポーズだけで)/.test(s)&&!/(?:てから|飛び|跳ん|浮[いかき遊]|無重力|反重力|ホバ|滞空|着地|空中に|空中で)/.test(s))return true
 // A prop underneath the performer's feet may describe their means
 // of propulsion. With no other actor it is not the thing to puppeteer.
 if(!aerial.test(s))return false
 // An airborne target or obstacle does not lift the performer.
 if(/(?:上空|空中|宙|浮[遊いか]|漂).{0,12}(?:看板|標的|的|的当て|飛行船|円盤|目標物|風船|ドローン|岩|ボール)(?:を|に|へ)(?:向かって|めがけて|狙って)?[^。、]{0,12}(?:押し返[すし]|投げ返|打ち返|押しや|撃ち落|狙[ういっ]|撃[つちっ]|光線|ビーム)/.test(s)&&
    !/(?:自分|私|僕|俺)(?:も|が|は).*(?:浮|跳|空中)|(?:ながら|たまま|つつ)/.test(s))return true
 if(propulsion(s))return false
 if(/(?:手|指|肩|腰|腕|足首)(?:だけ)?で.{0,12}(?:バウンド|スピン|浮遊|回転)させ/.test(s))return true
 if(/(?:音|歌|リズム|ビート|話|気持ち|気分|心)(?:だけ)?(?:が|を)(?:弾|はず|バウンド|浮)/.test(s)&&
    !/(?:ジャンプ|離陸|空中|踏み切)/.test(s))return true
 if(/(?:空気を読|周[囲り]から|クラスで|場違い|仲間から).{0,9}浮(?:く|いた|いて|かれ)|浮いた(?:やつ|奴|存在|人|感じで気まず)/.test(s))return true
 const thing=prop.exec(s)
 if(!thing||role.test(s.slice(thing.index))||!actOnProp.test(s))return false
 // Someone jumping *to catch* a prop is still doing the jump.
 if(/(?:自分|私|僕|俺)(?:は|が|も).*(?:跳|ジャンプ|宙返り)|(?:ジャンプ|宙返り)して.{0,13}(?:取|受|つか|キャッチ)/.test(s))return false
 return /(?:を|に|が|のほう|だけ|へ)/.test(s.slice(thing.index+thing[0].length))
}

// Fronted audience clauses set the scene, unlike applause described *after*
// a trick. Keep the timing and actor markers until their scope is known.
export function performerPart(s){
 const scene=s.match(/^(?:みんな|みなさん|皆|全員|友達|観客|観衆|客席|会場|客|周囲|周り|仲間|ファン|友人)(?:たち)?(?:が|は|の|からの)(?:盛大な?|大きな)?(?:拍手|手拍子|歓声|応援|声援|喝采)(?:を?(?:し[てる]|している|してる|する|送る|送っている|くれる|[上あ]げ(?:る|ている|てる)|おくる)|に包まれた|が響く|が続く|の)?(?:なか|中)(?:で|を)?[、,。]?(.*)$/)
 return scene?.[1]||s
}
export function onlooker(s){
 return /(?:した|する|った|た)のは(?:助手|先輩|相手|友達|仲間|生徒|彼女?|あの人|[他別]の人|家族|妹|姉|兄|弟)(?:で|[、。]|$)/.test(s)||
  /(?:隣|近く|あそこ|前|横|向こう|となり)の(?:子|人|選手)(?:の|が|は)|(?:妹|姉|兄|弟|母|父|後輩|助手|同僚|推し|あの人|あいつ|友だち)(?:が|は|の(?!前))/.test(s)
}

// Adverbs and nearby numerals can belong to atmosphere rather than
// movement. Resolve clauses before the classifiers see a stunt or reaction.
export function motionText(text){
 const normalized=text.normalize('NFKC').replace(/[\s「」]/g,'')
  // Strip an occasion only if a separate sentence requests a pose.
  // Requests for an image or a description of it remain out of scope.
  .replace(/(?:立て直|持ち直|止め直)せず(?=.{0,10}(?:焦|慌|パニック|怖|困|悔|失敗|あわて))/g,'バランスを崩して')
  .replace(/(?:ホバリング|浮遊|滞空)(?:中|の間)(?:は|に)何もしない(?=[。、,→⇒]|$)/g,'浮遊中は静止')
  .replace(/(?:空中(?:で)?の待機|空中にいる間)/g,'空中待機')
  .replace(/(?:集合|記念)?写真に[映写]り(?:こ|込)(?:んで|みながら)/g,'みんなに見えるように')
  .replace(/詠唱を?(?:終え|済ませ)て(?=.{0,10}(?:魔法|詠唱|術|召喚|攻撃|弾|光|気功|ビーム))/g,'詠唱しつつ')
  .replace(/^.{0,12}(?:記念|集合|合成|卒業|プロフィール|宣材)写真(?:にしたい|のために|用に|を撮るので|用のポーズ)(?:です)?[。!、,]+(?=.{2})/,'')
  // Don't confuse a cautious landing with "don't jump".
  .replace(/着地(?:を|に|で)?失敗しないよう(?:に)?(?:注意(?:して|する)|気を[つ付]け(?:て|る))?$/,'そっと着地')
  // A mid-sentence exclamation ends the predicate. Keep the stop when
  // segmenting consequences. A trailing exclamation is only emphasis.
  .replace(/([ただるうてんいめ])!+(?=[^!?、,。])/g,'$1。')
  .replace(/[!?]/g,'').replace(/[。]+$/,'')
  .replace(/(?:、|,)?(?:お願い(?:します)?|よろしく|頼む)$/,'')
  .replace(/(?:足|靴|爪先|つま先|脚)(?:を|が)?(?:床|地面|地上)(?:に|には)(?:着け|つけ|触れさせ|接触させ)ずに?(?=.{0,10}(?:漂|浮[いう遊か]|舞い|ホバ))/g,'宙で')
 return performerPart(normalized)
}

// These descriptions give a take-off or a loss of support without
// saying "jump". They let the model compare all compatible motions.
// Exclude a held object, single lifted foot or a seated performer.
export function implicitFlight(s,c){
 if(!c.feet||/(?:片[脚足]|片方の|[左右]の?[足脚]|座[りるっ]|椅子|いす|ベンチ|寝|横にな|仰向け|腹筋|体操|ストレッチ|人形|置[きくい]|持ち上げ)/.test(s))return false
 const both=/(?:両|二本の|2本の)(?:足|脚|ひざ|膝)/
 if(both.test(s)&&/(?:胸|お腹|あご|顎|額|おでこ)(?:の近く|の高さ)?(?:へ|まで|に)/.test(s)&&/(?:逃|退避|避け|引[きっ]|危な|熱|冷た|ひや|アツ|とっさ|すばや|慌て|かわす|急い)/.test(s))return true
 return /(?:靴(?:底|の裏)?|足の裏|両[脚足]|つま先|かかととつま先)(?:が|は|も|を).{0,4}(?:地面|地上|床|大地)(?:から|を).{0,6}(?:離れ|はなれ|遠ざか|遠の)/.test(s)&&
  !/(?:離れ|はなれ)(?:ない|ず|なく)|片足|左右交互|行進|歩[いくき]|立ち[上あ]が|靴を脱/.test(s)
}

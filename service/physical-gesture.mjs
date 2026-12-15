// Map the requested gesture in a scene to an editable performance. A prop
// can suggest an action but shouldn't make the solver invent a prop or a walk.
export function physicalGesture(text){
 const s=text.replace(/[。!?]+$/,'').replace(/片方の手/g,'片手')
 if(/拒否|禁止|[な無]し|せず|ない|ぬよう|以外|ずに|欲しくな|やめ|写真|英語|方法|手順|計算|教え|説明|動画|撮影|保存|断る|断って|キャンセル|翻訳|書いて|やらず|[0-9]|何回|意味|逆立ち|片足|片脚/.test(s))return
 if(/(?:てから|そして|けど|次に|たら|続けて|最後|ジャンプ|お辞儀|踊|走(?:っ|り|る(?!車|タクシー|バス|電車|列車|人))|飛び|跳|土下座|だんだん|そのあと|途中|切り替)/.test(s))return
 const rate=/ぱっ|パッ|さっ|サッ|ばっ|バッ|素早く/.test(s)?'fast':/ゆったり|ゆっくり/.test(s)?'slow':null
 const size=/大きく|思いっきり/.test(s)?'strong':/小さく|少しだけ/.test(s)?'soft':null
 const movement=(plan,controls={})=>({motion:'routine',plan,...rate&&{rate1:rate},...size&&{size1:size},...controls})
 // Two different levels of intent. Preserve the receiving hand, even when
 // the prompt names the giver first. Never swallow a second body action.
 const receive=s.match(/(?:[荷手]物|贈り物|プレゼント|花束|箱|ボール|お土産|小包|賞状)(?:を)?(両手|左手|右手)で受け取(?:る|って|ろう)(?:とする|みたいな|ような)?(?:仕草|動き|ポーズ|感じ|ジェスチャー)?$/)
 const forward=/(?:前|向かい|目の前|相手|正面|そちら|こちら)(?:の|に|へ)/.test(s)&&!/(?:上|後ろ|横|下|斜め|頭|背中|背後|天井|左右)/.test(s)
 const extend=forward&&s.match(/(片手|両手|左手|右手)を(?:すっと|スッと|そっと|ゆっくり|前に|まっすぐ)?伸ば(?:す|して)(?:ください|ほしい)?$/)
 const reach=extend||s.match(/(片手|両手|左手|右手)を(?:そっと|ゆっくり|前に|相手に|まっすぐ)?(?:差し出|さしだ|差し伸ば)(?:す|して)(?:ほしい|ください|仕草)?$/)
 if((receive||reach)&&!/(?:ながら|振[るりっ]|伸び|上げ|下げ|折り|曲げ|蹴|向いて)/.test(s)){
  const hand=({'両手':'both','右手':'right','片手':'right','左手':'left'})[(receive||reach)[1]]
  return movement('reach',{hand1:hand})
 }
 if(/(?:聞き役|相づち|相槌|合いの手)/.test(s)&&/(?:うん[、,]?うん|頷|うなず)/.test(s))return movement('nod')
 if(/(?:両腕|袖|両手|左右の腕)(?:を|で|は|が)/.test(s)&&/(?:広[げが]|開[いく]|ひら[いく])/.test(s)&&/(?:両側|翼|羽|扇|花びら|見立て|真似|まね)/.test(s)&&!/(?:上げ|振[るっ]|腰|膝|足|曲げ|ながら|立[つっ]|踊|揺|ゆれ|揺ら|バランス|構え|飛|雲|閉じ|下ろ)/.test(s))return movement('open')
 if(/[左右](?:手|腕)|手を|脚を|腰を|首を|足を|ながら(?:手|腕)/.test(s)&&!/^両手を/.test(s))return
 if(/^(?:両腕|両手|腕)を(?:ぱっ|パッ|さっ|サッ|ばっ|バッ)と広げ(?:る|て)(?:ほしい|ください)?$/.test(s)||
  /両(?:腕|袖)(?:を|が).{0,10}(?:ひら|広げ|開い).{0,6}(?:姿|格好|ポーズ)/.test(s)||
  /(?:開|広|ひら).{0,10}(?:両腕|全身)で(?:表現|再現|まね|真似)/.test(s))return movement('open')
 if(/(?:座っ|授業|会議|寝落ち|居眠り|ウトウト|うとうと).{0,16}(?:こっくり|コックリ|舟をこ|船をこ)/.test(s)&&!/(?:立ち上が|倒れ|落ちて)/.test(s))
  return movement('nod',{rate1:rate??'slow',size1:size??'strong'})
 if(/(?:振り子|メトロノーム|時計の針)/.test(s)&&/左右|揺[られ]|ゆらゆら/.test(s))return movement('sway',{beats1:'2'})
 if(/(?:右[、,]?左[、,]?右|左[、,]?右[、,]?左)/.test(s)&&/(?:拍|一定|交互|リズム|ゆら|揺れ)/.test(s))return movement('sway',{beats1:'2'})
 if(/(?:合図|知らせる|気づいてほしい|気付いてほしい|呼び止め)/.test(s)&&/(?:離れた|向こう|遠く|向かい|こっち|目立|人混み)/.test(s))return movement('wave')
 if(/(?:お披露目|披露する|見せる|紹介する|展示する|ご覧に入れ|ご覧くださ)/.test(s)&&/(?:作品|観客|会場|個展|展示|来てくれた|運んでくれた|来場|お客様|みんなに|お客さん)/.test(s))return movement('open')
 if(/(?:ベッド|ソファ|畳|床|布団|芝生).{0,24}(?:寝たふり|天井|仰向け|寝っ転|寝転[んがぶ]|大の字)/.test(s))return movement('lie')
}

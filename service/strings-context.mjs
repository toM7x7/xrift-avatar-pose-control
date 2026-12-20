// Attach physical constraints and subject roles to the current clause.
// "A doll moves" and "a doll makes me move" have different owners.
const doll=/マリオネット|パペット|人形|ドール|ぬいぐるみ|からくり|ぜんまい|ゼンマイ|木偶|おもちゃ/
const command=/(?:命じ|操[るりっ]|指示|仕掛け|操作|糸を|手繰|指先?|巻き取|合図|命令|ボス|黒[子幕]|人形師|振り上げ)/
const consequence=/(?:浮い|浮[きかく]|膝が|[脚足]が|自分も|[上あ]がる|吊ら|動き出|跳[びね]|引っ張ら|宙[にへ]|つり上|踊らさ)/
export const actingOut=s=>/(?:演[技じ]|実演|[真ま][似ね]|なりき|再現|[見み]せ|やってみ|役[をで])/.test(s)
export function relations(s,c){
 const toy=doll.test(s)
 const suspend=(toy||c.strings||/景品|爪|フック|ワイヤ|(?:手首|片手|手袋|袖|腕).{0,8}(?:吊り|吊っ|つり[上あ]|上げられ|取られ|引き上げられ)/.test(s))&&/(?:吊|(?:釣[らり]|つられ|つり[上あ下さ])|ぷら|ぶら|プラ[ーン]|下が[っる]|持ち[上あ]|つまみ[上あ]|[持引]ち?[上あ]げられ|ふわ|(?:フック|ハンガー|クレーン).{0,12}(?:揺|ゆら|ふら|飾られ)|つままれ|摘ままれ|釣り[上あ]|連れてか|持って[い行か]|片手.{0,3}かかっ)/.test(s)
 const draws=(c.suspendedBy&&c.wrist&&c.line||suspend&&c.line)&&
  /持ち上げられ|引っ?張り?上げられ|引き上げられ|引っ?ぱりあげられ|取り残さ|引っ?張られ/.test(s)
 // The verb binds the instrument to its user. A lens being repaired
 // or a wire in a scene does not mean that person is acting.
 const directing=/(?:ワイヤー?|糸|紐|ロープ|指先?)(?:で|から).{0,12}(?:させ[よるてた]|踊らせ|操[るりっ]|遠隔操作|コントロール)/.test(s)
 const owned=directing&&!/弦|タクト|オーケストラ|楽器|ギター|バイオリ|ヴァイオリ/.test(s)||toy&&!/(?:指示|命令|号令)(?:のたび|通り|どおり|に従|され|を受け)/.test(s)&&/(?:[飼持]い主|ご主人|主人[様さ]|プレイヤー|人形(?:使い|遣い|師)$|オーナー|操縦士|支配者|マスター|指[令示図]|命令)/.test(s)||/糸|ワイヤ/.test(s)&&/上げ|引[いく]|操る/.test(s)&&actingOut(s)
 const driven=toy&&/(?:思|言|いうこと).{0,10}(?:[聞き]かな|通りに.{0,2}ならな)|(?:ぜんまい|ゼンマイ|機械)仕[掛か]け|操られ|動かされ|踊らされ|引いてもら|操ってもら|動かしてもら/.test(s)||/(?:[手足腕]|ひざ|膝).{0,10}(?:引いて|動かして|操って)もら/.test(s)
 const switchback=toy&&/逆(?:操[作縦]|制御|支配)|反撃|逆に[引操]/.test(s)||
  [...s.matchAll(/僕|私|自分|こっち|主人公|本人|ぼく|わたし|俺|おれ|己/g)].some(m=>{
   const before=s.slice(0,m.index),after=s.slice(m.index)
   return command.test(before)&&consequence.test(after)&&/(?:主|黒幕|本人|指|巻き取|人形|命じ|仕掛け|糸|合図|動かした)/.test(before)
  })
 const takesOrders=(c.doll||c.strings)&&/(?:歩かさ|歩かせら|踊らさ|目覚めさせら|従わさ|走らさ)れ|(?:糸|紐|針金|ワイヤー?)の先.{0,6}(?:僕|ぼく|自分|私|わたし|俺)/.test(s)
 const playerCaught=/(?:人形[師使遣]い?|黒[幕子]|操り手|持ち主|糸使い|操って(?:いる|いた|る)人)(?:の方)?(?:[がもは]|まで).{0,14}(?:浮[きくい]|宙ぶら|[釣吊]ら|つられ|つり上|引き上|引っ張ら|動かされ|踊らされ)/.test(s)||
  c.strings&&c.attached&&/(?:自分|私|僕|俺|こちら)の(?:命令|指示|合図)|引っ張ったら|操ったら/.test(s)&&/(?:上げられ|動かされ|浮[くいき]|吊られ)/.test(s)
 const floor=/[浮飛跳]ば?か?せ(?:な|ず)|[地床].{0,6}離[させれ].{0,2}(?:な[いく]|ず)|足の裏をつけ|地面につけ|宙には?(?:上げ|浮かべ|浮き|持ち上げ)な/.test(s)
 const focus=/(?:フォーカス|ピント|焦点)(?:を|が).{0,6}(?:持って|合わせ|合う|あわせ|移[しそす]|決[めま]|定[めま])|(?:一眼(?:レフ)?|望遠(?:レンズ)?|カメラ|レンズ)(?:を使[っい]|を持[っち]|を構え|片手に)/.test(s)
 const memory=/(?:[パカ]シャ(?:リ|ッ)?|パチリ).{0,7}[一二三123何]枚|(?:残[しすそ]|思い出|忘れ|記録|記念|記憶).{0,12}[一二三123]枚|(?:見上|仰|覗|両膝|レンズ|構え).{0,14}(?:記念|記録|思い出|絵葉書|絵はがき).{0,5}(?:残[すし]|取[るっ]|と[るっ]|したい)|(?:レリーズ|シャッターボタン)(?:を)?(?:切|押|連打)/.test(s)
 const resting=c.water&&c.drift&&/(?:気|力|緊張)[がを]抜|身を任せ/.test(s)||(c.space||c.floats&&c.chair||/月の|真空|宇宙|宇宙船|軌道/.test(s))&&/(?:腰を下ろ|膝が.{0,8}(?:軽|曲|折|自然|ゆる)|二度寝|ひと眠り|昼寝|ひるね|寝心地|休憩|[脚足]をゆる|力を抜|呼吸|くつろ|椅子|ゆったり)/.test(s)
 const summon=(c.ray||c.saucer||/天[に空か]|上空|天界|雲の上/.test(s))&&/(?:強制.{0,4}(?:召喚|招集|転送|収容)|[捕囚]ら?われ|連行|帰[るっ]|召され|招かれ|誘拐|回収|吸い上)/.test(s)
 return {owned,driven,suspend,switchback,floor,memory,resting,summon,draws,focus,takesOrders,playerCaught}
}

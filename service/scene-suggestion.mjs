import {mistakenGreeting} from '../planner/greeting.mjs'
import {learnedNames} from '../src/authoring/dynamic-intent.mjs'

// Only consume a complete scene. Unmatched clauses (especially negative,
// multi-part or body-specific requests) belong to the regular request parser.
const scenes=[
 [{test:mistakenGreeting},'A51','人違いに気づき、振った手で髪を直してごまかします'],
 [/^(?:(?:おっ?はよ(?:う|っ|[ー〜~]+)?|お早う)(?:ございます)?|(?:朝|寝起き)のご?(?:挨拶|あいさつ))$/,'R09','朝の挨拶に、伸びと手振りを合わせます'],
 [/^(?:こんにちは|こんばんは|こんちは|やあ|やっほ[ー〜~]+|友達に挨拶)$/,'R01','相手に気づいてもらえるよう、高い位置で手を振ります'],
 [/^(?:じゃあ?ね|また(?:明日|あした|今度)|さよ(?:う)?なら(?:[、,]?またね)?|お別れの挨拶)$/,'R06','別れ際に、もう一度小さく手を振ります'],
 [/^(?:お?(?:久しぶり|ひさしぶり|しばらくぶり)(?:です|に会えた|のご?(?:挨拶|あいさつ))?|久々の再会)$/,'R08','再会の驚きから、両手を上げて喜びます'],
 [/^(?:おやすみ(?:なさい)?|お休みなさい|そろそろ寝ます|寝る前の挨拶)$/,'R10','眠る合図に、手を頬のそばへ寄せます'],
 [/^(?:ありがとう(?:ございます)?|ありがと[ー〜~]+|感謝を伝えたい|どうもありがとう)$/,'R21','両手を胸元に寄せて、お礼の会釈をします'],
 [/^(?:申し訳(?:ない|ありません|ございません)|本当にごめん(?:なさい)?|心から謝りたい)$/,'R24','真剣な謝罪に、深く頭を下げます'],
 [/^(?:頑張れ[ー〜~]*|がんばれ[ー〜~]*|ファイト|応援(?:したい|して)?)$/,'R29','声援に合わせて胸の横で拳を弾ませます'],
 [/^(?:やった[ぁー〜~]*|やったぞ|よっしゃ[ぁー〜~]*|大成功|わ[ー〜~]+い|うれしい|嬉しい)$/,'R31','うれしさを片手のガッツポーズで表します'],
 [/^(?:びっくり(?:した)?|ビックリ|驚き|驚いた|びくっ)$/,'R33','驚いて上体を引き、手を開きます'],
 [/^(?:しょんぼり|がっかり|落ち込んだ|がっくり|残念|へこんだ)$/,'R34','落胆して肩と頭が順に下がります'],
 [/^(?:わくわく|ワクワク|楽しみすぎる|待ちきれない)$/,'R40','期待が膨らんで、膝で小さく弾みます'],
 [/^(?:乾杯[ー〜~]*|かんぱ[ー〜~]*い|エア乾杯)$/,'R48','乾杯の合図に、見えない杯を掲げます'],
 [/^(?:電池(?:切れ|が切れた)|充電切れ|力尽きた|(?:もう)?(?:ぐったり|へとへと|ヘトヘト|限界))$/,'R56','電池が切れたように上から力が抜けます'],
 [/^(?:右手の反乱|勝手に動く右手|右手が(?:勝手に動く|(?:勝手に)?暴れる)|手が言うことを聞かない)$/,'A41','右手を押さえたら、今度は左手が動き出します'],
 [/^(?:(?:(?:友達|知り合い)を見つけて)?(?:手を振(?:りかけたら|ったら))?人違い(?:だった|で(?:照れる|恥ずかしい))?|手を振る相手を間違えた|知らない人だった)$/,'A51','人違いに気づき、振った手で髪を直してごまかします'],
 [/^(?:プリン|プリン(?:みたいに|のように)ぷるぷる|ぷるぷるプリン)$/,'A44','プリンのように、腰から遅れて上体が揺れます']
]

// Metaphors control rhythm, amplitude and silhouette in the same units as
// the editor. Keep the outcome a suggestion, with its interpretation visible.
const motifs=[
 [/^(?:海藻|わかめ|ワカメ|水草|柳|そよ風|海月|クラゲ|くらげ)$/,'wave',65,16,85,{leftArm:'open',rightArm:'open'},'水や風に流されるように、両腕を開いて左右に揺れます'],
 [/^(?:木の葉|落ち葉|羽根|羽毛|綿毛|シャボン玉|風船)$/,'wave',49,26,81,{turn:1},'軽く漂う様子を、ゆるやかな横揺れで表します'],
 [/^(?:バネ|ばね|ゴムまり|ゴムボール|スーパーボール|トランポリン)$/,'groove',13,80,136,{leftArm:'down',rightArm:'down'},'弾力を膝の上下で表します。両足は床につけたままです'],
 [/^(?:振り子|メトロノーム|時計の振り子)$/,'groove',81,4,92,{leftArm:'down',rightArm:'down'},'振り子のように、上下動を抑えて左右に揺れます'],
 [/^(?:ゼンマイ人形|ぜんまい人形|ブリキのおもちゃ|壊れたロボット|からくり人形)$/,'robot',43,34,109,{leftArm:'front',rightArm:'up'},'機械仕掛けの人形を、角ばった動きと左右で違う腕の形で表します'],
 [/^(?:台風|つむじ風|竜巻|渦巻き|洗濯機)$/,'circle',74,58,128,{leftArm:'open',rightArm:'open'},'渦を描く動きに合わせて両腕を広げます'],
 [/^(?:花火|打ち上げ花火|噴水|火山の噴火)$/,'circle',38,79,128,{leftArm:'up',rightArm:'up'},'勢いよく広がる様子を、両腕を上げて弾む動きで表します']
]

export function interpretScene(text){
 if(typeof text!=='string')return
 const normalized=text.normalize('NFKC').trim()
 if(!normalized||normalized.length>80)return
 // Conversational padding is allowed at the edges only. A clause in the
 // middle must still match as a whole, including any negation or sequence.
 const phrase=normalized.replace(/\s+/g,'')
  .replace(/[!。?.…☀🌅🌞🎉👋😴✨\uFE0F]+$/gu,'')
  .replace(/^(?:今日も朝から|朝から|今日も|思わず|今朝も)[、,]?/,'')
  .replace(/^(?:今日は|今朝は)?(?:まだ)?(?:眠い|ねむい)(?:けど|けれど|ので)[、,]?(?=お(?:っ?はよ|早う))/,'眠そうに')
  .replace(/ま[ー〜~]+す$/,'ます').replace(/(ます|です)(?:ね|よ)[ー〜~]*$/,'$1')
  .replace(/(?:の(?:ポーズ|動き|モーション)|って感じ|という感じ|な感じ|を?お願い(?:します)?)$/,'')
 const mods=[]
 const core=phrase.replace(/(^|みたいに|のように|っぽく|を)(元気(?:いっぱい)?に|勢いよく|速く|素早く|眠そうに|ねむそうに|ゆっくり|のんびり|ゆったり|大きく|小さく|激しく|控えめに)[、,]?/g,
  (match,prefix,modifier,at)=>{
   if(prefix==='を'&&at+match.length!==phrase.length)return match
   mods.push(modifier)
   return prefix==='を'?'':prefix
  })
 if(!core)return
 const sizes=mods.filter(m=>/大きく|激しく|小さく|控えめに/.test(m))
 const speeds=mods.filter(m=>!sizes.includes(m))
 if(speeds.length>1||sizes.length>1)return
 const pace=speeds.length?(/元気|勢い|速く|素早く/.test(speeds[0])?'fast':'slow'):undefined
 const amplitude=sizes.length?(/大きく|激しく/.test(sizes[0])?1.25:.55):1
 const scene=scenes.find(([pattern])=>pattern.test(core))
 if(scene){
  const [,motion,hint]=scene
  if(amplitude!==1||!Object.hasOwn(learnedNames,motion))return
  return {intent:{motion,...(pace&&{pace})},source:'suggestion',
   mood:pace?(pace==='fast'?'速めのテンポで、':'ゆっくりしたテンポで、')+hint:hint}
 }
 if(core==='シャボン玉'&&Object.hasOwn(learnedNames,'A38')&&amplitude===1)
  return {intent:{motion:'A38',...(pace&&{pace})},source:'suggestion',mood:'シャボン玉をふくらませて、目で追います'}
 const subject=core.replace(/(?:みたいに|のように|っぽく|みたいな|のような|みたい|のよう)(?:ゆらゆら|ふわふわ|カクカク|ぴょんぴょん|ぷるぷる)?(?:と)?(?:動く|動いて|揺れて|揺れる|弾んで|弾む|踊って|踊る|ポーズ|感じ)?$/,'')
 const motif=motifs.find(([pattern])=>pattern.test(subject))
 if(!motif)return
 const [,style,x,y,tempo,arms,mood]=motif
 const scale=n=>Math.min(100,Math.round(n*amplitude))
 const bpm=pace==='fast'?Math.min(150,tempo+22):pace==='slow'?Math.max(75,tempo-22):tempo
 return {intent:{motion:'compose',style,sway:scale(x),dip:scale(y),bpm,...arms},source:'suggestion',mood}
}

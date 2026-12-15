import {focusBeats,endsInReaction} from './story-focus.mjs'
import {evidence} from './acting-model.mjs'
import {library} from './acting-references.mjs'
import {parseScore} from '../planner/score.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'
import {routineText} from '../src/authoring/routine.mjs'

// Protect literal instructions and non-motion requests before interpolation.
// Negative events inside stories ("誰も来ない") are valid.
const unsafe=/翻訳|意味[はを]|おすすめ|英語訳|何ですか|何(?:キロ|メートル|分|円|人|個)|はパス|しちゃだめ|写真を|とりけし|雲が浮か|人気|(?:雲|車|バイク)に?は?乗[るらっ]|教えて|画像|調べ|検索|動画|計算|映画|漫画|料理|レシピ|天気|課題|宿題|プログラム|何時|日付|説明|書いて(?!あ[るっ])|描いて|撮って|おまかせ|好きだな|曲が好き|楽しかった|面白かった|欲しくない|しないで|せず|(?<!っぱ)なしで|しなく|しません|禁止|不要|キャンセル|やめ|やらず|しない|やりたくない|じゃなく|振るな|ずに|動かさ|ないで|合成|[0-9%→+]|[一二三四五六七八九十]回/
const literal=/隠密|(?<!旅)立って|(?<!旅)立つ|待機|忍び|スクワット|かがん|手振り|バンザイ|万歳|会釈|案内|体操|前屈|側屈|背伸び|大玉|雲に|連弾|エフェクト|腰で|腕で|腕の|足の指|顔を|舞って|つま先で|円を|[左右両片](?:の)?[手足腕脚]|手を|足を|腕を|腰を(?!抜)|首を|膝を|指[先差さ]|拍手|ピース|片膝|立ち|飛[ぶびん]|跳[ぶびね]|ジャンプ|宙返|転が|バク|回[るって転]|[前後側]転|キック|蹴|パンチ|スキップ|腕立|スピン|ステップ|走(?:り(?!切)|る|っ)|ダッシュ|歩[くいき]|ハイタッチ|お辞儀|おじぎ|伸ば|曲げ|土下座|屈伸|しゃが|踊[るりっ]|ダンス|左右|上下|ポーズを保/
function allowed(text,focus=text){
 // Distinguish a reported event or a lack of energy from a request to
 // explain something or to perform the action mentioned inside it.
 const story=text.replace(/(?:返事|口答え|反応)しない(?:もん|んだ|つもり)/g,'黙る').replace(/(?:残り|残量|表示の?)?\d+(?:\.\d+)?%(?=.{0,24}(?:驚|落胆|喜|悲|嬉|絶望|怒|びっくり))/g,'残量')
  .replace(/(?:脱走|完走|逃走|競走|暴走)し/g,'出来事')
  .replace(/(?:説明|話)(?:を)?聞(?:い|か|く)/g,'聞く')
  .replace(/(?:顔|腕|手|足|腰)を.{1,6}(?:元気|気力|余力)(?:も|が)ない/g,'気力がない')
  .replace(/(?:飛び出|料理長|料理人|上下逆|踊りの会場|勝手に|(?:振り子|ブランコ).{0,14}左右)/g,'')
  .replace(/(?:解け|分から|わから|耐えきれ)ずに/g,'困り')
  .replace(/負ける気がしない/g,'自信').replace(/(?:もらえ|会え|食べられ)ずに/g,'残念')
  .replace(/両手で(?:存在を)?(?:猛|大)?アピール/g,'自己主張')
  .replace(/(?:口(?:を)?(?:き|利)いて|話して|見せて)あげない/g,'すねた')
  .replace(/(?:靴下|くつ下|靴|手袋|イヤホン|スリッパ)の左右|(?:曲|音楽|歌|動画)の話/g,'')
  .replace(/(?=.{0,12}(?:音楽|テーマ曲|の曲|の歌))体操/g,'')
  .replace(/首を(?:捻|ひね)(?:った|る|り)/g,'困惑した')
  .replace(/腹が立(?:つ|って|ち)/g,'怒り')
  .replace(/立って(?:い)?(?:る|いられる)(?:の|こと)?(?:も|が|さえ)?(?:無理|辛|つら|しんど)/g,'疲れ')
  .replace(/立っていられ(?:ず|ない)/g,'力尽き')
  .replace(/(?:言われ|叱られ|怒られ|見つから|ばれ|気づかれ)ずに(?:済|す)ん/g,'無事に済ん')
  .replace(/(?:飛び|跳び)?跳ね(?:ちゃう|上がる|る)(?=.{0,12}(?:靴|みたい|ような|弾み))/g,'バウンド')
  .replace(/(?:一歩)?歩く(?:たび|度)(?:に)?/g,'')
  .replace(/(?:みたいに|つもりで|のように|になりきって)左右に(?=しな|揺れ|ゆれ|なび)/g,'ゆらゆら')
  .replace(/旅立つ|に立つ(?=.{0,10}(?:風格|ような))/g,'')
  .replace(/(?:手を[振ふ]っ(?:て|た)|手を[振ふ]る|首を(?:かし|傾)げ)(?=.{0,40}(?:のに|けど|途端|と思ったら|[。!].*(?:驚|びっくり|気づ|がっかり)))/g,'')
 return text.length>=2&&text.length<=80&&/[ぁ-んァ-ヶ一-龥]/u.test(text)&&
  !/^(?:もう少し|もっと|少し|一旦)?(?:速く|遅く|早く|浅く|深く|戻して|ゆっくり|標準|小さく|大きく)(?:して)?$/.test(text)&&
  !blocksMotion(text)&&!unsafe.test(story)&&!literal.test(focus===text?story:focus)
}

// Short cues supplement the learned model where negation, scene roles
// or an action hidden inside a metaphor can change its interpretation.
const idioms=[
 [/手を[振ふ]って/,'greet'],
 [/首を(?:かし|傾)げ/,'confused'],
 [/気まず|取り繕/,'awkward'],
 [/狂喜乱舞|踊り狂|ノリノリ/,'party'],
 [/相[づ槌]|約束する|頷|うなず|うんうん|同意/,'agree'],
 [/お出迎え|ようこそ|歓迎|いらっしゃい/,'welcome'],
 [/お別れ|さよなら|別れを|またね|見送る/,'farewell'],
 [/浮かれ|有頂天|夢がかない|念願|絶好調/,'joy'],
 [/負ける気がしない|堂々|風格/,'pride'],
 [/しおれ|ぐったり|がっくり|ぐにゃり|脱力|ぐにゃっと|へたり込|へなへな/,'tired'],
 [/床にごろ|ごろーん|寝落ち|寝そべ/,'sleep'],
 [/申し訳|謝り|すまな|深く反省|すみません|ごめんな/,'sorry'],
 [/ごまか|気まず|恥ずかしい失敗|取り繕|大恥/,'awkward'],
 [/ハテナ|はてな|ちんぷん|何が何だ|謎だらけ|難しくて/,'confused'],
 [/胸が(?:踊|高鳴)|期待に胸|ドキドキして待/,'hope'],
 [/見せ[びつ]|見せ付|自画自賛|威張|俺こそ|主役|ナンバーワン/,'pride'],
 [/限界|消耗|消え入|溶け|力が抜|疲れ|くたびれ|燃え尽|バテ[たる]/,'tired'],
 [/ばんざい|大はしゃぎ|歓喜|勝ち(?:越|取)|嬉し泣き|万々歳|勝利|大喜び/,'joy'],
 [/失く|なくして|青ざめ|真っ青|びくっ|ビクッ/,'shock'],
 [/敗北|負け|沈ん|フラれ|がっかり|どん底|しょんぼり|意気消沈|悲し[いく]|落胆/,'sad'],
 [/怖[いがく]|怯え|ホラー|びくびく|ビクビク|おずおず|恐る恐る|逃げたい/,'fear'],
 [/跳ね|弾け|びよーん|バウンド|ばね|飛び出す勢い|トランポリン/,'spring'],
 [/両手で(?:存在を)?(?:猛|大)?アピール/,'joy'],
 [/張り切|フレーフレー|エール|応援団/,'support'],
 [/不合格|不採用|落選|達成できな|うれしくな|嬉しくな|当たらな|やる気が(?:出な|な)|もうだめ|ダメだった|涙目|諦め|失敗/,'sad'],
 [/(?:嬉しさ|喜び)を隠|照れくさ|照れ隠|恥ずかし|赤面/,'shy'],
 [/腰を抜|びびっ|ビビっ|ゾッと|身がすく/,'fear'],
 [/間違い|やらか|恥をか|穴があれば|赤っ恥/,'awkward'],
 [/(?:観客|客席|みんな|全員|周り|相手|相棒|仲間|友達|彼[女氏]?).{0,6}(?:寝|あくび|無視|退屈|帰っ|いなくな|静か|無反応|黙っ|シーン)/,'sad'],
 [/やる気|気合|燃えてき|勇気が|決意|本気を|奮い立/,'pride'],
 [/元気がな|気力がな|萎[えむ]|しぼ[むん]|力が入ら/,'tired'],
 [/ご機嫌|大当たり|合格|当選|祝杯|乾杯|飛び上がるほど|いい知らせ|朗報|達成|優勝|一等|新記録|採用|当たった/,'joy'],
 [/堪忍|すねる|拗ね|ふてくされ|癇癪/,'anger'],
 [/ほっぺ|顔が[赤熱]|頬が|赤面|モジモジ/,'shy'],
 [/いきなり|突然|急に|不意に|びっくり|驚き|仰天|まさか/,'shock'],
 [/赤っ恥|失態|大恥|バレ[たる]|ばれた|ミスが|はずかし/,'awkward'],
 [/目が合|ばったり|バッタリ|声を[掛か]け|久々に|久しぶり|再会/,'greet'],
 [/視線|注目を浴びて|緊張|落ち着[かけ]ない/,'nervous'],
 [/おだて|よいしょ|ヨイショ|[ごゴ][まマ](?:を)?[すス]|同意|同調|うんうん/,'support'],
 [/分か[らっ]|わか[らっ]|理解で[きず]|きょとん|戸惑|不思議/,'confused'],
 [/ゼリー|プルプル|ぐにゃ|ぷるぷる|ぐらぐら|ふらふら|ゆらゆら|ふわふわ|揺らめ|漂[いうっ]/,'float'],
 [/バネ|じっとして[いられ]*ない/,'spring'],
 [/拍子抜け|ほっとした/,'relief'],
 [/煽|あおり|挑発|小馬鹿|[ムむ][カか]つく.*[喜嬉勝]|うざ[いく]|ウザ[いく]|憎たらし|ざまあ|ざまぁ/,'tease'],
 [/誤魔化|人違い|スベっ/,'awkward'],
 [/切な|せつな|心が折|報われ|振られ|フラれ|夢だった|落選|落胆|落ち込/,'sad'],
 [/喜[んぶび]|ウキウキ|うきうき/,'joy'],
 [/待ちきれ|待ち遠|わくわく|ワクワク/,'hope'],
 [/落ち着かない|そわそわ|ソワソワ|あたふた/,'nervous'],
 [/力尽|燃え尽|電池切|へとへと|くたくた/,'tired'],
 [/得意げ|得意気|ドヤ|どや|勝ち誇/,'pride'],
 [/ホッと|ほっと|間に合った|安堵/,'relief']
]
function clean(text){
 return text.normalize('NFKC').replace(/[\s。!?、,「」…]/g,'')
  .replace(/^(?:なんか|なんとなく|もっと|もう少し|ちょっと|なんだか)/,'')
  .replace(/(?:ような|みたいな|っぽい|っぽく|そうな|感じの?|な)?(?:演技|反応|ポーズ|動き|気持ち|モーション)?(?:を)?(?:作って|お願い|ください|してほしい|にして|見せたい|がほしい|ほしい)?$/,'')
}
function reading(raw,edit=false){
 const s=clean(raw)
 if(s.length<2||!/[ぁ-んァ-ヶ一-龥]/u.test(s))return
 const idiom=idioms.find(([pattern])=>pattern.test(s))
 if(idiom)return idiom[1]
 const [a,b]=evidence(s)
 if(a.key==='reject'||a.score<(edit ? .43 : .245))return
 if(a.score-b.score<(edit ? .085 : .032)&&a.score<.62)return
 return a.key
}
export function resolveBeat(text){
 if(!allowed(text))return
 const key=reading(text,true)
 if(key)return parseScore(library[key][4])
}

// The subject of an observed event and the actor reacting to it can differ.
// Only narrow the input on an explicit viewpoint, never on a bare comma.
const otherActor=/(?:みんな|皆|全員|彼女?|友達|友人|仲間|同僚|相手|先輩|後輩|先生|観客|お客さん|周囲|周り|[ぁ-龥]+さん)(?:が|は|の|だけ|で)|(?:横|隣|そば)で/
function viewpoint(text){
 const self=/(?:私は|僕は|僕だけ|私だけ|ぼくは|わたしは|俺は|自分(?:は|だけ|の方が)|こっちは|こちらは)/.exec(text)
 if(self&&otherActor.test(text.slice(0,self.index))){
  return text.slice(self.index+self[0].length)
 }
 const observed=text.match(/^.+(?:の|様子|姿|ところ|光景|人)を(?:見ていると|見て|見たら|見たとき)[、,。]?\s*(.+)$/)
 if(observed&&reading(observed[1],true))return observed[1]
 return text
}
// A comparison can contain motion words of its own. Use the requested
// quality after it if identifiable, leaving direct body instructions alone.
function comparison(text){
 const tail=text.match(/^.+(?:みたいに|かのように|ように|になったつもりで|になりきって)[、,。]?\s*(.+)$/)?.[1]
 if(tail&&!literal.test(tail)&&reading(tail,true))return tail
 return text
}
const transition=/(?:ところに|直後に?|あげく|(?:その|た)途端に?|次の瞬間|とたんに|と思ったら|とおもったら|のはずが|はずなのに|ところが|ところへ|(?:[、,。!?]\s*)でも|それなのに|けれども?|だけど|けど|のに|たのに|そしたら|したら|たら|それから|してから|した(?:あと|後)(?:で|に)?|その(?:後|あと)に?|次は|途中から|最後[には]|一転(?:して?)?|でも実は)/
const boundary=new RegExp(transition.source+'|[、,。!?]+')
function storyline(text){
 const narrative=text.replace(/[「『]([^「」『』]*)[」』]/g,(_,line)=>line.replace(/[、,。!?]/g,'')).replace(/穴があったら/g,'穴があれば')
 const parts=narrative.split(boundary).map(s=>s.trim()).filter(Boolean)
 // Treat commas and short asides as context around a real change of scene.
 // Give the final reaction precedence over incidental events in the payoff.
 const scenes=narrative.split(transition).map(s=>s.trim()).filter(Boolean)
 if(scenes.length>1){
  const keys=scenes.map(scene=>{
   const clauses=scene.split(/[、,。!?]+/).reverse()
   for(const clause of clauses){
    const key=reading(clause,true)
    if(key)return key
   }
   return reading(scene)
  })
  if(keys[0]&&keys.at(-1)&&keys[0]!==keys.at(-1)){
   const known=keys.filter(Boolean).filter((key,i,all)=>!i||key!==all[i-1])
   return known.length<=3?known:[known[0],known.at(-1)]
  }
 }
 if(parts.length>1&&parts.length<=3){
  const beats=parts.map(s=>reading(s))
  if(beats.every(Boolean)&&new Set(beats).size>1)return beats.filter((k,i)=>!i||k!==beats[i-1])
  const known=beats.filter(Boolean)
  if(known.length&&new Set(known).size===1){
   // A missing payoff must not be presented as a confident happy ending.
   if(!beats.at(-1)&&/たら|のに|はずが|けど/.test(text))return [known[0],'confused']
   return known.slice(-1)
  }
 }
 const key=reading(text)
 return key?[key]:[]
}
function take(keys,style,text){
 let score
 if(keys.length===1)score=library[keys[0]][style]
 else{
  const rows=keys.map(key=>library[key][4])
  if(style===3&&rows.length===2)rows.splice(1,0,rows.includes('shock')?'tilt fast':'shock fast')
  score=rows.join(';')
 }
 const intent=parseScore(score)
 const steps=intent.plan.split('-')
 const slow=/ゆっくり|スロー|のんびり/.test(text)
 const fast=/素早く|速く|すばやく/.test(text)
 const small=/控えめ|小さく|さりげな/.test(text)
 const big=/全力|激しく|大きく|派手に|思いっきり/.test(text)
 steps.forEach((row,i)=>{
  const j=i+1
  if(style===2||small)intent['size'+j]='soft'
  else if(big)intent['size'+j]='strong'
  if(slow!==fast)intent['rate'+j]=slow?'slow':'fast'
  else if(style===2&&!intent['rate'+j])intent['rate'+j]='slow'
  if(row==='turn'&&steps[i-1]==='turn')intent['look'+j]='left'
 })
 const title=keys.map(k=>library[k][0]).join(' → ')
 const label=['','自然に','控えめに','コミカルに'][style]
 const lines={
  'cheer.proud-turn-wave.proud.sway':'勝ち誇って両手を上げ、一度そっぽを向きます。最後は体を揺らしながら、見せつけるように手を振ります。',
  'turn-reach.proud':'ちらっと顔をそらし、胸を張って片手を差し出します。',
  'dance-wave.proud.sway':'ひと踊りしてから、胸を張って両手を振ります。',
  'shock-scratch.turn':'ハッと身を引いてから、顔をそらして頭をかきます。',
  'sad-collapse':'うつむいて肩を落とし、膝から崩れ落ちます。',
  'dip-cheer.proud':'一度小さく沈み込み、胸を張って両手を高く上げます。',
  'scratch.turn-sad':'顔をそらして頭をかき、最後はがっくりとうなだれます。'
 }
 const detail=lines[intent.plan]??routineText(intent).split('→').join(' → ')+'。'
 return {intent,label,title,note:title+'　'+detail}
}

// All takes are validated recipes. Changing take is an explicit user action.
// Never replace a literal movement, a saved preference or a dialogue edit.
export function imagine(text,previous,learner){
 if(text.length>80||previous.editing||previous.choices||learner?.lookup(text))return
 if(previous.intent&&previous.source!=='suggestion')return
 const actor=viewpoint(text)
 const focused=focusBeats(actor,transition,reading)
 const focus=transition.test(actor)?actor:comparison(actor)
 if(!allowed(text,focus))return
 const mood=previous.intent?.motion==='compose'&&previous.mood
 const standing=previous.intent?.motion==='standing'&&/風格|威厳|決めポーズ/.test(text)
 const changeOfScene=focused?.length>1||actor!==text
 const embodied=previous.intent?.motion==='compose'&&focused&&text.length>18
 // Keep a matched master intact, and offer an editable reconstruction
 // alongside it when the sentence actually describes a change of scene.
 const reenact=previous.intent&&focused?.length>1&&transition.test(actor)&&
  (previous.intent.motion==='A51'||previous.intent.motion==='welcome')
 const payoff=focused?.length>1&&endsInReaction(actor)&&/[。!]/.test(actor)&&previous.intent?.motion==='wave'
 if(previous.intent&&!payoff&&!mood&&!previous.roles&&!standing&&!embodied&&!reenact&&actor===text)return
 const keys=focused??storyline(focus)
 if(!keys.length){
  if(previous.intent||!/(?:気分|気持ち|みたい|のよう|瞬間|感じ|っぽく|反応|演技|ポーズ)/.test(text))return
  const top=evidence(clean(text))
  if(top[0].key==='reject')return
  const choices=top.filter(x=>x.key!=='reject'&&x.score>.135).slice(0,3).map(({key})=>{
   const {title,intent}=take([key],1,text)
   return {label:title,intent,reason:routineText(intent)}
  })
  if(choices.length>1)return {choices,error:'どの気持ちを主役にしますか？　案を選ぶと再生できます。'}
  return
 }
 const order=/控えめ|さりげな|ひかえめ/.test(text)?[2,1,3]:/ふざけ|ウケ狙い|コミカル|ギャグ|笑える/.test(text)?[3,1,2]:[1,2,3]
 let takes=order.map(style=>take(keys,style,text))
 // Keep a recognized continuous mood or story available for fine tuning.
 if(previous.roles||mood){
  const original={intent:previous.intent,label:mood?'揺れで表現':'場面に沿って',title:previous.mood,mood:previous.mood,note:previous.note,roles:previous.roles}
  const continuous=!focused&&text.length<=18&&keys.length===1&&!idioms.some(([re])=>re.test(text))&&
   !/褒め|ほめ|告白|隠す|見つけ|気づい|怒り|少し悲|心が|爆発/.test(text)
  const flowing=mood&&text.length<=18&&/(?:ゆらゆら|揺れ|弾む|縦ノリ|ふわふわ|海藻|クラゲ|つむじ風|そうな感じ$|なびく感じ$)/.test(text)
  if(previous.roles&&actor===text){
   // Keep an explicit setup such as handing someone a present when the
   // existing story already ends on the requested reaction.
   const last=original.intent.plan.split('-').at(-1).split('.')
   const realized=takes[0].intent.plan.split('-').at(-1).split('.').some(k=>last.includes(k))
   if(focused&&endsInReaction(actor)&&(!realized||focused.length>1))takes.splice(1,0,original)
   else takes.unshift(original)
  }else if(!changeOfScene&&!embodied&&(continuous||flowing))takes.unshift(original)
 }
 // When two readings are close, use the last slot for a different
 // interpretation instead of silently deciding which emotion was meant.
 if(keys.length===1&&!idioms.some(([re])=>re.test(text))){
  const [first,other]=evidence(clean(text))
  if(first.key===keys[0]&&other.key!=='reject'&&other.score>.18&&first.score-other.score<.17){
   const alt=take([other.key],1,text)
   takes[2]={...alt,label:alt.title+'なら'}
  }
 }
 if(reenact){
  takes[0].label='場面ごとに編集'
  takes.unshift({intent:previous.intent,label:'見本',title:previous.mood,mood:previous.mood,note:previous.note})
 }
 const seen=new Set()
 takes=takes.filter(t=>{
  const key=t.intent.motion==='routine'?routineText(t.intent):JSON.stringify(t.intent)
  if(seen.has(key))return false
  seen.add(key)
  return true
 }).slice(0,3)
 return {...takes[0],source:'suggestion',takes,selected:0}
}

import {stageScores} from './stage-scores.mjs'
import families from './stage-plans.json' with {type:'json'}
import {actions,routineText} from '../src/authoring/routine.mjs'
import {lastCue} from './story-focus.mjs'
import {library} from './acting-references.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

// Names of visible beats in narrated events. Do not interpret these
// as commands if there are constraints, a different actor or a saved edit.
const visual=[
 ['dogeza',/土下座|平伏|地面に頭|床に頭/],['lie',/寝転|寝そべ|大の字|仰向け|横になる|床に.{0,6}(?:張り付|吸い付|べったり)/],
 ['collapse',/倒れ込|倒れこ|崩れ|へたり|力尽き|腰を抜か|ぺしゃんこ|膝から|足から崩/],
 ['stomp',/地団駄|じだんだ|駄々を|足踏み|踏み鳴ら|(?:両足|足で).{0,3}(?:ダダ|ドタ|どた|ドン|どん|バタ|バン)/],['jump',/ジャンプ|飛び跳|飛び上が|跳ね上|ぴょん|ピョン/],
 ['wild',/キレ[ッっ]?キレ|踊り倒|(?:派手|激し|狂っ|めちゃくちゃ|全力|ガンガン).{0,8}(?:ダンス|踊)|踊り(?:狂|まく)/],
 ['sway',/横ノリ|横揺れ|左右に(?:ゆったり|ゆっくり)?(?:揺|ゆ)|揺らめ|ゆらゆら/],
 ['open',/(?:花|つぼみ|蕾|扇子|翼|羽).{0,6}(?:開|広).{0,12}(?:腕|両手)|(?:両手|両腕|翼|羽)(?:を|が)?.{0,4}(?:広[げが]|ひら[いく]|開[いく])|お披露目|見せてみ|披露して|ご紹介/],
 ['reach',/握手|差し出|手を出[すし]|(?:片腕|片手|腕|手)を.{0,6}(?:伸ば|のば)|受け取/],
 ['wave',/手を?(?:振[るっり]|ふ[るっり])|バイバイ/],['bow',/ぺこぺこ|ペコペコ|ペコリ|会釈|お辞儀|頭を下げ|一礼|おじぎ|ぺこり/],
 ['nod',/うなず|頷|承諾|相槌|うんうん|同意/],['cheer',/万歳|ばんざ[ーぁ]*い|バンザ[ーァ]*イ|優勝し/],
 ['turn',/そっぽ|ぷいっ|顔を背け/],['scratch',/頭をか[くきい]|照れ隠し/],
 ['tilt',/なんで[?]|なぜだ[?]|ここ(?:は)?どこ|どういうこと[?]|はて[?]|首[をの].{0,5}(?:傾|角度|ひね|かしげ)|どこ行った/],
 ['proud',/得意げ|堂々|自信満々|ドヤ|誇らし|胸を張|偉そう/],
 ['shock',/びっくり|ギョッ|ビクッ|驚いた|ヒヤッ|ぎょっと|背筋が凍|ぞっと/],
 ['sad',/しょんぼり|がっく[りし]|がっかり|うなだれ|肩を落と/]
]
function cue(part){
 const hit=visual.find(([,pattern])=>pattern.test(part))
 if(hit)return hit[0]
 const key=lastCue(part)
 return library[key]?.[4].split(' ')[0]
}
const split=/(?:と思ったら|ものの|ところが|とたんに?|途端に?|そのまま|そしたら|だったのに|のに|しかし|だけど|けれど|けど|なのに|はずが|たら|[、。!? ,]+|最後[はに]|その後|次の瞬間)/
const protectedText=/(?:[0-9]|[一二三四五六七八九十]回|右手|左手|左右の手|片足|片脚|右腕|左腕|右足|左足|禁止|しないで|やめて|やらず|せず|以外|不要|なしで|なくていい|やりたくない|欲しくない|キャンセル|取り消|詳細|説明|教えて|検索|天気|計算|レシピ|価格|翻訳|書いて|設定して|画像|動画を|撮って|実行|何ですか|方法|作り方|例文|やり方|読み方|動かさ|やらない|動かないで|しません|しなく|やめる|禁止|空を飛|しゃが|かがん|立ち姿勢|片膝|正座|側転|腕立|前屈|スクワット|一回転|宙返|逆立ち|歩きながら)/
const narration=/(?:みたい|のよう|になった|気分|反応|演技|雰囲気|仕草|ポーズ|感じ|つもり|瞬間|リアクション|ところ|ふり|マネ|たとき|た時|ながら|からの|直後|だった|したら|なのに|はずが|思ったら|のに|けど|[。!].{4,}|最後は|最初は|ふうに|なりき|っぽく|のノリ)/
const dramatic=/(?:のに|けど|ものの|思ったら|ところが|はずが|つもりが|したら|最後[はに]|次の瞬間|そのまま|一転|[。!].{4,})/
const observer=/(?:みんな|同僚|隣の人|彼女|相手|観客|友達|親友|お客さん|友人|仲間)(?:は|が|の|に|と)|(?:僕|私|俺|自分|こちら|こっち)(?:は|だけ)/
const image=/(?:みたい|のよう|なりき|つもりで|たとえ|に例え|っぽく)/
function styled(plan,text){
 const intent={motion:'routine',plan}
 const rate=/ゆったり|ゆっくり|のんびり|じわじわ|しずかに|静かに/.test(text)?'slow':/素早く|すばやく|高速|速く/.test(text)?'fast':null
 const size=/強く|全力|大きく|力いっぱい|派手|豪快/.test(text)?'strong':/小さく|そっと|軽く|控えめ/.test(text)?'soft':null
 plan.split('-').forEach((key,i)=>{
  if(key==='shock'&&!size)intent['size'+(i+1)]='soft'
  if(rate)intent['rate'+(i+1)]=rate
  if(size)intent['size'+(i+1)]=size
 })
 return intent
}
const compress=keys=>keys.filter((k,i)=>k&&(!i||keys[i-1]!==k)).join('-')
const byKey=list=>Object.fromEntries(list.map(x=>[x.key,x.score]))
function likelihood(scores,a,b){
 return (scores.start[a]??0)*.44+(scores.end[b]??0)*.56
}
function chooseFamily(start,end,scores){
 let best,high=-Infinity
 for(const row of families){
  const parts=row[0].split('-'),a=parts[0],b=parts.at(-1)
  const value=likelihood(scores,a,b)+(a===start ? .7 : 0)+(b===end?1:0)
  if(value>high){best=row;high=value}
 }
 return best
}
function alternatives(start,end,scores,lockStart,lockEnd,first){
 const chosen=chooseFamily(start,end,scores)
 const options=new Set([first])
 function propose(parts){
  if(lockStart)parts[0]=start
  if(lockEnd)parts[parts.length-1]=end
  const plan=compress(parts)
  if(plan&&(!lockStart||plan.split('-')[0]===start))options.add(plan)
 }
 for(const plan of chosen.slice(1))propose(plan.split('-'))
 for(const m of ['tilt','shock','turn','scratch','dip'])propose([start,m,end])
 return [...options].slice(0,3)
}
// Revisit only the actor's half of a reversal. Keep literal endings locked;
// if only the discovery is specified the actor may cover up, apologize or
// keep performing. A small recoil keeps the hands apart on the reference rig.
function sceneTakes(plans,text,names){
 const labels=new Set()
 const takes=plans.map((plan,i)=>{
  const intent=styled(plan,text)
  const parts=plan.split('-')
  let label=names?.[i]??(i===0?'第一案':parts.at(-1)!==plans[0].split('-').at(-1)?actions[parts.at(-1)]:
   actions[parts.find((x,j)=>x!==plans[0].split('-')[j])])
  if(!label||labels.has(label))label='別案'+i
  labels.add(label)
  return {intent,label,title:label,note:routineText(intent).split('→').join(' → ')+'。'}
 })
 return {...takes[0],takes,selected:0,source:'suggestion',directed:true}
}
function reversalTakes(text,clauses){
 if(clauses.length<2||!dramatic.test(text))return
 const last=clauses.at(-1)
 const opening=clauses[0]
 const explicit=visual.some(([,re])=>re.test(last))
 const prior=stageScores(opening).start[0]
 const whole=stageScores(text).start[0]
 const initial=cue(opening)??(whole.score>.30&&whole.score>prior.score?whole.key:prior.score>.27?prior.key:null)
 const discovery=/(?:間違|違って|別の|勘違い|大失敗|外した|誰もい|無人|見られて|ドン引き|裏返|音が出|聞こえ|マイク|空振り|台無し|すべっ|滑っ|失敗|静まり|シーン|しーん|凍りつ|冷たい目|忘れ|チャック|裏表|逆だっ)/.test(last)
 if(!explicit&&discovery&&initial==='proud'&&!lastCue(last.replace(/勘違い|間違[えっ]/g,''))){
  return sceneTakes(['proud-shock-scratch','proud-turn-bow','proud-tilt-wave'],text,['照れ隠し','一礼する','押し通す'])
 }
}
// Use the trained endpoints before a generic mood preset or a question
// about the mood. A matching family can carry a third beat in the middle.
// Do not use this route to replace a requested body control or ending.
function learnedScene(text,draft,clauses){
 if(draft.roles||text.length<7||/しおれ|ぐったり|がっくり|力尽き|疲れ果て|脱力|しょげ|うなだれ|悲しく|失敗し|恥ずかし|困惑|大喜び|笑顔で|びっくり|ふわふわ漂/.test(text)||/(?:否定|映画|写真|歌詞|商品|おすすめ|言葉|プログラム|動画|英語|食べたい|何時|時刻|意味|速度|腕|首|両手|手を|顔を|腰を|踊|ダンス|振り|真似しない|なし|回転|動かさ|しなく|を作る方法|[左右]に|上げ|下げ|そのまま|もっと|もう少し)/.test(text))return
 const imagery=image.test(text)||/(?:じわじわ|ぐにゃ|ふわっ|ばね|ふにゃ|とける|崩れそう|っぽい|まるで|なりき|イメージ|気持ち|感じ|様子|風に|なったつもり)/.test(text)
 const story=dramatic.test(text)&&clauses.length>1
 if(!imagery&&!story)return
 if(draft.intent&&draft.intent.motion!=='routine'&&draft.intent.motion!=='compose')return
 if(draft.choices&&!draft.choices.length)return
 if(visual.some(([,re])=>re.test(text)))return
 const {start,end}=stageScores(text)
 const scores={start:byKey(start),end:byKey(end)}
 const a=start[0],b=end[0]
 const goodFirst=a.score>.3&&a.score-start[1].score>.11
 const goodLast=b.score>.28&&b.score-end[1].score>.092
 const uncertain=!(goodFirst&&goodLast)
 // Model readings with agreement on a structured sequence can bypass
 // the generic mood. Otherwise require a clear ending and avoid guesses.
 if(!goodLast&&!(imagery&&goodFirst&&b.score>.19))return
 if(draft.mood&&(uncertain||text.length<12||/ゆらゆら|海藻|なび|たゆた|揺れ|揺ら/.test(text)))return
 if(uncertain&&draft.intent&&!imagery)return
 if(uncertain&&!goodFirst&&b.score<.38&&!/とけ|溶け|萎[むん]|縮[むん]/.test(text))return
 function beat(part,role){
  const named=cue(part)
  if(named)return named
  if(part.length<4)return
  const [x,y]=stageScores(part)[role]
  if(x.score>.33&&x.score-y.score>.14)return x.key
 }
 const initial=story?beat(clauses[0],'start'):undefined
 const final=story?beat(clauses.at(-1),'end'):undefined
 const first=initial??(goodFirst?a.key:null)
 const last=final??b.key
 if(story&&(!first||first===last))return
 const rows=families.filter(([plan])=>{
  const parts=plan.split('-')
  return (!first||parts[0]===first)&&parts.at(-1)===last
 })
 if(!rows.length||!first&&b.score<.28)return
 const grade=([plan])=>likelihood(scores,plan.split('-')[0],plan.split('-').at(-1))
 let row=rows.sort((x,y)=>grade(y)-grade(x))[0]
 // A slow loss of shape needs a soft descent. Avoid adding a sudden
 // startle merely because it featured in a similar training example.
 if(last==='collapse'&&/溶け|とけ|じわじわ|ゆっくり|ぐにゃ|だらり|萎[むん]/.test(text))row=['sad-collapse','dip-collapse','open-collapse']
 if(!goodLast&&first&&!final){
  const alternate=families.find(([plan])=>plan.startsWith(first+'-')&&plan.endsWith('-'+end[1].key))
  if(alternate&&!row.includes(alternate[0]))row=[row[0],alternate[0],row[1]]
 }
 if(draft.intent?.plan===row[0]||draft.intent?.plan?.split('-').at(-1).split('.').includes(last))return
 if(initial||final)return sceneTakes(alternatives(first,last,scores,!!initial,!!final,row[0]),text)
 return sceneTakes(row,text)
}
export function directScene(text,previous,learner){
 if(!text||text.length<6||text.length>80||previous.editing||previous.parent||
   learner?.lookup(text)||blocksMotion(text)||protectedText.test(text))return
 const subject=text.match(/(?:相方|人|友達|友人|仲間|同僚|先輩|みんな|観客).+?(?:私は|自分は|僕は|俺は|私だけ|こっちは)(.+)$/)?.[1]
 if(subject&&visual.some(([,re])=>re.test(subject)))text=subject
 else if(observer.test(text))return
 if(previous.intent&&previous.source!=='suggestion')return
 if(previous.intent&&!['compose','routine','wave','bow','cheer','nod','welcome','present'].includes(previous.intent.motion))return
 if(/(?:瞬間移動|椅子|座って|座る|背伸び|歩く|乗って|逆上がり|回って|回る|やめ|振らな|向いた|動かせ|やらず|しない|なくて|てから|した後|したあと|次に|そのあと|のみ|だけは|合成|その場で|同時に|バランス|テンポ|速め|遅め|歩き|上半身|下半身|上に伸ば|斜め|上げたまま|両腕を横|手を左右|向き|揺す|腕の|足の指|手を上げ|手を下げ|下ろし|ロボット|腰で|円を|しながら|りながら|踊るな|組み合わ)/.test(text))return
 const clauses=text.replace(/[「『][^」』]*[」』]/g,s=>s.replace(/[。!、?,]/g,'')).split(split).map(s=>s.trim()).filter(s=>s.length>=2)
 const richer=learnedScene(text,previous,clauses)
 if(richer)return richer
 if(previous.choices)return
 if(previous.intent?.motion==='compose'&&Object.keys(previous.intent).some(k=>/^(?:turn|leftArm|rightArm|style)$/.test(k))&&!dramatic.test(text))return
 const narrated=narration.test(text)
 const literal=visual.find(([,pattern])=>pattern.test(text))?.[0]
 const concrete=literal&&/(?:受け取|ぴょん|ピョン|なんで[?]|首.{0,4}かしげ|ぺこぺこ|ペコペコ|両足で|やってみて|やってほしい|最後|踊る人|リアクション)/.test(text)
 const simpleMotion=/^(?:(?:腰|体|身体|上体)を)?(?:左右に|横に)?(?:ゆっくり|ゆったり)?揺らし(?:たい|て)(?:です|ください)?$|^(?:派手|激し)(?:に|く)踊りまくって[!。]*$/.test(text)
 if(!concrete&&!narrated&&!dramatic.test(text)&&!simpleMotion&&!/(?:握手|足踏み|横ノリ|承諾|腕を.{0,6}伸ば|足元から|契約)/.test(text))return
 const resolved=reversalTakes(text,clauses)
 if(resolved){
  if(previous.roles?.[0]==='pride'&&previous.intent?.plan&&previous.takes?.[0]?.roles){
   const first={...previous.takes[0],label:'照れ隠し'}
   return {...previous,takes:[first,...resolved.takes.slice(1)],directed:true}
  }
  if(!previous.roles&&!previous.mood)return resolved
 }
 if(previous.roles||previous.mood&&!concrete&&!dramatic.test(text))return
 const hints=clauses.map(cue).filter(Boolean)
 const opening=hints[0],ending=hints.at(-1)
 const reversal=dramatic.test(text)&&clauses.length>1
 const pair=hints.length>1&&opening!==ending&&(reversal||literal)
 const {start,end}=stageScores(text)
 const scores={start:byKey(start),end:byKey(end)}
 const topStart=start[0].key,topEnd=end[0].key
 const strong=end[0].score>.29&&end[0].score-end[1].score>.095
 const strongStart=start[0].score>.30&&start[0].score-start[1].score>.10
 const existing=previous.intent?.plan
 const simple=existing?.split('-')??[]
 // A matched scene, edited intent or named master remains available unchanged.
 if(existing&&pair&&simple[0].split('.').includes(opening)&&simple.at(-1).split('.').includes(ending))return
 if(previous.intent&&!pair&&!literal&&(!strong||(!image.test(text)&&previous.intent.motion!=='compose')))return
 if(previous.intent&&literal&&!pair&&existing&&simple.at(-1).split('.').includes(literal))return
 if(!previous.intent&&!pair&&!literal&&(!narrated||!(strong||strongStart)))return
 if(!pair&&!concrete&&previous.intent&&!image.test(text)&&!['compose','wave','bow','routine','cheer','nod'].includes(previous.intent.motion))return
 if(!pair&&!concrete&&existing&&(!literal||!narrated||reversal)&&!image.test(text))return
 if(previous.intent&&!pair&&!narrated&&!concrete&&previous.intent.motion!=='compose')return
 if(previous.intent?.motion==='compose'&&!simpleMotion&&!reversal&&!image.test(text)&&!literal)return
 if(!literal&&!pair&&!image.test(text)&&previous.intent)return
 let a=pair?opening:topStart,b=pair?ending:(literal??(strong?topEnd:topStart))
 if(!pair&&hints.length&&reversal&&end[0].score>.32&&ending!==topEnd&&!literal)b=topEnd
 if(!pair&&!literal&&a!==b&&strongStart&&!strong)b=a
 if(!pair&&literal&&(!narrated||concrete))a=b
 if(!pair&&!strongStart&&!reversal)a=b
 const locked=!!literal||!!(pair&&cue(clauses.at(-1)))
 const selected=chooseFamily(a,b,scores)[0].split('-')
 const between=selected.length===3&&selected[0]===a&&selected[2]===b?selected[1]:null
 const plan=compress(between&&a!==b?[a,between,b]:[a,b])
 if(!plan||plan===existing||plan===previous.intent?.motion)return
 const plans=alternatives(a,b,scores,!!pair,locked,plan)
 return sceneTakes(plans,text)
}

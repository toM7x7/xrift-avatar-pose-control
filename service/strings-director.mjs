// The actor owning a gesture can change in the middle of a sentence.
// First preserve cuts the user actually asked for, then try a learned
// response to an event. A cut string should not add an upright pause.
import {stringAction,stringRole,stringHint,subjectPhoto} from './strings-language.mjs'
import {stringWords,stringSignals} from './strings-features.mjs'
import {stringMoves} from '../src/authoring/strings.mjs'
import {routineText,validateRoutine} from '../src/authoring/routine.mjs'
import {beside,action} from './acted-beat.mjs'
import {joinScenes} from './air-director.mjs'
import {courtAction} from './court-language.mjs'
import {playEnding} from './air-endings.mjs'
import {readOutcome,consequences} from './air-story.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

const clean=s=>s.replace(/^(?:[、。,.!…]|そして|その後|そのあと|最初[はに]|まずは?|それから|最後[には]|直後[にの]?|続いて|(?:着地|戻っ|降り|おり)(?:し?たら|して|て))+|[、。,.!…]+$/g,'')
const split=/[→⇒、。,.!…]+|(?<!写)(?:をやって|を演じて|して|て|た)から|(?<=[たの])(?:あと|後)[でに]?|からの(?=一礼|手を|撮影|拍手|お辞儀|ジャンプ)|(?:その)?次に|そのあと|その後|続いて|それから|そして|最後[はに]|(?<=振っ|跳ん|下げ|[叩た]い)[てで](?=カメラ|マリオネット|撮影|写真|糸|手首|操り|人形|無重力|宙)|(?:着地|帰還|戻っ|帰っ|降り)(?:して|したら|たら|て|のあと)|(?<=一礼|会釈|ジャンプ|ダンス|撮影|連写|拍手|お辞儀)して(?![るいきもたくあほ見])|(?<=撮っ|写し|踊っ|浮い|決め|[あ上]げ|[操取]っ|引い)[てた](?=から|振り[返向]|ふりかえ|手を|がっかり|拍手|一礼|お辞儀|[驚踊]|びっくり|ドヤ|ダンス|倒れ|崩れ|照れ|ジャンプ|空中)/g
const reveal=/(?:撮っ|撮り終え|撮影し終え|撮影し|カシャッ?とし|写し|[切押]っ|構え|シャッターを[切押]っ|レンズを向け|(?:カメラ|写真|レンズ|フレーム)に[収納お]さ?め|収め|連写し|激写し|撮り終わっ)(?:た直後に?|たつもりが|たら|た瞬間|ると|た途端|ていたら|たのに|たらしいが|たと思ったら|たあと|た次の瞬間)/
const noFall=/(?:倒れ|落ち|切れ|崩れ|崩れ落ち|ちぎれ|落下し)(?:ず|な[いく]|そうで止|ません)|切れそう|落下(?:は|を)?(?:なし|させな|不要)/
const snap=/(?:糸|ひも|紐)(?:が|を|は|の)?(?:いきなり|突然|全部|思わず|ふと|一気に)?(?:ぷ[つちっ]|プ[ツチッ]|ブチ|ぶち|[切き]れ|ほどけ)|(?:ぷつ|プツ|プチ|ぷち)[ンんッっ]?と?切れ|地面に落|ガクっと倒れ|(?:ぐったり|へた[るりっ]|へなへな|崩れ落ち|床に崩れ|膝から崩れ|電池切れ|力尽き|腰を抜か|崩れ(?:て|た|る|ます|ちゃ)|糸が外れ|ちぎれ|千切れ|落下|ドスン)/
const tail=/(?:出演|観客|客席|会場|拍手喝采|見られ|恥ずかし|気まず|しーん|大成功|失敗|最悪|真っ暗|写[らっ]てな|誰も|無人|無反応|映[らっ]てな|レンズ(?:の)?(?:蓋|キャップ|カバー)|カバー.{0,6}外し|電池|うまく撮れ|力尽き|気分|腰を抜|倒れ|赤面|静ま|大歓声|喝采|まさか|調子に乗|ドヤ|万歳|首を傾|驚|びっくり|がっかり|落ち込|反省|自慢|ふらふら|めまい|怖[いかっ]|だれも|ぐったり)/
const reversal=/(?:操|人形[遣使師]|指|黒幕|糸|手を引|踊らせ).{1,26}(?:[気き]づ|自分|俺の|私の|僕の|[逆返]|[はつ]ずが|たら.{0,8}膝|こっち|今度は|踊らさ|操られ)/
const cameraNames=/写真|激写|撮[るりっれろ影]|ファインダ|[一二三123]枚|カシャ|パシャ|レンズ|連写|シャッター|カメラ/
function small(s){
 if(!s||blocksMotion(s))return
 if(/^(?:急に|思わず|ふと|[後う]し?ろ[にを])?[振ふ]り(?:[向む](?:く|いて|いた)?|[返かえ]+(?:る|って|った))$/.test(s))return action('turn')
 if(/^(?:客席|仲間|会場|観客|お客さん|みんな)(?:に|へ)(?:向かって)?(?:一礼|お[じ辞][ぎ儀]|会釈)/.test(s))return action('bow')
 if(/^(?:おや|あれ|そっと|ふと|少し|軽く|不思議そうに|思わず)?首を?[傾か](?:し|たむ)?[げけ]/.test(s))return action('tilt')
 if(/^(?:突然|急に|我に[返かえ]って|現実に[戻もど]って)?(?:ビックリ|びっくり|驚[いく])/.test(s))return action('shock')
 if(/^踊り(?:始め|出す|だす|た[いう])/.test(s))return action('dance')
 if(/(?:^|で)(?:お礼|礼|ぺこり)$/.test(s))return action('bow')
 if(!noFall.test(s)&&snap.test(s)&&(!/電池|糸|人形/.test(s)||/力尽き|崩れ|落下/.test(s)))return action('collapse')
 const next=beside(s)??courtAction(s)
 return next?.plan?next:undefined
}
function adjacent(s){
 const line=stringAction(s)??small(s)
 if(!line?.plan||line.plan.includes('-'))return
 try{validateRoutine(line)}catch{return}
 return line
}

const ideas={
 shutter:[['傑作を自慢する','proud','nod'],['あれ、真っ暗？','tilt','shock']],
 puller:[['人形が反撃する','tangle'],['お客さんに一礼','bow']],
 limp:[['糸が切れてしまう','collapse'],['目が覚めて照れる','shock','scratch']],
 puppet:[['糸が切れて落ちる','collapse'],['降ろされて抗議する','stomp','turn']],
 tangle:[['ぷつんと落ちる','collapse'],['平気な顔でお辞儀','scratch','bow']],
 drifter:[['気持ちよくてごろん','lie'],['急に重力が戻る','shock','collapse']],
 beamup:[['返品される','collapse'],['何もなかった顔','turn','proud']]
}
const stringAct=r=>stringMoves.includes(r?.plan)
function arrange(rows,s){
 if(!rows.length||rows.some(r=>!r?.plan))return
 const takes=[]
 const add=(label,list)=>{
  if(list.length>6)return
  const intent=joinScenes(list),title=routineText(intent)
  if(takes.some(t=>t.intent.plan===intent.plan))return
  takes.push({label,intent,title,note:title})
 }
 const k=rows.findLastIndex(stringAct)
 if(k<0)return
 const main=rows[k]
 add('そのまま',rows)
 if(!/(?:だけ|のみ|以外なし|オチ(?:は|が|を)?(?:不要|いらない|なし|無し)|余計な.{0,3}なし)[でね。!]*$/.test(s)){
  if(k===rows.length-1){
   for(const [label,...ids] of ideas[main.plan]){
    if(ids[0]==='tangle'){
     if(main.beats1||/浮[かい].{0,3}(?:ない|ず)|地面|床|飛[ばべ]ない|操る[方側]だけ/.test(s)){
      add('得意げに振り返る',[...rows,action('turn'),action('proud')])
      continue
     }
     add(label,[...rows.slice(0,-1),{...main,plan:'tangle'}])
    }else add(label,[...rows,...ids.map(id=>action(id))])
   }
  }else{
   // The requested finish must stay last. Put preparation before the
   // main action to keep a physical connection to an explicit fall.
   const at=k===0||main.plan!=='beamup'?k:0
   for(const [label,id] of [['気配に振り向く','turn'],['うなずいて決行','nod'],['気合いを入れる','proud']]){
    if(takes.length===3)break
    if(id!==rows[at-1]?.plan)add(label,[...rows.slice(0,at),action(id),...rows.slice(at)])
   }
  }
 }
 if(!takes.length)return {error:'この演技は6場面まで組み合わせられます。',choices:[]}
 const {intent,note}=takes[0]
 return {intent,note,source:'suggestion',directed:true,takes,selected:0}
}
function answer(head,after,s){
 if(!head?.plan||!after)return
 const callback=head.plan==='shutter'&&/(?:円盤|ufo|未確認飛行物体|宇宙人|宇宙船|異星人|発光体)/.test(s)&&/(?:さらわ|攫わ|連れ去|拉致|吸[いわ引]|回収|お持ち帰り|テイクアウト|(?:気づ|自分|こっち|[僕私俺]).{0,14}(?:船内|中[にへで]))/.test(after)
 const next=stringAction(after)??(callback?stringAction('ufoに連れ去られて'+after):undefined)
 if(next?.plan)return arrange([head,next],s)
 if(/(?:直後|撮影後|そのまま|最後|戻っ|着地|し終わ|きっかけ)/.test(after)||!/(?:観客|客席|会場|誰も|[友仲]達|みんな|大勢|彼女)/.test(after)){
  const reply=small(clean(after))
  if(reply&&reply.plan!==head.plan)return arrange([head,reply],s)
 }
 const lost=head.plan==='shutter'&&/(?:レンズ.{0,3}(?:蓋|キャップ|カバー)|カバー.{0,6}外し|電池切れ|撮れな|写[らっ]てな|真っ暗)/.test(after)
 const role=lost?'empty':readOutcome(after)?.key??
  (/(?:観客|会場|客席|みんな).{0,8}(?:拍手|歓声)/.test(after)?'acclaim':
   /(?:見られ|赤面|恥ずかし|気まず)/.test(after)?'shy':/電池切れ|力尽き/.test(after)?'spent':undefined)
 if(role)return playEnding(head,role)
}
// Apply ownership and negation before splitting clauses. Once severed,
// "beside the puppeteer" can be misread as the actor's own role.
function outsideRole(s){
 if(/(?:人形|パペット|マリオネット|糸|カメラ).{0,16}(?:ところ|場面|操作|役|部分|演技|まね|真似|撮影)(?:は|を)?(?:省[くい略]|飛ば|抜[きい]|いらな|なし|やめ)/.test(s))return true
 if(/(?:人形師|人形[遣使]い|操り手|マリオネット|パペット|人形劇)(?:に向[けか]|に拍手|にエール|を見[てつ]|にお礼)/.test(s))return true
 if(/(?:人形|パペット|マリオネット)(?:が|は).{0,16}(?:ので|たから|のを見|を見て).{0,14}(?:私|僕|俺|自分|こっち|手を伸|びっくり|仰天|驚|手を振|拍手|飛び上が|避け)/.test(s)&&!/操られ|吊られ|動かされ/.test(s))return true
 if(/(?:糸|紐|操り|人形|撮影|写真|マリオネット|浮遊).{0,20}(?:真似|まね|動き|ポーズ|演技|ふり|芝居)(?:は|を)?(?:しな[いく]|せず|やらな|なくて|不要|やめ)/.test(s))return true
 if(/(?:人形(?:[師遣使]い?)?|マリオネット|ぬいぐるみ|パペット|操り手|黒幕|撮影係|カメラマン)(?:の(?:隣|近く|前|横|後ろ|そば|となり)に?(?:立|い|座)|に(?:話しかけ|声を|お辞儀|おじぎ|手を振)|が.{0,10}(?:倒れ|転び|落[ちっ]|外れ).{0,5}(?:拾|起こ|直|助))/.test(s))return true
 if(/(?:糸|紐|緊張).{0,6}切れた(?:よう|みたい).{0,8}(?:眠|寝|爆睡|熟睡)/.test(s))return true
 return false
}
export function directStrings(text){
 const s=clean(stringWords(text))
 if(!stringHint(s)||outsideRole(s))return
 // A photo can be the reason for a pose. Preserve explicit standing
 // directions and individual arm positions in that case.
 if(/(?:写真|撮りたい|撮るよ|撮影用)/.test(s)&&
    /(?:立ち姿|立ちポーズ|息の動き|呼吸の|左腕.{0,9}右腕|右腕.{0,9}左腕)/.test(s)&&
    !/(?:カメラ|レンズ|シャッター|構え|撮影するふり)/.test(s))return
 const cues=stringSignals(s)
 // The performer reacts to somebody else's gesture. The viewer
 // should clap for a photographer, not take their picture again.
 const spectator=/(?:撮る|撮影する|カメラを構えた)(?:方|人|親友|仲間|友達|相手)(?:に|へ|を見)/.test(s)
 if((spectator||cues.origin)&&!cues.backfire&&!cues.subject&&!subjectPhoto(s)){
  const self=s.match(/(?:[、,。]|のを見て|のを見たら|の横で|ので|間に?|くれたから)?(?:こっち|僕|私|俺|わたし|自分)(?:は|が|も)(.+)$/)?.[1]??
   s.match(/(?:撮った|撮っている|撮影する|撮影した|撮る)(?:[友親]人|友達|仲間|先生|相手|親友|あの子|[人方])(?:に|へ)(?:向かって)?(.+)$/)?.[1]
  const react=self&&(stringAction(self)??small(self))
  if(react?.plan)return {intent:react,directed:true,source:'suggestion',note:routineText(react)}
  if(cues.observe||self||/くれ[るた]|もら[いうっ]|いる間に?|に向かって/.test(s))return
 }
 const parts=s.split(/[→⇒]+/).map(clean).filter(Boolean)
 if(parts.length>1){
  if(!parts.some(p=>stringAction(p)?.plan))return
  const seq=parts.map(adjacent)
  if(seq.every(Boolean))return arrange(seq,s)
 }
 // Both halves can be descriptions of the same self-inflicted pull.
 // Read that reversal before splitting at a comma or a conditional.
 // A requested role change is two acts. Do not conflate it with
 // the surprise ending of a single uninterrupted reversal.
 const cast=s.match(/^(.+(?:人形[使遣]い|人形師|操る[方側]|マリオネット|パペット|黒幕|人形役))から(.+?)(?:に|へ)?役(?:交代|交替|を変え)/)
 if(cast){
  const pair=[stringAction(cast[1]),stringAction(cast[2])]
  if(pair.every(stringAct)&&pair[0].plan!==pair[1].plan)return arrange(pair,s)
 }
 const twist=(cues.backfire||reversal.test(s))&&stringRole(s)==='tangle'
 const link=s.match(reveal)
 if(!twist&&link&&cameraNames.test(s.slice(0,link.index+link[0].length))){
  const left=s.slice(0,link.index+link[0].length).replace(/たら$|た瞬間$|た途端$/,'た')
  const r=stringAction(left)
  if(r?.plan==='shutter'){
   const next=answer(r,clean(s.slice(link.index+link[0].length)),s)
   if(next)return next
  }
 }
 const chunks=s.replace(/(?:急に|突然|突如)?(?:重力|重さ)が戻っ(?:て|たら)/g,'、')
  .replace(/((?:帰還|着地|帰宅)した人)として(?=胸を|お辞儀|会釈|手を|喜|ドヤ)/g,'$1、')
  .replace(/(?<=れ|っ)て帰ってきたら|(?<=れて)帰還したら|(?:して|った)後に地球に戻り|(?<=んで|いて)いたら(?=重力)/g,'、').split(split).map(clean).filter(Boolean)
 // Dancing is what the doll does. In "as the doll, I dance" it
 // specifies the manner, not a second unconnected dance afterward.
 if(chunks.length===2&&/(?:マリオネット|パペット|操り人形|人形役)/.test(chunks[0])&&
  /^(?:今[夜日]は?|勝手に|かくかく|ぎこちなく)?(?:踊りたい|踊る|おどる|ダンスしたい|踊りだす|踊らされる)[よねの!]*$/.test(chunks[1])&&!/(?:それから|そして|次に|→|から踊|最後|続いて)/.test(s)){
  const dance=stringAction(s)
  if(stringAct(dance))return arrange([dance],s)
 }
 const before=[],after=[]
 if(!twist){
  while(chunks.length>1&&!stringHint(chunks[0])){
   const row=small(chunks[0])
   if(!row||/のよう|ながら|見上げ|向け|かが|しゃが|片手|(?:仲間|友達|相手|あいつ|彼女?)[がは]|して[いる].+を/.test(chunks[0]))break
   before.push(row);chunks.shift()
  }
 }
 while(chunks.length>1&&!stringHint(chunks.at(-1))){
  const row=small(chunks.at(-1))
  if(!row||row.plan!=='bow'&&/会場|観客|誰も|みんな|もら|くれ[るた]|気づい/.test(chunks.at(-1)))break
  after.unshift(row);chunks.pop()
 }
 if(chunks.length>1&&!/反対側|片側|片方|逆側/.test(s)&&(!twist||/役.{0,20}役|役[をの]?交[代替]|順番|役割を替/.test(s))){
  const seq=chunks.map((part,i)=>i&&!noFall.test(part)&&snap.test(part)&&/糸|紐|ひも/.test(part)&&/(?:操|人形|マリオネット|吊|糸|パペット)/.test(chunks[i-1])?action('collapse'):stringAction(part))
  if(seq.every(a=>a?.plan)&&new Set(seq.map(a=>a.plan)).size>1)return arrange([...before,...seq,...after],s)
 }
 if(chunks.length===2&&cameraNames.test(chunks[0])&&/(?:吸|さらわ|持ち去|回収)/.test(chunks[1])){
  const linked=answer(stringAction(chunks[0]),chunks[1],s)
  if(linked)return linked
 }
 const body=chunks.join('、')
 const main=stringAction(body)??(!before.length&&!after.length&&body!==s?stringAction(s):undefined)
 const empty=!after.length&&!before.length
 if(empty&&tail.test(s)){
  // If the subject of the ending is the audience, infer the actor's
  // response from the event. Keep the reversal in the whole setup.
  const pairs=[]
  for(const m of s.matchAll(/[、。,.!?…]+|はずが|(?<=[るすいく])と(?=観客|客席|会場|みんな|大歓声)/g)){
   if(m.index>0)pairs.push([s.slice(0,m.index),clean(s.slice(m.index+m[0].length))])
  }
  for(const [prefix,end] of [...pairs,...consequences(s)]){
   if(!tail.test(end))continue
   const head=stringAction(prefix)
   if(!head?.plan||twist&&head.plan!=='tangle')continue
   const draft=answer(head,end,s)
   if(draft)return draft
  }
 }
 if(!main?.plan)return main
 if(snap.test(body)&&main.plan!=='shutter'&&main.plan!=='puller'&&!noFall.test(body)&&after[0]?.plan!=='collapse')after.unshift(action('collapse'))
 return arrange([...before,main,...after],s)
}

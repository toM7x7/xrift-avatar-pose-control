import {reviseEncounter,encounterReplies} from './encounter-language.mjs'
import {reviseNuance,nuanceReplies} from './nuance-controls.mjs'
import {pulseMoves} from '../src/authoring/pulse.mjs'
import {pulseReplies,revisePulse} from './pulse-controls.mjs'
import {strideMoves} from '../src/authoring/stride.mjs'
import {strideReplies,reviseStride} from './stride-controls.mjs'
import {stringMoves} from '../src/authoring/strings.mjs'
import {reviseStrings,stringReplies} from './strings-controls.mjs'
import {courtMoves} from '../src/authoring/court.mjs'
import {reviseCourt,courtReplies} from './court-controls.mjs'
import {reviseInvert,invertReplies} from './invert-controls.mjs'
import {reviseBalance,balanceReplies} from './balance-controls.mjs'
import {reviseMusic,musicReplies} from './music-controls.mjs'
import {reviseWaltz,danceReplies} from './waltz-controls.mjs'
import {reviseHero} from './hero-controls.mjs'
import {clearSkySpin} from './sky-controls.mjs'
import {resetJetEffect} from './jet-controls.mjs'
import {bodySides} from './side-words.mjs'
import {changeContact,contactReplies} from './contact-controls.mjs'
import {routineText} from '../src/authoring/routine.mjs'
import {changeCharacter} from './character-controls.mjs'
import {changeMime} from './mime-controls.mjs'
import {changeEnding} from './air-story.mjs'
import {changeReaction} from './reaction-language.mjs'
import {airOptions,airReplies,isAerial} from './air-directives.mjs'
import {editScenes,clearHoverGesture} from './edit-scenes.mjs'
import model from './consult.json' with {type:'json'}
import {classifyPhrase} from './character-model.mjs'
import {adjustmentFields,applyChanges} from './controls.mjs'
import {parseMotion} from '../src/authoring/motion-intent.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

const jump=/ジャンプ|飛び跳ね|跳び[は跳あ上]|跳ね[るて]|跳躍|垂直跳び|飛び上が|跳ぶ|跳んで|ぴょ[んー]|ピョ[ンー]/
const hands=/手を?[ふ振]|バイバイ|挨拶|やっほ|手振り/
const walking=/走[りるっ]|駆け|歩[きくい]|足踏み|来[たるて]|やってき|近[づ付]|寄って|小走り|向かって|かけよ|かけ寄|ながらきた/
const blast=/波動[拳け]|はどうけん|ハドウケン|気功波|衝撃波|波動を|両手から|ビーム|エネルギー|(?<!空)気を|魔法|光線|チャージ|溜め|ためて/
const forbidden=/禁止|やめて|[す振]るな|せず|らず|ないで|しない|しなく|なしで|不要|翻訳|教えて|画像|調べて|説明|検索|映画|漫画|計算|逆立ち|宙返り|回転|片脚|片足|ロボット|瞬間移動|地団駄|寝転|土下座|踊|しゃが|屈伸|拍手|バク転|キック|蹴り|蹴って/
const actor=/迎える|出迎|待つ側|待っている|振り返す|振り返して|返事を|受ける/
const soft=/かわいい|可愛い|軽く|低[めくい]|小さ|控えめ|ちょこん|抑えて|弱く|高すぎ|少しだけ/
const strong=/強く|高[くいめ]|大き|全力|思い[切っ]|思いきり|勢いよく|豪快|力強|盛大|派手|元気いっぱい/
const slow=/ゆっくり|遅く|スロー/
const fast=/素早く|速く|早く|スピーディ/
const turn=/左右反転|反対|逆[の側向手]|入れ替|反転/
const segment=/たら|けど|のに|と思ったら|その後|最後に|次に|それから|してから|たあと|た後|→/
const normalize=s=>bodySides(s.normalize('NFKC')).replace(/[\s。!?、,「」]/g,'')
const invalidCount='ジャンプの回数は1〜3回から選べます。'
function setOptions(s,plan,label,prior){
 const patch={}
 if(soft.test(s)||label==='lower')patch.size1='soft'
 if(strong.test(s)||label==='higher')patch.size1='strong'
 if(slow.test(s))patch.rate1='slow'
 if(fast.test(s))patch.rate1='fast'
 if(/標準の速さ|速さを戻/.test(s))patch.rate1=null
 if(/標準の高さ|高さを戻/.test(s))patch.size1=null
 const side=/右手と左手|左手と右手/.test(s)?'both':/左/.test(s)?'left':/右/.test(s)?'right':/両手|両腕/.test(s)?'both':null
 if(plan==='jump'){
  const n=s.match(/(\d+|[一二三四五六七八九十]+)回/)
  if(n)patch.beats1=String(Number(n[1])||'一二三'.indexOf(n[1])+1)
  if(/可愛い|かわいい|やわらか|柔らか|ふわっ|静かに着地|着地を軽/.test(s))patch.landing1='soft'
  if(/よろけ|ふらつ/.test(s))patch.landing1='stumble'
  if(/下[ろげ]|おろす|腕は使わ|(?:腕|手)[はを]?下に/.test(s))patch.swing1='down'
  else if(side&&/手|腕/.test(s))patch.swing1=side
 }else{
  if(side&&(side!=='both'||plan==='approach'))patch.hand1=side
  if(turn.test(s)||label==='reverse')patch.hand1=prior?.hand1==='left'?'right':'left'
  if(plan==='release'){
   if(/長[くめい]|延ば|倍|じっくり|もっと[溜た]|しっかり|ためを増|時間を増/.test(s)||label==='longer')patch.hold1='long'
   if(/短|すぐ|一瞬|さっと|溜めすぎ/.test(s)||label==='shorter')patch.hold1='short'
   if(/反動|のけぞ|仰け反|吹っ飛|よろけ|ふっと/.test(s))patch.recoil1=/止め|反動なし|反動を消/.test(s)?'still':'big'
  }else{
   if(actor.test(s)||label==='reply')patch.role1='reply'
   if(/来る側|近づく側|来た人|駆け寄る側|近づいて|近づけて/.test(s)||label==='visit')patch.role1='visit'
   if(/もっと親し|フレンドリー|楽しそう/.test(s))patch.size1='strong'
  }
 }
 return patch
}

export function consultation(text,current){
 // Count repetitions in 回 or 度. Leave angles and 二段ジャンプ alone.
 const s=normalize(text).replace(/(^|[^\d.一二三四五六七八九十])([一二三四五六七八九十1-9])度(?!目|回|[°半])/g,'$1$2回')
 if(!s||text.length>80||blocksMotion(text)||forbidden.test(s)||s.startsWith('合成'))return
 const label=classifyPhrase(model,s)
 const prior=current?.motion==='routine'&&['jump','release','approach'].includes(current.plan)?current:null
 const greeting=!/^(?:こっち|こちら)に手を[振ふ]って/.test(s)&&!/(?:人違い|別人|知らない人|照れ隠し|取り繕)/.test(s)&&hands.test(s)&&(walking.test(s)||actor.test(s)||label==='approach'&&/向こ|こっち|こちらへ|きた|小走/.test(s))
 const release=!/突き出|連弾|交互|押し出|空気を/.test(s)&&blast.test(s)&&(/波動[拳け]|はどうけん|ハドウケン|気功波|衝撃波|放[つってて]|飛ば|撃[つっ]|出す|両手から/.test(s)||label==='release')
 const leap=jump.test(s)||label==='jump'&&/跳|飛び|ぴょ|ピョ/.test(s)
 // Combined sequences stay in the existing multi-scene parser.
 const recoil=prior?.plan==='release'&&/反動|のけぞ|吹っ飛|ふっと/.test(s)
 if((segment.test(s)&&!recoil)||leap&&(/手を振|バンザイ|万歳|腕を広げ|手を広げ|お辞儀|おじぎ|うなず|首を|振りながら|両手を上げ|揺れ|揺ら|崩れ|ダンス|走|歩|腕を前|手を前|飛び降/.test(s)||release))return
 if(leap&&/して(?:左|右|両)|てから|したら|して[ぁ-ん一-龥ァ-ン]+/.test(s.replace(/して(?:ほしい|みたい|欲しい|ください|くれる|着地|みて|もらいたい|下さい|ね$)/g,'')))return
 let plan=greeting?'approach':release?'release':leap?'jump':null
 const edit=/そのまま|変え|だけ|もっと|もう少し|同じ|今の|さっき/.test(s)
 if(prior&&!plan){
  // A new, complete request supersedes the previous take, even if it
  // contains an adjective that could also be interpreted as an edit.
  try{if(parseMotion(s).motion)return}catch{}
  if(/手を[振ふ]|おじぎ|伸び|ストレッチ|背伸び|バンザイ|拍手|会釈|敬礼|迎えるポーズ|おはよう|こんにちは|かめは|連弾/.test(s))return
 }
 if(prior&&(!plan||edit&&plan===prior.plan)){
  if(!plan&&/お辞儀|立ち待機|両手を前|案内|バイバイ|挨拶して/.test(s))return
  if(!plan&&/手を振りながら|腕を広げ|首を|体を|踊|お礼|横に揺/.test(s))return
  if(!plan&&prior.plan==='jump'&&/波動|ビーム|溜め/.test(s))return
  plan=prior.plan
 }else if(current?.motion==='wave'&&/近づ|足踏み|駆け寄|迎える側/.test(s))plan='approach'
 if(!plan)return
 if(/\d/.test(s.replace(/[123]回/g,''))||/[四五六七八九十]回|[一二三]回.*回|回.*回|[.．]?[0-9]+[.．]/.test(s)){
  if(plan==='jump'&&s.includes('回'))return {error:invalidCount,choices:[]}
  return
 }
 if(plan!=='jump'&&s.includes('回'))return
 if((slow.test(s)&&fast.test(s))||(strong.test(s)&&soft.test(s)))return
 const isEdit=prior?.plan===plan&&(edit||!greeting&&!release&&!leap||/もっと|反動|振るのはそのまま|溜めを/.test(s))
 const base=isEdit?prior:{motion:'routine',plan}
 if(!isEdit&&plan==='jump')base.beats1=/ぴょんぴょん|ピョンピョン/.test(s)?'2':'1'
 if(!isEdit&&plan==='approach'&&current?.motion==='wave'&&!greeting&&current.side)base.hand1=current.side
 const patch=setOptions(s,plan,label,base)
 if(isEdit&&!Object.keys(patch).length)return
 if(patch.beats1&&!['1','2','3'].includes(patch.beats1))return {error:invalidCount,choices:[]}
 const intent=applyChanges(base,patch)
 return {intent,source:'direct',editing:!!isEdit,note:explainTake(intent)}
}

// A reply always describes the take that can actually be played.
export function explainTake(r){
 if(r?.motion!=='routine')return
 if(r.plan.split('-').some(id=>id==='nuance'||pulseMoves.includes(id)||strideMoves.includes(id)||stringMoves.includes(id)||courtMoves.includes(id)||id==='hero'||id==='kneel'||id==='dance'||id==='violin'||id==='conduct'||id==='balance'||id==='invert'||id==='gravity')||
    Object.keys(r).some(k=>k.startsWith('impact')||k.startsWith('sync')))return routineText(r)
 if(r.plan==='brace')return (r.hand1==='left'?'左手':'右手')+'を高く構え、両手で衝撃を受け止めます。'
 if(r.plan==='dodge')return '膝を曲げて身を低くし、'+(r.look1==='left'?'左':'右')+'に頭を逃がします。'
 if(r.plan==='wall')return '見えない壁に両手を当て、'+(r.beats1??2)+'回押し込みます。'
 if(r.plan==='flutter')return '両腕で'+(r.beats1??2)+'回羽ばたき、足が地面を離れず足元を見ます。'
 if(r.plan==='release')return (r.hand1==='left'?'左':'右')+'腰で'+(r.hold1==='long'?'長く':r.hold1==='short'?'短く':'')+'溜め、両手を前に押し出し'+(r.recoil1==='big'?'、反動で上体をそらします。':'ます。')+'光や飛び道具は含みません。'
 if(r.plan==='approach'){
  const hand={left:'左手',both:'両手'}[r.hand1]??'右手'
  return r.role1==='reply'?'迎える側で、相手に気づいて'+hand+'を振り返し、少し身を乗り出します。':'近づく側で、その場で足踏みしながら'+hand+'を振り、止まり際に首を傾げます。'
 }
 if(r.plan==='jump')return 'その場で'+(r.size1==='strong'?'高く':r.size1==='soft'?'小さく':'')+(r.beats1??2)+'回跳んで、'+(r.landing1?.endsWith('End')?'最後だけ':'')+(r.landing1?.startsWith('soft')?'深く膝を曲げて':r.landing1?.startsWith('stumble')?'少しよろけながら':'膝で衝撃を受けて')+'着地します。'
}
export function suggestions(r){
 if(!r)return []
 const feelings=encounterReplies(r)??nuanceReplies(r)??pulseReplies(r)
 if(feelings)return feelings
 const steps=strideReplies(r)
 if(steps)return steps
 const props=stringReplies(r)
 if(props)return props
 const ball=courtReplies(r)
 if(ball)return ball
 const trick=invertReplies(r)
 if(trick)return trick
 const save=balanceReplies(r)
 if(save)return save
 const music=musicReplies(r)
 if(music)return music
 const dance=danceReplies(r)
 if(dance)return dance
 if(r.plan==='hero')return [
  r.role1==='sting'?'顔を上げるだけ':'痛がるオチに',r.role1==='burst'?'反対の手で':'掌からビーム',r.spin1?'回転なし':'右に1回転']
 if(r.plan==='kneel')return [
  r.role1==='vow'?'手を差し出して':'胸に拳を当て敬礼','反対の手で',r.hold1==='long'?'短めに':'長めに']
 if(r.plan==='jump-clap'&&!r.impact1)return [
  r.sync2?'拍手まで間を取る':'着地と一緒に拍手',
  r.beats2==='3'?'拍手を1回に':'拍手を3回に',r.size1==='strong'?'最初を低く':'最初を高く']
 const contacts=contactReplies(r)
 if(contacts)return contacts
 if(isAerial(r.plan))return airReplies(r)
 const tempo=r.rate1==='slow'?'速く':'ゆっくり'
 if(r.plan==='brace')return ['反対の手で',r.size1==='strong'?'弱く':'強く',tempo]
 if(r.plan==='dodge')return ['反対方向に',r.size1==='strong'?'浅く':'深く',tempo]
 if(r.plan==='wall'||r.plan==='flutter')return [r.beats1==='3'?'1回に':'3回に',r.size1==='strong'?'小さく':'大きく',tempo]
 if(r.plan==='stagger')return ['反対から',r.size1==='strong'?'小さく':'もっと大きく',tempo]
 if(r.plan==='bonk')return ['反対の手で',r.size1==='soft'?'深く':'浅く',tempo]
 if(r.plan==='clap')return [r.beats1==='3'?'2回に':'3回に',r.size1==='strong'?'小さく':'大きく',tempo]
 if(r.plan==='curtain')return [r.size1==='strong'?'浅く':'深く',tempo]
 if(r.plan==='jump')return [r.size1==='strong'?'低めに':'もっと高く',r.beats1==='1'?'そのまま2回':'一回だけ','着地を柔らかく']
 if(r.plan==='release')return [r.hold1==='long'?'溜めを短く':'溜めを長く','反対側から',r.recoil1==='big'?'反動なし':'反動でのけぞる']
 if(r.plan==='approach')return [r.role1==='reply'?'近づく側に':'迎える側に','反対の手で','もっと親しげに']
 if(r.motion==='routine')return ['もっとゆっくり','最後だけ大きく']
 const options=adjustmentFields(r)
 return options.filter(f=>['pace','side','width','depth'].includes(f.key)).map(f=>f.key==='side'?'反対の手で':f.key==='pace'?'ゆっくり':f.key==='width'?'腕の幅を広く':'深く')
}

// Resolve short replies against the controls of the playing take. Never
// re-parse a partial instruction as a replacement for the entire motion.
export function revise(text,current,resolve){
 const s=normalize(text)
 const routine=current?.motion==='routine'
 if(routine&&text.length<=80){
  const feeling=reviseEncounter(s,current)??reviseNuance(s,current)??revisePulse(s,current)
  if(feeling)return feeling
  const steps=reviseStride(s,current)
  if(steps)return steps
  const prop=reviseStrings(s,current)
  if(prop)return prop
  const ball=reviseCourt(s,current)
  if(ball)return ball
  const trick=reviseInvert(s,current)
  if(trick)return trick
  const save=reviseBalance(s,current)
  if(save)return save
  const music=reviseMusic(s,current)
  if(music)return music
  const dance=reviseWaltz(s,current)
  if(dance)return dance
  const support=reviseHero(s,current)
  if(support)return support
 }
 if(routine&&text.length<=80&&current.plan?.includes('jump-clap')){
  const contact=/^(?:拍手を?)?着地(?:した瞬間|と同時|と一緒|直後|に合わせて)(?:に|で)?(?:拍手|手拍子|クラップ)?(?:して|する)?$/.test(s)
  const pause=/^(?:着地から|着地後|拍手まで|拍手の前に)?(?:少し|もっと)?間を(?:取|と|空け|あけ)(?:る|っ?て)?$/.test(s)
  if(contact||pause){
   const ids=current.plan.split('-')
   const hits=ids.flatMap((id,i)=>id==='clap'&&ids[i-1]==='jump'&&!current['impact'+i]?[i+1]:[])
   if(hits.length!==1)return {error:'タイミングを変える拍手を一つ選んでください。',choices:[]}
   const intent=applyChanges(current,{['sync'+hits[0]]:contact?'touch':null})
   return {intent,note:routineText(intent),editing:true}
  }
 }
 if(routine&&text.length<=80&&current.plan?.split('-').includes('floatbeat')&&clearSkySpin(s)&&
    /^(?:(?:[1-6一二三四五六]場面目|最後|最初|浮遊拍手)(?:だけ|の|は)?)?(?:回らない(?:で)?|(?:回転|スピン|ひねり)(?:を|は)?(?:止め[るて]|やめる|外して|外す|なしで?|なく[しす]て?|不要))$/.test(s)){
  try{return editScenes(s,current,consultation,adjustControls,resolve)}catch{return}
 }
 if(routine&&text.length<=80&&resetJetEffect(s)&&/(?:glide|airswim)/.test(current.plan)&&
    /^(?:(?:[1-6一二三四五六]場面目|最後|最初|水平飛行|飛行|平泳ぎ|泳ぎ)(?:の|は|だけ)?)?(?:回らない|ひねらない|肩をすくめず|肩をすくめないで|(?:肩(?:を?すくめる)?|お手上げ|オチ|ロール|回転|ひねり|スピン)(?:は|を)?(?:いらない|要らない|不要|なし|やめる|やめて|しない|なしで|外す|外して|止めて))$/.test(s)){
  try{return editScenes(s,current,consultation,adjustControls,resolve)}catch{return}
 }
 if(routine&&text.length<=80){
  const incident=changeContact(s,current)
  if(incident)return incident
 }
 if(routine&&text.length<=80&&current.plan?.split('-').includes('levitate')){
  const clear=clearHoverGesture(s,current)
  if(clear)return clear
 }
 if(routine&&text.length<=80&&!blocksMotion(text)&&!/キャンセル|取り消|やめ|ないで|禁止|しない|変えない|不要/.test(s)){
  const ending=changeEnding(s,current)
  if(ending)return ending
 }
 const invalid={error:'変更は反映していません。場面と変えたい動きを1つ指定してください。',choices:[]}
 if(!s||text.length>80||blocksMotion(text)||/取り消|キャンセル|不要|やめ|しな[いく]|変えない|禁止|せず|らず|ないで|なしで|翻訳|教えて|画像|調べて|説明|検索|映画|漫画|計算|片脚|片足|瞬間移動|バク転/.test(s))return routine?invalid:undefined
 if(!routine)return /([1-6一二三四五六])場面目|冒頭|最初|最後/.test(s)?undefined:adjustControls(s,current)
 try{return editScenes(s,current,consultation,adjustControls,resolve)}
 catch{return invalid}
}

function adjustControls(part,current){
 const physical=changeCharacter(part,current)??changeMime(part,current)
 if(physical)return physical
 const reaction=changeReaction(part,current)
 if(reaction)return reaction
 if(isAerial(current.plan)){
  const change=airOptions(current.plan,part,current)
  if(change.error||change.changed)return change
 }
 if(forbidden.test(part)||/お辞儀|会釈|バンザイ|伸び|手を振って|挨拶して|ストレッチ|かめは|連弾/.test(part))return
 const fields=adjustmentFields(current)
 const patch={}
 const count=part.match(/(\d+|[一二三四五六七八九十]+)回/)
 if(current.motion==='routine'&&count&&(!/^[123一二三]$/.test(count[1])||!fields.some(f=>f.key.startsWith('beats'))))return {error:'回数はジャンプやダンスなど、回数を選べる動作で1〜3回を指定できます。',choices:[]}
 if(current.motion==='routine'&&/秒|[0-9一二三四五六七八九十]+度|BPM/i.test(part))return
 const simple=current.plan&&['jump','approach','release'].includes(current.plan)
 if(current.plan==='jump'&&/最後.*着地/.test(part)){
  const mode=/よろけ|ふらつ/.test(part)?'stumble':/ふわ|やわらか|柔らか/.test(part)?'soft':null
  if(mode)return {intent:applyChanges(current,{landing1:mode+'End'})}
 }
 if(simple){
  const reply=consultation(part,current)
  if(reply?.error)return reply
  if(reply?.intent?.plan===current.plan){
   const changes=setOptions(part,current.plan,classifyPhrase(model,part),current)
   if(Object.keys(changes).length){
    const intent=applyChanges(current,changes)
    return {intent,note:explainTake(intent)}
   }
  }
 }
 // Applies tempo to every scene unless the request identifies just one.
 if(count&&/\.|回.*回/.test(part))return
 const magnitude=strong.test(part)||/元気(?![がの]?な[いく])|はしゃ|激し|オーバー|大胆|大げさ|堂々|得意げ|誇らしげ|自信満々/.test(part)?'strong':soft.test(part)||/さりげな|遠慮|恥ずかし|おとなし|落ち着(?!かない)|控え目|繊細/.test(part)?'soft':null
 const tempo=fast.test(part)||/キビキビ|きびきび|シャキッ|テキパキ|テンポを上げ/.test(part)?'fast':slow.test(part)||/ゆったり|のんびり|しっとり|まったり|テンポを下げ/.test(part)?'slow':null
 if((fast.test(part)&&slow.test(part))||(strong.test(part)&&soft.test(part)))return
 for(const {key,defaultValue,options} of fields){
  const kind=key.replace(/\d+$/,'')
  const apply=v=>{if(options?.some(o=>o.value===v))patch[key]=v}
  if(tempo&&['rate','pace'].includes(kind))apply(tempo)
  if(count&&['count','beats'].includes(kind)){
   const number=Number(count[1])||' 一二三四五六七八'.indexOf(count[1])
   apply(kind==='count'?number:String(number))
  }
  if(magnitude&&['size','intensity'].includes(kind))apply(magnitude)
  if(kind==='width'&&/狭|広|大き|小さ/.test(part))apply(/狭|小さ/.test(part)?'narrow':'wide')
  if(kind==='depth'&&/深|浅/.test(part))apply(part.includes('深')?'low':'high')
  if(kind==='look'&&/顔|向き|視線/.test(part)&&/左|右/.test(part))apply(part.includes('左')?'left':'right')
  if(['hand','side'].includes(kind)){
   if(turn.test(part))apply((current[key]??defaultValue)==='left'?'right':'left')
   else if(/左手|右手|両手/.test(part))apply(part.includes('左')?'left':part.includes('右')?'right':'both')
  }
 }
 if(Object.keys(patch).length)return {intent:applyChanges(current,patch)}
}


// Keep the same editable representation when phrases are linked in time.
export function joinTakes(text){
 const s=normalize(text)
 if(!/してから|それから|その[後あ]|のあとに?|たあとに?|→|続いて/.test(s))return
 const parts=s.split(/してから|それから|その後に?|そのあとに?|のあとに?|たあとに?|→|続いて/).filter(Boolean)
 if(parts.length<2||parts.length>3)return
 const takes=parts.map(part=>consultation(part)?.intent)
 if(takes.some(t=>!t)||!takes.some(t=>t.plan==='approach'||t.plan==='release'))return
 const intent={motion:'routine',plan:takes.map(t=>t.plan).join('-')}
 takes.forEach((t,i)=>{
  for(const [key,v] of Object.entries(t))if(key.endsWith('1'))intent[key.slice(0,-1)+(i+1)]=v
 })
 return {intent,source:'direct',note:takes.map(explainTake).join(' ')}
}

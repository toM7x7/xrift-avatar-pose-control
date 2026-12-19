// Assign each beat to the performer before simplifying the sentence.
// The trained decoder distinguishes a spectator, an incoming attack,
// two consecutive beats, and a clap timed to the impact of a landing.
import {blocksMotion,negativeMessage} from '../planner/text-guard.mjs'
import {routineText} from '../src/authoring/routine.mjs'
import {joinScenes} from './air-director.mjs'
import {castFeatures,castSignals} from './cast-features.mjs'
import {cueRanker} from './packed-scorer.mjs'
import {step} from './play-scenes.mjs'
import model from './cast-model.json' with {type:'json'}

export const rankCast=cueRanker(model,castFeatures)

function count(s,re){
 const found=s.match(re)?.[1]
 if(found)return String(Number(found)||' 一二三'.indexOf(found))
}
function direction(s){
 const side=s.match(/([左右])(?:側)?(?:へ|に|方向)/)?.[1]
 return side==='左'?'left':side==='右'?'right':undefined
}
function movement(id,s,touch){
 const row=step(id)
 if(id==='clap'){
  const n=count(s,/([1-3一二三])(?:回|度|発|拍)(?:だけ)?(?:の|ほど|続けて)?(?:拍手|手拍子|[両の]*手を|クラップ|かしわ手)/)
   ??count(s,/(?:拍手|手拍子|両手|手を|クラップ|かしわ手)(?:を|は|するのは|の数は)?([1-3一二三])(?:回|度|発|拍)/)
   ??count(s,/([1-3一二三])(?:回|度|発)(?:だけ)?[打鳴叩た]/)
  row.beats1=n??(touch?'1':'2')
  if(/大き[なめく]|盛大|思い[切き]|豪快/.test(s))row.size1='strong'
  if(/控えめ|小さ[めくな]|軽[くい]/.test(s))row.size1='soft'
  if(/指先|長袖/.test(s))row.meet1='tips'
  if(touch)row.sync1='touch'
 }
 if(id==='jump'){
  row.beats1=count(s,/([1-3一二三])(?:回|度|発)(?:だけ)?(?:の|連続で)?(?:[飛跳]|ジャンプ)/)
   ??count(s,/(?:ジャンプ|跳躍)(?:を|は|するのは)?([1-3一二三])(?:回|度|発)/)??'1'
  if(/高[くいめ]|大ジャンプ/.test(s))row.size1='strong'
  if(/低[くいめ]|小ジャンプ|小さく(?:[跳飛]|ジャンプ)/.test(s))row.size1='soft'
 }
 if(id==='dodge'){
  const side=direction(s)
  if(side)row.look1=side
  if(/深く/.test(s))row.size1='strong'
 }
 if(id==='brace'&&/[左右](?:手|腕)/.test(s))row.hand1=/左(?:手|腕)/.test(s)?'left':'right'
 if(/ゆっくり|遅く|のんびり/.test(s))row.rate1='slow'
 else if(/素早く|速く|すばやく/.test(s))row.rate1='fast'
 return row
}

// Add a preparation before the whole pair. Splitting the pair could
// silently move the clap away from the jump to which it belongs.
const opening={
 clap:[['うなずいてから','nod'],['びっくりしてから','shock']],
 jump:[['腰を落として勢いをつける','dip'],['得意げに胸を張ってから','proud']],
 dodge:[['驚いてから','shock'],['身構えてから','brace']],
 brace:[['身をすくめてから','dip'],['びっくりしてから','shock']],
 sad:[['ショックを受けてから','shock'],['バランスを崩してから','stagger']],
 shock:[['不思議そうに見つめてから','tilt'],['強がってから','proud']],
 cheer:[['一度驚いてから','shock'],['うなずいてから','nod']],
 dip:[['はっとしてから','shock'],['構えてから','brace']]
}
const lastReaction={clap:['軽く会釈する','bow'],jump:['万歳で締める','cheer'],dodge:['照れ隠し','scratch'],
 brace:['ほっとして一礼','bow'],shock:['頭を抱える','worry'],cheer:['拍手で締める','clap'],dip:['首をかしげる','tilt']}
// A size or repetition normally modifies the next action in its
// clause. Do not make applause small because the jump was low.
const verbs={jump:/ジャンプ|跳|飛[びぶん]|ぴょん/,clap:/拍手|クラップ|手拍子|手を|手のひら|手で|パチパチ/,dodge:/避け|よけ|かわ|躱|回避/}
function qualifier(s,ids,id){
 if(ids.length!==2||ids.some(x=>!verbs[x]))return s
 const parts=s.split(/(?:[、,。→⇒！!]|してから|いてから|のあと|その後|続いて|次に|それから|終えて|た後|[だた]ら)/)
 const mine=parts.filter(t=>verbs[id].test(t))
 if(mine.length===1&&parts.some(t=>!verbs[id].test(t)&&ids.some(x=>verbs[x].test(t))))return mine[0]
 return s
}
function stage(key,s,only){
 const touch=key==='landing'
 const ids=(touch?'jump-clap':key).split('-')
 const rows=ids.map(id=>movement(id,qualifier(s,ids,id),touch))
 const take=(label,beats)=>{
  const intent=joinScenes(beats),title=routineText(intent)
  return {intent,label,title,note:title}
 }
 const first=take('そのまま',rows),takes=[first]
 if(only){
  for(const [rate1,name] of [['fast','さっと'],['slow','ゆっくり']]){
   if(!rows[0].rate1)takes.push(take(name,[{...rows[0],rate1}]))
  }
 }else{
  const start=rows[0].plan
  for(const [i,[name,before]] of opening[start].entries()){
   const end=lastReaction[start]
   if(i===1&&end&&rows.length===1)takes.push(take(end[0],[...rows,step(end[1])]))
   else takes.push(take(name,[step(before),...rows]))
  }
 }
 return {intent:first.intent,source:'suggestion',directed:true,note:first.title,takes,selected:0}
}

// A movement can be explicitly removed while the other remains.
// Do not lift an unrelated prohibition in the same request.
const jumpBan=/(?:ジャンプ(?:は|を)?(?:しない|せず|禁止|なし|不要|しなく)|[跳飛]ば(?:ない|ず|なく))/g
const attack=/蹴|キック|[けげ]り|[足脚]技|旋風[足脚]|回転する[足脚]|[足脚]をくぐ|上段|回転攻撃|空中[のか]?攻撃|ジャンプ攻撃|空からの攻撃/
const observer=/A[がはの]|[をが]A|A[にへを]|見[たて上物]|迎え|応援|たたえ|褒め|[役係]|担当|[技K]り?に|ショー|Cを[送贈]|帰還/
const complex=/[前横]転|でんぐり|[跳飛]び箱|跳び[越こ]|[二2]段|宙返|大の字|両膝|膝を抱|キック|[跳飛]び[け蹴]|ジャンプ台|ジャンプ板|ジャンプ攻撃|くる[っり]|[一1]周|[一1]回転|[足脚]を広|回転ジャンプ|スピンジャンプ|片手|太鼓|手を振|横回転/
// Bind a completed stunt before assigning the recipient of the next
// gesture or the source of the applause heard in reply.
function performedFirst(a){
 if(!a.ordered||!a.clap||a.dodge||a.fall||a.noJump||a.noClap)return false
 const boundary=/(?:の(?:あと|後)|し(?:てから|た(?:あと|後))|決めた(?:あと|後)|終え[てた]|たら|だら|[→⇒])/.exec(a.s)
 if(!boundary)return false
 const before=a.s.slice(0,boundary.index)
 const after=a.s.slice(boundary.index+boundary[0].length)
 return /K|宙|J|[跳飛]び/.test(before)&&!/[AC]|見[たて]|受け|避け|かわし|よけ/.test(before)&&
   /^[に、,]?(?:[、,]|聞こえ(?:てきた|た|る)のは|鳴り響いたのは)?A席?(?:に|へ|から|の).{0,9}C/.test(after)
}
function candidates(raw,a){
 if(performedFirst(a))return []
 const {s,roles:r,owners:o,syntax}=a
 const incoming=a.hit&&attack.test(raw)
 const otherPerson=observer.test(s)||r.partner&&a.watching||o.witness
 // "The audience in front of me" is a location. Self-applause
 // after the stunt belongs to the story, including its ending.
 if(a.solo&&/Aの(?:目の)?前で|自分だけがC|自分で自分/.test(s))return []
 if(a.both&&r.intact&&syntax.sequence&&!syntax.other&&!a.noClap&&!a.noJump&&!a.hit&&
   !a.technique&&!a.arrival&&!a.overlap&&!r.opposite&&/自分の手|自分で|自ら/.test(raw))
  return a.applauseFirst?['clap-jump']:['jump-clap']
 if(a.both&&r.intact&&!a.hit&&!a.noClap&&!a.noJump&&!a.technique&&!r.opposite){
  if(syntax.sequence&&!syntax.other&&!a.watching&&!a.arrival&&!a.turn)
   return a.applauseFirst?['clap-jump']:['jump-clap']
  if(syntax.invitation&&(o.meJump||r.myCue||!r.myHands)&&!r.mimicked&&!a.overlap)return ['jump']
 }
 if(o.audience&&a.both&&!a.hit&&!a.technique&&!r.returned&&!a.noJump)return ['jump']
 if(r.returned&&!a.priority||r.participates&&!a.arrival&&!r.actorFirst&&!o.witness)return []
 if(a.shock&&otherPerson&&!a.fall&&!a.dodge&&(!r.mimicked||o.observed||o.theirJump))return ['shock']
 if(a.cheer&&otherPerson&&!a.solo)return ['cheer']
 if(incoming){
  if(a.dodge){
   if(!a.clap)return ['dodge']
   return ['dodge-clap','clap-dodge']
  }
  if(a.fall&&(a.inbound||r.moving||a.syntax.attack||/直撃|一撃|飛ばされ/.test(raw)||/A|負け|衝撃|やられ|ダウン|当た|くら|びっくり|押され/.test(s))&&!/失敗|滑っ|着地(?:を|後|で|し[たて])|余っ|決め|繰り出|(?:蹴り|キック|やって|して|着地)からの|勢い/.test(raw))
   return a.back?['shock-plop']:['sad-collapse']
  if(a.brace&&!/キックで止め|蹴りで止め/.test(raw))return ['brace']
  if(a.dip&&s.search(/屈|かが|しゃが|膝を[折曲]|腰を[沈落]/)>s.indexOf('K')&&!/からの|してから/.test(raw))return ['dip']
 }
 if(!a.clap||r.mimicked&&!a.arrival&&!o.witness)return []
 if(a.noJump||a.prefer&&(a.both||a.hit||r.signal||r.spectator))return ['clap']
 if(a.both&&a.noClap&&!a.hit)return ['jump']
 if(o.delegate||o.witness&&!a.solo&&!a.dodge&&!o.meJump)return ['clap']
 if(a.solo&&!a.priority&&!a.turn)return []
 if(r.simultaneous||/見られ|気づいたら|優勝|勝利/.test(raw))return []
 if(a.both&&r.audience&&!a.technique&&!a.hit&&!r.myHands)return ['jump','clap']
 if(otherPerson&&(!a.both||!a.ordered||/A[がはの]|見[たて]|[係役]|担当|人に|[私僕俺]は/.test(s))){
  if(a.both&&a.selfPraise&&!a.technique)return ['clap','jump']
  return ['clap']
 }
 if(!a.both||a.hit||complex.test(raw)||!a.ordered||r.opposite)return []
 if(a.overlap&&!a.arrival&&!a.turn&&!a.after&&!r.two)return []
 if(a.touch)return ['landing']
 if(syntax.lead!==syntax.trail)return [syntax.lead?'jump-clap':'clap-jump']
 if(a.turn&&!a.after||a.applauseFirst&&!r.later&&r.two)return ['clap-jump']
 if(r.two&&!a.applauseFirst)return ['jump-clap']
 return ['jump-clap','clap-jump']
}

// A performer as the object of 見る is the stimulus. A viewing
// location like 客席を見ながら is not a second performer.
const visitor=/(?:彼氏|ボクサー|魔法使い|格闘家|曲芸師|相方|ヒーロー|マジシャン|アイドル|ルーキー|新人)(?=に(?!な|変|扮)|へ|の(?!よう|まね|真似|つもり)|が|を|は)/g
const observing=/([跳飛踊宙浮]|ジャンプ|回し蹴り|キック)([^、,。]{0,24})を(?:(?:客席|観客席|会場|目の前|隣|すぐそば)(?:から|で))?見(?:ながら|て[いたる]*(?:皆|みんな|周り|観客)と一緒に)(?=.{0,8}(?:拍手|手拍子|手を[打叩]|クラップ))/g
function roleText(original){
 return original.replace(visitor,'相手')
  .replace(observing,'$1$2を見て')
  .replace(/(上空|空中|[回旋跳飛宙浮])[、,。]?([^、,。]{0,14})相手[にへ](?=.{0,8}(?:手を[打叩]|拍手|クラップ))/g,'$1$2相手を見て')
  .replace(/(ジャンプ|跳躍)(?:は|するのは|を始めるのは)([、,]?)(?:手を(?:叩い|打っ|たたい|鳴らし)て|拍手して|手拍子して|クラップして)から(?=開始|スタート|[!。]|$)/g,'$1の前に拍手')
  .replace(/(?:着地|接地)といっしょ/g,'着地と一緒')
  .replace(/(?:後ろ側|背中側|うしろ側|背後)に(?=.{0,5}(?:倒|転|ころ|こけ|つぶれ))/g,'後ろに')
  .replace(/(敵|相手|魔王|ボス|友達|仲間|ライバル)が(?:勢いよく|強く)?(?:繰り出し[たて]|仕掛けた|繰り出す|放[っつ]た?)(?=.{0,10}(?:蹴|キック|[足脚]技|旋風脚))/g,'相手の')
  .replace(/(?:[両の]*手|手のひら|掌)を(?:鳴らす|ならす|打つ|たたく|叩く|合わせる)(?:よりも?)?(?=(?:直前|前))/g,'拍手の')
  .replace(/(拍手|手拍子|クラップ)(?:を(?:始める|する|入れる|打つ)|する|よりも?)(?=直前|前)/g,'$1の')
  .replace(/(して|跳んで|叩いて|打って)みて(?=ね|よ|ください|[!?。]|$)/g,'$1')
  .replace(/(次[はに]|続いて|その後は?|それから)(?:自分の手で|自分で|自ら)(?=拍手|クラップ|手拍子)/g,'次に')
  .replace(/(次[はに]|続いて|その後は?|それから)(拍手|手拍子|クラップ)を?お願い(?:します)?/g,'$1$2')
  .replace(/(?:空中?|上空|頭上)からの(?=(?:[跳飛]び|回[転し])?(?:蹴|キック))/g,'飛んできた')
}
export function directCast(text){
 const original=text.normalize('NFKC').trim().toLowerCase()
 // Resolve inflections before assigning an actor. The みて in
 // してみて is a polite request and not a spectator watching.
 const raw=roleText(original)
 const a=castSignals(raw)
 if(!a.flight||a.blocked||!(a.clap||a.reacting))return
 if(/(?:膝|[足脚股]|ひざ|もも)の?(?:[下裏]|した)|背(?:中|後)で|お尻の下/.test(raw)&&a.clap&&!a.dodge)return
 if(a.hard&&!/(?:振ってくれた|踊り(?:子|手))/.test(raw))return
 if(a.noJump&&a.noClap||a.both&&/(?:C.{0,6}もJ|J.{0,6}もC)も(?:両方|どちらも|全部)?(?:やら|し|入れ|要ら|いら)(?:ない|なく|ず)/.test(a.s))return {error:negativeMessage}
 if(blocksMotion(raw)&&!(a.noJump&&a.clap&&!blocksMotion(raw.replace(jumpBan,''))))return
 if(/キックボード|拍手喝采|着地.*(?:再び|もう|また|さらに)|手を叩かれ|飛び起き|着地(?:する)?(?:前|まで|直前)|戻る前|(?:[額頭]に|弾の)一撃|(?:して|決めて|跳んで|[だた]ら).{0,14}てくれた|(?:クラップ|拍手).{0,20}そのあと.{0,16}(?:回転|蹴)/.test(raw))return
 // A qualifier such as 最後の音 is not a temporal connector
 // between verbs. Leave multiple airborne phrases to directSky.
 if(a.both&&!a.watching&&(!a.arrival&&!a.priority&&(
  /最[初後]/.test(a.s)&&!castSignals(raw.replace(/最[初後]/g,'')).ordered||
  /C.*(?:宙|浮|ホバ|無重力).*C/.test(a.s))))return
 const possible=candidates(raw,a)
 if(!possible.length)return
 const ranked=rankCast(raw),choice=ranked.find(x=>possible.includes(x.key))
 const none=ranked.find(x=>x.key==='ground').score
 // The ground detector also sees self-performed stunts with applause.
 // Accept a confident role cue only when its grammatical argument is
 // unambiguous and the actor is not performing a competing technique.
 if(!choice)return
 const r=a.roles
 const requires=possible.length===1&&(a.syntax.lead||a.syntax.trail||a.syntax.immediate||a.syntax.invitation||r.applause||r.intention||r.bystander||r.attack||r.two||r.answer||
  a.owners.delegate||a.owners.audience||a.owners.witness)
 if(choice.score<.19)return
 if(none-model.margin*choice.score>model.threshold&&
    !(requires&&choice.score>=.31&&choice.score>=none-(a.owners.observed&&r.bystander ? .22:.1)))return
 const key=choice.key
 return stage(key,original,a.priority&&['clap','jump'].includes(key))
}

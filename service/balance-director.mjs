// Keep the flight and recovery adjacent in every take. A gesture inserted
// between them would stand the performer upright after the touchdown.
import {waistCue,handsOnHips,closingPose} from './closing-pose.mjs'
import {routineText} from '../src/authoring/routine.mjs'
import {aerialMoves} from '../src/authoring/aerial.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'
import {simpleBeat,joinScenes,directAir} from './air-director.mjs'
import {namedAerial,airOptions} from './air-directives.mjs'
import {skyAction} from './sky-language.mjs'
import {jetAction} from './jet-language.mjs'
import {balanceWords} from './balance-features.mjs'
import {balanceOptions,balanceAction,cueForBalance,noCircles,notPerformer} from './balance-language.mjs'

const adjacent=/(?:ジャンプ|[飛跳][ぶんび躍]|はね|跳ね|バウンド|ホップ|宙|空中|スピン|[12一二]回転|滑空|浮(?:[い上遊か]|き(?!みたい|のよう|っぽ))|滞空|ホバ|ぴょん|エアダッシュ|キック|蹴り|前転|グライド|後転|フリップ|フライト)/
const separate=/[→⇒]+|そのあと|その後|続いて|それから|次に|してから|[てで]から|からの|最後[はに]|を終えて/
const edge=/^[!,.、。~〜・→⇒]+|[!,.、。~〜・→⇒]+$/g
const land=/(?:着[地陸氷]|接地|地[面上]に[降下お]|降り[たてる]|下りた|降り立|地上で|落下後)/
const risk=/(?:おっと|よろ[けめっり]|[体態]勢|[ぐふ][らる](?:っ|つ|い)|耐え|堪え|[グフ]ラ|バランス|着地.{0,4}危|よた|足元|つんのめ|転ば|[こ転][けび]|倒れ|落ち[かそ]|滑[っりら]|足[がを]|つまず|踏みとど|踏ん張|立て直|持ち直|リカバリ|制動|急[停減]|(?:慣性|速度|勢い)を(?:殺|消|止|ゼロ)|[急緊]?ブレーキ|逆噴射|慣性|姿勢制御|ぎりぎり|[両手腕肩]+[でがを]?(?:ぐる|回|ばた)|こらえ|[傾揺]|転倒)/
const finish=/(?:深(?:々と|く)礼)|(?:深々と|深く|軽く|恥ずかしそうに|照れながら|[左右両]の?)?(?:頭を下げ|お[じ辞][ぎ儀]|会釈|一礼|バンザイ|万歳|ばんざい|照れ|頭を[掻か]|うなず|胸を張|ドヤ|キメ顔|決め顔|土下座|地団駄|手を[振ふ]|手でバイバイ|バイバイ|[顔目]をそら|拍手|ピース|寝転|ダンス|踊[っるり])/
// A mid-flight correction is handled by the flight model. Bracing
// against a projectile, pain and an overhead obstacle have their own
// contact and hand constraints, even if the text also says "hold on".
function otherEvent(s){
 const landed=land.test(s)||/(?:着地後|空から戻|飛び終|降下後|足がつ|着いて|着いた)/.test(s)
 const stumble=/(?:よろ|転[び倒]|[こコ]け|転ば|落ちかけ|崖|[倒崩]れ|ふら|ぐら|踏みとど|つまず|足.{0,3}滑|滑[っり]|おっと|姿勢[をが]|バランス|体勢)/.test(s)
 if(/(?:天井|枝|看板|梁|頭上|電灯|照明|頭.{0,5}当た|頭を[打ぶ]|痛[みい]|擦りむ|すりむ|指を[押こさ]|怪我)/.test(s)&&!/(?:よろ|足元|つまず|転びかけ)/.test(s))return true
 if(/(?:衝撃波|バリア|防[壁御]|シールド|盾|ガード|[飛跳]んで(?:[来くき]|いった)|攻撃|殴|[避か]わ[すし]|よけ[てる]|食ら|砲撃|飛来|痛み|涙を|あくびを|くしゃみ|笑いを)/.test(s)&&!stumble)return true
 if(!landed&&/(?:浮い.{0,5}まま|ホバリング[中でし]|空中[での]?急?(?:制動|ブレーキ|停止)|[空宙]中で.{0,12}(?:止ま|停止|ブレーキ|制動|減速)|(?:飛行|飛翔|ダッシュ)中に|途中で|上昇|再加速|再点火|再噴射|二段目|再上昇|浮いた状態|浮きながら|空中で姿勢|滞空中)/.test(s))return true
 if(!landed&&!stumble&&/(?:ジャンプ|空中|[飛跳]び|宙返り)/.test(s)&&!/(?:あと|から|終[わえ]|[たの後]後|直後|[→⇒、。]|降りた)/.test(s))return true
 return false
}
const startGesture=/^(?:(?:まず|最初に|軽く|[左右両]の?)*)(?:一礼|お[じ辞][ぎ儀]|手を[振ふ]|地団駄|挨拶|踊[るっり]|ダンス|胸を張|会釈|ドヤ|うなず)/
const explicit=/(?:深(?:々と|く)礼|頭を下げ|お[じ辞][ぎ儀]|会釈|手を[振ふ]|腰を|ドヤ|顔を|ジャンプ|ダンス|地団駄|一礼|踊[っりる]|万歳|ばんざい|肘を|胸を張|照れ|驚|しゃが|空中|[前後]宙|回転|宙返り|蹴り|[跳飛][ぶびん]|うなず|激しく踊)/
const tap=(plan,mods)=>({motion:'routine',plan,...mods})
const counts={ひとつ:1,一つ:1,ふたつ:2,二つ:2,みっつ:3,三つ:3}
const clean=s=>s.replace(edge,'').replace(/^(?:そして|それで|最後[にの]|あと[にで]?|そのまま|ついでに|次に)/,'')

function action(s){
 s=clean(s)
 if(!s)return
 const closing=closingPose(s)
 if(closing)return tap(closing.plan,closing)
 if(/深(?:々と|く).{0,4}(?:お[辞じ][儀ぎ]|礼|頭を下げ)/.test(s))return tap('curtain')
 if(/うなず|頷/.test(s))return tap('nod')
 if(/顔をそら|目をそら/.test(s))return tap('turn')
 if(/(?:[1-3一二三]回|[1-3一二三]度)(?:ぴょん|ピョン){2,}(?:跳ね|跳ぶ|ジャンプ)/.test(s))return simpleBeat(s,false)
 if(adjacent.test(s)){
  s=s.replace(/(ひとつ|一つ|ふたつ|二つ|みっつ|三つ)(?=(?:だけ|連続)?(?:ジャンプ|[飛跳][ぶんび]|跳ね))/g,m=>counts[m]+'回')
  const v=s.replace(/(?:星|スター)(?:の形[でに]|の)ジャンプ/,'スタージャンプ').replace(/(?:ひと|一)[飛跳]び|飛び上が|[飛跳]び上が|[飛跳]ぶ/,'ジャンプ')
  if(/(?:空中|宙で).{0,10}回(?:り|る|って|った)?$|[左右][へに]?回ってジャンプ|回りながらジャンプ/.test(v)){
   const roll=airOptions('airspin',v)
   return roll.intent??roll
  }
  const named=skyAction(v)??jetAction(v)
  if(named)return named.intent??named
  const id=namedAerial(v)
  if(id){
   const row=airOptions(id,v)
   return row.intent??row
  }
  const parsed=directAir(v,{setupOnly:true})
  if(parsed?.intent?.plan&&!parsed.intent.plan.includes('-'))return parsed.intent
  if(parsed?.error)return parsed
  return simpleBeat(v)
 }
 return simpleBeat(s)
}

function splitTake(s){
 const before=[],after=[]
 const phrases=s.split(separate).map(clean).filter(Boolean)
 // A comma between a direction and the object it modifies is not a cut.
 const at=phrases.findIndex(t=>cueForBalance(t.replace(/滑空/g,'')))
 if(at>=0){
  while(phrases.length>1&&before.length<at){
   const row=action(phrases[0])
   if(!row?.plan)break
   before.push(row)
   phrases.shift()
  }
  while(phrases.length>1&&(explicit.test(phrases.at(-1))||handsOnHips(phrases.at(-1)))&&!cueForBalance(phrases.at(-1))){
   const row=action(phrases.at(-1))
   if(!row?.plan)break
   after.unshift(row)
   phrases.pop()
  }
 }
 s=phrases.join('、')
 if(startGesture.test(s)){
  const m=s.match(/^(.{2,19}?)(?:[、。,]|から|して|って|[いし]たら|ていたら|ていると|[いんっ]で|ったら)(.+)$/)
  if(m&&cueForBalance(m[2])){
   const row=action(m[1]+(/[振ふ踊]$/.test(m[1])?'って':'て'))
   if(row?.plan){before.push(row);s=m[2]}
  }
 }
 const first=s.search(risk)
 if(first>=0){
  const rest=s.slice(first)
  const suffix=[finish.exec(rest),waistCue.exec(rest)].filter(Boolean).sort((a,b)=>a.index-b.index)[0]
  if(suffix&&suffix.index>1){
   const t=s.slice(first+suffix.index)
   if(!/(?:見[てら]|くれ|受け|返って|客|くれる|みんな|歓声|拍手が|拍手を浴)/.test(t)){
    const row=action(t)
    if(row?.plan){after.unshift(row);s=s.slice(0,first+suffix.index)}
   }
  }
 }
 const pos=[s.search(land),s.search(risk)].filter(v=>v>=0)
 const cut=pos.length?Math.min(...pos):s.length
 let prefix=s.slice(0,cut)
 if(prefix&&adjacent.test(prefix)){
  // The direction of an airborne turn is independent of the lean.
  if(!/(?:ダッシュ|飛ん|跳ん|ジャンプ|滑空|飛行|フライト|蹴り|キック)を?[左右](?:へ|に|側へ|側に)[、,。]*$/.test(prefix))prefix=prefix.replace(/(?:(?:[左右](?:へ|に|側へ|側に)|大きく|少し|小さく|強く|ゆっくり|コミカルに|素早く|軽く|右肩に|左肩に)[、,。]?)+$/,'')
  const launch=prefix.replace(/(?:[、。,!]|直後|後|あと|から|したら|決まった|[しっ]て|で|たら|気づけば|そのまま|最後|の|した|していたら){1,5}$/,'')
  if(launch&&adjacent.test(launch)){
   const row=action(launch)
   if(row?.error)return row
   if(row?.plan&&(row.plan==='jump'||aerialMoves.includes(row.plan))){
    before.push(row)
    s=s.slice(prefix.length)
   }
  }
 }
 return {before,phrase:clean(s),after}
}

// Keep the actual save. A planned show of confidence, pretending nothing
// happened and checking the ground tell different stories after it.
const ideas={
 catch:[['何事もなかったふり','turn','proud'],['照れてごまかす','scratch','bow']],
 wheel:[['大げさに礼をして締める','proud','curtain'],['見られたか確かめる','turn','scratch']],
 brake:[['姿勢を戻して勝利を宣言','proud','cheer'],['作動に驚き、平静を装う','shock','bow']]
}
const flourish=id=>tap(id,id==='proud'?{role1:'akimbo'}:{})
function perform(before,move,after,only){
 const takes=[]
 const add=(rows,label)=>{
  if(rows.length>6||takes.some(t=>t.intent.plan===rows.map(r=>r.plan).join('-')))return false
  const intent=joinScenes(rows),title=routineText(intent)
  takes.push({label,intent,title,note:title})
  return true
 }
 if(!add([...before,move,...after],'そのまま'))return {error:'一度の演技は6場面までです。',choices:[]}
 if(!only)for(const [caption,a,b] of ideas[move.role1??'catch']){
  if(!after.length){
   if(!add([...before,move,flourish(a),flourish(b)],caption))add([...before,move,flourish(b)],routineText(flourish(b))+'で締める')
  }else{
   // Do not split an airborne arrival. If a closing pose was requested,
   // insert the beat between the save and that closing pose.
   const id=after[0].plan===a?b:a
   if(id!==after[0].plan)add([...before,move,flourish(id),...after],routineText(flourish(id))+'を挟む')
  }
 }
 const {intent,note}=takes[0]
 return {intent,note,source:'suggestion',directed:true,takes,selected:0}
}
export function directBalance(text){
 const s=clean(balanceWords(text).replace(/ジャー+ンプ/g,'ジャンプ').replace(/ピョン/g,'ぴょん'))
 if(handsOnHips(s)){
  const {size,rate}=balanceOptions(s)
  const options={...size&&{size1:size},...rate&&{rate1:rate}}
  const first=tap('proud',{role1:'akimbo',...options})
  const rows=[[],[tap('nod')],[tap('turn')]]
  const takes=rows.slice(0,/だけ|のみ/.test(s)?1:3).map((pre,i)=>{
   const intent=joinScenes([...pre,first]),title=routineText(intent)
   return {label:['堂々と','うなずいてから','横を見てから'][i],intent,title,note:title}
  })
  return {...takes[0],source:'suggestion',directed:true,takes,selected:0}
 }
 if(!s||s.length>80||!cueForBalance(s)||notPerformer(s)||otherEvent(s))return
 if(blocksMotion(s.replace(noCircles,'').replace(/(?:その場[をで]?|[両左右]?足[をは]?|足元[はを]?)(?:一歩も)?動か(?:ず|さ(?:ず|ない))(?:で|に)?/,'')))return
 // A failed brake can still be followed by a deliberate recovery.
 // Use only the later action if it is an explicit new event.
 const lapse=s.match(/(?:ブレーキ|制動).{0,7}(?:効[かき]|き[かき]|利[かき]|間に合わ|でき|かから)な[いか].{0,10}?[。、!,](.+)$/)
 const change=lapse&&/(?:おっとっと|踏みとど|踏ん張|持ち直|立て直|こらえ|堪え)/.test(lapse[1])&&balanceAction(lapse[1])
 const draft=splitTake(change?lapse[1]:s)
 if(draft.error)return balanceAction(s)?draft:undefined
 const {before,phrase,after}=draft
 const move=balanceAction(phrase)
 if(!move)return
 return perform(before,move,after,/だけ[で。!、]?$|のみ[で。!、]?$|余計な.{0,4}なし/.test(s))
}

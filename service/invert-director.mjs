// What takes place before going upside down and what follows landing
// are separate beats. Keep the supported pose and its flight continuous.
import {simpleBeat,joinScenes,directAir} from './air-director.mjs'
import {closingPose,waistCue} from './closing-pose.mjs'
import {balanceAction} from './balance-language.mjs'
import {routineText} from '../src/authoring/routine.mjs'
import {uprightWords} from './invert-features.mjs'
import {invertAction,isInvertCue} from './invert-language.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

const trim=s=>s.replace(/^[、。,.~!?→⇒・…]+|[、。,.~!?→⇒・…]+$/g,'')
const clean=s=>trim(trim(s).replace(/^(?:そして|次に|さらに|続いて|最初は?|まずは?|最後に|最後は|の後[にで]?|のあと[にで]?|そのまま|その後[にで]?|それから|あとで)/,''))
const marker=/逆立[ちっつ]|倒立|上下逆|天地逆|逆さ|宙づり|(?:両?[手腕]|掌)で立|[手腕掌]で体を支え|(?:[腕手掌]の上|両手で支え)/
const explicit=/(?:一礼|会釈|[深軽]く礼|うなず|頷|頭を[下さ掻か]|[お御]?[辞じ][儀ぎ]|手を?[振ふ]|万歳|バイバイ|おはよ|あいさつ|挨拶|ピース|ガッツポーズ|ジャンプ|ダンス|踊[るりっ]|[跳飛]び(?:上が|蹴り)|[跳飛]んで|ぴょん|[前後]宙|宙返り|勝ち誇|ドヤ|胸を張|得意げ|決めポーズ|キメ顔|照れ|しょんぼり|がっかり|地団駄|泣[きく]|喜[ぶびん]|驚|土下座|手拍子|拍手|腰を抜か|屈伸|しゃが[むみん]|寝転|力尽き|崩れ落ち|[つ躓]まず|つんのめ|足がもつれ|(?:頭|あたま).{0,3}[ポぽ][リり]|ぐらつ|踏みとど|よろ[けめ]|踏ん張|おっとっと|持ち直|バランスを[崩取]|立て直)/
const cuts=/[、。,.~!?→⇒・…]+|(?:し[たて]|[ただ])(?:後|あと)[でには]?|の(?:後|あと)[でには]?|(?:して|[てで])から|からの|その後|そのあと|それから|次に|続いて|そして|最後[には]|(?<=た|だ)ので|(?<=ジャンプ|ダンス|倒立|逆立ち|拍手|倒立を|逆立ちを)して|(?<=着地|一礼|会釈)し(?:て|たら)?|(?:を)?(?:決めて|終えて)|(?<=だ|た)ら(?=拍手|手を振|ジャンプ|ぴょん|ドヤ|一礼|万歳|胸を張)|(?<=お辞儀|一礼|会釈|ジャンプ|拍手|おじぎ)から|(?:が)?終わったところで|(?<=飛ん)で(?=万歳|一礼|拍手)|(?<=振っ|跳ん|張っ|踊っ|跳ね)[てで]|(?<=照れ)て(?!(?:頭|あたま)(?:を?[か掻ポぽ]))/g
const air=/宙返り|[前後]宙|スピン|回転ジャンプ|ジャンプキック|キック|跳び蹴り|スタージャンプ/
const mistake=error=>({error,choices:[]})
const tap=(plan,patch)=>({motion:'routine',plan,...patch})

function sideAction(line){
 const s=clean(line).replace(/で(?:しめる|締める|終わ[るり]|おしまい|フィニッシュ)$/,'').replace(/^(?:何事もなかった(?:かの)?ように|何もなかった(?:かの)?ように|平静を装って|丁寧に|堂々と|恭しく|きちんと|観客に向けて)/,'')
 if(!s||blocksMotion(s)||!explicit.test(s)&&!waistCue.test(s))return
 const finish=closingPose(s)
 if(finish)return tap(finish.plan,finish)
 if(/(?:頭|あたま).{0,3}[ポぽ][リり]|照れ.{0,5}頭/.test(s))return tap('scratch')
 const save=balanceAction(s.replace(/(?:足がもつれ|足を取られ).{0,5}よろ[けめ][たるて]?(?:る|た)?$/,'よろけて踏みとどまる').replace(/(?:足がもつれて)?(?:つんのめ[っるり]|足がもつれる)(?:だけ)?$/,'よろけて踏みとどまる'))
 if(save)return save
 if(/勝ち誇/.test(s))return tap('proud',{role1:'akimbo'})
 if(/うなず|頷/.test(s))return tap('nod')
 if(/(?:深く|深い|深々と)(?:礼|一礼|お[じ辞][ぎ儀]|頭を[下さ]げ)/.test(s))return tap('curtain')
 if(air.test(s)){
  const flight=directAir(s,{setupOnly:true})
  if(flight?.error)return flight
  if(flight?.intent?.plan&&!flight.intent.plan.includes('-'))return flight.intent
 }
 return simpleBeat(s)
}

function partition(s){
 // Work inward only at an action boundary. "脚が万歳", "交互に
 // 膝を曲げる" and "片足を伸ばす" describe the pose itself.
 const parts=s.split(cuts).map(clean).filter(t=>t&&!/^(?:ね|よ|く[だた]さい|ほしい|欲しい|お願い(?:します)?)$/.test(t))
 const k=parts.findIndex(t=>marker.test(t))
 const before=[],after=[]
 if(k<0)return {before,after,body:s}
 for(let i=0;i<k;i++){
  if(i+1<k&&/(?:の登場|の出番|オープニング|開幕|ステージ[にで]登場)$/.test(parts[0])){parts.shift();continue}
  // 挨拶代わり describes the purpose of the next action.
  if(/(?:代わり|がわり|替わり|かわり)(?:に|として)?$/.test(parts[0])){parts.shift();continue}
  const row=sideAction(parts[0])
  if(!row?.plan){if(row?.error)return row;break}
  before.push(row)
  parts.shift()
 }
 const edge=parts.findIndex(t=>marker.test(t))
 while(parts.length>edge+1){
  const tail=parts.at(-1)
  // A subordinate reaction inside the fall is not a second beat.
  if(/(?:驚|びっくり|固ま|気づ|パニック|焦|動け|立て直).{0,22}(?:着地|落ち|落下|地上|降り)/.test(tail))break
  if(/(?:[足脚]で|[足脚]が(?!もつれ|滑|ふらつ|よろけ)|[足脚]の|みたいな|形の|両[足脚]|空中で|宙で|驚いて固ま|驚いて動け|膝を曲げ|意図せず|[気引重]力)/.test(tail)&&!waistCue.test(tail))break
  if(/(?:観客|客席|審査|拍手(?:が|を(?:浴び|もら|受け))|見られ|誰も|友人が|優勝|大歓声)/.test(tail))break
  const row=sideAction(tail)
  if(!row?.plan){if(row?.error)return row;break}
  after.unshift(row)
  parts.pop()
 }
 return {before,after,body:parts.join('、')}
}

// Two optional endings per style. When the ending was requested, keep
// it and change what led into the trick. Never insert a pause in flight.
const alternates={
 press:[['演技を披露してお礼','wave','curtain'],['誰か見てた？','turn','scratch']],
 straddle:[['見せ場を作って一礼','cheer','bow'],['見せびらかして照れる','proud','scratch']],
 split:[['体操の選手のように','proud','curtain'],['自分でも驚いて大喜び','shock','cheer']],
 pedal:[['やり切ってへとへと','proud','collapse'],['宙を走って得意顔','turn','proud']],
 float:[['足元を確かめてほっとする','tilt','nod'],['自分の力を自慢する','proud','wave']],
 flail:[['何もなかったふり','turn','proud'],['びっくりして腰が抜ける','shock','collapse']],
 sail:[['客席に手を振る','wave','curtain'],['思わず飛び跳ねる','jump','cheer']],
 freeze:[['我に返って頭をかく','tilt','scratch'],['こわごわ成功を喜ぶ','shock','cheer']]
}
function act(before,move,after,only){
 const takes=[]
 const add=(rows,label)=>{
  if(rows.length>6||takes.some(t=>t.intent.plan===rows.map(r=>r.plan).join('-')))return
  const intent=joinScenes(rows),title=routineText(intent)
  takes.push({label,intent,title,note:title})
 }
 add([...before,move,...after],'そのまま')
 if(!takes.length)return mistake('一度の演技は6場面までです。')
 const pose=move.role1??(move.plan==='gravity'?'flail':'press')
 const row=id=>tap(id,id==='proud'?{role1:'akimbo'}:id==='jump'?{beats1:'1'}:undefined)
 if(!only)for(const [label,x,y] of alternates[pose]){
  if(!before.length&&!after.length){
   add([move,row(x),row(y)],label)
  }else{
   // A named final handstand stays the final action. Insert a
   // preparatory beat instead of extending the ending.
   const id=[x,y,'nod','tilt','turn'].find(k=>k!==before.at(-1)?.plan&&
     !takes.some(t=>t.intent.plan.split('-')[before.length]===k))
   add([...before,row(id),move,...after],routineText(row(id))+(before.length?'を挟む':'から入る'))
  }
 }
 const {intent,note}=takes[0]
 return {intent,note,source:'suggestion',directed:true,takes,selected:0}
}
export function directInvert(text){
 const s=trim(uprightWords(text)).replace(/ピョン/g,'ぴょん')
  .replace(/手を([左右両])(?:の手)?で[振ふ]/g,'$1手を振')
  .replace(/(?:両)?[足脚](?:に|の裏に)戻っ(?:て|たら)(?=.{0,4}(?:拍手|一礼|手を振|おじぎ|万歳))/g,'、')
 if(!s||s.length>80||!isInvertCue(s))return
 if(/(?:ジャンプ|手を[振ふ]|踊り?|拍手|[左両右]手を[上あ]げ|一礼|ダンス)(?:し|り|って|き|い|をし|っ)?ながら.{0,6}(?:倒立|逆立ち)|(?:倒立|逆立ち)(?:して|し|の|をし)?(?:ながら|まま|と同時に|中に).{0,8}(?:ジャンプ|拍手|手を[振ふ]|踊[るりっ]|手で歩|ダンス|お辞儀|一礼)/.test(s))
  return mistake('両手をついている間は同時にできない動作です。「逆立ちしてから」のように順番に指定できます。')
 const draft=partition(s)
 if(draft.error)return draft
 const {before,after,body}=draft
 const move=invertAction(body)
 if(!move||move.error)return move
 if(/倒立|逆立ち/.test(s)&&!marker.test(body))return
 return act(before,move,after,/だけ[で。!、]?$|のみ[で。!、]?$|余計な.{0,4}なし/.test(s))
}

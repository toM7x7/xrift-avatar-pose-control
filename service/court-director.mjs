// A single throw includes its landing and possible rebound. Distinct
// commands surrounding it still get editable scenes in the same timeline.
import {simpleBeat,joinScenes,directAir} from './air-director.mjs'
import {balanceAction} from './balance-language.mjs'
import {invertAction} from './invert-language.mjs'
import {closingPose} from './closing-pose.mjs'
import {courtAction,courtHint} from './court-language.mjs'
import {courtWords} from './court-features.mjs'
import {courtMoves} from '../src/authoring/court.mjs'
import {routineText,validateRoutine} from '../src/authoring/routine.mjs'
import {blocksMotion} from '../planner/text-guard.mjs'

const clean=s=>s.replace(/^(?:[、。,.!…]+|そして|最初に|まずは?|そのあと|その後|次に|最後[には]|それから|からの|[たし]てから|直後に)+/,'').replace(/[、。,.!…]+$/,'')
const cuts=/[、。,.!…→⇒]+|(?:し[たて]|[ただ])(?:後|あと)[でには]?|の(?:後|あと)[でには]?|(?:して|[てで])から|(?<!空|上|天|雲|神)からの|(?<=一礼|会釈|お辞儀|おじぎ|万歳|拍手)から|(?<=入った|決まった|成功した|外した|外れた|失敗した|勝った|決めた|ミスした)(?:ので|から|あと|瞬間|ら)|その後|そのあと|それから|次に|続いて|そして|最後[には]|(?<=ダンク|スパイク|シュート|アタック|一礼|会釈|ダンス|拍手|ジャンプ|お辞儀|おじぎ|万歳|キャッチ|投下|発射|放出)して|(?<=ダンク|スパイク|シュート|着地|成功|失敗|一礼|会釈)し(?=て?一礼|拍手|踊|手を振|喜|驚)|(?<=振っ|叩い|放っ|跳ん|踊っ|投げ|避け|決め|受け止め|取っ|打っ)[てで](?=拍手|お辞儀|一礼|会釈|頭を|ドヤ|手を振|胸を|万歳|ダンク|スパイク|メテオ|シュート|ジャンプシュート|土下座|踊|ダンス|照れ)/g
const likely=/お[じ辞][ぎ儀]|一礼|会釈|おはよ|挨拶|こんにちは|手を?[振ふ]|拍手|ジャンプ|宙返り|逆立ち|倒立|飛び蹴り|[前後]宙|驚|びっくり|どや|ドヤ|胸を[張は]|得意げ|照れ|[頭顔]を[掻か]|万歳|バンザイ|ガッツ|得意|喜[ぶびん]|ダンス|踊[りるっ]|しょんぼり|がっかり|崩れ落ち|膝から崩れ|寝転|土下座|地団駄|[手腕]を腰に|頷|うなず|よろ[けめ]|踏みとど|こらえ|立て直/
const action=(plan,opts)=>({motion:'routine',plan,...opts})
function beside(s){
 if(/^礼(?:を(?:[すし]る?|した)?)?$/.test(s))return action('bow')
 if(!likely.test(s)||blocksMotion(s)||/からのパス|戻っ|返っ|ボール|自分[にの]|飛んでき|当た|キャッチ|直撃|[顔額]に|よけ|[避受]け|かが[むみん]|かわせ|反動|着地.{0,4}跳|踏み切|[投落]げ|[片両]手で(?!ガッツポーズ)|タイミング|驚くほど|のように|つもりで/.test(s))return
 if(/倒立|逆立ち/.test(s))return invertAction(s)
 if(/よろ|踏みとど|立て直|こらえ/.test(s))return balanceAction(s)
 const end=closingPose(s)
 if(end)return action(end.plan,end)
 if(/うなず|頷/.test(s))return action('nod')
 if(/^((?:小さく|大きく|力強く|思わず|勝利の|喜びの|ドヤ顔で))?ガッツポーズ/.test(s))return action('proud')
 if(/崩れ落ち|膝から崩れ/.test(s))return action('collapse')
 if(/喜[ぶびん]|バンザイ|両(?:手|腕)でガッツポーズ/.test(s)&&!/踊|ダンス|ジャンプ|拍手/.test(s))return action('cheer')
 if(/飛び蹴り|宙返り|[前後]宙|回転ジャンプ/.test(s)){
  const air=directAir(s,{setupOnly:true})
  return air?.intent?.plan&&!air.intent.plan.includes('-')?air.intent:undefined
 }
 return simpleBeat(s)
}
const outcomes={
 face:[['大げさに倒れる','shock','collapse'],['恥ずかしくなって謝る','scratch','bow']],
 catch:[['客席にアピール','proud','wave'],['喜んで跳ねる','jump','cheer']],
 evade:[['何事もなかったふり','turn','proud'],['あとから腰が抜ける','shock','collapse']]
}
function choices(rows,k,s){
 const takes=[]
 const add=(label,seq)=>{
  if(seq.length>6)return
  const intent=joinScenes(seq),title=routineText(intent)
  if(takes.some(t=>t.title===title))return
  takes.push({label,intent,title,note:title})
 }
 const move=rows[k],reaction=move.recoil1??(move.plan==='receive'?'catch':null)
 const ambiguous=!reaction&&/(?:戻っ|返っ|[跳は]ね返|ブーメラン|帰って|リバウンド|まさかの|失敗|弾かれ|自分に飛|自爆|自分を狙|自分の方に)/.test(s)
 if(ambiguous){
  const comic=/自爆|痛|失敗|うっかり|ドジ|コント|ギャグ|お笑|面白|まさか|逆襲|焦|ひどい/.test(s)
  const options=comic?['face','evade','catch']:['catch','evade','face']
  for(const recoil1 of options){
   const next=rows.slice()
   next[k]={...move,recoil1}
   add({face:'自分に直撃',catch:'何とかつかむ',evade:'危機一髪'}[recoil1],next)
  }
 }else{
  add('そのまま',rows)
  if(!/(?:だけ|のみ|以外なし|余計な.{0,4}なし)[!。]*$/.test(s)&&rows.length<6){
   const before=rows.slice(0,k),after=rows.slice(k+1)
   if(after.length){
    for(const [label,plan] of [['一拍うなずいて','nod'],['観客に手を振って','wave'],['周りを確かめて','turn']]){
     if(takes.length===3)break
     if(plan!==before.at(-1)?.plan)add(label,[...before,action(plan),move,...after])
    }
   }else if(reaction){
    const pose=id=>action(id,id==='jump'?{beats1:'1'}:id==='proud'?{role1:'akimbo'}:undefined)
    for(const [label,x,y] of outcomes[reaction])add(label,[...rows,pose(x),pose(y)])
   }else{
    // Preserve a request for a clean success. Otherwise allow the very
    // same flight to tell a different story when the object comes back.
    const win=/決まった|成功|絶対に|見事に|きれいに|勝った|優勝|戻らず|返らず|戻らない/.test(s)
    add('決めてアピール',[...rows,action('proud',{role1:'akimbo'}),action('wave')])
    if(win)add('うれしくて小躍り',[...rows,action('dance'),action('bow')])
    else add('跳ね返って自分に直撃',[...before,{...move,recoil1:'face'}])
   }
  }
 }
 if(!takes.length)return {error:'この演技は6場面まで組み合わせられます。',choices:[]}
 const {intent,note}=takes[0]
 return {intent,note,source:'suggestion',directed:true,takes,selected:0}
}
export function directCourt(text){
 const s=clean(courtWords(text))
 if(!courtHint(s)||/カメラで狙う|(?:写真|動画|映像)を?(?:撮|と[るりっ]|収め)|(?:を|の)撮影/.test(s))return
 const bits=s.split(cuts).map(clean).filter(Boolean)
 // A short remark after a full stop describes the preceding beat.
 // An explicit action in that remark must remain editable.
 const aside=bits.at(-1)
 if(bits.length>2&&/[。!…]/.test(s)&&likely.test(bits.at(-2))&&!likely.test(aside)&&!courtHint(aside)&&
  /^(?:我ながら|さすがに|ちょっと|つい|また|いや|もう|あー|あら|あっ)*(?:やりすぎ|やらかし|ミスっ|しくじっ|調子に乗っ|失敗し|決まっ|成功し|絶好調|[上う]まくいっ|恥ずかし|かっこい|カッコイ)(?:ちゃっ|まし)?[いたねよんだなあっかもーぞ…]{0,5}$/.test(aside))bits.pop()
 const before=[],after=[]
 while(bits.length>1&&!courtHint(bits[0])){
  if(/(?:まで|に向かって|に届くほど|より上に|空高く)ジャンプ$/.test(bits[0])&&!/→|⇒|してから/.test(s))break
  if(/^ジャンプ(?:は|を)(?:高く|低く|小さく|大きく|控えめに|高め|低め)$/.test(bits[0])&&!/→|⇒/.test(s))break
  if(/^(?:(?:リム|ゴール|リング|かご|ボール|ネット|空)を(?:見上げ|見|狙っ|ねらっ)て)?(?:[高低]く|軽く|大きく|垂直に|ハイ|大きな)?(?:ジャンプ|[飛跳]んで|[飛跳]び上がって)$/.test(bits[0])&&!/→|⇒|ジャンプしてから/.test(s))break
  const part=beside(bits[0])
  if(!part?.plan)break
  before.push(part)
  bits.shift()
 }
 while(bits.length>1&&!courtHint(bits.at(-1))){
  const part=beside(bits.at(-1))
  if(!part?.plan)break
  after.unshift(part)
  bits.pop()
 }
 const pieces=bits.join('、')
 const parts=bits.length>1&&/→|⇒|からの|してから|した後|そのあと|その後|続いて|次に/.test(s)?bits.map(courtAction):[]
 const many=parts.length&&parts.every(r=>r?.plan)&&!(parts.length===2&&parts[1].plan==='receive'&&/からの/.test(s))
 const body=many?parts[0]:courtAction(pieces)
 if(!body?.plan)return body
 const rows=[...before,...many?parts:[body],...after]
 for(const row of rows)validateRoutine(row)
 const k=rows.findLastIndex(r=>courtMoves.includes(r.plan))
 return choices(rows,k,pieces)
}

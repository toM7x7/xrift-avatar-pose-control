import {routineText} from '../src/authoring/routine.mjs'
import {strideMoves} from '../src/authoring/stride.mjs'
import {applyChanges} from './controls.mjs'
import {readStride,optionsError,strideOptions,skipStyle} from './stride-language.mjs'

const first=r=>r?.plan?.split('-').findIndex(id=>strideMoves.includes(id))+1
const marker=/^(?:(?:第)?([一二三四五六1-6])(?:番目|場面目?|つ目|シーン目?)|最初の場面|最後の場面|冒頭)(?:だけ|の|を|は|に)?/
export function strideGuide(r){
 const i=first(r)
 if(!i)return
 if(r.plan.split('-')[i-1]==='skyrun'){
  const rhythm=r['role'+i]==='moon'?'ゆっくり脚を入れ替えて、大股で弾みます。':'膝と反対の腕を振り、宙を駆けます。'
  const last=r['landing'+i]==='panic'?'一瞬足を止めて下を見てから、慌てて空を蹴ります。':'最後は両腕を開いて着地します。'
  return rhythm+last+'その場で演じる動きです。前には移動しません。'
 }
 const style={
  basic:'両足をそろえ、ひと跳びに一度手を回します。',
  double:'ひと跳びの間に、手を二度回します。横から見ると回数が分かります。',
  cross:'胸の前で手首を交差させ、着地する前にほどきます。',
  step:'交互に膝を上げ、軽く駆けるように跳びます。'
 }[r['role'+i]??'basic']
 return style+(r['landing'+i]==='snag'?'指定した回数を跳んだあとに足を取られます。':'')+'縄は表示されません。手と足の動きで表します。'
}
export function strideReplies(r){
 const i=first(r)
 if(!i)return
 const ids=r.plan.split('-'),rope=ids[i-1]==='skip'
 const role=r['role'+i],n=r['beats'+i]
 const list=rope?[role==='double'?'交差跳びにして':'二重跳びにして',n==='5'?'2回だけ':'5回にして',
    r['landing'+i]==='snag'?'失敗なし':'左足に引っかかる']:
   [role==='moon'?'全力で走る':'月面みたいに大股で',r['spin'+i]?'回転なし':'左へ一回転',
    r['landing'+i]==='panic'?'普通に着地':'足場が消える']
 return list.map(s=>ids.length===1?s:i+'場面目を'+s)
}
export function reviseStride(text,r){
 if(!first(r))return
 const line=readStride(text)
 if(/追加|足して|挿入|削除|差し[替換]|変更しない|変え[なず]|取り消|教え|説明|翻訳|検索|[→⇒]|してから|それから|その後|して次|(?:の|た)(?:前|あと|後)に|入れ替えて$/.test(line))return
 const which=line.match(marker)
 const ids=r.plan.split('-')
 const k=which?.[1]?Number(which[1])||' 一二三四五六'.indexOf(which[1]):which?.[0].startsWith('最後')?ids.length:which?1:0
 const s=line.replace(marker,'')
 if(!s||marker.test(s)||/場面|拍手|土下座|バイオリン|[踊躍]|ダンス|挨拶|お辞儀|一礼|会釈|手を振|後宙|前宙|崩れ|飛び蹴り|逆立|倒立|膝をつ|ガッツ|ジャンプ(?!で二度)/.test(s))return
 const skip=!!skipStyle(s)||/縄|ひも|ロープ|引っ?[か掛]|つま[ずづ]|[足靴]に絡/.test(s)
 const sky=/走(?:る|っ)|駆け(?!足)|空中ラン|スプリント|大股|月面|[1-9一二三四五六七八九]歩|足場|落下/.test(s)
 if(!k&&ids.length>1&&!skip&&!sky)return
 const targets=ids.flatMap((id,i)=>strideMoves.includes(id)&&(!k||k===i+1)&&(!skip||id==='skip')&&(skip||!sky||id==='skyrun')?[i+1]:[])
 if(!targets.length)return
 if(targets.length>1)return optionsError('「2場面目を5回」のように、変える場面も教えてください。')
 const j=targets[0],id=ids[j-1],rope=id==='skip'
 const role=r['role'+j],end=r['landing'+j]
 if(rope&&/回転|ひねる|周|スピン/.test(s)&&!skip)return optionsError('縄をひと跳びで二度回すときは「二重跳び」と指定できます。')
 const changes=strideOptions(s,id,role,end)
 if(changes.error)return changes
 if(/(?:高さ|高度)(?:を|は)?(?:普通|標準|元に)/.test(s))changes.size1=null
 if(/(?:速さ|速度|テンポ)(?:を|は)?(?:普通|標準|元に)/.test(s))changes.rate1=null
 if(/(?:回数|歩数)(?:を|は)?(?:普通|標準|元に)/.test(s))changes.beats1=null
 const cross=rope&&['cross','step'].includes(changes.role1??role)
 const snag=rope&&(Object.hasOwn(changes,'landing1')?changes.landing1:end)==='snag'
 if(/(?:反対|逆側|逆の|左右反転)/.test(s)&&!/反時計/.test(s)){
  const reverse=v=>v==='left'?'right':'left'
  if(!rope&&/スピン|回転|周/.test(s))changes.spin1=r['spin'+j]==='left1'?'right1':'left1'
  else if(cross&&snag&&/引っ?か|絡[むめ]|つま[ずづ]/.test(s))changes.foot1=reverse(r['foot'+j]??r['hand'+j])
  else if(cross||snag||!rope)changes.hand1=reverse(r['hand'+j])
 }
 if(!Object.keys(changes).length)return
 const patch=Object.fromEntries(Object.entries(changes).map(([key,v])=>[key.slice(0,-1)+j,v]))
 const intent=applyChanges(r,patch)
 return {intent,note:routineText(intent),editing:true}
}

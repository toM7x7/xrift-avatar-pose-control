import {validateRoutine,routineText,routineFields} from '../src/authoring/routine.mjs'
import {stringMoves} from '../src/authoring/strings.mjs'
import {applyChanges} from './controls.mjs'
import {stands,stringSettings} from './strings-language.mjs'
import {stringWords} from './strings-features.mjs'
import {spinOff} from './court-language.mjs'

const index=r=>(r?.plan?.split('-')??[]).findIndex(x=>stringMoves.includes(x))+1
const number=/^(?:第?([1-6一二三四五六])(?:場面目?|番目|つ目|シーン目?)|最後|最初|冒頭)(?:だけ|の|は|を)?/
const changed=intent=>({intent,editing:true,note:routineText(intent)})
const invalid=error=>({error,choices:[]})
const puppets=['puller','limp','tangle','puppet']
export function stringGuide(r){
 const i=index(r)
 if(!i)return
 const plans=r.plan.split('-')
 const props=' 小道具や光は付かず、体の動きで表します。'
 if(plans[i-1]==='shutter'&&plans[i]==='beamup')return 'シャッターを切ると、今度は自分が空へ。枚数と浮く高さを別々に変えられます。'+props
 const copy={
  shutter:'上の手は人差し指でシャッターを押し、反対の手でレンズを支えます。撮ったあと手元を確認します。',
  puller:'小さな人形を見下ろし、交互に指を引き上げます。手を引く順番と回数を変えられます。',
  limp:'力の抜けた首と、交互に持ち上がる手と膝。片足ずつ床に残します。',
  puppet:'手首に引かれて浮き上がり、反対の膝と首が少し遅れて動きます。',
  tangle:'糸を引くと、自分の膝が動いてしまいます。見下ろした次の瞬間、体ごと吊り上げられます。',
  drifter:'体をゆるめ、見えない椅子に腰掛けるように漂います。横から膝と背中を見てみてください。',
  beamup:'見上げた瞬間に吸い上げられ、届かない地面を両足で探ります。'
 }
 return copy[plans[i-1]]+(plans[i]==='collapse'?' 足がついたらそのまま膝から崩れます。':'')+props
}
export function stringReplies(r){
 const i=index(r)
 if(!i)return
 const ids=r.plan.split('-'),id=ids[i-1]
 const tag=j=>ids.length>1?j+'場面目を':''
 const arm='反対の手から'
 const spin=j=>r['spin'+j]?'回転なし':'左へ一回転'
 const time=j=>r['hold'+j]==='long'?'短く浮いて':'長く浮いて'
 if(id==='shutter'){
  const j=ids.findIndex(x=>stringMoves.includes(x)&&!stands(x))+1
  const camera=[r['beats'+i]==='3'?'1枚だけ':'3枚連写',r['look'+i]==='low'?'上を向いて撮る':'しゃがんで撮る']
  return [...camera.map(s=>tag(i)+s),j?tag(j)+spin(j):tag(i)+'反対の手で']
 }
 if(id==='puller'||id==='limp')return [arm,r['beats'+i]==='2'?'1回だけ':'2回くり返す',id==='puller'?'逆に操られる役に':'糸で宙に吊って'].map(s=>tag(i)+s)
 if(puppets.includes(id))return [spin(i),ids[i]==='collapse'||ids.length===6?time(i):'糸を切って崩れる',arm].map(s=>tag(i)+s)
 return [spin(i),time(i),r['size'+i]==='strong'?'低めに':'高く浮く'].map(s=>tag(i)+s)
}
function recast(r,j,id){
 const plan=r.plan.split('-')
 plan[j-1]=id
 const next={...r,plan:plan.join('-')}
 const fields=new Set(routineFields(next).map(x=>x.key))
 for(const key of Object.keys(r)){
  if(key.endsWith(j)&&!fields.has(key))delete next[key]
 }
 validateRoutine(next)
 return changed(next)
}
export function reviseStrings(text,r){
 if(!index(r))return
 const line=stringWords(text)
 if(/(?:削除|追加|足して|やり方|教え|解説|説明|挿入|[→⇒]|してから|その後|(?:た|の)(?:前|後|あと)に|変えない|変更しない|取り消|翻訳|検索)/.test(line))return
 const ids=r.plan.split('-')
 const match=line.match(number)
 const k=match?.[1]?Number(match[1])||' 一二三四五六'.indexOf(match[1]):match?.[0].startsWith('最後')?ids.length:match?1:0
 const s=line.replace(number,'')
 if(!s||number.test(s)||/場面|お辞儀|一礼|会釈|拍手|宙返|ダンス|踊|手を振|ジャンプ|逆立|土下座|バイオリン|着地の後/.test(s))return
 const shot=/撮[りる影っ]|写真|シャッター|レンズ|枚|連写|カメラ/.test(s)
 const floating=/滞空|浮[くいきか]|回転|スピン|吸[わい]|ufo/.test(s)&&!/吊|糸/.test(s)
 const target=ids.flatMap((id,i)=>stringMoves.includes(id)&&(!k||k===i+1)&&(k||!shot||id==='shutter')&&(k||!floating||!stands(id))?[i+1]:[])
 if(!target.length)return
 if(!k&&ids.length>1&&!shot&&!floating&&!/糸|人形|操/.test(s))return
 if(target.length!==1)return invalid('変える場面が複数あります。「2場面目を左へ一回転」のように指定できます。')
 const j=target[0],id=ids[j-1]
 if(puppets.includes(id)){
  if(/糸を切って崩れる|糸が切れ(?:て|る)|ぷつんと落ち/.test(s)&&id!=='puller'){
   if(ids[j]==='collapse')return changed(r)
   if(ids.length===6)return invalid('崩れる動きを入れるには、先に1場面減らしてください。')
   const next={motion:'routine'}
   ids.splice(j,0,'collapse')
   next.plan=ids.join('-')
   for(const [key,val] of Object.entries(r)){
    if(!/[1-6]$/.test(key))continue
    const n=Number(key.at(-1))
    next[key.slice(0,-1)+(n>j?n+1:n)]=val
   }
   validateRoutine(next)
   return changed(next)
  }
  if(/操る(?:側|方)|人形[遣使]いに/.test(s))return recast(r,j,'puller')
  if(/逆に操ら|[自私]分?が操ら|立場を逆/.test(s))return recast(r,j,'tangle')
  if(/床に残|足をつけ|地上で|浮かず|浮かない|浮かせず|浮遊なし/.test(s))return recast(r,j,'limp')
  if(/糸で宙に吊|宙吊りに|手首で吊/.test(s))return recast(r,j,'puppet')
 }
 if(/やめ|せず|変更なし|やらない|変えず|動かさず/.test(s.replace(spinOff,'')))return
 const values=stringSettings(id,s)
 if(values.error)return invalid(values.error)
 if(/(?:反対|逆[側方]?|左右反転)/.test(s)&&!/反時計/.test(s)){
  if(!stands(id)&&/回転|周|回り|スピン/.test(s))values.spin=r['spin'+j]==='left1'?'right1':'left1'
  else values.hand=r['hand'+j]==='left'?'right':'left'
 }
 if(/(?:速さ|速度|テンポ)(?:を|は)?(?:普通|標準|元に)/.test(s))values.rate=null
 if(!stands(id)){
  if(/(?:高さ|高度)(?:を|は)?(?:普通|標準|元に)/.test(s))values.size=null
  if(/(?:時間|滞空)(?:を|は)?(?:普通|標準|元に)/.test(s))values.hold=null
 }else if(/回転|回り|スピン|滞空/.test(s))return invalid('空中で回るには、糸で吊られる動きや無重力の動きを選べます。')
 if(!Object.keys(values).length)return
 const patch=Object.fromEntries(Object.entries(values).map(([key,value])=>[key+j,value===({look:'front',beats:'1',hand:'right'})[key]?null:value]))
 return changed(applyChanges(r,patch))
}

import {routineText} from '../src/authoring/routine.mjs'
import {waltzMode} from '../src/authoring/waltz.mjs'
import {danceWords} from './waltz-features.mjs'

const choose=/([1-6一二三四五六])(?:つめ|つ目|番目|場面目|シーン目)|最初|冒頭|最後/
const roleWords=/ワルツ|円舞|社交|ペアダンス|ボックス|三拍子|3拍子|waltz/
const limit='ワルツの足運びは6歩、12歩、18歩から選べます。'
const fail=error=>({error,choices:[]})

function cycleCount(s){
 const n=s.replace(/一歩(?!ずつ)/g,'').match(/(十[一二三四五六七八九]?|[一二三四五六七八九]|\d+)(歩|回(?!転)|周|セット|小節|度(?!目))/)
 if(!n)return
 const digits='〇一二三四五六七八九'
 const k=/^\d+$/.test(n[1])?Number(n[1]):n[1][0]==='十'?10+digits.indexOf(n[1][1]||'〇'):digits.indexOf(n[1])
 const bar=k/(n[2]==='歩'?6:n[2]==='小節'?2:1)
 return [1,2,3].includes(bar)?String(bar):false
}
export function dancePatch(s){
 const patch={}
 if(/ゆっくり|ゆったり|スロー|のんびり|遅[くめい]|テンポを落/.test(s))patch.rate1='slow'
 else if(/リズミカル|軽快|速[くめい]|早[くめい]|テンポを上|すばや|素早|急い|高速/.test(s))patch.rate1='fast'
 else if(/(?:速さ|テンポ)を?(?:戻|標準|普通)|標準の速さ/.test(s))patch.rate1=null
 if(/大股|大き|おおき|大幅|歩幅.{0,3}(?:広|長)|幅広|広い歩幅/.test(s))patch.size1='strong'
 else if(/小(?:股|幅|さ)|ちいさ|歩幅.{0,3}(?:狭|短)|控えめ|狭い歩幅/.test(s))patch.size1='soft'
 else if(/歩幅を?(?:戻|標準|普通)|標準の歩幅/.test(s))patch.size1=null
 const count=cycleCount(s)
 if(count!==undefined)patch.beats1=count
 return patch
}

export function danceStep(s,role1){
 const patch=dancePatch(s)
 if(patch.beats1===false)return fail(limit)
 return {motion:'routine',plan:'dance',role1,...Object.fromEntries(Object.entries(patch).filter(([,v])=>v))}
}

export function danceReplies(intent){
 if(intent.motion!=='routine')return
 const ids=intent.plan.split('-')
 const i=ids.findIndex((id,j)=>id==='dance'&&waltzMode(intent['role'+(j+1)]))
 if(i<0)return
 const name=ids.length===1?'':(i+1)+'場面目を'
 const reverse=intent['role'+(i+1)]==='lead'?'後退から':'前進から'
 return [reverse,intent['beats'+(i+1)]==='2'?'6歩に':'12歩に',intent['size'+(i+1)]==='soft'?'歩幅を広げて':'歩幅を小さく'].map(s=>name+s)
}
export function reviseWaltz(text,current){
 const ids=current.plan.split('-')
 if(!ids.includes('dance'))return
 if(/削除|足して|挿入|取り消|キャンセル|変えない|禁止|しな[いく]|しなく|せず|なしで|やめ|ないで|英訳|翻訳|教えて|説明|写真|画像|検索|どういう|とは|[→⇒]|(?:の|た)後に|してから/.test(text))return
 const match=text.match(choose),n=match?.[1]
 const at=n?(Number(n)||' 一二三四五六'.indexOf(n))-1:match?.[0]==='最後'?ids.length-1:match?0:-1
 const s=danceWords(text.replace(choose,''))
 if(choose.test(s)||/ジャンプ|跳|手を|拍手|お辞儀|回転|飛|片膝|膝を|土下座|宙|地団駄|激し|ワイルド/.test(s))return
 const rhythm=/リズムダンス|普通のダンス|元のダンス/.test(s)
 const switchRole=/反対|逆の役|入れ[替換]/.test(s)
 const role=/後退|フォロ|後[ろ方]|下が|右足|リードされ/.test(s)?'follow':
  /前進|リード|リーダー|前へ|前から|左足|先導/.test(s)?'lead':null
 if(ids.length>1&&!match&&!role&&!/歩幅|\d歩|ダンス/.test(s)&&!roleWords.test(s))return
 const hits=ids.flatMap((id,i)=>id==='dance'&&(at<0||at===i)?[i+1]:[])
 if(!hits.length)return
 const j=hits[0],prior=current['role'+j]
 if(!waltzMode(prior)&&!roleWords.test(s)&&!role)return
 const patch=dancePatch(s)
 if(rhythm)patch.role1=null
 else if(role||switchRole)patch.role1=role??(prior==='lead'?'follow':'lead')
 else if(roleWords.test(s)&&!prior)patch.role1='lead'
 if(!Object.keys(patch).length)return
 if(hits.length>1)return fail('どちらの踊りを変えますか？「2場面目」のように番号を付けてください。')
 if(patch.beats1===false)return fail(limit)
 if(/もう[1一]回|[1一]回(?:だけ)?(?:増|追加|足す|多く)/.test(s)){
  const before=Number(current['beats'+j]??1)
  if(before>=3)return fail(limit)
  patch.beats1=String(before+1)
 }else if(/追加/.test(s))return
 const intent={...current}
 for(const [key,v] of Object.entries(patch)){
  const k=key.slice(0,-1)+j
  if(v==null)delete intent[k]
  else intent[k]=v
 }
 return {intent,editing:true,note:routineText(intent)}
}

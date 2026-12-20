import {routineText} from '../src/authoring/routine.mjs'
import {endingReply} from './air-story.mjs'
import {musicWords,instrument,podium} from './music-features.mjs'

const choose=/([1-6一二三四五六])(?:つめ|つ目|番目|場面目|シーン目)|最初|冒頭|最後(?!の音|まで)/
const fail=error=>({error,choices:[]})
const digits='〇一二三四五六七八九'
const count=v=>Number(v)||digits.indexOf(v)
const limit='演奏は1〜3小節です。長く続けるには「指揮を3小節→指揮を2小節」のように分けられます。'

export function musicPatch(s){
 const patch={}
 if(/ゆったり|ゆっくり|スロー|のんびり|遅[いくめ]|テンポを?落と|テンポを?下げ/.test(s))patch.rate1='slow'
 else if(/速[くめい]|早[くめい]|テンポを?上げ|速弾き|早弾き|せわし|高速|急い|軽快|アップテンポ|疾走/.test(s))patch.rate1='fast'
 else if(/(?:テンポ|速さ)を?(?:戻|普通|標準)/.test(s))patch.rate1=null
 if(/大き|おおき|大振|大げさ|おおげさ|大袈裟|強く|ダイナミック|荒々|派手|大胆|激し|壮大|幅を?広/.test(s))patch.size1='strong'
 else if(/小さ|ちいさ|小振|そっと|控え|ささや|ひそか|幅を?狭|静か/.test(s))patch.size1='soft'
 else if(/(?:振り幅|大きさ)を?(?:戻|普通|標準)/.test(s))patch.size1=null
 const mark=s.match(/([一二三四五六七八九十]|\d+)拍子|([一二三四五六七八九十]|\d+)\s*\/\s*4|[4四]分の([一二三四五六七八九十]|\d+)/)
 if(mark){
  const meter=count(mark[1]??mark[2]??mark[3])
  if(meter!==3&&meter!==4)return fail('演奏の拍子は三拍子か四拍子を選べます。')
  patch.meter1=meter===3?'3':null
 }else if(/ワルツ|円舞|わるつ|三つ振り|三角[形を]|三拍(?:で|ずつ|の)|[3三]拍の|[3三]つ振り/.test(s))patch.meter1='3'
 else if(/四つ振り|四拍の|下内外上/.test(s))patch.meter1=null
 const bars=s.match(/(十[一二三四五六七八九]?|[一二三四五六七八九]|\d+)(?:小節|しょうせつ|回(?!転)|セット)/)
 if(bars){
  const n=count(bars[1])
  if(n<1||n>3)return fail(limit)
  patch.beats1=n===1?null:String(n)
 }
 return patch
}

export function musicStep(s,key){
 const patch=musicPatch(s)
 if(patch.error)return patch
 const plan=key==='cue'?'conduct':'violin'
 if(plan==='violin'&&key!=='smooth')patch.role1=key
 return {motion:'routine',plan,...Object.fromEntries(Object.entries(patch).filter(([,v])=>v!=null))}
}

const modes=new Set(['violin','conduct'])
export function musicReplies(r){
 const ids=r?.plan?.split('-')??[]
 const i=ids.findIndex(id=>modes.has(id))
 if(i<0)return
 const j=i+1,role=r['role'+j]
 const time=r['meter'+j]==='3'?'四拍子に':'三拍子に'
 const more=r['beats'+j]&&r['beats'+j]!=='1'?'1小節に':'2小節に'
 const size=r['size'+j]==='strong'?'振り幅を小さく':'振り幅を大きく'
 const choices=ids[i]==='conduct'?[time,more,size]:
  role==='snap'?['弦を切らずに',time,more]:
  [role==='pluck'?'弓を長く':'指で弾いて','弦が切れるオチに',time]
 if(ids.length===1)return choices
 const options=choices.map(s=>j+'場面目を'+s)
 const ending=endingReply(r)
 if(ending&&ids.slice(j).some(id=>!modes.has(id)))options[2]=ending
 return options
}

export function reviseMusic(text,current){
 const ids=current.plan.split('-')
 if(!ids.some(id=>modes.has(id))||/挿入|削除|取り消|追加|足して|変えない|禁止|動かず|弾かず|やめて|教えて|写真|どういう|検索|の後に|してから|[→⇒]|[7-9七八九十]場面目|\d{2,}場面目/.test(text))return
 const hit=text.match(choose),number=hit?.[1]
 const s=musicWords(text.replace(choose,'')).replace(/^を/,'')
 if(choose.test(s)||/ジャンプ|拍手|一礼|回転|片膝|お辞儀|飛[ぶん]|土下座|ダンス|踊って|挨拶/.test(s))return
 const at=number?count(number)-1:hit?.[0]==='最後'?ids.length-1:hit?0:-1
 const solve=instrument.test(s)?'violin':podium.test(s)?'conduct':null
 const matches=ids.flatMap((name,i)=>modes.has(name)&&(at<0||i===at)&&(!solve||name===solve)?[i]:[])
 if(!matches.length)return
 const patch=musicPatch(s)
 if(patch.error)return patch
 const j=matches[0]+1
 if(ids[j-1]==='violin'){
  if(/弦[をが]?切(?:らず|れず|れな)|長い弓|弓を?長く|元の奏法|レガート|普通に弾|普通の弓|ロングトーン/.test(s))patch.role1=null
  else if(/弦.{0,6}(?:切|飛|壊|ぷつ)|断弦|失敗のオチ/.test(s))patch.role1='snap'
  else if(/ピチカート|つま[び弾]|指(?:で|先で|弾)|爪弾/.test(s))patch.role1='pluck'
  else if(/トレモロ|刻み|細か|小刻|短い弓|スタッカート/.test(s))patch.role1='quick'
 }
 if(!Object.keys(patch).length)return
 if(matches.length>1)return fail('どの演奏を変えますか？「2場面目」のように番号をつけてください。')
 if(!hit&&!solve&&ids.length>1&&!/拍子|小節|振り幅|弓|ピチカート|奏法|トレモロ|弦/.test(s))return
 const intent={...current}
 for(const [key,v] of Object.entries(patch)){
  const k=key.slice(0,-1)+j
  if(v==null)delete intent[k]
  else intent[k]=v
 }
 return {intent,editing:true,note:routineText(intent)}
}

export function musicGuide(r){
 if(r.motion!=='routine')return
 const ids=r.plan.split('-')
 const parts=ids.flatMap((id,i)=>modes.has(id)?[i+1]:[])
 if(!parts.length)return
 const rate=new Set(parts.map(j=>({fast:112.5,slow:75})[r['rate'+j]]??90))
 const clock=rate.size===1?[...rate][0]+' BPM。':''
 const pair=ids.length===1&&r.meter1==='3'&&r.beats1==='2'?'同じ速さのワルツ1回と長さが合います。':''
 return clock+'楽器や音は含まれません。'+pair
}

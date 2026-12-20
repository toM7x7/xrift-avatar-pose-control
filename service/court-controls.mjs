import {applyChanges} from './controls.mjs'
import {routineText} from '../src/authoring/routine.mjs'
import {courtMoves} from '../src/authoring/court.mjs'
import {courtWords} from './court-features.mjs'
import {courtPace,courtHeight,courtHold,turnWords,shotSide,incomingRole,replySide,spinOff,gentle} from './court-language.mjs'

const pick=/^(?:第?([1-6一二三四五六])(?:場面目?|番目|つ目|シーン目?)|最後|最初|冒頭)(?:だけ|の|は|を)?/
const game=id=>courtMoves.includes(id)
const first=r=>(r?.plan?.split('-')??[]).findIndex(game)+1
const invalid=error=>({error,choices:[]})
const result=(r,j)=>r['recoil'+j]??(r.plan.split('-')[j-1]==='receive'?'catch':null)
const turnable=id=>id==='dunk'||id==='comet'
export function courtGuide(r){
 const j=first(r)
 if(!j)return
 const id=r.plan.split('-')[j-1]
 const hint=({face:'当たった瞬間にのけぞり、少し遅れておでこを押さえます。',catch:'球を迎えた両手を引きながら、膝で勢いを吸収します。',evade:'身をかがめ、通り過ぎる球を目で追います。'})[result(r,j)]??
  ({shot:'踏み切って、頂点の少し前に放ちます。手首の返しを横から見てみてください。',spike:'片手で狙い、逆の腕を振り抜きます。打つ手を選べます。',dunk:'片手か両手で叩き込みます。空中での回転も試せます。',comet:'両手で光を掲げて投げ下ろします。滞空の長さや回転を調整できます。'})[id]
 return hint+' 球は動きで表現します。VRMAに小道具は付きません。'
}

export function courtReplies(r){
 const j=first(r)
 if(!j)return
 const ids=r.plan.split('-'),id=ids[j-1],key=result(r,j)
 const reply=key==='face'?'戻った球をよける':key==='catch'?'返ってきておでこに直撃':key==='evade'?'戻った球をキャッチ':'返ってきておでこに直撃'
 const spin=r['spin'+j]?'回転なし':'左に1回転'
 const options=id==='receive'?
  [key==='catch'?'おでこに直撃':'両手でキャッチ',key==='evade'?'おでこに直撃':'しゃがんでよける',key==='catch'?r['rate'+j]==='fast'?'ゆっくり':'素早く':'反対側にして']:
  [id==='comet'?r['hold'+j]==='long'?'滞空を短く':'滞空を長く':id==='dunk'?r['hand'+j]==='both'?'右手で決めて':'両手で決めて':'反対の手で',
   key?'跳ね返りなし':turnable(id)?spin:r['size'+j]==='strong'?'少し低く':'もっと高く',reply]
 return options.map(s=>ids.length===1?s:j+'場面目を'+s)
}

const cancel=/(?:[跳は]ね返り|オチ|戻る球|直撃|キャッチ|よける動き|反応)(?:は|を)?(?:抜き|なし|やめて|無し|外して|不要|カット)|戻ってこない|戻らない|返ってこない|そのまま着地で終/
const intentName=s=>/スパイク|トス/.test(s)?'spike':/ダンク/.test(s)?'dunk':/シュート|スリー/.test(s)?'shot':/光の玉|メテオ/.test(s)?'comet':null

export function reviseCourt(text,r){
 const ids=r?.plan?.split('-')??[]
 if(!ids.some(game))return
 const line=courtWords(text)
 if(/追加|挿入|削除|足して|取消|取り消|教えて|説明|検索|翻訳|どうやって|やり方|[→⇒]|してから|その後|(?:の|た)(?:前|後|あと)に|[7-9七八九十]場面目|\d{2,}場面目|変更しない|変えない/.test(line))return
 const mark=line.match(pick)
 const at=mark?.[1]?Number(mark[1])||' 一二三四五六'.indexOf(mark[1]):mark?.[0].startsWith('最後')?ids.length:mark?1:0
 const s=line.replace(pick,'').replace(/^を/,'')
 if(!s||pick.test(s)||/宙返|キック|逆立|射撃|踊|ダンス|お[じ辞]|一礼|胸を張|手を振|拍手|腕を回|腕の回|ブレーキ|よろけ|踏ん張|おっとっと|つまず|飛び蹴/.test(s))return
 const idHint=intentName(s)
 if(ids.length>1&&!at&&!idHint&&!/反応|跳ね返|戻っ|放[っつ]|キャッチ|飛んできた|よけ|直撃|額/.test(s))return
 const hits=ids.flatMap((id,i)=>game(id)&&(!idHint||id===idHint)&&(!at||at===i+1)?[i+1]:[])
 if(!hits.length)return
 if(hits.length>1)return invalid('球を扱う場面が複数あります。「2場面目」のように番号を指定してください。')
 const j=hits[0],id=ids[j-1],inbound=id==='receive'
 const off=spinOff.test(s),clear=cancel.test(s)
 const part=s.replace(spinOff,'').replace(cancel,'')
 if(/やめ|省[くきい]|しない|せず|やらず|動かさず|変えず|禁止|不要|抜き|ないで|いらない|なし|無し/.test(part))return
 const patch={}
 const set=(k,v)=>{if(v!==undefined)patch[k+j]=v}
 const role=incomingRole(part)
 const flip=/反対|逆[側方]|左右反転/.test(part)
 const turn=turnWords(part)
 const old=result(r,j)
 const rate=courtPace(part)
 set('rate',rate)
 if(inbound){
  if(clear)return invalid('飛んできた球への反応は、直撃、キャッチ、よける、の3通りから選べます。')
  const key=role??old
  if(key!==old)set('recoil',key==='catch'?null:key)
  if(key!=='catch'){
   const side=flip?r['look'+j]==='left'?'right':'left':replySide(part)
   if(side)set('look',side==='left'?'left':null)
  }
 }else{
  const feedback=role??old
  const responding=!clear&&['face','evade'].includes(feedback)&&
   /額|よけ|避け|かわ[しす]|躱|回避|かが[みむ]|しゃが|戻[っる]|直撃|顔面|押さえ|さす/.test(part)
  if(responding){
   const link=r['look'+j]??(r['hand'+j]==='left'?'left':'right')
   set('look',/おまかせ/.test(part)?null:flip?link==='left'?'right':'left':replySide(part))
  }
  const hand=responding?undefined:shotSide(part)
  if(hand==='both'&&id!=='dunk'&&id!=='comet')return invalid('両手で決めるならダンクを選んでください。')
  if(id!=='comet'){
   if(flip&&!turn&&!responding)set('hand',r['hand'+j]==='left'||r['hand'+j]==='both'?null:'left')
   else if(hand)set('hand',hand==='right'?null:hand)
  }
  if(turn===false||turn&&!turnable(id))return invalid('回転はダンクと光の玉で、左右に1周ずつ試せます。')
  if(turnable(id)){
   if(off)set('spin',null)
   else if(turn)set('spin',flip?r['spin'+j]==='left1'?'right1':'left1':turn)
  }
  if(id==='comet')set('hold',courtHold(part))
  set('size',courtHeight(part))
  if(gentle.test(part))set('landing','soft')
  if(/(?:普通|標準)の?着地|着地を(?:戻|普通|標準)/.test(part))set('landing',null)
  if(role||clear)set('recoil',role??null)
 }
 if(!Object.keys(patch).length)return
 const intent=applyChanges(r,patch)
 return {intent,editing:true,note:routineText(intent)}
}

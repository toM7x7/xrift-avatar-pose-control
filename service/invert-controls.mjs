import {applyChanges} from './controls.mjs'
import {routineText} from '../src/authoring/routine.mjs'
import {uprightWords} from './invert-features.mjs'
import {poseStyle,releaseStyle,invertOptions,legInFlight,rollOff} from './invert-language.mjs'

const pick=/^(?:第?([1-6一二三四五六])(?:場面目?|番目|つ目|シーン目?)|最後|最初|冒頭)(?:だけ|の|は|を)?/
const inverted=id=>id==='invert'||id==='gravity'
const first=r=>(r?.plan?.split('-')??[]).findIndex(inverted)+1
const named=/逆立[ちつっ]|倒立|開脚|逆さ|自転車|ペダル|引力|無重力|手を離|こ[ぐぎい]|漕[ぐぎい]|空を蹴/
const invalid=error=>({error,choices:[]})

export function invertGuide(r){
 const j=first(r)
 if(!j)return
 const role=r['role'+j]
 if(role==='float'&&r['signal'+j])return '浮いたまま脚を動かします。脚の形と、浮く高さや回転を別々に変えられます。'
 if(r.plan.split('-')[j-1]==='gravity')return '両手が床を離れてから、体を起こして足で着地します。正面と横から見比べてみてください。'
 return ({pedal:'左右の膝を順番に曲げて1回です。先に曲げる膝と回数を選べます。',
  split:'前後の開きは横から確認できます。左右は演じる人から見た向きです。',
  straddle:'足を左右に広げます。開き具合は正面から確認できます。',
  float:'逆さのまま浮き、もう一度両手をついて戻ります。高さと回転を選べます。'})[role]??
  '両手で体を支えます。逆立ちの形を選ぶと、開脚や空中自転車も試せます。'
}

export function invertReplies(r){
 const j=first(r)
 if(!j)return
 const ids=r.plan.split('-'),role=r['role'+j],turn=r['spin'+j]?'回転なし':'左に1回転'
 const hold=r['hold'+j]==='long'?'短めに':'長めにキープ'
 const options=ids[j-1]==='gravity'?
  [role==='sail'?'空を蹴ってもがいて':'優雅に舞い降りて',role==='freeze'?'慌ててもがく':'驚いて固まる',turn]:
  role==='float'?[r['size'+j]==='strong'?'低く浮く':'高く浮く',turn,r['signal'+j]==='pedal'?'浮いたまま左右に開脚':'浮いたまま自転車こぎ']:
  role==='pedal'?[r['beats'+j]==='3'?'1回こぐ':'3回こぐ','反対の膝から','脚をそろえて']:
  role==='split'?['反対の脚を前へ','左右に開脚',hold]:
  role==='straddle'?['前後に開脚',r['size'+j]==='strong'?'小さく開く':'大きく開く',hold]:
  ['左右に開脚','自転車をこぐ','逆さで浮く']
 return options.map(s=>ids.length===1?s:j+'場面目を'+s)
}

// Edits are scoped to one beat. Adding another handstand uses the same
// single-action interpreter as generating it from scratch.
export function reviseInvert(text,r){
 const ids=r?.plan?.split('-')??[]
 if(!ids.some(inverted))return
 const line=uprightWords(text)
 if(/追加|挿入|削除|足して|取消|取り消|教えて|説明|検索|翻訳|どうやって|やり方|[→⇒]|してから|その後|(?:の|た)(?:前|後|あと)に|[7-9七八九十]場面目|\d{2,}場面目|変更しない|変えない/.test(line))return
 const hit=line.match(pick)
 const at=hit?.[1]?Number(hit[1])||' 一二三四五六'.indexOf(hit[1]):hit?.[0].startsWith('最後')?ids.length:hit?1:0
 const s=line.replace(pick,'').replace(/^を/,'')
 if(!s||pick.test(s)||/ジャンプ|宙返|キック|射撃|踊|ダンス|お[じ辞]|一礼|胸を張|手を振|拍手|腕を回|腕の回|ブレーキ|よろけ|踏ん張|おっとっと|つまず/.test(s))return
 if(!at&&ids.length!==1&&!named.test(s))return
 const matches=ids.flatMap((id,i)=>inverted(id)&&(!at||at===i+1)?[i+1]:[])
 if(!matches.length)return
 if(matches.length!==1)return invalid('逆立ちが複数あります。「2場面目」のように番号を指定してください。')
 const j=matches[0],air=ids[j-1]==='gravity'
 const current=r['role'+j]??(air?'flail':'press')
 if(/片手|片腕|三点|3点|頭で|手で歩|バク転|側転|片足だけ|片脚だけ/.test(s))return invalid('両手で支える形を選んでください。')
 const clear=rollOff.test(s)
 const sub=s.replace(rollOff,'')
 if(/やめ|省[くきい]|しない|せず|やらず|動かさず|変えず|禁止|不要|抜き|ないで|いらない|なし|無し/.test(sub))return
 const turn=/ひね[るりっ]|捻[るりっ]|回転|周|くるり|スピン|旋回/.test(sub)
 const hover=/浮[か遊くいき]|漂[うっい]|ホバ/.test(sub)
 const shape=poseStyle(sub)??(/開脚/.test(sub)?'straddle':undefined)
 const style=releaseStyle(sub)
 const onHands=/[手掌腕].{0,6}(?:床|地面|地べた|ついたまま|固定|つけたまま)/.test(sub)
 const old=r['signal'+j]
 const keep=current==='float'&&!onHands&&shape!=='press'
 const role=air?style??current:hover||keep?'float':shape??(onHands&&current==='float'?old??'press':current)
 const gesture=role==='float'?(legInFlight(shape)?shape:/片膝を曲げ|元の脚|初期の脚/.test(sub)?undefined:old):undefined
 if(air&&shape&&!style||!air&&style&&!shape&&!hover)return invalid('手をついて保つ逆立ちと、手を離して足で降りる「無重力の逆立ち」は別の場面です。')
 if(!air&&role!=='float'&&(turn||clear))return invalid('回転は「逆さで浮く」に切り替えてから指定できます。')
 const options=invertOptions(sub,role,gesture)
 if(role==='float'&&gesture!==old)options.signal1=gesture??null
 if(options.error)return options
 if(clear)options.spin1=null
 if(/反対|逆方向|左右反転/.test(s)){
  if((gesture==='pedal'||gesture==='split'||role==='pedal'||role==='split')&&!turn)options.look1=r['look'+j]==='left'?'right':'left'
  else if(air||role==='float'){
   const spin=r['spin'+j]??'right1'
   options.spin1=(spin.startsWith('left')?'right':'left')+spin.at(-1)
  }
 }
 if(role!==current)options.role1=['flail','press'].includes(role)?null:role
 if(!Object.keys(options).length)return
 const patch=Object.fromEntries(Object.entries(options).map(([k,v])=>[k.slice(0,-1)+j,v]))
 const intent=applyChanges(r,patch)
 return {intent,editing:true,note:routineText(intent)}
}

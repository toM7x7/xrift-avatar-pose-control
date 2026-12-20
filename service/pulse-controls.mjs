import {routineText} from '../src/authoring/routine.mjs'
import {pulseMoves} from '../src/authoring/pulse.mjs'
import {pulseWords} from './pulse-features.mjs'
import {pulseError,pulseOptions,explicitEmotion,explicitFreeze,footDown} from './pulse-language.mjs'
import {applyChanges} from './controls.mjs'

const first=r=>r?.plan?.split('-').findIndex(id=>pulseMoves.includes(id))+1
const role=(r,i)=>r['role'+i]??(r.plan.split('-')[i-1]==='lag'?'thaw':'thrill')
export function pulseGuide(r){
 const i=first(r)
 if(!i)return
 const kind=role(r,i),arm=r['hand'+i]==='left'?'左':'右'
 const still=r['signal'+i]==='stay'
 const beat={
  wilt:'手首、肩、視線が順に落ちます。ため息の前に、一度だけ顔を上げます。',
  hasty:'両手を上げて喜び、気づいたところで手首から力が抜けます。',
  thrill:'胸を張り、'+arm+'手を斜め上に伸ばします。',
  rescue:'肩を落としてから、'+arm+'の拳を空へ突き上げます。',
  swing:still?'最初は手を開いて喜び、うなだれたあとで拳を突き上げます。':'かかとを蹴り上げて喜び、がっかり。二度目は拳と反対側の膝を上げます。',
  dip:'がっかりしたところから拳を突き上げて、またしぼみます。',
  paused:'ジャンプの頂点で、指先までぴたりと止まります。',
  retry:'頂点で一度止まり、踏み切りに向かって少し戻ってから、もう一度上がります。',
  thaw:'宙で動きが止まり、'+arm+'手だけが先に動きます。手元に向かう視線にも注目してください。'
 }[kind]
 if(r.plan.split('-')[i-1]==='lag'){
  const ending={glitch:'着地後は膝を曲げたまま小さく手を振ります。',wilt:'着地したら肩の力まで抜けます。'}[r['landing'+i]]??''
  return beat+ending+'時間が変わるのはアバターだけです。'
 }
 return beat+(still?'両足は床につけたままです。':kind==='wilt'?'':'「足の動き」で跳ばずに演じることもできます。')
}
export function pulseReplies(r){
 const i=first(r)
 if(!i)return
 const ids=r.plan.split('-'),k=role(r,i),side=r['hand'+i]==='left'?'右手にして':'左手にして'
 const delay=r['hold'+i]==='long'?'間を短く':'間を長く'
 const tip=ids[i-1]==='lag'?[k==='retry'?'手だけ先に動かす':'巻き戻して',
  r['landing'+i]==='glitch'?'着地したらしょんぼり':'着地したら手を振る',
  k==='paused'?side:delay]:
  k==='wilt'?['ぬか喜びにして','最後に大逆転',delay]:
  [r['signal'+i]==='stay'?'跳んで喜ぶ形に':'跳ばずに',side,delay]
 return tip.map(t=>ids.length===1?t:i+'場面目を'+t)
}
const marker=/^(?:(?:第)?([一二三四五六1-6])(?:番目|場面目?|つ目|シーン目?)|最初の場面|最後の場面|冒頭)(?:だけ|の|を|は|に)?/
function desired(s,lag){
 if(lag){
  if(/巻き戻し?(?:なし|はやめ|しない)|手(?:首)?(?:は|も)?(?:動かさ|動かな)|全身(?:ごと)?(?:固定|止め)|完全停止|ぴたり|ピタリ|静止(?:だけ|のみ)/.test(s))return 'paused'
  if(/巻き戻|逆再生|リトライ|リプレイ|時を戻し|時間を戻/.test(s))return 'retry'
  if(/手(?:首)?だけ|指先|指だけ|先に動|時差|ラグ|バグ/.test(s))return 'thaw'
  return explicitFreeze(s)
 }
 if(/一喜一憂|ジェットコース|乱高下|気持ちの揺れ|浮き沈み|情緒.*忙し/.test(s))return /最後.*(?:[萎沈]|落胆|がっかり|しょんぼり)/.test(s)?'dip':'swing'
 if(/また(?:しょんぼり|落胆|落ち込|がっかり)|希望を持って.{0,5}(?:また|落胆)|二度がっかり/.test(s))return 'dip'
 if(/もう一度喜|喜んで終|喜び直|もう一回喜/.test(s))return 'swing'
 if(/大逆転|最後に逆転|最後に大喜び/.test(s))return 'rescue'
 if(/喜ぶだけ|喜びだけ|落ち込ま(?:ない|ず)|ぬか喜び[はを]?(?:なし|やめ)|嬉しいまま/.test(s))return 'thrill'
 if(/落ち込むだけ|うなだれるだけ|喜ばず|がっかりだけ|しょんぼりだけ|ずっと落胆/.test(s))return 'wilt'
 if(/最後(?:は|に)(?:がっかり|しょんぼり|落胆)/.test(s))return 'hasty'
 return explicitEmotion(s)
}
export function revisePulse(text,r){
 if(!first(r))return
 const line=pulseWords(text)
 if(!line||line.length>80||/削除|追加|付け足|足して|挿入|差し[替換]|入れ替え|翻訳|教え|説明|検索|変更しない|変え[ずな]|そのままにして|取り消|た後に|してから|それから|そのあとに|その前に|[→⇒]/.test(line))return
 const ids=r.plan.split('-')
 const m=line.match(marker)
 const n=m?.[1]?Number(m[1])||' 一二三四五六'.indexOf(m[1]):m?.[0].startsWith('最後')?ids.length:m?1:0
 const s=line.replace(marker,'')
 if(!s||marker.test(s)||/場面|拍手|土下座|踊|ダンス|着地前に手を振|お辞儀|礼を|崩れ|一礼|寝転|側転|宙返|キック|倒立|逆立|[前後]宙|バク転|二段|地団駄|なわとび|縄跳/.test(s))return
 const air=/巻き戻|ストップ|時間を|時を|フリーズ|復帰|着地|指だけ|手だけ/.test(s)
 const joy=/喜|がっかり|落胆|うなだれ|気分|どん底|大逆転|コースター|嬉|情緒|ぬか喜/.test(s)&&!air||footDown.test(s)
 if(ids.length>1&&!n&&!air&&!joy)return
 const targets=ids.flatMap((id,k)=>pulseMoves.includes(id)&&(!n||n===k+1)&&(n||(!air||id==='lag')&&(!joy||id==='pulse'))?[k+1]:[])
 if(!targets.length)return
 if(targets.length>1)return pulseError('「2場面目を左手に」のように、変える場面を指定してください。')
 const i=targets[0],id=ids[i-1],lag=id==='lag',old=role(r,i)
 const target=desired(s,lag),key=target??old
 const patch=pulseOptions(s,id,key)
 if(patch.error)return patch
 if(target)patch.role1=(target===(lag?'thaw':'thrill')?null:target)
 if(!lag&&old==='wilt'&&!target&&/跳[んぶ]|ジャンプ/.test(s)&&!footDown.test(s))patch.role1='rescue'
 if(!lag&&r['signal'+i]==='stay'&&!Object.hasOwn(patch,'signal1')&&('size1' in patch||'spin1' in patch))return pulseError('足を床につけています。「跳んで左に一回転」のように跳ぶ指定を足せます。')
 if(/反対|左右反転|逆側|逆の手/.test(s)&&!/反時計/.test(s)){
  if(/回転|スピン|周/.test(s))patch.spin1=r['spin'+i]==='left1'?'right1':'left1'
  else if(key!=='wilt')patch.hand1=r['hand'+i]==='left'?null:'left'
 }
 if(!Object.keys(patch).length)return
 const changes=Object.fromEntries(Object.entries(patch).map(([k,v])=>[k.slice(0,-1)+i,v]))
 try{
  const intent=applyChanges(r,changes)
  return {intent,note:routineText(intent),editing:true}
 }catch{
  return pulseError('その組み合わせでは変更できません。足の動きと回転の指定を確認してください。')
 }
}

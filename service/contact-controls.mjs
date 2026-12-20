import {overheadMoves} from '../src/authoring/bump.mjs'
import {routineText,validateRoutine} from '../src/authoring/routine.mjs'
import {patHand} from './contact-director.mjs'

// The gesture performed while floating (or the hand pumping for
// take-off) and the hand at the temple are two separate controls.
const flight=id=>id==='jump'||overheadMoves.includes(id)
const done=intent=>({intent,note:routineText(intent),editing:true})
function drop(intent,rows,a,b){
 const next={motion:'routine',plan:rows.filter((_,i)=>i<a||i>=b).join('-')}
 for(const [k,v] of Object.entries(intent)){
  const i=Number(k.at(-1))-1
  if(i<a)next[k]=v
  if(i>=b)next[k.slice(0,-1)+(i+1+a-b)]=v
 }
 return next
}
const clear=/^(?:頭を?ぶつける(?:動き|演技)?|ぶつかる(?:動き)?|頭の衝突|衝突|空中の障害物|回避|障害物)(?:を|は)?(?:外して|やめて|消して|なし(?:にして)?|抜いて|解除|削除(?:して)?)$/
const dodge=/^(?:オチ(?:は|を)?)?(?:ぶつけずに|ぶつからずに|ぶつけないで|空中で|今度は)?(?:頭を下げて|頭を引いて|頭をかがめて)?(?:かがんで|しゃがんで)?(?:よけ(?:て|る)|かわ(?:して|す)|避け(?:て|る)|回避(?:に|して|する|にして)?)$/
export function changeContact(s,current){
 // A hand scratching the head after a landing is a gesture. Attaching
 // a collision to the earlier flight would also change the launch.
 if(/頭(?:の後ろ)?を?(?:[左右]手で)?[掻か](?:く|い|き)/.test(s)&&!/(?:ぶつ|痛|衝突|当た|殴)/.test(s))return
 const side=patHand(s)??(/(?:頭|押さえ|おさえ|ぶつけ|ごつん|衝突)/.test(s)?s.match(/[左右](?=手)/)?.[0]:undefined)
 const requested=side==='左'?'left':side==='右'?'right':side
 const avoid=dodge.test(s),remove=clear.test(s)
 const timing=s.match(/^(空中|着地後|着地してから|降りてから)(?:に|で)?(?:頭を|おでこを)?(?:ぶつけ(?:る|て)|打(?:つ|って)|衝突(?:して)?)$/)?.[1]
 if(!remove&&!avoid&&!timing&&!/(?:頭|額|おでこ|ぶつけ|衝突|こめかみ)/.test(s))return
 if(!remove&&!avoid&&!timing&&(!requested||/振[っりる]|上げ|突き|構え|[左右]膝|しない|ないで|やめ|変更しない|てから|説明|調べ|教えて|意味|[1-6一二三四五六]場面/.test(s)))return
 const rows=validateRoutine(current).map(row=>row.join('.'))
 const indices=rows.flatMap((id,i)=>flight(id)?[i]:[])
 if(indices.length!==1)return
 const i=indices[0],key='impact'+(i+1),id=rows[i+1]
 const pat=id==='shock'?i+2:i+1
 const connected=current[key]==='linked',hasPat=rows[pat]==='bonk'
 const next={...current}
 if(remove||avoid){
  if(!avoid&&!next[key])return
  if(avoid)next[key]='avoid'
  else delete next[key]
  return done(connected||avoid&&hasPat&&!current[key]?drop(next,rows,i+1,pat+Number(hasPat)):next)
 }
 if(timing&&timing!=='空中'){
  if(!hasPat)return
  delete next[key]
 }else if(hasPat){
  if(timing)next[key]='linked'
  if(requested)next['hand'+(pat+1)]=requested
 }else if(connected)return
 else next[key]=requested??'right'
 return done(next)
}
export function contactReplies(intent){
 if(intent.motion!=='routine'||!intent.plan)return
 const rows=intent.plan.split('-')
 const i=rows.findIndex((id,i)=>flight(id)&&intent['impact'+(i+1)])
 if(i<0||rows.filter(flight).length!==1)return
 const mode=intent['impact'+(i+1)]
 if(mode==='avoid')return ['空中で頭をぶつける','空中の障害物を外して']
 const n=rows[i+1]==='shock'?i+3:i+2,linked=mode==='linked'
 const pat=rows[n-1]==='bonk'
 const hand=linked?intent['hand'+n]:mode
 const replies=['頭を下げてよける','空中の障害物を外して']
 if(!linked||pat)replies.unshift((hand==='left'?'右':'左')+'手で頭を押さえる')
 if(linked&&pat)replies.splice(1,0,'着地後に頭をぶつける')
 return replies
}

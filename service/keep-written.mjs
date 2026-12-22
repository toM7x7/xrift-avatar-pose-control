// The last check on every reading: do the movements written in the sentence appear, in that order, with the
// settings said about them? If they do, only missing settings are filled in. If a movement was dropped, the
// written ones are played in order, keeping whatever detail the earlier reading had already found for them.
import {spokenActs,spokenPlainly,settle} from './spoken-acts.mjs'
import {moments} from './meaning.mjs'
import {adjustmentFields} from './controls.mjs'
import {everydayTakes} from './everyday-feeling.mjs'
import {routineText,validateRoutine} from '../src/authoring/routine.mjs'
const vague='まだ動きに変換できません'
const calledOff=/やめ(?!られ)|諦め(?!な|ず)|あきらめ(?!な|ず)|取り消|取消|キャンセル|するな|[るぶくすむぐ]な(?:よ|って)?(?:$|[!。、])|ないで(?!い)|しない(?:で|$|[。!])|禁止|入れず|封印|辞め|不要|いらない|たくな|たくあり|代わりに|かわりに|じゃなく|ではなく|だけは|以外/
const together=/ながら|つつ|(?<!その)まま|同時|(?:足|脚|手)だけ(?!で)/
const beyond=/[0-9]|均等|おき|空中|宙|横揺れ|左|右|手|腕|足|脚|膝|腰|顔|肩|指|片|座|走|歩|寝|転|回(?!$|[ずいし戻])|持ち|抱|移動|フリーズ|しゃが|頷|セット|後ろ|速め|エフェクト|表示|(?:強|リズム)を?つけ/
// Whatever became a setting of a movement is accounted for.
function covered(steps,left){
 const has=re=>steps.some(s=>adjustmentFields(s.rows[0]).some(f=>re.test(f.key)))
 let rest=left
 if(has(/^(?:look|spin)/))rest=rest.replace(/(?:左|右)(?:回り|まわり|に?(?=[0-9一二三]))(?:に|で)?/,'')
 if(has(/^(?:hand|swing)/))rest=rest.replace(/(?:左|右|両)(?:手|腕|足|脚|膝|ひざ)(?:だけ|のみ)?(?!を?(?:上|挙|あ)げ)/,'')
 if(steps.some(s=>s.asked))rest=rest.replace(/(?:[0-9]{1,4}|[一二三四五六七八九十]{1,3})(?:回|度|発|拍|歩|連続)/,'')
 return !beyond.test(rest)
}
const near={sad:['fall'],fall:['lie','sad'],lie:['fall'],bow:['apologize','dodge'],apologize:['bow'],reach:['encourage','push','beam'],proud:['joy'],jump:['flip','spin','squat'],float:['freeze'],freeze:['float'],bump:['dodge'],guard:['catch'],surprise:['bump'],encourage:['reach','kneel'],airrun:['handstand'],swim:['handstand'],stagger:['fall'],squat:['jump']}
const says=(m,tag)=>m.has(tag)||near[tag]?.some(t=>m.has(t))
/** For each written movement the moment that plays it, or null when one is missing or out of order. */
export function follow(steps,list){
 // The movement itself if it is there at all, otherwise the closest thing to it.
 const plays=(m,tag)=>m.has(tag)||!list.some(x=>x.has(tag))&&says(m,tag),at=[];let i=0
 for(const s of steps){while(i<list.length&&!plays(list[i],s.tag))i++;if(i===list.length)return null;at.push(i)}
 return at
}
const fieldsOf=(intent,i)=>Object.fromEntries(Object.entries(intent).filter(([k])=>k.endsWith(String(i+1))).map(([k,v])=>[k.slice(0,-1)+'1',v]))
const one=(intent,i)=>({motion:'routine',plan:intent.plan.split('-')[i],...fieldsOf(intent,i)})
export function join(rows){
 const out={motion:'routine',plan:rows.map(r=>r.plan).join('-')}
 rows.forEach((r,i)=>{for(const [k,v] of Object.entries(r))if(k!=='motion'&&k!=='plan'&&v!==null)out[k.slice(0,-1)+(i+1)]=v})
 return out
}
const valid=intent=>{try{validateRoutine(intent);return true}catch{return false}}
// The trained model on its own was right in about three of ten new sentences, the other readers in six or more.
// Its single gestures ("alternate the hands", "stretch up") were learned from many phrasings and are left alone.
const guessed=r=>r?.source==='suggestion'&&!r.directed&&['routine','standing','dogeza','wave','bow','cheer','dance'].includes(r.intent?.motion)
// "Without leaving the ground" is about the feet, and asks for nothing else to be left out.
const grounded=/(?:足|あし|脚)(?:を|は)?(?:床|地面|地)(?:から|に)[^、。]{0,6}?(?:離さ|はなさ|浮かさ|つけ|付け)(?:ないで|ずに|て|た(?:まま)?(?:で)?)?[、\s]?|(?:床|地面|地)に(?:足|あし)を?(?:つけ|付け)(?:て|た(?:まま)?(?:で)?)?[、\s]?|(?:とば|跳ば|飛ば|(?:ジャンプ)?し)(?:な(?:いで|く(?:て|とも)(?:いい|よい|も)?(?:から|ので)?)|ずに)[、\s]?/g
export function keepWritten(said,result,current){
 let text=said
 if(!result?.intent&&/足|あし|脚|とば|跳ば|飛ば|ジャンプし/.test(said)){
  const rest=said.replace(grounded,''),acts=rest!==said&&spokenActs(rest)
  if(acts&&acts.steps.length&&!acts.steps.some(s=>['jump','fly','float','flip','spin','rope','swim','airrun','kick','spike','throw','shoot','freeze'].includes(s.tag)))text=rest
 }
 if(text.length>80)return result
 let read=(result?.intent&&!guessed(result)?spokenPlainly:spokenActs)(text)
 // The wider words may add a movement to a sentence of which only one was understood, but not replace it.
 if(result?.intent?.motion==='routine'&&!guessed(result)&&!/[-.]/.test(result.intent.plan)&&read.chained){
  const more=spokenActs(text),own=moments(result.intent)
  if(more.chained&&more.steps.length>Math.max(1,read.steps.length)&&more.steps.length<4&&(moody.test(result.intent.plan)||more.steps.some(s=>own.some(m=>m.has(s.tag))))&&covered(more.steps,more.left))read=more
 }
 const {steps,others,left,named,ends,chained}=read
 // Something is called off, or forbidden. The earlier readers know how to treat that.
 if(named&&calledOff.test(text))return result
 if(!steps.length){
  // Only somebody else moves in the sentence, and that is what was read. Answer as the one who is watching.
  const theirs=others.length&&result?.intent&&!spokenActs(text).steps.length&&!result.intent.plan?.includes('-')&&moments(result.intent).some(m=>others.some(t=>says(m,t)))
  const reply=feelingFor(text,theirs&&result.source!=='choice'?{error:vague}:result)
  return theirs&&!reply.intent?result:reply
 }
 const intent=result?.intent,routine=intent?.motion==='routine',list=moments(intent),at=intent&&follow(steps,list)
 // "Waved, and it was the wrong person": the sentence goes on after the movement.
 const after=at&&!/^pulse/.test(intent.plan)&&!/"(?:landing|recoil|role)\d"/.test(JSON.stringify(intent))&&new Set(list.map(m=>m.row)).size===steps.length&&steps.length<3&&twist.test(text)&&aftermath(text,steps,ends)
 if(after&&!calledOff.test(text)){
  const only=routine?intent.plan.split('-').map((_,i)=>one(intent,i)):steps.flatMap(s=>s.rows),next=join([...only,after])
  if(valid(next))return {intent:next,note:routineText(next),source:'direct',takes:[take(next,'書いた順に'),take(join(only),'動作だけ')],selected:0}
 }
 if(at){
  if(!routine)return result
  // A guess that also acts out somebody else's part: keep the actor's own.
  // Somebody "came and did it to me" is never the actor's own turn, however the sentence was read.
  if((guessed(result)||/(?:が|は)[^、。]{1,14}[てで]き(?:た|まし)/.test(text))&&others.length&&list.some((m,i)=>!at.includes(i)&&others.some(t=>m.has(t)))){const own=join(steps.flatMap(s=>s.rows));if(valid(own))return {intent:own,note:routineText(own),source:'direct',takes:[take(own,'書いた順に'),take(intent,'場面から考えた案')],selected:0}}
  // Same movements: only add what was said about them and got lost on the way.
  const rows=intent.plan.split('-').map((_,i)=>one(intent,i))
  // One somersault was read where three were asked for.
  const often=steps.length===1&&intent.plan==='flip'&&steps[0].rows.length>1&&join(steps[0].rows)
  if(often&&valid(often))return {intent:often,note:routineText(often),source:'direct'}
  steps.forEach((step,k)=>{const m=list[at[k]],i=m.row;if(step.rows.length===1&&list.find(x=>x.row===i)===m&&m.has(step.tag))rows[i]=settle(rows[i],step.words)})
  const next=join(rows)
  return JSON.stringify(next)===JSON.stringify(join(intent.plan.split('-').map((_,i)=>one(intent,i))))||!valid(next)?result:replace(result,next)
 }
 // One named movement is often a figure of speech for something the earlier readers understood better. It wins only
 // when they had nothing, or had picked up what somebody else in the sentence was doing.
 // Nothing was understood so far. Answer only if the named movements are all there is: a limb, a place or a verb
 // that would be ignored means the request is not really covered.
 // A count that one scene cannot hold is spread over several.
 const spread=/回数|回で指定|回転を指定|1場面に1回/.test(result?.error)&&steps.some(s=>s.rows.length>1)
 const stuck=!result?.error||text!==said||result.error.startsWith(vague)||spread||steps.length>1&&!/場面/.test(result.error)
 if(!intent&&(!stuck||!covered(steps,left)))return result
 // Done at the same time, not one after another. A held arm with a swaying body is read as one posture, too.
 if(together.test(text)||['compose','crouch','bounce','standing','walk','ride'].includes(intent?.motion))return result
 // Everything is there, only not in the order of writing ("clap once the jump is over"). Trust the earlier reading.
 if(intent&&steps.every(t=>list.some(m=>says(m,t.tag)))&&!(result.source==='suggestion'&&steps.length===2&&chained&&covered(steps,left)))return result
 const weak=guessed(result)
 if(intent&&!chained)return result
 // One movement was read where several were written in a row, and nothing else is in the sentence.
 const part=intent&&steps.length>1&&!list.some((m,i)=>i&&m.row!==list[0].row)&&!result.takes?.some(t=>follow(steps,moments(t.intent)))&&covered(steps,left)
 const theirs=others.length&&list.some(m=>others.some(t=>says(m,t)))
 // A line that is nothing but the movement's name is no figure of speech.
 // The page always knows the movement before this one, so only an actual adjustment of that takes precedence.
 const adjusts=current&&intent&&intent.motion===current.motion&&intent.plan===current.plan
 const bare=!adjusts&&steps.length===1&&left.replace(/[／、。!?\s]|(?:し|やっ)て|する|して|ください|下さい|お願い|おねがい/g,'').length<3
 if(intent&&steps.length===1&&!theirs&&!weak&&!bare)return result
 // A longer performance already contains more than the words do.
 if(intent&&!theirs&&!weak&&!part&&new Set(list.map(m=>m.row)).size>steps.length)return result
 const rows=steps.flatMap(step=>{
  const i=routine&&step.rows.length===1?list.find(m=>m.has(step.tag))?.row:undefined
  const known=i===undefined||intent.plan.split('-')[i].includes('.')||list.filter(m=>m.row===i).length>1?null:one(intent,i)
  return known?[settle(known,step.words)]:step.rows
 })
 const reaction=twist.test(text)&&aftermath(text,steps,ends)
 if(reaction&&rows.length<3)rows.push(reaction)
 const next=join(rows)
 if(!valid(next))return result
 // More repetitions than three scenes hold: say so and offer the most there can be, rather than quietly doing fewer.
 const total=t=>t.rows.reduce((a,r)=>a+Number(r.beats1??1),0),most=steps.find(t=>t.asked>total(t)&&t.rows.length===3)
 if(most)return {error:`この動きは一度に${total(most)}回までです。${total(most)}回でよければ選んでください。`,choices:[{label:total(most)+'回で作る',intent:next,reason:routineText(next)}]}
 return {intent:next,note:routineText(next),source:'direct',...intent&&routine?{takes:[take(next,'書いた順に'),{...take(intent,'場面から考えた案')}],selected:0}:{}}
}
function aftermath(text,steps,ends){
 const tail=ends?.trim();if(!tail||tail.length<5||/客席|観客|みんな|皆|君|きみ|あなた|ください|下さい|ほしい/.test(tail))return
 const [best]=everydayTakes(tail);if(!best||best.score<3||steps.some(s=>s.tag===tagOf[best.key]))return
 return one(best.take.intent,0)
}
const sure=2
// "Walk shyly" names something to do, and "an annoying way to celebrate" asks for a style. Neither is an event.
const manners=/(?:そうに|げに)[^、。]{1,10}(?:る|う|く|す|て|で|ください)[!。]*$|の(?:は|を)?(?:やめ|禁止)/
const styled=/(?:感じ|雰囲気|風|っぽい)の[^、。]{0,8}(?:方|かた|ポーズ|演技|動き|モーション)/
const turn=/喜|嬉|悲|落胆|歓|がっ(?:か|く)り|しょんぼり|しょげ|へこ|凹|最悪|絶望|テンション|気分|→|と思(?:った|い|って|え)|まさか|逆転|復活|セーフ|からの/
const outcome=new Set(['joy','sad','shy','proud','surprise','fall','angry','bow','agree','refuse','greet','worry','clap','lie'])
const twist=/のに|けど|けれど|と思(?:った|い|って|え)|まさか|(?:その|した|った)(?:あと|後)|直後|ところが|からの|たら(?!め)|かと思|救|淵|実は|正体|夢で|途中|どん底|瞬間/
const upset=/敗|崖|予感|直後|逆転|からの|のに|けど|思|まさか|でも|諦|あきら|絶望|どん底|落ち|負け|失|悲|泣|しお|へこ|凹|ピンチ|だめ|ダメ|無理/,hoped=/思|まさか|から(?:の|$)|瞬間|直後|はず|つもり|喜|嬉|やった|最高|当た|優勝|合格/
// Where one half of a story ends and the other begins.
const halves=/[ただ]ら(?!し|け)|のに|けど|けれど|(?:か)?と思(?:いきや|った|い|って|え)|まさか|途中|ところ|瞬間|時に|とき|からの|どん底から|直後|せいで|淵|正体|実は|でも|(?<=[るた])が、|その(?:あと|後)|みれば|会心|渾身|自信満々|得意げ|決めポーズ|かっこ(?:つけ|よく)|自慢の|待ち(?:に待っ|望ん)|[わワ]く[わワ]く|ワクワク|楽しみに|緊張で/
// Which way an event went for the person telling it, and which way a two-part performance ends.
const side=key=>['joy','proud','admire','thanks','encourage'].includes(key)?1:['sad','angry','worry','tired'].includes(key)?-1:0
const finish={thrill:1,rescue:1,hasty:-1,wilt:-1},gloomy=/^(?:worry|sad|collapse|balance)$/,tipping=/転|ころ[びぶん]|倒|滑|すべ|落ち|よろ|つまず|揺|ふら|踏|崖|綱/
/** The feeling the line ends on: what comes after the last "but", "then" or full stop. */
function lastFeeling(text,whole){
 const parts=text.split(new RegExp(halves.source+'|[、。!?！？…\\s]+')).filter(p=>p&&p.length>3)
 if(parts.length<2&&!whole||/変わ/.test(text))return
 const said=everydayTakes(parts.at(-1)),ways=new Set(said.map(x=>side(x.key)).filter(Boolean))
 return ways.size===1?said.find(x=>side(x.key)):undefined
}
const moody=/^(?:worry|sad|collapse|balance|cheer|proud|scratch|turn|tilt|shock|stomp|nod|bow|open|sway|dance|wild|wave|dip|comfort|refuse|clap|reach|release|approach)(?:\.|$)/
// The body, a place in the air or a frozen moment: a guess about these is a guess at a skill, not at a mood.
const bodily=/空中|宙(?!返)|逆立|倒立|無重力|ポーズ|ジャンプ|跳|浮|壁|透明|頭|額|おでこ|手首|手の(?:ひら|平)|手を|腰から|途中|時間[がを]|固ま|ロック|バグ|ラグ|演技|閉じ[こ込]/
const spoken=new Set(['apologize','thanks','refuse','encourage','greet'])
const kin={surprise:['joy','sad','worry','think','shy','surprise','fall'],shy:['shy','sad','worry','joy','surprise'],thanks:['bow','joy','clap'],joy:['joy','proud','clap','agree','dance','jump'],proud:['proud','joy'],sad:['sad','fall','worry'],worry:['worry','sad','think','surprise','shy'],angry:['angry','sad','refuse'],tired:['fall','sad','lie']}
const agrees=(key,last)=>(kin[key]??[tagOf[key]]).some(t=>last?.has(t))
// A guess gives way to a plain everyday cue, and stays available as another take.
function feelingFor(text,result){
 if(result?.intent&&result.source!=='suggestion'||result?.choices?.length)return result
 if(!result?.intent&&(!/^(?:まだ動きに変換|動きを1つに絞り)/.test(result?.error)||manners.test(text)))return result
 if(styled.test(text))return result
 const list=everydayTakes(text),best=list[0]
 if(!best||best.score<2)return result
 const m=moments(result?.intent)
 const has=way=>list.some(x=>side(x.key)===way)
 if(result?.intent){
  // A named skill or a clear turn of fortune was recognised, not guessed. The one exception is a turn of fortune
  // found in a sentence that speaks of neither joy nor disappointment.
  const plan=result.intent.plan??'',role=plan==='pulse'?result.intent.role1??'thrill':null,last=lastFeeling(text,gloomy.test(plan)),way=last&&!last.bare?side(last.key):0
  // "Found it when I opened the door" has no bad half, and "no shoes, five minutes before the show" no good one.
  if(way>0&&role==='rescue'&&!has(-1)&&!upset.test(text)||way<0&&role==='hasty'&&!has(1)&&!hoped.test(text))return offer([last.take,...list.filter(x=>x.key!==last.key&&x.score>=2).map(x=>x.take)],result)
  // Joy at the end of a line that ends badly, or the other way round, was misread by whoever read it.
  if(way&&(finish[role]===-way||way>0&&gloomy.test(plan)&&!(plan==='balance'&&tipping.test(text))))return offer([last.take,...list.filter(x=>x.key!==last.key&&x.score>=2).map(x=>x.take)],result)
  if(role&&(finish[role]===side(best.key)&&(best.score<3||!['angry','worry'].includes(best.key)||has(1))||!finish[role]||role!=='thrill'&&(twist.test(text)||turn.test(text)||/変わ|思いきや|みれば|から/.test(text))))return result
  if(guessed(result)&&plan&&!plan.includes('-')&&!role&&!moody.test(plan)&&(best.bare||bodily.test(text)))return result
  const lone=/^pulse(?:-|$)/.test(plan)||['lag','wall'].includes(plan)&&Object.keys(result.intent).length===2&&!/ガラス|見えな|進め|カク|止ま|押/.test(text)&&!bodily.test(text)
  if(best.score<sure||result.intent.motion!=='routine'&&!(guessed(result)&&best.score>=3&&result.intent.motion==='standing'))return result
  // A story in two parts knows more than one cue does.
  if(plan.includes('-')&&twist.test(text)&&!guessed(result)&&([...m.at(-1)??[]].some(t=>outcome.has(t))||/-tilt$/.test(plan)))return result
  // "Sorry" and "thank you" are said to somebody. A bare worried or sad pose leaves that out.
  const said=['apologize','thanks'].includes(best.key)&&best.score>=3&&/^(?:worry|sad|shock|tilt|collapse|pulse)$/.test(plan)&&!twist.test(text)&&!list.some(x=>['joy','sad'].includes(x.key))
  if(result.directed&&!said&&!(plan==='wall'||plan==='lag'?lone:lone&&!list.some(x=>['joy','sad','surprise'].includes(x.key))&&!turn.test(text)&&!/でも|けど/.test(text)))return result
 }
 // "I did this, and then that happened": the guess has a scene for each half. Keep it unless its ending
 // contradicts what the second half says. A single event needs no scene in front of it.
 const story=guessed(result)&&new Set(m.map(x=>x.row)).size>1
 const told=text.replace(/(?:のに|けど|けれど)?[、。!！?？…\s]*$/,'')
 if(story&&(halves.test(told)||has(1)&&has(-1))){
  const ending=lastFeeling(text,true)??everydayTakes(told.split(halves).at(-1))[0]
  if(!ending||ending.score<3||agrees(ending.key,m.at(-1)))return result
 }
 // Being startled first is natural for something that happens to you, not for something you say.
 const startled=story&&!spoken.has(best.key)&&m[0].has('surprise')&&agrees(best.key,m.at(-1))
 const padded=story&&best.score>=3&&!startled
 if(startled||!padded&&(twist.test(text)?m.some(x=>says(x,tagOf[best.key])):m.length&&says(m.at(-1),tagOf[best.key])))return result
 return offer([best.take,...list.slice(1).filter(x=>x.score>=2).map(x=>x.take)],result)
}
/** The first reading, with the other feelings and whatever was read before as further takes. */
function offer(first,result){
 const takes=[...first,...result?.takes??(result?.intent?.motion==='routine'?[take(result.intent,'場面から考えた案')]:[])]
 const seen=new Set(),kept=takes.filter(t=>{const k=JSON.stringify(t.intent);return !seen.has(k)&&seen.add(k)}).slice(0,3)
 return {...first[0],source:'suggestion',directed:true,takes:kept,selected:0}
}
const tagOf={apologize:'apologize',thanks:'bow',refuse:'refuse',angry:'angry',tired:'fall',worry:'worry',think:'think',surprise:'surprise',shy:'shy',admire:'clap',proud:'proud',encourage:'encourage',joy:'joy',sad:'sad',greet:'greet'}
const take=(intent,label)=>({intent,label,note:routineText(intent),title:routineText(intent)})
const replace=(result,intent)=>({...result,intent,note:routineText(intent),...result.takes?{takes:result.takes.map((t,i)=>i===(result.selected??0)?{...t,intent,note:routineText(intent)}:t)}:{}})

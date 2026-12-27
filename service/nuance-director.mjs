import {encounterStory} from './encounter-language.mjs'
import {literalBeats} from './nuance-sequence.mjs'
// Evidence goes through the existing actor and literal readers first.
// This layer may recast a *guess*, not change a requested movement.
import {rankFeelings} from './rank-feelings.mjs'
import {everydayFeelings} from './everyday-feeling.mjs'
import {spokenPlainly} from './spoken-acts.mjs'
import {moments} from './meaning.mjs'
import {fixed,compound,story,vague,begins,sceneRole,allowed,readReport,assessReading} from './nuance-priority.mjs'
import {routineText} from '../src/authoring/routine.mjs'
import {nuanceRoles} from '../src/authoring/nuance.mjs'

const roleOf={shy:'shy',joy:'joy',proud:'pride',sad:'loss',surprise:'recoil'}
function settings(text){
 const mods={}
 if(/ゆっくり|ゆったり|じわじわ|じっくり/.test(text))mods.rate='slow'
 else if(/素早く|さっと|パッと|サッと|速く|一瞬で/.test(text))mods.rate='fast'
 if(/思い切り|大げさに|大きく|全力で|盛大に|オーバーに|思いっきり|派手に/.test(text))mods.size='strong'
 else if(/ちょっとだけ|小さく|静かに|少しだけ|ひかえめ|控えめ|ほんの少し|さりげなく|そっと/.test(text))mods.size='soft'
 if(/(?:間|余韻|ため)を?長/.test(text))mods.hold='long'
 else if(/(?:間|余韻|ため)を?短/.test(text))mods.hold='short'
 const hand=text.match(/([左右])(?:手|側|足|から|で|に傾|に顔)/)
 if(hand)mods.hand=hand[1]==='左'?'left':'right'
 if(fixed.test(text))mods.signal='stay'
 else if(/後ずさ|あとずさ|[1一]歩[後う]|後ろ[にへ][一1]歩|身を引[いく]/.test(text))mods.signal='back'
 else if(/踏み出|[一1]歩前|前[へに][一1]歩/.test(text))mods.signal='forward'
 return mods
}

function reading(text){
 const r=rankFeelings(text.replace(/([っッ])\1+/g,'$1'))
 const cues=everydayFeelings(text)
 const older=cues[0]
 const compatible=roleOf[older?.key]
 const context=r.context
 const boost=context.size===1?.44:context.size===2?.2:.09
 const order=r.order.map(({key,score})=>({key,value:score+(key===compatible ? .085 : 0)+(context.has(key)?boost:0)}))
 order.sort((a,b)=>b.value-a.value)
 const [top,next]=order
 return {raw:r,context:context.has(top.key),key:top.key,value:top.value,gap:top.value-next.value,order,older,cues:r.cues,words:r.words}
}

function take(parts,label,note){
 const intent={motion:'routine',plan:parts.map(p=>p.id??'nuance').join('-')}
 for(const [i,{key,mods={}}] of parts.entries()){
  if(key)intent['role'+(i+1)]=key
  for(const [k,v] of Object.entries(mods))intent[k+(i+1)]=v
 }
 const title=routineText(intent)
 return {intent,label,title,note:note??title}
}
const act=(key,mods)=>({key,mods})
const choices=takes=>({...takes[0],source:'suggestion',directed:true,takes,selected:0})

// A second interpretation has a different beat, not just a faster clock.
const leadIn={peek:['気配に驚いてから','recoil'],recoil:['覗いた途端に','peek'],relief:['ひやりとした後で','recoil'],
 joy:['確かめてから','peek'],shy:['喜びを隠して','joy'],resolve:['一度ほっとして','relief'],loss:['ぬか喜びから','joy'],pride:['照れた後で','shy']}
const alternate={peek:['考えてから近づく','tilt'],recoil:['迷っているところに','tilt'],relief:['覚悟を決めたら','resolve'],
 joy:['安堵から笑顔へ','relief'],shy:['得意になった途端','pride'],resolve:['落ち込んでもう一度','loss'],loss:['自信をなくす','pride'],pride:['うれしさを見せて','joy']}
const present=({key,mods})=>take([act(key,mods)],nuanceRoles[key])
function perform(r,mods,text){
 const {key,gap,order}=r
 const last=act(key,mods)
 const uncertain=gap<.13||r.value<.28
 const first=present(last)
 if(uncertain)first.note='一つの解釈として、'+nuanceRoles[key]+'動きにしました。反応を選び直せます。'
 const takes=[first]
 const second=order[1]
 if(uncertain&&second.value>=.14&&second.key!=='other')takes.push(present(act(second.key,mods)))
 if(!/だけ|のみ|一瞬|短く/.test(text))for(const [label,pre] of [leadIn[key],alternate[key]]){
  const rest={...mods,hold:'short',signal:'stay'}
  const body=pre==='tilt'?{id:pre,mods:{...mods.rate&&{rate:mods.rate},...mods.size&&{size:mods.size}}}:act(pre,rest)
  takes.push(take([body,last],label+'・'+nuanceRoles[key]))
  if(takes.length===3)break
 }
 return choices(takes)
}

const directClaim=r=>r.key!=='other'&&r.value>=.37&&r.gap>=.085&&(r.cues>0||r.words>0)
function arc(s){
 const parts=s.split(compound)
 if(parts.length!==3)return
 const [a,,b]=parts
 if(!a||!b)return
 const first=reading(a),last=reading(b)
 if(/不(?:採用|合格|成立)|誤報|嘘|中止|外れ/.test(b)&&last.key==='joy')return
 if(!directClaim(first)||!directClaim(last)||first.key===last.key)return
 const start=act(first.key,settings(a)),end=act(last.key,settings(b))
 const main=take([start,end],nuanceRoles[first.key]+' → '+nuanceRoles[last.key])
 const stop={signal:'stay',hold:'short'}
 const pause=first.key==='peek'||last.key==='peek'?{id:'tilt'}:act('peek',stop)
 const check=take([start,pause,end],'途中で確かめる')
 return choices([main,check])
}

// Leave the original scopes intact. In particular the final literal guard
// and the local correction table must never be bypassed by a classifier.
export function castFeeling(s,previous){
 if(!s||s.length>80||previous.editing||previous.parent)return previous
 // Explicitly named beats cannot be lost to a different specialist's
 // statistically plausible monologue. Every clause must be complete.
 const encounter=encounterStory(s,settings)
 if(encounter){
  const main=take(encounter,encounter.map(x=>x.title).join(' → '))
  return {...main,source:'direct'}
 }
 const explicit=literalBeats(s,settings)
 if(explicit){
  if(explicit.length>1){
   // A specialist may already know a linked or simultaneous version.
   if(!explicit.some(x=>x.encounter)&&previous.intent?.plan?.includes('-')&&(!explicit.some(x=>x.key)||previous.intent.plan.split('-').includes('pulse')))return previous
   const main=take(explicit,explicit.map(x=>x.title).join(' → '))
   return {...main,source:'direct'}
  }
  const [beat]=explicit
  if(beat.mods.signal||beat.mods.hand||!previous.intent||begins.test(s)||/に任せ/.test(s)){
   const main=present(beat)
   return {...main,source:'direct'}
  }
 }
 if(!previous.intent&&/^(?:(?:うっかり|間違えて|思わず)[、,]?)?(?:別の人|他人|知らない人|人違いで|他の人)(?:に|へ)?手を振(?:り返し|っ)て(?:しまった|しまう|た|ちゃった)[!。]*$/.test(s)){
  return choices([take([{id:'wave'},act('shy')],'振り返ってから気まずくなる'),take([{id:'wave'},act('recoil')],'気づいてびっくり')])
 }
 if(!previous.intent&&!previous.choices?.length&&vague.test(previous.error??'')){
  // A sound followed by surprise is a stimulus. Do not make the actor
  // perform an action that would produce it.
  if(/^(?:ガタン|バタン|ドカン|ドーン|ばたん|ガシャ[ーンッ]+|ドン|バン|ゴロゴロ|パリン|バリッ|パンッ|ガチャ[ンッ]+)[!。、…ッ]*?(?:って)?[、。]?(?:えっ?[、。]?)?(?:なに|何|なん|一体|うわ|びっくり)(?:[が今のだろう音こそれあした!、。?っかぁー…]*)$/.test(s)){
   return choices([present(act('recoil')),take([act('recoil',{signal:'stay'}),act('peek')],'音の方を確かめる')])
  }
  if(/^(?:はずかしい|恥ずかしい|照れちゃう|照れる)(?:って|から|し)[、 ]?(?:もう)?(?:やめてよ|見ないでよ)[!。〜ー…]*$/.test(s)){
   return choices([present(act('shy')),take([act('shy'),{id:'refuse'}],'照れながら断る')])
  }
 }
 if(!allowed(s))return previous
 let r=reading(s)
 const report=readReport(s,previous,x=>x===s?r:reading(x))
 if(report&&!report.aside&&report.key!==r.key){
  const {key,score,gap,order}=r.raw
  r={...r,key,value:score,gap,context:false,order:order.map(({key,score:value})=>({key,value}))}
 }
 const priority=assessReading(s,previous,r,report&&!report.aside)
 if(!priority&&!report?.aside)return previous
 const written=spokenPlainly(s)
 if(written.others.length||written.steps.some(v=>!Object.hasOwn(roleOf,v.tag)))return previous
 if(!priority){
  // A pulse already contains a progression. A reading of a single
  // feeling belongs alongside it, not in place of its ending.
  if(written.steps.length||previous.readings?.length)return previous
  return {...previous,readings:[present(act(report.key,settings(s)))]}
 }
 const {event,anchored}=priority
 const sequence=arc(s)
 if(sequence&&(!previous.intent||previous.intent.motion==='routine'))return sequence
 if(written.steps.length>1)return previous
 if(r.key==='other'||written.steps.some(v=>roleOf[v.tag]!==r.key))return previous
 if(r.key==='shy'&&/見られ[るた]|視聴/.test(s)&&/作品|映画|ライブ|新作|配信|映像|動画|推し/.test(s))return previous
 const modifiers=settings(s)
 const isStep=begins.test(s)||/一歩|1歩|後ずさ|あとずさ/.test(s)
 const strong=directClaim(r)
 const weak=r.value>=.205&&r.gap>.04&&r.cues>0
 const exact=r.older&&r.older.score>=3
 if(exact&&!event&&!anchored&&!roleOf[r.older.key]&&r.older.key!=='worry'&&r.older.key!=='think')return previous
 if(previous.intent){
  if(!event&&!anchored&&(!(strong||weak&&!previous.directed&&!previous.intent.plan?.includes('-'))||exact&&roleOf[r.older.key]!==r.key&&!isStep))return previous
  // The reader already has an explicit story. Keep it instead of
  // reducing a whole performance to the mood of its last line.
  if(!event&&previous.intent.plan?.includes('-')&&story.test(s)&&!anchored)return previous
  const ending=moments(previous.intent).at(-1)
  if(ending?.has('apologize')||ending?.has('greet')&&/挨拶|会釈|声を|さよなら|またね/.test(s))return previous
 }else if(!strong&&!weak&&!(r.value>.155&&r.words&&r.gap>.091))return previous
 if(begins.test(s)&&r.key==='resolve'&&!modifiers.signal)modifiers.signal='forward'
 if(isStep&&!modifiers.signal&&r.key!=='resolve'&&r.key!=='recoil')return previous
 if(report?.before){
  const setup=act(report.before,{signal:'stay',hold:'short'})
  const end=act(r.key,modifiers)
  return choices([take([setup,end],nuanceRoles[setup.key]+' → '+nuanceRoles[end.key]),present(end),present(setup)])
 }
 const newer=perform(r,modifiers,s)
 if(event&&previous.intent&&previous.intent.motion==='routine'&&newer.takes.length>1){
  const old=previous.takes?.find(x=>x.intent?.plan===previous.intent.plan)??{intent:previous.intent,label:previous.label??'別の描き方'}
  newer.takes.splice(1,0,old)
  newer.takes.length=Math.min(3,newer.takes.length)
 }
 // A named short reaction keeps its pace and its longer variation.
 // Offer the newly interpreted body language alongside them.
 if(sceneRole.test(previous.intent?.motion)&&!isStep&&!modifiers.signal){
  const takes=previous.takes??[{intent:previous.intent,label:previous.label??'短い反応'}]
  return takes.length>=3?previous:{...previous,takes:[...takes,newer.takes[0]],selected:previous.selected??0}
 }
 return newer
}

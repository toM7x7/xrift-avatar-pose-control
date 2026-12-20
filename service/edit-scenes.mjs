import {pulseAction} from './pulse-language.mjs'
import {strideAction} from './stride-language.mjs'
import {stringAction} from './strings-language.mjs'
import {courtAction} from './court-language.mjs'
import {invertAction} from './invert-language.mjs'
import {uprightWords} from './invert-features.mjs'
import {balanceAction} from './balance-language.mjs'
import {musicAction} from './music-language.mjs'
import {matchesSignal,missingSignal,clearSignal,signalEdit,armOnce} from './hover-directives.mjs'
import {characterAliases} from './character-controls.mjs'
import {characterIntent} from './character-language.mjs'
import {mimeAliases,mimeIntent} from './mime-language.mjs'
import {reactionIntent} from './reaction-language.mjs'
import {waltzAction} from './waltz-language.mjs'
import {heroAction} from './hero-language.mjs'
import {skyAction} from './sky-language.mjs'
import {onStage} from '../src/authoring/sky-basis.mjs'
import {jetAction} from './jet-language.mjs'
import {jetEditTarget} from './jet-controls.mjs'
import {namedAerial,airOptions} from './air-directives.mjs'
import {actions,routineFields,routineText,validateRoutine} from '../src/authoring/routine.mjs'
import {beatFor} from '../planner/story.mjs'
import {parseScore} from '../planner/score.mjs'
import {readRoutine} from './routine-language.mjs'

const selector=/第?(\d+|[一二三四五六七八九十]+)(?:場面目?|シーン目?|番目|つ目)|冒頭|最初|先頭|真ん中|中間|最後|ラスト|末尾|オチ|締め/
const last=/最後|ラスト|末尾|オチ|締め/
const add=/(?:を|も)?(?:追加|挿入|入れ[てる]|足[すし]|付け足[すし]|加え[てる]|付け[てる]|つなげ[てる])(?:て|して|する)?$/
const remove=/^(?:外[すし]|省[くい]|抜[くい]|消[すし]|削除|カット|削[るっ]|取[るっ]|なく[すし])(?:して|て|する)?$/
const replace=/(?:に|へ)(?:して|する|したい|変え[てる]|替え[てる]|変更(?:して|する)?|差し替え(?:て|る)?|置き換え[てる])?$/
const error=(message='どの場面をどう変えるか教えてください。例「最後だけゆっくり」「最初にお辞儀を追加」')=>({error:message,choices:[]})
const aliases=[
 ['skybeat',/^(?:空中|ジャンプ)(?:拍手|クラップ|手拍子)$/],['floatbeat',/^(?:浮遊|ホバー)(?:拍手|クラップ|手拍子)$/],
 ['spinkick',/^(?:空中|ジャンプ|飛び|跳び)?(?:回し蹴り|回転蹴り|スピンキック|旋風脚)$/],
 ['glide',/^(?:水平飛行|飛行|滑空|グライド)$/],['airdash',/^(?:空中ダッシュ|エアダッシュ|空中回避)$/],['airswim',/^(?:無重力の)?(?:平泳ぎ|水泳|空中遊泳|泳ぎ)$/],
 ['clap',/^(?:拍手|手拍子|手を(?:叩|たた)く)$/],['airkick',/^(?:飛び蹴り|跳び蹴り|空中蹴り|ジャンプキック)$/],
 ['airspin',/^(?:スピン|回転|スピンジャンプ|回転ジャンプ)$/],['flip',/^(?:前宙|後ろ宙|バク宙|バック宙)$/],
 ['boost',/^(?:2段ジャンプ|ダブルジャンプ)$/],['levitate',/^ホバリング$/],['rebound',/^バウンド$/],
 ['wave',/^(?:手振り|バイバイ|手を[振ふ](?:る|って))$/],
 ['bow',/^(?:おじぎ|一礼|会釈|ぺこり)$/],['cheer',/^(?:万歳|ばんざい)$/],
 ['nod',/^(?:うなずいて|頷く|頷いて)$/],['turn',/^そっぽを向いて$/],
 ['dance',/^(?:ダンス|踊って)$/],['collapse',/^崩れ落ちて$/],
 ['lie',/^寝転(?:ぶ|んで|がって)$/],['wild',/^激しく踊(?:る|って)$/],
 ['jump',/^(?:ジャンプ|跳躍)$/],['release',/^波動拳$/]
]
const action=s=>Object.keys(actions).find(id=>actions[id]===s)??aliases.find(([,re])=>re.test(s))?.[0]

// Keep only a validated, single row from a proposal. No follow-up can
// insert a second beat implicitly or write settings into another scene.
function oneScene(s,consult,resolve){
 if(/→|てから|その後|それから|続いて/.test(s))return
 const feeling=pulseAction(s)
 if(feeling?.plan)return feeling
 const steps=strideAction(s)
 if(steps?.plan)return steps
 const mime=stringAction(s)
 if(mime?.plan)return mime
 const court=courtAction(s)
 if(court?.plan)return court
 const trick=invertAction(s)
 if(trick?.plan)return trick
 if(trick?.error||/倒立|逆立ち/.test(uprightWords(s)))return
 const reaction=reactionIntent(s)
 if(reaction)return reaction
 const side=s.match(/^(左|右|両)の?(?:手|腕)(?:で|を)(?:バイバイ|[振ふ](?:る|って))$/)
 if(side)return {motion:'routine',plan:'wave',hand1:({左:'left',右:'right',両:'both'})[side[1]]}
 const save=balanceAction(s)
 if(save)return save
 const music=musicAction(s)
 if(music?.plan)return music
 const dance=waltzAction(s)
 if(dance?.plan)return dance
 const support=heroAction(s)
 if(support)return support
 const combined=skyAction(s)
 if(combined?.intent)return combined.intent
 const flight=jetAction(s)
 if(flight)return flight.intent
 const physical=characterIntent(s)??mimeIntent(s)
 if(physical)return physical
 const aerial=namedAerial(s)
 if(aerial)return airOptions(aerial,s).intent
 const id=action(s)
 if(id)return {motion:'routine',plan:id,...(id==='jump'?{beats1:'1'}:{})}
 if(/^(?:驚き|びっくり|照れ隠し|照れ)$/.test(s))return parseScore(beatFor(/照れ/.test(s)?'shy':'shock').score)
 const direct=readRoutine(s)??consult(s)
 const parsed=direct??resolve?.(s)
 const result=parsed?.intent??parsed
 if(result?.motion==='routine'&&validateRoutine(result).length===1)return result
}

// A row carries its own controls while it is moved. Ask the same schema
// as the editor which keys exist, including future scene-specific options.
function split(intent){
 return validateRoutine(intent).map((row,i)=>{
  const one={motion:'routine',plan:row.join('.')}
  if(intent['role'+(i+1)])one.role1=intent['role'+(i+1)]
  for(const {key} of routineFields(one)){
   const old=key.slice(0,-1)+(i+1)
   if(old in intent)one[key]=intent[old]
  }
  // Store the identity of the pair out of band. It is not a valid
  // control on a standalone clap and must not migrate to a new jump.
  if(intent['sync'+(i+1)])one[touch]=i
  if(intent['sync'+(i+2)])one[touch]=i+1
  return one
 })
}
const touch=Symbol('clap at touchdown')
function combine(rows,prefix=''){
 const intent={motion:'routine',plan:rows.map(r=>r.plan).join('-')}
 rows.forEach((r,i)=>{
  if(r.plan==='clap'&&r[touch]&&rows[i-1]?.[touch]===r[touch]&&rows[i-1].plan==='jump'&&!rows[i-1].impact1)intent['sync'+(i+1)]='touch'
  for(const [key,v] of Object.entries(r))if(key.endsWith('1'))intent[key.slice(0,-1)+(i+1)]=v
 })
 // Deleting the last full-body beat can also lower the allowed scene count.
 try{return {intent,editing:true,note:prefix+routineText(intent)}}
 catch(e){return error(e.message)}
}
// A mood change may enrich the current beat, never substitute for it.
// Existing selections win over defaults suggested by the model.
function overlay(rows,at,scene,label=routineText(scene)){
 const targets=at===null?[...rows].reverse():[rows[at]]
 const layers=scene.plan.split('.')
 const same=targets.find(row=>layers.every(id=>row.plan.split('.').includes(id)))
 if(same){
  same.size1='strong'
  return combine(rows)
 }
 for(const row of targets){
  const plan=[...new Set([...row.plan.split('.'),...layers])].join('.')
  const candidate={...scene,...row,plan}
  const reply=combine(rows.map(r=>r===row?candidate:r))
  if(reply.intent)return reply
 }
 const target=at===null?'最後':(at+1)+'場面目'
 return error('今の動きに「'+routineText(scene)+'」を重ねられません。場面ごと置き換える場合は「'+target+'を'+label+'に変更」と指定できます。')
}

function position(match,n){
 if(match[1])return (/^\d+$/.test(match[1])?Number(match[1]):' 一二三四五六'.indexOf(match[1]))-1
 if(last.test(match[0]))return n-1
 if(/真ん中|中間/.test(match[0]))return (n-1)/2
 return 0
}

// An airborne gesture is an editable layer. Clearing it should preserve
// the performer’s knee, spin, and every beat before and after the flight.
export function clearHoverGesture(text,current){
 const s=text.replace(/(?:ください|ほしい|お願い(?:します)?)$/,'')
 const mark=s.match(selector)
 const part=mark?.index===0?s.slice(mark[0].length).replace(/^(?:の場面|だけ)?[のはを]?/,''):s
 if(!clearSignal.test(part))return
 const rows=split(current)
 const hits=rows.flatMap(({plan},i)=>plan==='levitate'?[i]:[])
 const at=mark?position(mark,rows.length):hits.length===1?hits[0]:null
 if(rows[at]?.plan!=='levitate')return error('動作を外す浮遊の場面を「2場面目」のように選んでください。')
 if(!mark&&rows.length>1&&/手|振|あいさつ|挨拶/.test(part)&&!/浮遊|空中|ホバリング/.test(part)&&rows.some(r=>r.plan.split('.').includes('wave')))
  return error('空中の手振りを外す場合は「浮遊中の手振りなし」と指定してください。')
 const row=rows[at]
 if(!matchesSignal(part,row.signal1))return error(missingSignal)
 delete row.signal1
 return combine(rows)
}
// "hand" in the editable fields means different things in each scene.
// In a hover it is the *raised knee*. Never broadcast an arm edit to
// the knee, a kick or a two-hand applause later in the routine.
function handTarget(rows,s){
 if(!rows.some(r=>r.plan==='levitate'))return
 const air=/^(?:浮遊中|空中|ホバリング中)(?:だけ|では|の|は|に|で)?/
 const guard=/(?:バリ[アヤ]ー?|防御|シールド|結界|ガード|盾)/
 const high=/^(?:高くする|上げる|上にする)(?:手|腕)(?:を|は)(?:反対|逆)(?:にして|に)?$/
 const flip=armOnce.test(s)||high.test(s)
 const side=/^(?:[左右両]の?(?:手|腕))(?:に|で|にして|に変更|を上に)?$/
 const body=s.replace(air,'')
 if(!air.test(s)&&!flip&&!side.test(s)&&!guard.test(s))return
 if(/前に|後に|のあと|取り替え|置き換え|差し替え|場面ごと|てから|[→⇒]/.test(s))return
 const ids=rows.flatMap((row,i)=>{
  if(row.plan==='levitate'){
   if(guard.test(body)||air.test(s)||high.test(body))return [i]
   if(flip)return ['left','right','shieldLeft','shieldRight'].includes(row.signal1)?[i]:[]
   if(['left','right','both','shieldLeft','shieldRight'].includes(row.signal1))return [i]
  }else if(row.plan==='brace'&&!air.test(s))return [i]
  else if(!guard.test(body)&&!air.test(s)&&!high.test(body)&&
   row.plan.split('.').some(k=>['wave','bonk','approach','reach','release','comfort','knock','plop'].includes(k))&&(!flip||row.hand1!=='both'))return [i]
  return []
 })
 if(ids.length===0&&side.test(s)&&rows.length===1)return
 if(ids.length!==1)return {error:'「空中では反対の手で」「2場面目は左手で」のように、変える場面を指定してください。'}
 return {index:ids[0],part:high.test(body)?'反対の手で':body}
}

export function editScenes(text,current,consult,adjust,resolve){
 const rows=split(current)
 let s=text.replace(/(?:ください|ほしい|お願い(?:します)?)$/,'')
 const keep=s.match(/^(?:一番)?(.+?)(?:は|を)(?:そのまま|変えずに)(.+)$/)
 if(keep&&selector.test(keep[1])&&selector.test(keep[2])){
  const saved=position(keep[1].match(selector),rows.length)
  if(!rows[saved]||saved===position(keep[2].match(selector),rows.length))return error()
  s=keep[2]
 }
 const mark=s.match(selector)
 let at=mark?position(mark,rows.length):null
 let named
 if(mark&&!rows[at])return error('その位置の場面を選べません。「1場面目」のように番号で指定できます。')
 if(mark){
  s=s.replace(mark[0],'').replace(/^(?:の(?:場面|動き|シーン))?(?:だけ)?[はを]?/,'')
  if(mark.index>0&&add.test(s))s=s.replace(/を?に(?=追加|挿入|入れ|足し|付け|加え)/,'')
  if(selector.test(s))return error('一度に1つの場面を指定してください。')
 }
 // A rotation can be a control of the selected move. In particular,
 // removing it must not delete the entire hover or a separate jump.
 if(/^(?:回転|スピン|ひねり|回らない)/.test(s)&&!add.test(s)){
  const targets=rows.flatMap((r,i)=>(at===null||at===i)&&['floatbeat','spinkick'].includes(r.plan)?[i]:[])
  if(targets.length){
   if(targets.length>1||at===null&&rows.some(r=>r.plan==='airspin'))return error('回転を変える場面を番号で指定してください。')
   const i=targets[0],settings=airOptions(rows[i].plan,s,rows[i])
   if(settings.error)return settings
   if(settings.changed){
    rows[i]=settings.intent
    return combine(rows)
   }
  }
 }
 // A named action is a selector only when it identifies one scene.
 if(!add.test(s)||/の(?:前|後|あと)に/.test(s)){
  for(let cut=s.length-1;cut>0;cut--){
   const tail=s.slice(cut)
   if(!/^(?:だけ|の場面|の動き|を|は|の(?:前|後|あと)に)/.test(tail))continue
   const label=s.slice(0,cut).replace(/^の/,'')
   const upside=/^(?:倒立|逆立ち|ハンドスタンド|無重力の逆立ち)$/.test(label)
   const id=(upside?'invert':action(label))??[...mimeAliases,...characterAliases].find(([k,p])=>p.test(label)&&rows.some(row=>row.plan===k))?.[0]
   if(!id)continue
   const matches=r=>upside&&r.plan==='gravity'||r.plan.split('.').includes(id)||onStage(r.plan)&&(
    id==='clap'&&r.plan!=='spinkick'||id==='levitate'&&r.plan==='floatbeat'||id==='airkick'&&r.plan==='spinkick')
   const hits=rows.flatMap((r,i)=>(at===null||at===i)&&matches(r)?[i]:[])
   if(hits.length!==1)return error('場面を1つに絞れません。「2場面目」のように番号で指定してください。')
   at=hits[0]
   named=id
   s=tail.replace(/^(?:だけ|の場面|の動き)?[をは]?/,'')
   break
  }
 }
 if(remove.test(s)){
  if(at===null)return error()
  if(named&&rows[at].plan.includes('.')){
   const row=rows[at]
   const plan=row.plan.split('.').filter(id=>id!==named).join('.')
   const next={motion:'routine',plan}
   for(const {key} of routineFields(next))if(key in row)next[key]=row[key]
   rows[at]=next
   return combine(rows)
  }
  if(rows.length===1)return error('最後の1場面は削除できません。「最後をお辞儀に変更」のように置き換えられます。')
  rows.splice(at,1)
  return combine(rows)
 }
 const placement=s.match(/^(?:の)?(前|後|あと)に/)
 const insert=!!placement||add.test(s)||s.startsWith('に')&&at!==null
 let subject=s.replace(placement?.[0]??/^に/,'').replace(add,'').replace(replace,'')
 if(at===null&&!insert){
  const target=handTarget(rows,subject)
  if(target?.error)return error(target.error)
  if(target){
   at=target.index
   subject=s=target.part
  }
 }
 // When editing one hover scene, a new hand action is a setting.
 // Adding a separate wave or explicitly replacing a scene is still possible.
 const index=at??(rows.length===1?0:null)
 if(!insert&&jetEditTarget(subject,rows[index]?.plan)){
  const change=airOptions(rows[index].plan,subject,rows[index])
  if(change.error)return change
  if(change.changed){
   rows[index]=change.intent
   return combine(rows)
  }
 }
 if(rows[index]?.plan==='levitate'&&!insert&&!/(?:取り替え|置き換え|差し替え|場面ごと|をやめて|てから|[→⇒])/.test(s)&&
    !/(?:ジャンプ|宙返り|拍手|お辞儀|会釈|着地|踊|ダンス|回し蹴り|土下座|地団駄)/.test(subject)&&
    (signalEdit(subject,rows[index])!==undefined||armOnce.test(subject))){
  const adjusted=airOptions('levitate',subject,rows[index])
  if(adjusted.error)return adjusted
  rows[index]=adjusted.intent
  return combine(rows)
 }
 const controls=/^(?:の|だけ|もう少し|少し|ちょっと|もっと)*(?:[左右両]の?(?:手|腕)|反対の手|低め|高め|早め|遅め|得意げ|自慢げ|誇らしげ|ドヤ顔|ゆっくり|ゆったり|控えめ|元気|遠慮がち|[0-9一二三]+回|(?:最後の)?着地|(?:顔|腕|手|テンポ|速さ|高さ|溜め|反動|向き|間|余韻|大きさ)[はを])/
 const setting=/^(?:長袖向け|手のひら|掌|指先)(?:で|に|$)|^(?:反対|逆|左|右)(?:回り|向き)|^(?:後ろ|前)向き|^(?:長|短)め|^(?:反対の)?(?:膝|ひざ)/.test(subject)||controls.test(subject)&&!action(subject)&&!/振|ダンス|ジャンプ|お辞儀|おじぎ|バイバイ/.test(subject)
 const emphasis=s.replace(/^の/,'').match(/^(?:もっと|もう少し|もうちょっと|より|さらに)(.+?)(?:な感じに|な感じで|っぽく|の雰囲気で|に(?:して)?|で)?$/)?.[1]
 const mood=emphasis??(mark&&text.includes(mark[0]+'だけ')?s.match(/^(.+(?:げ|そう|気味))に(?:して)?$/)?.[1]:undefined)
 const changing=at!==null&&replace.test(s)&&!insert&&!setting&&!mood
 if(insert||changing){
  const scene=subject&&oneScene(subject,consult,resolve)
  if(scene){
   let index=at
   if(insert){
    if(at===null)index=rows.length
    else if(placement)index=placement[1]==='前'?at:at+1
    else if(mark&&last.test(mark[0]))index=rows.length
   }
   if(!insert){
    if(named&&rows[index].plan.includes('.'))return error('同時に動く場面です。場面全体を入れ替える場合は場面番号で指定してください。')
    if(scene.plan===rows[index].plan&&scene.plan!=='invert'&&scene.plan!=='gravity'){
     const updated={...rows[index],...scene}
     if(scene.plan==='jump'&&!/回|ぴょんぴょん|ピョンピョン/.test(subject)&&rows[index].beats1)updated.beats1=rows[index].beats1
     rows[index]=updated
     return combine(rows)
    }
   }
   rows.splice(index,insert?0:1,scene)
   return combine(rows)
  }
  if(insert||/変更|差し替え|置き換え|替えて|変えて/.test(s))return error('1場面で表せる動きを指定してください。例「最後に土下座を追加」')
 }
 s=s.replace(/^の/,'')
 if(/^(?:もっと|もう少し)?(?:得意げ|自慢げ|誇らしげ|ドヤ顔|ドヤッと)(?:な感じ)?(?:に|にして|で)?$/.test(s)){
  return overlay(rows,at,{motion:'routine',plan:'proud'},'胸を張る')
 }
 const interval=s.match(/^(?:もう少し|もっと)?(?:間|余韻)(?:を|は)?(長く|短く|広く|詰めて|伸ばして|延ばして)(?:して)?$/)
 if(interval)s=/短く|詰めて/.test(interval[1])?'速く':'ゆっくり'
 const prefix=interval?'間は動きの速さで調整しました。':''
 const change=adjust(current.plan==='jump'&&/最後.*着地/.test(text)?text:s,at===null?current:rows[at])
 if(!change&&mood&&resolve&&!/[0-9]|回|秒|度|→/.test(mood)){
  const scene=oneScene(mood,consult,resolve)
  if(scene)return overlay(rows,at,scene,mood)
 }
 if(!change?.intent)return change??error()
 if(at===null)return interval?{...change,note:prefix+routineText(change.intent)}:change
 if(rows[at]?.[touch])change.intent[touch]=rows[at][touch]
 rows[at]=change.intent
 return combine(rows,prefix)
}

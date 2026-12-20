import {validateMotion} from '../src/authoring/motion-intent.mjs'
import {socialFields} from '../src/authoring/social-intent.mjs'
import {dynamicFields} from '../src/authoring/dynamic-intent.mjs'
import {composeFields,validSetting} from '../src/authoring/composed-intent.mjs'

import {routineFields} from '../src/authoring/routine.mjs'
const field=(key,label,items,defaultValue=null)=>({
 key,label,defaultValue,options:items.map(([value,label])=>({value,label}))
})
const scale=(key,label,a,b)=>field(key,label,[a,[null,'標準'],b])
const firstHand=field('side','最初の手',[['left','左手'],['right','右手']],'left')
const fields={
 side:field('side','手',[['right','右手'],['left','左手']],'right'),
 height:scale('height','手の高さ',['low','低く'],['high','高く']),
 width:scale('width','腕の幅',['narrow','狭く'],['wide','広く']),
 count:field('count','回数',Array.from({length:8},(_,i)=>[i+1,String(i+1)]),2),
 pace:scale('pace','速さ',['slow','ゆっくり'],['fast','速く']),
 intensity:scale('intensity','振り幅',['soft','小さく'],['strong','大きく']),
 depth:scale('depth','深さ',['high','浅く'],['low','深く']),
 headroom:field('headroom','頭の余裕',[[null,'標準'],['extra','多め']]),
 arms:field('arms','腕',[[null,'自然に'],['open','広げる']]),
 breath:scale('breath','呼吸',['subtle','小さく'],['full','大きく']),
 lift:scale('lift','足上げ',['low','低く'],['high','高く']),
 rhythm:scale('rhythm','強弱',['even','均等に'],['accent','強めに'])
}
const order={
 ...socialFields,...dynamicFields,
 standing:['breath','arms'],crouch:['depth','breath','arms'],
 walk:['lift','arms'],bounce:['count','pace','depth','rhythm','arms']
}

// Shared capability list for the editor and MCP. Null means use the preset.
export function adjustmentFields(intent){
 if(intent.motion==='routine')return routineFields(intent)
 if(intent.motion==='compose')return composeFields
 if(!Object.hasOwn(order,intent.motion))throw Error('未対応の動作です')
 return order[intent.motion].filter(key=>key!=='rhythm'||intent.count!==1)
  .map(key=>key==='side'&&intent.motion==='alternate'?firstHand:fields[key])
}

export function applyChanges(intent,changes){
 validateMotion(intent)
 const next={...intent}
 if(changes.count===1)delete next.rhythm
 // Role-specific fields must be checked against the resulting role.
 // Discard only settings from the outgoing shape, never a field from a
 // neighbouring scene. A leg span is not a height.
 const switched=new Set()
 if(intent.motion==='routine')intent.plan.split('-').forEach((id,i)=>{
  if(['receive','shot','spike','dunk','comet'].includes(id)){
   const k='recoil'+(i+1)
   if(Object.hasOwn(changes,k)&&changes[k]!==intent[k]){
    switched.add(String(i+1))
    if(changes[k]===null)delete next[k]
    else next[k]=changes[k]
    // A hand used on the forehead and a dodge direction are independent.
    delete next['look'+(i+1)]
   }
   return
  }
  if(id==='skip'){
   const j=i+1
   for(const key of ['role'+j,'landing'+j]){
    if(!Object.hasOwn(changes,key)||changes[key]===(intent[key]??null))continue
    switched.add(String(j))
    if(changes[key]===null)delete next[key]
    else next[key]=changes[key]
   }
   // The initial foot selector inherits the leading side. Once the
   // ending exists, changing the top arm must leave that foot alone.
   const arm='hand'+j,foot='foot'+j,landing='landing'+j,role='role'+j
   if(intent[landing]==='snag'&&next[landing]==='snag'){
    const twoSides=r=>['step','cross'].includes(r[role])
    const caught=twoSides(intent)?intent[foot]??intent[arm]??'right':intent[arm]??'right'
    if(twoSides(next)){
     const lead=Object.hasOwn(changes,arm)?changes[arm]??'right':intent[arm]??'right'
     if(!Object.hasOwn(changes,foot)&&caught!==lead)next[foot]=caught
    }else if(twoSides(intent)&&!Object.hasOwn(changes,arm))next[arm]=caught
   }
   return
  }
  if(id==='pulse'){
   const j=i+1
   // Choosing a grounded or disheartened reaction also hides any
   // airborne modifiers, even if both selectors were changed at once.
   for(const key of ['role'+j,'signal'+j]){
    if(!Object.hasOwn(changes,key)||changes[key]===(intent[key]??null))continue
    switched.add(String(j))
    if(changes[key]===null)delete next[key]
    else next[key]=changes[key]
   }
   return
  }
  if(id!=='invert')return
  const j=i+1,role='role'+j
  // A hover may carry its own leg shape. Set both selectors first,
  // so a single edit can set direction, pedal count and turn as well.
  for(const key of [role,'signal'+j]){
   if(!Object.hasOwn(changes,key)||changes[key]===(intent[key]??null))continue
   switched.add(String(j))
   if(changes[key]===null)delete next[key]
   else next[key]=changes[key]
   if(key===role&&(intent[key]==='float'||changes[key]==='float'))delete next['size'+j]
  }
 })
 const available=adjustmentFields({...next,count:changes.count===undefined?intent.count:changes.count})
 if(switched.size)for(const key of Object.keys(next)){
  if(switched.has(key.at(-1))&&!available.some(f=>f.key===key))delete next[key]
 }
 for(const [key,value] of Object.entries(changes)){
  const control=available.find(f=>f.key===key)
  if(key==='rhythm'&&changes.count===1&&value===null&&intent.motion==='bounce')continue
  if(!control||!(value===null||validSetting(control,value))){
   throw Error('未対応の調整です　'+key)
  }
  if(value===null)delete next[key]
  else next[key]=value
 }
 validateMotion(next)
 return next
}

// Return a zero-based scene only when one scene actually changed.
// The upload, download and URL keep the full routine in either case.
export function editedScene(old,next){
 if(old?.motion!=='routine'||next?.motion!=='routine'||old.plan!==next.plan||!old.plan.includes('-'))return
 const changed=new Set()
 for(const key of new Set([...Object.keys(old),...Object.keys(next)])){
  if(old[key]===next[key])continue
  const index=key.match(/([1-6])$/)
  if(!index)return
  changed.add(Number(index[1])-1)
 }
 if(changed.size===1)return [...changed][0]
}

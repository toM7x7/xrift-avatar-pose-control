import {validateMotion,parseMotion} from '../src/authoring/motion-intent.mjs'
import {socialNames,socialCues,socialFields} from '../src/authoring/social-intent.mjs'
import {dynamicNames,dynamicCues,dynamicFields} from '../src/authoring/dynamic-intent.mjs'
import {describeComposition,parseComposition} from '../src/authoring/composed-intent.mjs'
import {applyChanges} from './controls.mjs'

import {routineText} from '../src/authoring/routine.mjs'
import {readRoutine} from './routine-language.mjs'
export const names={routine:'組み合わせ',standing:'立ち待機',crouch:'しゃがみ待機',walk:'しゃがみ歩き',bounce:'屈伸',...socialNames,...dynamicNames,compose:'合成'}
export function describe(intent){
 validateMotion(intent)
 if(intent.motion==='routine')return routineText(intent)
 if(intent.motion==='compose')return describeComposition(intent)
 const {motion,count,pace,depth,arms,breath,lift,rhythm,side,height,width,intensity}=intent
 const hand=side==='left'?'左手':side==='right'?'右手':''
 const speed=pace==='fast'?'速く':pace==='slow'?'ゆっくり':''
 if(motion==='wave')return (hand||'手')+'を'+speed+'振る'
 if(motion==='present')return (hand||'片手')+'で'+(height==='low'?'低めに':height==='high'?'高めに':'')+'案内'
 if(motion==='welcome'&&width)return (width==='wide'?'大きく':'小さく')+'両腕を広げて迎える'
 return [
  intent.headroom==='extra'?'頭に余裕をもって':'',
  width==='narrow'?'狭めに':width==='wide'?'広めに':'',
  arms?'腕を広げて':'',
  intensity==='strong'?'激しく':intensity==='soft'?'小さく':'',
  breath==='subtle'?'呼吸を小さく':breath==='full'?'呼吸を大きく':'',
  lift==='low'?'足を低く':lift==='high'?'足を高く':'',
  rhythm==='even'?'均等に':rhythm==='accent'?'強弱をつけて':'',
  depth==='low'?'深く':depth==='high'?'浅く':'',
  speed,
  motion==='alternate'&&side?hand+'から':'',
  count?count+'回':'',names[motion]
 ].join('')
}

// Links carry only a verified motion recipe, never the user's original text.
export function encodeDraft(intent){
 describe(intent)
 return '#'+new URLSearchParams({v:'1',...intent})
}
export function decodeDraft(hash){
 if(hash.length>(hash.startsWith('#v=1&motion=routine&')?720:200))throw Error('設定リンクを確認してください')
 const params=new URLSearchParams(hash.slice(1))
 if(params.get('v')!=='1'||new Set(params.keys()).size!==params.size)throw Error('未対応の設定リンクです')
 params.delete('v')
 const intent=Object.fromEntries(params)
 if(intent.motion==='compose'){
  for(const key of ['sway','dip','bpm','turn']){
   if(!(key in intent))continue
   if(!/^(?:0|-?[1-9]\d*)$/.test(intent[key]))throw Error('設定リンクの数値を確認してください')
   intent[key]=Number(intent[key])
  }
 }
 if('count' in intent){
  if(!/^[1-8]$/.test(intent.count))throw Error('回数を確認してください')
  intent.count=Number(intent.count)
 }
 return describe(intent)
}
export function interpret(text,current){
 if(/[＋→]/.test(text)){
  const r=readRoutine(text)
  if(r?.intent)return r.intent
 }
 const value=text.normalize('NFKC').trim().replace(/[。！!]+$/,'')
  .replace(/(呼吸を(?:小さく|大きく)|足を[低高]く)して/g,'$1')
  .replace(/^(ちょっと|少し)(?=浅|深|ゆっくり|腕を|手を)/,'')
  .replace(/^(しゃがみ歩き|忍び足|立ち待機|しゃがみ待機|屈伸)[でを](?=呼吸|足を|腕を|強弱|均等|[1-8]回)/,'$1')
  .replace(/しゃがみたい$/,'しゃがむ').replace(/(?:両?手|両腕)を広げて/g,'腕を広げて')
 if(current){
  const change=value.replace(/^(もう少し|もうちょっと|もっと)/,'')
  if(current.motion==='compose'&&/^(?:動き方|(?:上下|左右|テンポ)\s*\d|[左右]腕\s*(?:連動|[上横前下])|顔\s*(?:[左右]|正面))/.test(value)){
   const {motion,...changes}=parseComposition('合成 '+value)
   return applyChanges(current,changes)
  }
  const dynamic=Object.hasOwn(dynamicFields,current.motion)
  if(dynamic||Object.hasOwn(socialFields,current.motion)){
   const fields=(dynamic?dynamicFields:socialFields)[current.motion]
   if(fields.includes('side')&&/^反対の手(?:で|にして)?$/.test(change)){
    const first=current.side??(current.motion==='alternate'?'left':'right')
    return applyChanges(current,{side:first==='left'?'right':'left'})
   }
   if(fields.includes('width')&&change==='腕を広げて')return applyChanges(current,{width:'wide'})
   const cue=change.replace(/^(?:手を)(?=[低高])/,'').replace(/に?して$/,'')
   for(const [key,re,setting] of dynamic?dynamicCues:socialCues){
    if(change.match(re)?.[0]!==change&&cue.match(re)?.[0]!==cue)continue
    if(key==='depth'&&['sidebend','fold'].includes(current.motion)){
     return applyChanges(current,{intensity:setting==='low'?'strong':'soft'})
    }
    if(fields.includes(key))return applyChanges(current,{[key]:setting})
   }
  }
  const adjustments=new Map([
   ['頭の余裕を戻して',{headroom:null}],['頭の余裕を多めに',{headroom:'extra'}],
   ['振り幅を戻して',{intensity:null}],['強さを戻して',{intensity:null}],
   ['腕の幅を戻して',{width:null}],['手の高さを戻して',{height:null}],
   ['浅く',{depth:'high'}],['深く',{depth:'low'}],['ゆっくり',{pace:'slow'}],
   ['速く',{pace:'fast'}],['腕を広げて',{arms:'open'}],['手を広げて',{arms:'open'}],
   ['呼吸を小さく',{breath:'subtle'}],['呼吸を大きく',{breath:'full'}],
   ['足を低く',{lift:'low'}],['足を高く',{lift:'high'}],
   ['均等に',{rhythm:'even'}],['強弱をつけて',{rhythm:'accent'}],
   ['腕を戻して',{arms:null}],['速さを戻して',{pace:null}],['深さを戻して',{depth:null}]
  ])
  if(adjustments.has(change))return applyChanges(current,adjustments.get(change))
  const count=/^([0-9]+)回(?:にして)?$/.exec(value)
  if(count)return applyChanges(current,{count:Number(count[1])})
 }
 const aliases=new Map([
  ['しゃがんだままで話を聞く','しゃがみ待機'],['中腰で動かずにいる','しゃがみ待機'],
  ['しゃがんだまま会話したい','しゃがみ待機'],['低いままこっそり前へ','しゃがみ歩き'],
  ['ちょっと腰を落として','浅くしゃがむ'],['しゃがんで戻る','1回屈伸']
 ])
 return parseMotion(aliases.get(value)??value)
}

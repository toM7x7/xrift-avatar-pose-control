import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {socialFields} from '../src/authoring/social-intent.mjs'

const field=(key,label,items,defaultValue=null)=>({
 key,label,defaultValue,options:items.map(([value,label])=>({value,label}))
})
const scale=(key,label,a,b)=>field(key,label,[a,[null,'標準'],b])
const fields={
 side:field('side','手',[['right','右手'],['left','左手']],'right'),
 height:scale('height','手の高さ',['low','低く'],['high','高く']),
 width:scale('width','腕の幅',['narrow','狭く'],['wide','広く']),
 count:field('count','回数',Array.from({length:8},(_,i)=>[i+1,String(i+1)]),2),
 pace:scale('pace','速さ',['slow','ゆっくり'],['fast','速く']),
 depth:scale('depth','深さ',['high','浅く'],['low','深く']),
 arms:field('arms','腕',[[null,'自然に'],['open','広げる']]),
 breath:scale('breath','呼吸',['subtle','小さく'],['full','大きく']),
 lift:scale('lift','足上げ',['low','低く'],['high','高く']),
 rhythm:scale('rhythm','強弱',['even','均等に'],['accent','強めに'])
}
const order={
 ...socialFields,
 standing:['breath','arms'],crouch:['depth','breath','arms'],
 walk:['lift','arms'],bounce:['count','pace','depth','rhythm','arms']
}

// Shared capability list for the editor and MCP. Null means use the preset.
export function adjustmentFields(intent){
 if(!Object.hasOwn(order,intent.motion))throw Error('未対応の動作です')
 return order[intent.motion].filter(key=>key!=='rhythm'||intent.count!==1).map(key=>fields[key])
}

export function applyChanges(intent,changes){
 makeMotion(intent)
 const next={...intent}
 if(changes.count===1)delete next.rhythm
 const available=adjustmentFields({...intent,count:changes.count===undefined?intent.count:changes.count})
 for(const [key,value] of Object.entries(changes)){
  const control=available.find(f=>f.key===key)
  if(key==='rhythm'&&changes.count===1&&value===null&&intent.motion==='bounce')continue
  if(!control||!(value===null||control.options.some(o=>o.value===value))){
   throw Error('未対応の調整です　'+key)
  }
  if(value===null)delete next[key]
  else next[key]=value
 }
 makeMotion(next)
 return next
}

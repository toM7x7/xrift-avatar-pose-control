import {adjustmentFields} from './controls.mjs'
import {describe,interpret} from './draft.mjs'
import {normalizeExample} from './learner.mjs'

// A classifier only names the family. Recover explicit settings from the source
// text, never infer a count from a label, and reject conflicting instructions.
const modifiers=[
 ['breath',/呼吸を?小さく/g,'subtle'],['breath',/呼吸を?大きく/g,'full'],
 ['lift',/足を?低く/g,'low'],['lift',/足を?高く/g,'high'],
 ['rhythm',/均等に/g,'even'],['rhythm',/強弱を?つけて/g,'accent'],
 ['depth',/深めに?|深く/g,'low'],['depth',/浅めに?|浅く/g,'high'],
 ['pace',/ゆっくりと?|遅く/g,'slow'],['pace',/素早く|速く|早く/g,'fast'],
 ['arms',/(?:両?腕|両手|手)を?(?:少し)?(?:横に)?(?:広げて|広げる|開いて|開く)/g,'open'],
 ['count',/([0-9]+|[一二三四五六七八])(?:回|度)/g,null]
]

function extract(value){
 const changes={}
 for(const [key,re,setting] of modifiers){
  value=value.replace(re,(_,number)=>{
   if(key in changes)throw Error('同じ条件を複数指定しています')
   changes[key]=setting??(Number(number)||'一二三四五六七八'.indexOf(number)+1)
   return ''
  })
 }
 return {changes,rest:value.replace(/^[、, ]+|[、, ]+$/g,'')}
}

export function prioritize(intent,text){
 const keys=[]
 for(const [key,re] of modifiers){
  const at=text.search(re)
  if(at>=0)keys.push({key,at})
 }
 const priority=[...new Set(keys.sort((a,b)=>a.at-b.at).map(f=>f.key))]
 const rows=adjustmentFields(intent)
 return [...rows.filter(f=>priority.includes(f.key)).sort((a,b)=>priority.indexOf(a.key)-priority.indexOf(b.key)),
  ...rows.filter(f=>!priority.includes(f.key))].map(f=>({...f,mentioned:priority.includes(f.key)}))
}

export function readRequest(text,current,learner){
 const value=text.normalize('NFKC').trim()
 if(!value)return {error:'作りたい動きを入力してください。'}
 try{
  const intent=interpret(value,current)
  describe(intent)
  return {intent,source:'direct'}
 }catch(e){
  // Never reinterpret an explicit, invalid setting as a successful prediction.
  if(!e.message.startsWith('未対応の表現'))return {error:e.message}
 }
 const unknown={error:'どの動きか判断できません。短く言い換えるか、動きの種類を教えてください。'}
 if(!normalizeExample(value))return {error:'否定や複数の動作、未対応の内容が含まれています。動きを1つずつ指定してください。'}
 try{
  const {changes,rest}=extract(value)
  if(!rest||/[0-9]|[〇零一二三四五六七八九十百千万](回|度)|(?:遅|速|早)め/.test(rest))return unknown
  const motion=learner.lookup(value)??learner.predict(rest).motion
  if(motion==='reject')return unknown
  const intent={motion,...changes}
  describe(intent)
  return {intent,source:'suggestion'}
 }catch(e){return {error:e.message}}
}

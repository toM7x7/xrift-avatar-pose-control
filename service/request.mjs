import {adjustmentFields} from './controls.mjs'
import {describe,interpret} from './draft.mjs'
import model from './motion-note-ja-v1.json' with {type:'json'}
import {modifiers} from './modifiers.mjs'
import {suggestParameters} from './parameter-model.mjs'
import {socialNames,socialCues} from '../src/authoring/social-intent.mjs'

export function prioritize(intent,text,suggested=false){
 const keys=[]
 const cues=Object.hasOwn(socialNames,intent.motion)?socialCues:modifiers
 if(intent.motion==='bow'&&/会釈|ぺこり/.test(text))keys.push({key:'depth',at:text.search(/会釈|ぺこり/)})
 for(const [key,re] of cues){
  const at=text.search(re)
  if(at>=0)keys.push({key,at})
 }
 const priority=[...new Set(keys.sort((a,b)=>a.at-b.at).map(f=>f.key))]
 // Highlight settings that the model picked up from paraphrases, too.
 const rows=adjustmentFields(intent)
 if(suggested)for(const {key} of rows)if(key in intent&&!priority.includes(key))priority.push(key)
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
 const intent=suggestParameters(model,value,learner)
 if(!intent)return {error:'動きを1つに絞って条件を確認するか、別の言い方を教えてください。'}
 return {intent,source:'suggestion'}
}

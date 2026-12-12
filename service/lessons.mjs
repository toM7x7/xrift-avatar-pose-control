import {createLearner,normalizeExample} from './learner.mjs'
import {names} from './draft.mjs'
import {hasSocialCue} from '../src/authoring/social-intent.mjs'

const storageKey='motion-note.examples.v1'
const max=200
const {standing,crouch,walk,bounce}=names
export const labels={standing,crouch,walk,bounce,reject:'提案しない',request:'未対応のリクエスト'}
const valid=item=>typeof item?.text==='string'&&item.text.trim()&&item.text.length<=80&&
 typeof item.motion==='string'&&Object.hasOwn(labels,item.motion)
export function createLessons(storage){
 let entries=[]
 try{
  const saved=JSON.parse(storage.getItem(storageKey))
  if(Array.isArray(saved))entries=saved.filter(valid).slice(0,max).map(({text,motion})=>({text,motion}))
 }catch{/* Local persistence may be blocked. The bundled model still works. */}
 const train=()=>createLearner(entries.filter(item=>item.motion!=='request'))
 let model=train()
 function commit(next){
  if(next.length>max)throw Error('保存は200件までです。不要な例を削除してください。')
  try{storage.setItem(storageKey,JSON.stringify(next))}
  catch{throw Error('このブラウザには保存できません。ストレージの設定を確認してください。')}
  entries=next;model=train()
 }
 return {
  predict:text=>model.predict(text),
  lookup:text=>model.lookup(text),
  list:()=>entries.slice(),
  add(text,motion){
   text=text.trim()
   if(!valid({text,motion}))throw Error('80文字以内の例文と動作の種類を指定してください。')
   const key=normalizeExample(text)
   if((!key||hasSocialCue(text))&&motion!=='request')throw Error('この指示は学習対象外です。未対応のリクエストとして保存できます。')
   const keep=entries.filter(item=>motion==='request'
    ?item.motion!=='request'||item.text!==text
    :item.motion==='request'||normalizeExample(item.text)!==key)
   commit([...keep,{text,motion}])
  },
  remove(item){commit(entries.filter(entry=>entry!==item))}
 }
}

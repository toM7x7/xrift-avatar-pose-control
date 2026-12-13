import {readings,proposeReading,sceneChoices} from './reaction-plan.mjs'

// The model is optional. Only a click after the size notice loads the worker.
// A fresh result is always a proposal, and never silently changes a draft.
export function localInterpreter({prompt,lessons,offer,current}){
 const button=document.getElementById('interpret')
 const label=document.getElementById('interpret-state')
 let worker,pending,timer,ready=false
 const set=text=>{label.textContent=text}
 function stop(message){
  clearTimeout(timer)
  worker?.terminate()
  worker=pending=null
  ready=false
  button.textContent='端末AIを使う'
  set(message)
 }
 const fail=()=>stop('読み込みか推論に失敗しました。空きメモリと通信を確認してください。通常の生成は引き続き使えます。')
 function start(){
  worker=new Worker(new URL('./scene-worker.mjs',import.meta.url),{type:'module'})
  worker.onerror=fail
  worker.onmessage=({data})=>{
   if(data.error){fail();return}
   if(data.percent!=null){set('モデルを準備中　'+data.percent+'%');return}
   if(data.ready){
    ready=true
    set('端末内で場面を解釈中…')
    return
   }
   clearTimeout(timer)
   const query=pending
   pending=null
   button.textContent='端末AIに聞く'
   if(!query||query!==prompt.value||lessons.lookup(query)==='reject'){
    set('入力が変わりました。新しい文でお試しください。')
    return
   }
   const choices=sceneChoices(query,data.indices,current())
   if(!choices.length){set('候補を作れませんでした。');return}
   set('端末AIを使用中。通常の生成で解釈できない場面も補います。')
   offer({message:'場面に合う反応を選んでください。',choices})
  }
 }
 button.onclick=()=>{
  if(pending){stop('端末AIを停止しました。');return}
  const text=prompt.value
  if(!text.trim()||text.length>80){set('気持ちや場面を80文字以内で書いてください。');return}
  if(lessons.lookup(text)==='reject'||!proposeReading(text,readings[0])){
   set('否定や具体的な動作指定がある場合は通常の生成を使ってください。')
   return
  }
  pending=text
  button.textContent='中止'
  set(ready?'端末内で場面を解釈中…':'端末AIを準備中…')
  try{
   if(!worker)start()
   worker.postMessage({text,roles:readings})
   timer=setTimeout(fail,ready?90000:600000)
  }catch{fail()}
 }
 document.getElementById('release-ai').onclick=()=>stop('端末AIを停止しました。')
 return {tryScene(){
  if(!ready||pending||lessons.lookup(prompt.value)==='reject'||!proposeReading(prompt.value,readings[0]))return false
  document.getElementById('local-ai').open=true
  button.click()
  return true
 }}
}

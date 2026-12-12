import {labels} from './lessons.mjs'
import {normalizeExample} from './learner.mjs'
import {interpret} from './draft.mjs'

export function notebook($,lessons,onChange,download){
 const dialog=$('notebook'),phrase=$('phrase'),label=$('label'),notice=$('lesson-notice')
 const selected=new Set()
 for(const [motion,name] of Object.entries(labels))label.add(new Option(name,motion))
 function inform(message,error=false){
  notice.textContent=message;notice.classList.toggle('error',error)
 }
 function count(){
  $('export').disabled=!selected.size
  $('export').textContent=selected.size?'選択した'+selected.size+'件を出力':'選択して出力'
 }
 function refresh(){
  selected.clear();count()
  const items=lessons.list()
  $('amount').textContent='保存した例文（'+items.length+'）'
  $('lessons').replaceChildren()
  for(const item of items.reverse()){
   const row=document.createElement('div'),check=document.createElement('input')
   const name=document.createElement('label'),title=document.createElement('span')
   const remove=document.createElement('button')
   check.type='checkbox'
   check.onchange=()=>{if(check.checked)selected.add(item);else selected.delete(item);count()}
   title.textContent=item.text
   name.append(check,title)
   const tag=document.createElement('small')
   tag.textContent=labels[item.motion]
   remove.textContent='削除'
   remove.setAttribute('aria-label',item.text+'を削除')
   remove.onclick=()=>{
    try{
     lessons.remove(item);refresh();onChange()
     inform('この端末から例文を削除しました。')
    }catch(e){inform(e.message,true)}
   }
   row.append(name,tag,remove)
   $('lessons').append(row)
  }
 }
 $('export').onclick=()=>{
  if(!selected.size)return
  const json=JSON.stringify({version:1,examples:[...selected]},null,2)
  download(new Blob([json],{type:'application/json'}),'motion-note-examples.json')
 }
 $('close-lessons').onclick=()=>dialog.close()
 function open(text){
  phrase.value=text
  label.value=text&&!normalizeExample(text)?'request':''
  inform('外部送信なし ・ 個人情報を含めないでください。')
  refresh();dialog.showModal();phrase.focus()
 }
 $('teach').onclick=()=>open('')
 $('correct').onclick=()=>open($('prompt').value)
 $('lesson-form').onsubmit=e=>{
  e.preventDefault()
  const text=phrase.value.trim(),motion=label.value
  try{
   if(motion!=='request'){
    let fixed
    try{fixed=interpret(text)}catch(e){
     if(!e.message.startsWith('未対応の表現'))throw Error('定型文の条件を確認してください。調整だけの指定は学習できません。')
    }
    if(fixed)throw Error('定型文の動作は固定です。別の言い方を教えてください。')
   }
   lessons.add(text,motion)
   refresh();onChange()
   inform(motion==='request'?'未対応の希望を記録しました。学習には使いません。'
    :'「'+text+'」を学習しました。閉じて動きの指示をお試しください。')
   phrase.value='';label.value=''
  }catch(err){inform(err.message,true)}
 }
}

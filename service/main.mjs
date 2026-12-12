import {preview} from './preview.mjs'
import {names,describe,decodeDraft,encodeDraft} from './draft.mjs'
import {applyChanges} from './controls.mjs'
import {readRequest,prioritize} from './request.mjs'
import {createLessons} from './lessons.mjs'
import {notebook} from './notebook.mjs'

const $=id=>document.getElementById(id)
const prompt=$('prompt')
$('help').onclick=()=>$('guide').showModal()
const worker=new Worker(new URL('../demo/ttm-worker.mjs',import.meta.url),{type:'module'})
let storage
try{storage=window.localStorage}catch{/* Private browsing may disable storage. */}
const lessons=createLessons(storage)
const previous=[]
let generated=null,draft=null,busy=false,show,dirty=true

function status(text,error=false){
 $('status').classList.toggle('error',error)
 $('status').textContent=text
}
function compile(text){
 return new Promise((resolve,reject)=>{
  worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data)
  worker.onerror=()=>reject(Error('生成に失敗しました。ページを再読み込みしてください。'))
  worker.postMessage(text)
 })
}
function controls(){
 $('generate').disabled=busy||!draft?.intent
 $('create-label').textContent=draft?.source==='suggestion'?'この候補で作る':'モーションを作る'
 prompt.disabled=$('teach').disabled=busy
 $('undo').disabled=busy||!(dirty?generated:previous.length)
 $('undo').textContent=dirty&&generated?'入力を戻す':'元に戻す'
 $('save').disabled=busy||dirty||!generated
 for(const b of document.querySelectorAll('#options button,#samples button'))b.disabled=busy
}
function adjust(){
 const {intent,source,error}=draft
 const suggested=source==='suggestion'
 $('name').textContent=intent?names[intent.motion]+'の調整':'動きの調整'
 $('source').hidden=!intent||!dirty
 $('source').textContent=suggested?'AIの候補':'入力中'
 $('correct').hidden=!(error||suggested)||!prompt.value.trim()
 $('hint').textContent=error||(suggested?'動きと調整値を推定しました。設定を確認して作成してください。':'')
 $('options').replaceChildren()
 if(!intent)return
 for(const {label,key,options,defaultValue,mentioned} of prioritize(intent,draft.text,suggested)){
  const line=document.createElement('div'),group=document.createElement('div')
  line.className='setting'+(mentioned?' mentioned':'')
  line.textContent=label
  group.className='group';group.role='group';group.setAttribute('aria-label',label)
  for(const {value,label:title} of options){
   const button=document.createElement('button')
   button.textContent=title
   button.setAttribute('aria-pressed',(intent[key]??defaultValue)===value)
   button.onclick=()=>{
    const next=applyChanges(intent,{[key]:value})
    // Suggestions remain editable until explicitly confirmed. Never bake a
    // classifier guess just because the user adjusted a setting.
    if(suggested&&dirty){
     draft={...draft,intent:next};adjust();controls()
    }else{
     draft={intent:next,text:draft.text,source:'direct'}
     generate()
    }
   }
   group.append(button)
  }
  line.append(group);$('options').append(line)
 }
}
function edit(){
 if(busy)return
 dirty=true
 const text=prompt.value
 draft={...readRequest(text,generated?.intent,lessons),text}
 adjust();controls()
 status(generated?'プレビュー中　'+describe(generated.intent)+'（変更前）':'希望の動きを選んでください。')
}
function ready(){
 const warning=generated.intent.motion==='walk'?'　移動用の試作です。2 m/s固定では体格により足が滑ります。':''
 status('3体格で検査済み ・ '+generated.seconds+'秒 / 1周期'+(generated.issues.length?'　注意 '+generated.issues.join('、'):'')+warning)
}
function showResult(){
 dirty=false
 draft={intent:generated.intent,text:generated.text,source:'direct'}
 prompt.value=describe(generated.intent)
 adjust();ready();controls()
}
async function generate(undo=false){
 if(busy||!draft?.intent)return
 busy=dirty=true;controls()
 status('動きを作り、3体格で検査しています…')
 const last=generated?.intent
 try{
  const request=describe(draft.intent)
  const result=await compile(request)
  await show(result.bytes)
  if(undo)previous.pop()
  else if(last&&describe(last)!==request){
   previous.push(last)
   if(previous.length>20)previous.shift()
  }
  generated={...result,text:draft.text}
  showResult()
  history.replaceState(null,'',encodeDraft(result.intent))
 }catch(e){
  adjust()
  status(e.message+'。設定を変えてください。'+(last?' 表示中の動きは変更されていません。':''),true)
 }finally{busy=false;controls()}
}
function loadText(text){
 prompt.value=text
 edit()
 return generate()
}
for(const [name,text] of Object.entries({立ち待機:'立ち待機',しゃがみ:'しゃがみ待機',忍び足:'しゃがみ歩き',屈伸:'ゆっくり2回屈伸'})){
 const b=document.createElement('button')
 b.type='button';b.textContent=name;b.onclick=()=>loadText(text)
 $('samples').append(b)
}
$('undo').onclick=()=>{
 if(dirty&&generated){showResult();return}
 const intent=previous.at(-1)
 if(!intent)return
 draft={intent,text:describe(intent),source:'direct'}
 generate(true)
}
$('form').onsubmit=e=>{e.preventDefault();generate()}
prompt.oninput=e=>{
 if(!e.isComposing)edit()
 else{
  dirty=true;draft=null;controls()
  for(const button of document.querySelectorAll('#options button'))button.disabled=true
 }
}
prompt.oncompositionend=edit
function download(blob,filename){
 const url=URL.createObjectURL(blob),link=document.createElement('a')
 link.download=filename;link.href=url;link.click()
 setTimeout(()=>URL.revokeObjectURL(url),15000)
}
$('save').onclick=()=>{
 if(!generated||busy||dirty)return
 download(new Blob([generated.bytes],{type:'model/gltf-binary'}),'motion-'+generated.id+'.vrma')
}
notebook($,lessons,()=>{if(dirty)edit()},download)
function loadLink(){
 if(busy)return
 try{return loadText(location.hash?decodeDraft(location.hash):'ゆっくり2回屈伸')}
 catch(e){
  prompt.value='';edit()
  status(e.message+'。例から作り直せます。',true)
 }
}
try{
 show=preview($)
 window.addEventListener('hashchange',loadLink)
 await loadLink()
}catch{
 busy=true;controls()
 status('3D表示を開始できません。WebGL 2対応ブラウザでお試しください。',true)
}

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
 $('photo').disabled=$('peak').disabled=$('save').disabled
 for(const b of $('samples').children)b.setAttribute('aria-pressed',b.dataset.motion===draft?.intent?.motion)
 for(const b of document.querySelectorAll('#options button,#samples button'))b.disabled=busy
}
const tips={
 bow:'横から見ると、背中の傾きと手の位置を比べられます。',
 welcome:'斜めから見ると、手が胴体に重なる位置が分かります。',
 cheer:'頭の大きなアバターは腕の幅を広くすると手が見えやすくなります。',
 crouch:'横から見ると、手と膝の重なりや裾の沈みを確認できます。',
 walk:'横から足の上がり方を確認できます。移動速度は2 m/sを想定しています。',
 bounce:'見せ場は最初のしゃがみです。2回以上で強弱を選べます。',
 standing:'正面で腕と服の間隔を、横から呼吸の大きさを確認できます。'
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
 $('review-tip').textContent=intent?tips[intent.motion]:''
 if(!intent)return
 if(intent.motion==='wave'||intent.motion==='present'){
  const side=intent.side==='left'?'左':'右'
  $('review-tip').textContent=side+'手を使います。「'+side+'前」と「'+side+'横」で'+
   (intent.motion==='wave'?'顔や髪との重なりを確認できます。':'手のひらの高さと向きを確認できます。')
 }
 for(const {label,key,options,defaultValue,mentioned} of prioritize(intent,draft.text,suggested)){
  const line=document.createElement('div'),group=document.createElement('div')
  line.className='setting'+(mentioned?' mentioned':'')
  line.dataset.key=key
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
  await show.load(result)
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
for(const [motion,name] of Object.entries({wave:'手を振る',bow:'お辞儀',present:'案内',welcome:'迎える',cheer:'バンザイ',standing:'立ち待機',crouch:'しゃがみ',walk:'忍び足',bounce:'屈伸'})){
 const text=motion==='bounce'?'ゆっくり2回屈伸':names[motion]
 const b=document.createElement('button')
 b.dataset.motion=motion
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
$('peak').onclick=()=>show.peak()
$('photo').onclick=async()=>{
 if(!generated||busy||dirty)return
 const id=generated.id
 try{
  const blob=await show.photo()
  download(blob,'photo-'+id+'.png')
  $('local').textContent='写真をPNGで書き出しました。'
 }catch{$('local').textContent='写真の書き出しに失敗しました。'}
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

import {preview} from './preview.mjs'
import {names,describe,decodeDraft,encodeDraft,interpret} from './draft.mjs'

const $=id=>document.getElementById(id)
$('help').onclick=()=>$('guide').showModal()
const worker=new Worker(new URL('../demo/ttm-worker.mjs',import.meta.url),{type:'module'})
const previous=[]
let generated=null,busy=false,show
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
 $('generate').disabled=$('prompt').disabled=busy
 $('undo').disabled=busy||!previous.length
 $('save').disabled=busy||!generated
 for(const b of document.querySelectorAll('#options button,#samples button'))b.disabled=busy
}
function adjust(intent){
 const {motion}=intent
 $('name').textContent=names[motion]+'の調整'
 $('options').replaceChildren()
 function row(label,key,values,defaultValue){
  const line=document.createElement('div'),group=document.createElement('div')
  line.className='setting';line.textContent=label;group.className='group'
  group.role='group';group.setAttribute('aria-label',label)
  for(const [value,title] of values){
   const button=document.createElement('button')
   button.textContent=title
   button.setAttribute('aria-pressed',(intent[key]??defaultValue)===value)
   button.onclick=()=>{
    const next={...intent}
    if(value===undefined)delete next[key]
    else next[key]=value
    generate(describe(next))
   }
   group.append(button)
  }
  line.append(group);$('options').append(line)
 }
 if(motion==='bounce'){
  row('回数','count',Array.from({length:8},(_,i)=>[i+1,i+1]),2)
  row('速さ','pace',[['slow','ゆっくり'],[undefined,'標準'],['fast','速く']])
 }
 if(['bounce','crouch'].includes(motion))row('深さ','depth',[['high','浅く'],[undefined,'標準'],['low','深く']])
 row('腕','arms',[[undefined,'自然に'],['open','広げる']])
}
async function generate(text,undo=false){
 if(busy)return
 busy=true
 const last=generated?.intent
 $('prompt').value=text;controls()
 status('動きを作り、3体格で検査しています…')
 try{
  const request=describe(interpret(text,last))
  const result=await compile(request)
  await show(result.bytes)
  if(undo)previous.pop()
  else if(last&&describe(last)!==request){
   previous.push(last)
   if(previous.length>20)previous.shift()
  }
  generated=result;adjust(result.intent);$('prompt').value=request
  const warning=result.intent.motion==='walk'?'　移動用の試作です。2 m/s固定では体格により足が滑ります。':''
  status('3体格で検査済み ・ '+result.seconds+'秒 / 1周期'+(result.issues.length?'　注意 '+result.issues.join('、'):'')+warning)
  history.replaceState(null,'',encodeDraft(result.intent))
 }catch(e){
  status(e.message+'。例を選ぶか、短い表現に変えてください。'+(last?' 表示中の動きは変更されていません。':''),true)
  if(last&&(!previous.length||describe(previous.at(-1))!==describe(last)))previous.push(last)
 }finally{
  busy=false;controls()
  if($('status').classList.contains('error'))$('save').disabled=true
 }
}
for(const [name,text] of Object.entries({立ち待機:'立ち待機',しゃがみ:'しゃがみ待機',忍び足:'しゃがみ歩き',屈伸:'ゆっくり2回屈伸'})){
 const b=document.createElement('button')
 b.type='button';b.textContent=name;b.onclick=()=>generate(text)
 $('samples').append(b)
}
$('undo').onclick=()=>generate(describe(previous.at(-1)),true)
$('form').onsubmit=e=>{e.preventDefault();generate($('prompt').value)}
$('prompt').oninput=()=>{
 $('save').disabled=true
 status('入力を変えました。「モーションを作る」で反映してください。')
}
$('save').onclick=()=>{
 if(!generated||busy)return
 const url=URL.createObjectURL(new Blob([generated.bytes],{type:'model/gltf-binary'}))
 const link=document.createElement('a')
 link.download='motion-'+generated.id+'.vrma';link.href=url;link.click()
 setTimeout(()=>URL.revokeObjectURL(url),15000)
}
try{
 show=preview($)
 window.addEventListener('hashchange',()=>{
  if(busy||!location.hash)return
  try{generate(decodeDraft(location.hash))}
  catch(e){status(e.message,true);$('save').disabled=true}
 })
 await generate(location.hash?decodeDraft(location.hash):$('prompt').value)
}catch(e){
 status(show?e.message+'。例から作り直せます。':'3D表示を開始できません。WebGL 2対応ブラウザでお試しください。',true)
 if(!show){busy=true;controls()}
}

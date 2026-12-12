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
 $('create-label').textContent=busy?'生成中…':'モーションを生成'
 prompt.disabled=$('teach').disabled=busy
 $('undo').disabled=busy||!(dirty?generated:previous.length)
 $('undo').textContent=dirty&&generated?'入力を戻す':'元に戻す'
 $('save').disabled=busy||dirty||!generated
 $('photo').disabled=$('peak').disabled=$('save').disabled
 for(const b of $('samples').children)b.setAttribute('aria-pressed',b.dataset.motion===draft?.intent?.motion)
 for(const b of document.querySelectorAll('#options button,#options input,#samples button'))b.disabled=busy
}
const tips={
 compose:'左右と上下を別々に調整できます。腕の「連動」はリズムに合わせて動きます。',
 dance:'左右に重心を移しながら4拍で踊ります。振り幅と速さは別々に変えられます。',
 lateral:'正面で左右の振り幅を確認できます。足をつけたまま体重を移します。',
 vertical:'横から見ると腰の上下と膝の動きが分かります。',
 dogeza:'膝をついた姿勢から始まります。横から床との重なりを見て、頭が沈む場合は「頭の余裕」を多めにしてください。',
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
 $('name').textContent=intent?.motion==='compose'?'動きの組み合わせ':intent?names[intent.motion]+'の調整':'動きの調整'
 $('source').hidden=!intent||!dirty
 $('source').textContent=suggested?'AIの候補':'入力中'
 $('correct').hidden=!(error||suggested)||!prompt.value.trim()
 $('hint').textContent=error||(suggested?'入力から推定した設定です。生成前にも変更できます。':'')
 $('options').replaceChildren()
 $('review-tip').textContent=intent?tips[intent.motion]:''
 if(!intent)return
 if(intent.motion==='wave'||intent.motion==='present'){
  const side=intent.side==='left'?'左':'右'
  $('review-tip').textContent=side+'手を使います。「'+side+'前」と「'+side+'横」で'+
   (intent.motion==='wave'?'顔や髪との重なりを確認できます。':'手のひらの高さと向きを確認できます。')
 }
 for(const {label,key,options,defaultValue,mentioned,min,max,step} of prioritize(intent,draft.text,suggested)){
  const line=document.createElement('div'),group=document.createElement('div')
  line.className='setting'+(mentioned?' mentioned':'')
  line.dataset.key=key
  line.textContent=label
  group.className='group';group.role='group';group.setAttribute('aria-label',label)
  const change=value=>{
   const next=applyChanges(intent,{[key]:value})
   if(suggested&&dirty){
    draft={...draft,intent:next};adjust();controls()
   }else{
    draft={intent:next,text:draft.text,source:'direct'}
    generate()
   }
  }
  if(!options){
   const slider=document.createElement('input'),output=document.createElement('output')
   Object.assign(slider,{type:'range',min,max,step,value:intent[key]??defaultValue})
   slider.setAttribute('aria-label',label)
   slider.oninput=()=>{
    output.textContent=slider.value+(key==='bpm'?' BPM':'%')
    slider.setAttribute('aria-valuetext',output.textContent)
   }
   slider.oninput()
   slider.onchange=()=>change(Number(slider.value))
   group.classList.add('slider')
   group.append(slider,output)
  }
  for(const {value,label:title} of options??[]){
   const button=document.createElement('button')
   button.textContent=title
   button.setAttribute('aria-pressed',(intent[key]??defaultValue)===value)
   button.onclick=()=>change(value)
   group.append(button)
  }
  line.append(group);$('options').append(line)
 }
}
function edit(fromLink=false){
 if(busy)return
 dirty=true
 const text=prompt.value
 draft={...readRequest(text,generated?.intent,lessons),text}
 if(!fromLink&&draft.intent?.motion==='dogeza'&&show.largeHead&&draft.intent.headroom==null&&
    !/余裕を戻|標準/.test(text)){
  draft.intent={...draft.intent,headroom:'extra'}
 }
 adjust();controls()
 status(generated?'プレビュー中　'+describe(generated.intent)+'（変更前）':'希望の動きを選んでください。')
}
function ready(){
 const warning=generated.intent.motion==='walk'?'　移動用の試作です。2 m/s固定では体格により足が滑ります。':''
 const issues=generated.intent.motion==='dogeza'?'　膝の深い曲げに注意。体型によって手や腹が床に沈みます。':
  generated.issues.length?'　注意 '+generated.issues.join('、'):''
 status('自作骨格3サイズで検査 ・ '+Number(generated.seconds.toFixed(2))+'秒 / 1周期'+issues+warning)
}
function showResult(){
 dirty=false
 draft={intent:generated.intent,text:generated.text,source:'direct'}
 prompt.value=generated.text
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
   previous.push({intent:last,text:generated.text})
   if(previous.length>20)previous.shift()
  }
  generated={...result,text:draft.text}
  $('more-samples').open=false
  showResult()
  history.replaceState(null,'',encodeDraft(result.intent))
 }catch(e){
  adjust()
  status(e.message+'。設定を変えてください。'+(last?' 表示中の動きは変更されていません。':''),true)
 }finally{busy=false;controls()}
}
function loadText(text,fromLink=false){
 prompt.value=text
 edit(fromLink)
 return generate()
}
const example='左腕を前に、右手を上げて、音楽に合わせて激しく踊る'
for(const [motion,name] of Object.entries({compose:'自由合成',dance:'ダンス',vertical:'上下',lateral:'左右',dogeza:'土下座',wave:'手を振る',bow:'お辞儀',present:'案内',welcome:'迎える',cheer:'バンザイ',standing:'立ち待機',crouch:'しゃがみ',walk:'忍び足',bounce:'屈伸'})){
 const text=motion==='compose'?example:motion==='bounce'?'ゆっくり2回屈伸':names[motion]
 const b=document.createElement('button')
 b.dataset.motion=motion
 b.type='button';b.textContent=name;b.onclick=()=>loadText(text)
 $('samples').append(b)
}
$('undo').onclick=()=>{
 if(dirty&&generated){showResult();return}
 const prior=previous.at(-1)
 if(!prior)return
 draft={...prior,source:'direct'}
 generate(true)
}
$('form').onsubmit=e=>{e.preventDefault();generate()}
prompt.oninput=e=>{
 if(!e.isComposing)edit()
 else{
  dirty=true;draft=null;controls()
  for(const button of document.querySelectorAll('#options button,#options input'))button.disabled=true
 }
}
prompt.oncompositionend=()=>edit()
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
 try{return loadText(location.hash?decodeDraft(location.hash):example,!!location.hash)}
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

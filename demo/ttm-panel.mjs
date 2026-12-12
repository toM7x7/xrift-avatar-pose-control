import {createBurst} from './burst.mjs'

const $=id=>document.getElementById(id)
const names={standing:'立ち待機',crouch:'しゃがみ待機',walk:'しゃがみ歩き',bounce:'屈伸'}
export async function setupMotionPanel({load,play,ready}){
 $('out').innerHTML=`
  <div class="ttm">
   <h2>しゃがみ連打</h2>
   <button id="tap" type="button" disabled>しゃがむ</button>
   <p>2回続けて押すと右のアバターが二連屈伸。止めると会話中の姿勢に戻ります。</p>
   <form id="motion-form">
    <h2>日本語でモーションを作る</h2>
    <input id="prompt" aria-label="動きの指示" maxlength="80" value="ゆっくり3回屈伸">
    <div class="row" id="examples"></div>
    <button id="generate" disabled>作って再生</button>
    <button type="button" id="save" disabled>VRMA保存</button>
   </form>
   <p role="status" id="feedback">端末内で動作を準備しています…</p>
  </div>`
 for(const text of ['速く2回屈伸','腕を広げてしゃがむ','しゃがみ歩き','立ち待機']){
  const b=document.createElement('button')
  b.type='button';b.textContent=text
  b.onclick=()=>{$('prompt').value=text}
  $('examples').append(b)
 }
 const worker=new Worker(new URL('./ttm-worker.mjs',import.meta.url),{type:'module'})
 const compile=text=>new Promise((resolve,reject)=>{
  worker.onmessage=({data})=>data.error?reject(new Error(data.error)):resolve(data)
  worker.onerror=()=>reject(new Error('動作を生成できませんでした。ページを再読み込みしてください。'))
  worker.postMessage(text)
 })
 const burst=createBurst()
 let mode='rest',generated=null,elapsed=0
 const notice=text=>{$('feedback').textContent=text}
 const initial=await compile('しゃがみ待機')
 await load(initial.bytes.buffer,0,'会話')
 const quick=await compile('2回屈伸')
 await load(quick.bytes.buffer,1,'しゃがみ連打')
 $('tap').disabled=$('generate').disabled=false
 notice('端末内で生成します。回数は屈伸1〜8回に対応。')
 $('tap').onclick=()=>{
  if(!ready()){notice('先にVRMを選んでください。');return}
  const t=performance.now()/1000
  if(mode!=='tap')burst.reset()
  burst.tap(t);mode='tap'
  play()
  notice(burst.at(t).active?'二連屈伸。連打で続けます。':'もう一度押すと屈伸します。')
 }
 $('motion-form').onsubmit=async e=>{
  e.preventDefault()
  if($('generate').disabled)return
  $('generate').disabled=$('save').disabled=true
  generated=null;mode='rest';burst.reset()
  notice('動作を生成して、3体格で検査しています…')
  try{
   const result=await compile($('prompt').value)
   await load(result.bytes.buffer,2,names[result.intent.motion])
   generated=result
   $('save').disabled=false
   const warning=result.intent.motion==='walk'?' 固定速度では体格により足滑りがあります。':''
   notice(names[result.intent.motion]+' '+result.seconds+'秒 ｜ 自作骨格 '+result.scores.join('・')+' '+result.issues.join('、')+warning+(ready()?'':' VRMを選ぶと再生します。'))
   mode='text';elapsed=0;play()
  }catch(e){notice(e.message)}
  finally{$('generate').disabled=false}
 }
 $('save').onclick=()=>{
  if(!generated)return
  const url=URL.createObjectURL(new Blob([generated.bytes],{type:'model/gltf-binary'}))
  const link=document.createElement('a')
  link.download=generated.id+'.vrma';link.href=url;link.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 return {
  step(dt){if(mode==='text'&&ready())elapsed+=dt},
  seek(t){if(generated){mode='text';elapsed=t}},
  sample(){
   if(mode==='tap'){
    const b=burst.at(performance.now()/1000)
    if(!b.active&&$('feedback').textContent.startsWith('二連屈伸。')){
     notice('会話中の姿勢に戻りました。')
    }
    return {slot:1,...b,label:b.active?'二連屈伸':'会話'}
   }
   if(mode==='text'&&generated){
    const {seconds,intent}=generated
    const loop=intent.motion!=='bounce'
    if(loop||elapsed<seconds)return {slot:2,weight:1,time:elapsed%seconds,label:names[intent.motion]}
    const k=Math.max(0,1-(elapsed-seconds)/.18)
    return {slot:2,weight:k,time:0,label:k?'戻り':'会話'}
   }
   return {slot:1,time:0,weight:0,label:'会話'}
  }
 }
}

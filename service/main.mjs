import {beatStrip} from './beat-strip.mjs'
import {encounterGuide,encounterPlan,encounterReplies,reviseEncounter} from './encounter-language.mjs'
import {encounterMoves,encounterNames} from '../src/authoring/encounter.mjs'
import {nuanceGuide,nuanceReplies,reviseNuance} from './nuance-controls.mjs'
import {pulseGuide} from './pulse-controls.mjs'
import {pulseMoves} from '../src/authoring/pulse.mjs'
import {strideMoves} from '../src/authoring/stride.mjs'
import {strideGuide} from './stride-controls.mjs'
import {stringMoves} from '../src/authoring/strings.mjs'
import {stringGuide} from './strings-controls.mjs'
import {courtMoves} from '../src/authoring/court.mjs'
import {courtGuide} from './court-controls.mjs'
import {invertGuide} from './invert-controls.mjs'
import {balanceGuide} from './balance-controls.mjs'
import {musicGuide} from './music-controls.mjs'
import {eligible,localProvider,consultModels} from './local-votes.mjs'
import {progressPanel} from './progress-panel.mjs'
import {resolveBeat} from './imagination.mjs'
import {endingReply} from './air-story.mjs'
import {reactionNames} from '../src/authoring/reactions.mjs'
import {characterExamples} from './character-examples.mjs'
import {mimeExamples} from './mime-examples.mjs'
import {encounterExamples,nuanceExamples,stageExamples,musicExamples,balanceExamples,invertExamples,courtExamples,stringExamples,strideExamples,pulseExamples} from './stage-examples.mjs'
import {airExamples,endingExamples} from './air-examples.mjs'
import {aerialNames} from '../src/authoring/aerial.mjs'
import {hasAerial} from './air-directives.mjs'
import {explainTake,suggestions,revise} from './consultation.mjs'
import {criticBrief} from './critic-brief.mjs'
import labels from '../src/authoring/learned-labels.json' with {type:'json'}
import {learnedNames} from '../src/authoring/dynamic-intent.mjs'
import {preview} from './preview.mjs'
import {canAnimate,seeds} from '../src/authoring/sprong.mjs'
import {names,describe,decodeDraft,encodeDraft} from './draft.mjs'
import {applyChanges,editedScene} from './controls.mjs'
import {otherReadings} from './other-readings.mjs'
import {readRequest,prioritize} from './request.mjs'
import {sceneEditor} from './scene-editor.mjs'
import {requestOptions} from './request-options.mjs'
import {createLessons} from './lessons.mjs'
import {notebook} from './notebook.mjs'

const $=id=>document.getElementById(id)
const prompt=$('prompt')
const gauge=progressPanel($('generation'))
// An immediate pause, seek or scene inspection supersedes the "playing"
// message and should return the camera controls without a timer delay.
const dismissCompletion=()=>{
 if($('generation').classList.contains('finished'))gauge.hide()
}
document.querySelector('.left').addEventListener('click',dismissCompletion)
$('seek').addEventListener('input',dismissCompletion)
let provider
localProvider().then(model=>{
 if(!model)return
 provider=model
 $('provider-name').textContent=model.kind==='dual'?'3案あるときは、このPCのQwenとSmolLM2にも相談する':'3案あるときは、端末のブラウザAIにも相談する'
 $('local-choice').hidden=false
})
for(const b of document.querySelectorAll('#starter button'))b.onclick=()=>loadText(b.dataset.text)
$('help').onclick=()=>$('guide').showModal()
let worker,cancelCompile
let storage
try{storage=window.localStorage}catch{/* Private browsing may disable storage. */}
const lessons=createLessons(storage)
const previous=[]
let generated=null,draft=null,busy=false,show,dirty=true
let composing=false,submitted=null,queued=null

function firstView(title,detail='',waiting=false){
 const card=$('startup')
 if(!card)return
 card.classList.toggle('stopped',!waiting)
 card.classList.toggle('preparing',waiting)
 $('start-title').textContent=title
 $('start-info').textContent=detail
}
function status(text,error=false){
 $('status').classList.toggle('error',error)
 $('status').textContent=text
}
function compile(intent,brief,seed){
 return new Promise((resolve,reject)=>{
  const reset=message=>{
   clearTimeout(timer)
   cancelCompile=null
   worker?.terminate()
   worker=null
   reject(Error(message))
  }
  const timer=setTimeout(()=>reset('生成に時間がかかりすぎました。もう一度お試しください'),100000)
  cancelCompile=()=>reset('新しい入力に切り替えました')
  try{
   worker??=new Worker(new URL('../demo/ttm-worker.mjs',import.meta.url),{type:'module'})
   worker.onmessage=({data})=>{
    if(data?.type==='progress'){
     if(draft===submitted&&!draft?.example)gauge.update(data.value,data.label)
     return
    }
    clearTimeout(timer)
    cancelCompile=null
    if(data?.error)reject(Error(data.error))
    else if(data?.bytes&&data.intent)resolve(data)
    else reset('生成結果を受け取れませんでした。もう一度お試しください')
   }
   worker.onerror=worker.onmessageerror=()=>reset('生成に失敗しました。もう一度お試しください')
   worker.postMessage({type:'perform',intent,seed,brief})
  }catch{reset('生成処理を開始できませんでした。もう一度お試しください')}
 })
}
const variationButtons=[...document.querySelectorAll('#sprong [data-seed]')]
for(const button of variationButtons)button.onclick=()=>{
 if(!generated||dirty||busy||composing)return
 const seed=Number(button.dataset.seed)
 if(seed===generated.seed)return
 draft={...draft,source:'direct',review:false,comparison:null,seed}
 generate()
}

function controls(){
 $('sprong').hidden=!generated?.text||!canAnimate(generated.intent)||(dirty&&!busy)
 for(const b of variationButtons){
  b.disabled=busy||composing
  b.setAttribute('aria-pressed',Number(b.dataset.seed)===generated?.seed)
 }
 const chosen=generated?.arrangement
 const selected=chosen?.seed?'ABC'[seeds.indexOf(chosen.seed)]:'基本'
 $('take-summary').textContent=generated?.seed===-1?'自動 · '+selected:selected
 $('sprong-info').textContent=chosen?.passed===0?'3案の検査で気になる点があり、基本を使いました。':
  chosen?.checked===3?'3案を比較し、検査を通った'+chosen.passed+'案から選びました。':'今の動きがVRMAに反映されます。'
 $('length').textContent=prompt.value.length+' / 80'
 $('length').classList.toggle('over',prompt.value.length>80)
 $('generate').disabled=!prompt.value.trim()
 $('consult').hidden=dirty||busy||!generated?.text
 $('starter').hidden=!!generated?.text
 for(const b of document.querySelectorAll('#starter button'))b.disabled=busy||composing
 $('create-label').textContent=busy&&(draft===submitted||queued)?'生成中…':draft?.choices?'候補から選ぶ':draft?.editing?'変更して再生':'モーションを生成'
 $('local-assist').disabled=busy
 $('teach').disabled=busy
 $('undo').disabled=busy||!(dirty?generated:previous.length)
 $('undo').textContent=dirty&&generated?'入力を戻す':'元に戻す'
 $('critic-demo').disabled=busy||composing
 $('compare-cut').disabled=busy||dirty
 $('save').disabled=busy||dirty||!generated
 $('photo').disabled=$('peak').disabled=!show||$('save').disabled
 const selectedExample=examples.has(prompt.value)
 for(const b of $('samples').children){
  const active=b.dataset.example?b.dataset.example===prompt.value&&draft?.intent?.motion==='routine':
   b.dataset.motion===draft?.intent?.motion&&!selectedExample
  b.setAttribute('aria-pressed',active)
 }
 $('body-editor').disabled=busy||composing
 for(const b of document.querySelectorAll('#takes button,#readings button,#options button,#options input,#samples button'))b.disabled=busy||composing
}
const tips={
 ...Object.fromEntries(Object.entries(labels).map(([id,label])=>[id,label.phrases[1]+'。速さを変えて、間の取り方を比べてみてください。'])),
 R09:'寝起きに背伸びをして、そのまま片手を振ります。',
 R62:'片脚を後ろへ曲げて、見つけた相手に両手を振ります。',
 A36:'手すりを持ったつもりで片手を残し、三段階で腰を落とします。',
 A61:'膝をついた姿勢から一礼し、両手を床に置いて静止します。',
 A62:'膝をついた姿勢から、すばやく両手と頭を下げます。',
 A63:'手は床に置いたまま、顔だけを上げて様子をうかがいます。',
 R01:'遠くの人に届くよう、右手を高く振ります。',
 R06:'別れ際に、下げかけた手をもう一度上げます。',
 R11:'肩は静かに保ち、首だけで小さく一度うなずきます。',
 R12:'少し前のめりに、二度目を深くうなずきます。',
 R51:'手振りの途中で二度止まります。通信が途切れたふりをする演技です。',
 R52:'顔だけで一度、次は肩ごと振り返ります。',
 A22:'膝を四度沈め、偶数拍で肘を引きます。',
 A71:'左右に踏んで足を寄せ、後半は腕を高く上げます。足元が見える角度でもご確認ください。',
 routine:'各場面は上から順に再生します。＋は同時に動かす部位です。床に降りる動作は横からも確認してください。',
 compose:'「動き方」で上体と腕の軌道を変えられます。動かしたい腕を「連動」にしてください。',
 dance:'左右に重心を移しながら4拍で踊ります。振り幅と速さは別々に変えられます。',
 lateral:'正面で左右の振り幅を確認できます。足をつけたまま体重を移します。',
 vertical:'横から見ると腰の上下と膝の動きが分かります。',
 stretch:'両腕を上に伸ばします。正面から手と頭の間隔を確認できます。',
 swing:'腕振りに膝の曲げ伸ばしを合わせます。斜めから腕と膝の動きを確認できます。',
 sidebend:'正面から左右に体を倒したときの角度と、手と頭の重なりを確認できます。',
 fold:'横から上体の傾きと、手と脚の間隔を確認できます。',
 hoist:'両手で大玉を掲げる仕草です。玉は表示されません。斜めから手と顔の間隔を確認できます。',
 push:'腰の横に両手を引き寄せてから、前へ押し出します。斜めから手の間隔を確認できます。',
 alternate:'左右の手を交互に前に出します。「最初の手」で左右を入れ替えられます。横から腕の伸びを確認できます。',
 ride:'足を前後に開き、両腕でバランスを取ります。雲や移動は含みません。正面から重心の移動を確認できます。',
 dogeza:'膝をついた姿勢から始まります。横から床との重なりを見て、頭が沈む場合は「頭の余裕」を多めにしてください。',
 bow:'横から見ると、背中の傾きと手の位置を比べられます。',
 welcome:'斜めから見ると、手が胴体に重なる位置が分かります。',
 cheer:'頭の大きなアバターは腕の幅を広くすると手が見えやすくなります。',
 crouch:'横から見ると、手と膝の重なりや裾の沈みを確認できます。',
 walk:'横から足の運びと腕の振りを確認できます。移動速度は2 m/sを想定しています。',
 bounce:'見せ場は最初のしゃがみです。2回以上で強弱を選べます。',
 standing:'正面で腕と服の間隔を、横から呼吸の大きさを確認できます。'
}
const beatFocus=beatStrip($('beat-strip'),$('options'),j=>{
 const r=draft.intent
 $('review-tip').textContent=encounterGuide(r,j)??nuanceGuide(r,j)??tips[r.motion]??''
 if(dirty||busy||!generated)return
 renderConsult(true)
 if(j&&show&&generated.scenes?.[j-1]!=null){
  dismissCompletion()
  show.atScene(generated.scenes[j-1],j-1)
 }
})
const editor=sceneEditor($('body-editor'),intent=>{
 const text=describe(intent)
 draft={text,intent,source:'direct'}
 prompt.value=text
 hideFeedback()
 adjust()
 generate()
})
function renderCritique(){
 const c=draft?.comparison
 const box=$('critique')
 box.hidden=!c
 if(!c)return
 $('compare-cut').hidden=!c.changed
 if(!c.changed){
  $('critique-text').textContent=c.checked?'批評AIが骨格の動きをお手本と比較しました。初稿を維持しました。':'比較できるお手本がないため、初稿を維持しました。'
  return
 }
 const from=describe(c.original).split('→')[c.index]
 const to=describe(c.revised).split('→')[c.index]
 const why=c.reading?'は「'+c.reading+'」に近い動きでした。':'を見直しました。'
 $('critique-text').textContent='批評AI　'+(c.index+1)+'場面目'+why+'「'+c.title+'」が伝わるように「'+from+'」から「'+to+'」に変更し、3体格で再検査しました。'
 $('compare-cut').textContent=c.showOriginal?'修正版を再生':'初稿を再生'
}
$('compare-cut').onclick=()=>{
 if(busy||dirty||!draft.comparison?.changed)return
 const comparison={...draft.comparison,showOriginal:!draft.comparison.showOriginal}
 const intent=comparison.showOriginal?comparison.original:comparison.revised
 const mood=comparison.showOriginal?comparison.originalMood:comparison.revisedMood
 draft={intent,text:draft.text,source:'direct',comparison,mood,note:(comparison.showOriginal?'初稿　':'修正版　')+describe(intent)}
 generate()
}
function proposals(){
 const {takes,selected,text}=draft
 const list=$('takes')
 list.replaceChildren()
 const box=$('other-readings')
 const extras=$('readings')
 extras.replaceChildren()
 box.hidden=dirty||!draft.readings?.length
 if(box.hidden)box.open=false
 if(!box.hidden)for(const {intent,label} of draft.readings){
  const b=document.createElement('button')
  b.type='button'
  b.dataset.plan=intent.plan
  b.textContent=label+'　'+describe(intent)
  b.setAttribute('aria-pressed',describe(draft.intent)===describe(intent))
  b.onclick=()=>{
   if(composing||busy||dirty||text!==prompt.value)return
   draft={intent,text,takes,readings:draft.readings,note:label+'　'+describe(intent),source:'direct'}
   generate()
  }
  extras.append(b)
 }
 $('proposals').hidden=!takes?.length
 takes?.forEach((take,i)=>{
  const b=document.createElement('button')
  b.type='button'
  b.textContent=take.label
  if(take.note)b.setAttribute('aria-description',take.note)
  b.title=take.note??take.title
  b.setAttribute('aria-pressed',i===selected)
  b.onclick=()=>{
   if(composing||busy||text!==prompt.value)return
   draft={...take,takes,readings:draft.readings,selected:i,text,source:'suggestion',review:!!take.roles,
    note:take.note??take.title}
   adjust()
   generate()
  }
  list.append(b)
 })
}
function adjust(){
 proposals()
 renderCritique()
 const {intent,source,error}=draft
 editor.update(intent)
 const suggested=source==='suggestion'
 const duet=intent?.motion==='routine'&&intent.plan.split('-').some((id,i)=>id==='dance'&&['lead','follow'].includes(intent['role'+(i+1)]))
 const title=(encounterPlan(intent)||intent?.plan?.includes('nuance'))&&intent.plan.includes('-')?'演技':{...encounterNames,nuance:'反応',...aerialNames,...reactionNames,dance:duet?'ワルツ':'ダンス',violin:'バイオリン',conduct:'指揮',hero:'片膝で着地',kneel:'片膝をつく',jump:'ジャンプ',approach:'手振りと挨拶',release:'溜めて放つ'}[intent?.plan]
 $('name').textContent=intent?.motion==='compose'?'動きの組み合わせ':intent?(title??names[intent.motion])+'の調整':'動きの調整'
 $('source').hidden=!intent||!dirty
 $('source').textContent=suggested?'AIの候補':'入力中'
 $('correct').hidden=!(error||suggested)||!prompt.value.trim()
 $('hint').textContent=draft.note||(suggested?'入力から推定した設定です。生成前にも変更できます。':'')
 $('options').replaceChildren()
 if(!intent)beatFocus.update()
 $('review-tip').textContent=duet?
  '保存するのは1人分です。2人で踊るには、前進役と後退役で速さ・歩幅・回数を合わせ、向かい合って同時に再生してください。体型によって手が合う距離は変わります。':
  intent?encounterGuide(intent)??nuanceGuide(intent)??pulseGuide(intent)??strideGuide(intent)??stringGuide(intent)??courtGuide(intent)??invertGuide(intent)??balanceGuide(intent)??musicGuide(intent)??tips[intent.motion]:''
 if(!intent)return
 if(intent.motion==='wave'||intent.motion==='present'){
  const side=intent.side==='left'?'左':'右'
  $('review-tip').textContent=side+'手を使います。「'+side+'前」と「'+side+'横」で'+
   (intent.motion==='wave'?'顔や髪との重なりを確認できます。':'手のひらの高さと向きを確認できます。')
 }
 // The first control may be the outcome, hand or speed. Each heading
 // belongs before the first field of its scene, regardless of which it is.
 const titles=intent.motion==='routine'?describe(intent).split('→'):[]
 let scene=0
 for(const {label,key,options,defaultValue,mentioned,min,max,step} of prioritize(intent,draft.text,suggested)){
  const index=titles.length?Number(key.match(/\d+$/)?.[0]??0):0
  if(index&&scene!==index){
   scene=index
   const h=document.createElement('h3')
   h.className='step-title'
   const beat=draft.mood?.split(' → ')[index-1]
   h.dataset.scene=String(index)
   if(titles.length===1&&['hero','kneel'].includes(intent.plan)&&!beat){
    h.textContent=intent.plan==='hero'?'跳び方と着地':'片膝の演技'
   }else{
    const title=document.createElement('span')
    title.textContent=index+'　'+(beat?beat+' ｜ ':'')+titles[index-1]
    h.append(title)
   }
   if(!dirty&&show&&generated?.scenes?.[index-1]!=null){
    const jump=document.createElement('button')
    jump.type='button'
    jump.className='text-button'
    jump.textContent='この場面を見る'
    jump.onclick=()=>{
     dismissCompletion()
     show?.atScene(generated.scenes[index-1],index-1)
    }
    h.append(' ',jump)
   }
   editor.tools(h,index-1)
   $('options').append(h)
  }
  const line=document.createElement('div'),group=document.createElement('div')
  line.className='setting'+(mentioned?' mentioned':'')
  line.dataset.key=key
  const action=index&&intent.plan.split('-')[index-1],pulse=encounterMoves.includes(action)||action==='nuance'||pulseMoves.includes(action)
  if(pulse||index&&[...courtMoves,...stringMoves,...strideMoves].includes(action))line.classList.add('ball-control')
  if(pulse)line.classList.add('pulse-control')
  if(action==='nuance'||encounterMoves.includes(action))line.classList.add('nuance-control')
  line.textContent=label
  group.className='group';group.role='group';group.setAttribute('aria-label',label)
  const change=value=>{
   const next=applyChanges(intent,{[key]:value})
   if(suggested&&dirty){
    draft={...draft,intent:next,selected:null,review:false,note:'手動調整　'+describe(next)};adjust();controls()
   }else{
    // A consultation may have cleared the takes without clearing its
    // summary. Keep extra caveats but update the part that names the pose.
    const note=draft.takes||draft.comparison?'調整後　'+describe(next):
     draft.note?.replace(describe(intent),()=>describe(next))
    draft={...draft,intent:next,selected:null,comparison:null,review:false,source:'direct',tuning:true,example:false,note}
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
   // Return to the same draft link as the default generated take.
   button.onclick=()=>change(pulse&&value===defaultValue?null:value)
   group.append(button)
  }
  line.append(group);$('options').append(line)
 }
 beatFocus.update(intent)
 if(beatFocus.active)$('review-tip').textContent=encounterGuide(intent,beatFocus.active)??nuanceGuide(intent,beatFocus.active)??tips[intent.motion]??''
}
function hideFeedback(){
 $('feedback').hidden=true
 $('alternatives').replaceChildren()
}
function feedback(message){
 $('explanation').textContent=message
 const box=$('feedback')
 box.hidden=false
 box.focus({preventScroll:true})
 box.scrollIntoView({block:'nearest'})
}
function offerAlternatives(proposal){
 hideFeedback()
 const text=prompt.value
 const {message,choices}=proposal??(draft?.choices?{message:draft.error,choices:draft.choices}:text.length>80
  ?{message:'80文字まで入力できます。あと'+(text.length-80)+'文字減らしてください。',choices:[]}
  :requestOptions(text,generated?.intent,lessons))
 for(const {label,intent,reason} of choices){
  const button=document.createElement('button')
  button.type='button'
  button.textContent=reason&&label!==reason?label+'　'+reason:label
  button.onclick=()=>{
   if(text!==prompt.value||composing)return
   hideFeedback()
   draft={text,intent,note:reason||'選んだ部分だけを生成　'+label,source:'direct'}
   adjust()
   generate()
  }
  $('alternatives').append(button)
 }
 feedback(message)
}
function edit(fromLink=false){
 beatFocus.reset()
 gauge.hide()
 hideFeedback()
 queued=null
 dirty=true
 const text=prompt.value
 draft=text.length>80?{text,error:'80文字以内で入力してください。'}:
  {...readRequest(text,generated?.intent,lessons),text,fresh:!fromLink}
 if(draft.roles)draft.review=true
 $('jury-note').hidden=true
 if(draft.editing){
  draft.parent=generated?.text
  draft.seed=generated?.seed
 }
 if(draft.mood&&!draft.note)draft.note='雰囲気からの提案　'+draft.mood
 if(!fromLink&&draft.intent?.motion==='dogeza'&&show?.largeHead&&draft.intent.headroom==null&&
    !/余裕を戻|標準/.test(text)){
  draft.intent={...draft.intent,headroom:'extra'}
 }
 adjust();controls()
 status(generated?'変更前の動き　'+describe(generated.intent):'作りたい動きを入力してください。')
}
function ready(){
 const warning=generated.intent.motion==='walk'?'　移動用の試作です。2 m/s固定では体格により足が滑ります。':''
 const issues=generated.intent.plan?.includes('lie')?'　仰向けは試作です。髪や衣装、尻尾の床への沈みを横から確認してください。':['A61','A62','A63'].includes(generated.intent.motion)?'　膝をついた姿勢で始まります。横から靴と服の沈みを確認してください。':generated.intent.motion==='dogeza'?'　膝の深い曲げに注意。体型によって手や腹が床に沈みます。':
  generated.issues.length?'　注意 '+generated.issues.join('、'):''
 status('自作骨格3サイズで検査 ・ '+Number(generated.seconds.toFixed(2))+'秒 / 1周期'+issues+warning+
  (generated.intent.plan?.split('-').includes('plop')?'　座ったときに裾や尻尾が床に沈まないか、横から確認してください。':''))
}
function renderConsult(keep=false){
 const replies=$('changes')
 replies.replaceChildren()
 const intent=generated.intent
 const prompts=encounterReplies(intent,beatFocus.active)??nuanceReplies(intent,beatFocus.active)??suggestions(intent)
 const recovery=encounterPlan(intent)||intent.plan?.split('-').some(id=>id==='nuance'||pulseMoves.includes(id)||strideMoves.includes(id)||stringMoves.includes(id)||courtMoves.includes(id)||id==='balance'||id==='invert'||id==='gravity')
 if(!recovery&&intent.plan?.includes('-')){
  const beats=intent.plan.split('-')
  const canAdd=beats.length<3||beats.length<6&&(hasAerial(intent.plan)||beats.some(r=>/jump|stomp|collapse|wild|dogeza|lie/.test(r)))
  prompts.splice(1,1,beats.at(-1).includes('scratch')?'最後はお辞儀に':'最後は照れ隠しに',canAdd?'最初に驚きを追加':'最後を削除')
 }
 const alternative=!recovery&&endingReply(intent)
 if(alternative&&hasAerial(intent.plan)){
  if(intent.plan.includes('-'))prompts[1]=alternative
  else prompts.push(alternative)
 }
 for(const text of prompts){
  const b=document.createElement('button')
  b.type='button'
  b.textContent=beatFocus.active?text.replace(new RegExp('^'+beatFocus.active+'場面目は'),''):text
  if(text!==b.textContent)b.setAttribute('aria-label',text)
  b.onclick=()=>{ $('follow').value=text; $('consult').requestSubmit() }
  replies.append(b)
 }
 if(!keep)$('follow').value=''
 $('follow').placeholder=prompts[0]?'例　'+prompts[0]:'例　もう少しゆっくり'
 $('conversation').textContent=generated.turns?.slice(1).join('　→　')??''
}
$('consult').onsubmit=e=>{
 e.preventDefault()
 const follow=$('follow')
 follow.blur()
 const change=follow.value.trim()
 if(!generated||busy||dirty||!change)return
 if(/^(?:一つ|ひとつ)?(?:元に戻す|戻して|取り消し)$/.test(change))return $('undo').click()
 // An explicit scene reference always wins. A short adjustment such as
 // "余韻を長く" follows the same scene selected in the visual editor.
 const scoped=reviseEncounter(change,generated.intent,beatFocus.active)||beatFocus.active&&reviseNuance(beatFocus.active+'場面目は'+change.normalize('NFKC').replace(/[\s。!?、,「」]/g,''),generated.intent)
 const reply=scoped|| (revise(change,generated.intent,resolveBeat)??readRequest(change,generated.intent,lessons))
 if(!reply.intent){
  hideFeedback()
  feedback(reply.error&&reply.choices?reply.error:'変更はまだ反映していません。下の調整項目から、変えたいところを選べます。')
  return
 }
 if(reply.intent.motion!==generated.intent.motion||(!reply.editing&&reply.intent.plan!==generated.intent.plan)){
  feedback('別の動きに切り替える場合は、上の入力欄に書いてください。今の動きは残しています。')
  return
 }
 draft={...reply,seed:reply.directed?-1:generated.seed,text:change,parent:generated.text,editing:true,note:reply.note??describe(reply.intent)}
 generate()
}
function showResult(){
 hideFeedback()
 dirty=false
 $('jury-note').hidden=!generated.advice
 $('jury-note').textContent=generated.advice??''
 draft={readings:generated.readings,advice:generated.advice,seed:generated.seed,takes:generated.takes,selected:generated.selected,intent:generated.intent,comparison:generated.comparison,text:generated.text,note:generated.note,mood:generated.mood,turns:generated.turns,source:'direct'}
 prompt.value=generated.text
 adjust();renderConsult();ready();controls()
}
async function generate(undo=false){
 if(!draft?.intent||composing)return
 hideFeedback()
 if(busy){
  if(draft===submitted||draft===queued)return
  queued=draft
  cancelCompile?.()
  controls()
  return
 }
 let requestDraft=submitted=draft
 const seed=canAnimate(draft.intent)?draft.seed??-1:0
 busy=dirty=true;controls()
 firstView(draft.example?'見本を準備しています':'動きを組み立てています','',true)
 if(!draft.example)gauge.update(5,'指示と演技の流れを確認しています')
 status('動きを作り、3体格で検査しています…')
 const last=generated?.intent
 try{
  let advice=requestDraft.advice
  if(provider&&$('local-assist').checked&&requestDraft.fresh&&eligible(requestDraft)){
   const controller=new AbortController()
   const deadline=setTimeout(()=>controller.abort(),18000)
   cancelCompile=()=>controller.abort()
   try{
    const jury=await consultModels(requestDraft,provider,(value,message)=>{
     if(draft===requestDraft)gauge.update(value,message)
    },controller.signal)
    if(draft!==requestDraft)return
    const take=requestDraft.takes[jury.selected]
    advice=jury.note
    if(jury.selected!==0){
     requestDraft=submitted=draft={...requestDraft,...take,review:!!take.roles,
      mood:take.mood,selected:jury.selected,note:take.note??take.title,fresh:false}
    }
   }catch{
    if(draft!==requestDraft)return
    advice='追加の確認を省き、端末内の演技案で続けました。'
   }finally{clearTimeout(deadline);cancelCompile=null}
  }
  const request=describe(requestDraft.intent)
  const brief=requestDraft.review&&requestDraft.intent.motion==='routine'?criticBrief(requestDraft.text,requestDraft.intent):null
  if(brief)status('初稿を作り、批評AIが骨格の動きを比較しています…')
  if(seed)status('身振りを組み合わせて検査しています…')
  const result=await compile(requestDraft.intent,brief,seed)
  if(draft!==requestDraft&&generated)return
  if(draft===requestDraft&&!requestDraft.example)gauge.update(96,'プレビューを準備しています')
  if(show){
   const focus=undo||requestDraft.tuning||requestDraft.editing?editedScene(last,result.intent):undefined
   if(focus!==undefined)beatFocus.select(focus+1)
   try{await show.load(result,focus,requestDraft.fresh)}catch{disablePreview()}
   $('startup')?.remove()
   document.querySelector('.playback').inert=false
  }
  if(undo)previous.pop()
  else if(last&&(generated.seed!==seed||describe(last)!==request||generated.text!==(requestDraft.parent??requestDraft.text))){
   previous.push({readings:generated.readings,advice:generated.advice,seed:generated.seed,takes:generated.takes,selected:generated.selected,intent:last,text:generated.text,note:generated.note,mood:generated.mood,turns:generated.turns})
   if(previous.length>20)previous.shift()
  }
  const comparison=result.critic?{...result.critic,revised:result.intent}:requestDraft.comparison
  let mood=requestDraft.mood
  if(result.critic?.changed&&mood){
   const beats=mood.split(' → ')
   comparison.originalMood=mood
   beats[result.critic.index]=result.critic.title
   comparison.revisedMood=mood=beats.join(' → ')
  }
  const note=result.critic?.changed?'修正版　'+describe(result.intent):explainTake(result.intent)??requestDraft.note
  const turns=requestDraft.turns??(requestDraft.editing&&generated?[generated.text,...(generated.turns?.slice(1)??[]).slice(-2),requestDraft.text]:[requestDraft.text])
  const readings=requestDraft.readings??(requestDraft.fresh?otherReadings(requestDraft.text,requestDraft):[])
  generated={...result,seed,advice,readings,takes:requestDraft.takes,selected:requestDraft.selected,comparison,text:requestDraft.parent??requestDraft.text,note,mood,turns}
  // The preview can finish loading after the user has started another
  // sentence. Never put the previous sentence back into an active IME.
  if(draft!==requestDraft)return
  $('more-samples').open=false
  showResult()
  if(!requestDraft.example)gauge.update(100,!show?'完成しました　保存できます':show.paused?'完成しました　見せ場で停止中です':'完成しました　再生を開始します')
  if(!requestDraft.example)history.replaceState({seed},'',encodeDraft(result.intent))
 }catch(e){
  if(draft!==requestDraft)return
  gauge.hide()
  if(seed&&last)showResult()
  else if(seed>0&&!last){
   draft={...requestDraft,seed:0,note:'アレンジの読み込みに失敗したので、基本の動きで開きました。'}
   queued=draft
   return
  }else adjust()
  const message=(seed>0?'アレンジに失敗しました。':'')+e.message+'。'+(last?'前の動きは保持しています。':'')
  firstView('動きを作れませんでした','入力を変えて、もう一度お試しください。')
  status(message,true)
  feedback(message)
 }finally{
  busy=false
  submitted=null
  const next=queued
  queued=null
  if(next&&next===draft)generate()
  else controls()
 }
}
function loadText(text,fromLink=false){
 prompt.value=text
 edit(fromLink)
 return generate()
}
const example='波のようにしなやかに踊る'
for(const [motion,name] of Object.entries({
 routine:'手振り＋屈伸 → お辞儀',compose:'自由合成',dance:'ダンス',vertical:'上下',lateral:'左右',dogeza:'土下座',
 stretch:'伸び',swing:'腕振り',sidebend:'側屈',fold:'前屈',hoist:'大玉上げ',
 push:'両手で押す',alternate:'連弾',ride:'雲乗り',
 wave:'手を振る',bow:'お辞儀',present:'案内',welcome:'迎える',cheer:'バンザイ',
 standing:'立ち待機',crouch:'しゃがみ',walk:'忍び足',bounce:'屈伸',...learnedNames
})){
 const text=motion==='routine'?'両手を振りながら屈伸して、最後にお辞儀':motion==='compose'?example:motion==='bounce'?'ゆっくり2回屈伸':names[motion]
 const b=document.createElement('button')
 b.dataset.motion=motion
 b.type='button';b.textContent=name;b.onclick=()=>loadText(text)
 $('samples').append(b)
}
const examples=new Set()
for(const [group,rows] of [['nuance',nuanceExamples],['encounter',encounterExamples],['stage',stageExamples],['music',musicExamples],['balance',balanceExamples],['invert',invertExamples],['court',courtExamples],['pulse',pulseExamples],['stride',strideExamples],['strings',stringExamples],['air',airExamples],['mime',mimeExamples],['character',characterExamples],['ending',endingExamples]])for(const [label,text,pick] of rows){
 const b=document.createElement('button')
 b.type='button'
 if(pick)b.dataset.pick='1'
 b.dataset.example=text
 b.dataset.group=group
 b.textContent=label
 b.title=text
 b.setAttribute('aria-description',text)
 b.onclick=()=>loadText(text)
 $('samples').append(b)
 examples.add(text)
}
const featured=new Set(['R09','R01','R33','R40','A24','A41','A51','A61','A63','A71','R52','R56','routine','compose','wave','bow','dance','dogeza'])
function filterSamples(){
 const group=$('sample-filter').value
 for(const button of $('samples').children){
  const id=button.dataset.motion
  const pick=group==='featured'&&button.dataset.pick
  button.hidden=button.dataset.group?!pick&&button.dataset.group!==group:
   group==='featured'?!featured.has(id):group==='base'?Object.hasOwn(learnedNames,id):!id.startsWith(group)
 }
}
$('sample-filter').onchange=filterSamples
filterSamples()
$('undo').onclick=()=>{
 if(dirty&&generated){showResult();return}
 const prior=previous.at(-1)
 if(!prior)return
 draft={...prior,source:'direct'}
 generate(true)
}
$('form').onsubmit=e=>{
 e.preventDefault()
 // Mobile keyboards may keep the last word in composition until the
 // textarea loses focus. Let the tap finish that word before parsing it.
 prompt.blur()
 if(!prompt.value.trim())return
 if(composing){composing=false;edit()}
 if(draft?.text!==prompt.value)edit()
 if(!draft?.intent){
  offerAlternatives()
  return
 }
 generate()
}
prompt.addEventListener('compositionstart',()=>{
 gauge.hide()
 hideFeedback()
 composing=true
 dirty=true
 draft=queued=null
 controls()
})
prompt.oninput=e=>{
 if(e.isComposing||composing){controls();return}
 if(draft?.text===prompt.value&&!draft.example)return
 edit()
}
prompt.addEventListener('compositionend',()=>{
 if(!composing&&draft?.text===prompt.value)return
 composing=false
 edit()
})
function download(blob,filename){
 const url=URL.createObjectURL(blob),link=document.createElement('a')
 link.download=filename;link.href=url;link.click()
 setTimeout(()=>URL.revokeObjectURL(url),15000)
}
$('save').onclick=()=>{
 if(!generated||busy||dirty)return
 const fitted=show?.fitted(generated.bytes)
 download(new Blob([fitted??generated.bytes],{type:'model/gltf-binary'}),'motion-'+generated.id+(fitted?'-fit':'')+'.vrma')
}
$('peak').onclick=()=>show?.peak()
$('photo').onclick=async()=>{
 if(!show||!generated||busy||dirty)return
 const id=generated.id
 try{
  const blob=await show.photo()
  download(blob,'photo-'+id+'.png')
  $('local').textContent='写真をPNGで書き出しました。'
 }catch{$('local').textContent='写真の書き出しに失敗しました。'}
}
notebook($,lessons,()=>{if(dirty)edit()},download)
function loadCriticDemo(){
 prompt.value='ドヤ顔でステージに立ったらズボンの値札を見られた'
 edit()
 return generate()
}
$('critic-demo').onclick=loadCriticDemo
function loadLink(){
 if(composing)return
 try{
  if(location.hash==='#critic-demo')return loadCriticDemo()
  if(location.hash.startsWith('#v=1&motion=routine&')){
   const text=decodeDraft(location.hash)
   const {v,...intent}=Object.fromEntries(new URLSearchParams(location.hash.slice(1)))
   prompt.value=text
   const seed=[0,...seeds].includes(history.state?.seed)?history.state.seed:-1
   draft={text,intent,source:'direct',seed}
   adjust()
   return generate()
  }
  if(location.hash)return loadText(decodeDraft(location.hash),true)
  prompt.value=''
  draft={...readRequest(example),text:'',example:true,note:'見本　'+example}
  adjust()
  return generate()
 }
 catch(e){
  prompt.value='';edit()
  status(e.message+'。例から作り直せます。',true)
 }
}
function disablePreview(){
 show=null
 $('body-fit').hidden=true
 $('fit-badge').hidden=true
 for(const b of document.querySelectorAll('.left button,.left input'))b.disabled=true
 document.querySelector('.stage').style.display='none'
 $('local').textContent='3D表示は利用できません。日本語での生成とVRMAのダウンロードはできます。'
}
try{show=preview($)}catch{disablePreview()}
window.addEventListener('hashchange',loadLink)
// Do not erase text entered before the module and 3D dependencies loaded.
$('form').dispatchEvent(new Event('engine-ready'))
firstView('ここで動きを確認できます','「モーションを生成」を押すと再生します')
const earlySubmission=$('form').hasAttribute('data-first-tap')
$('form').removeAttribute('data-first-tap')
if(prompt.value){
 edit()
 if(earlySubmission)$('form').requestSubmit()
}else await loadLink()

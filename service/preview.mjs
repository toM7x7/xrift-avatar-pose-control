import {pulseMoves} from '../src/authoring/pulse.mjs'
import {strideMoves} from '../src/authoring/stride.mjs'
import {stringMoves} from '../src/authoring/strings.mjs'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm'
import {VRMAnimationLoaderPlugin,createVRMAnimationClip,VRMLookAtQuaternionProxy} from '@pixiv/three-vrm-animation'
import {robot} from './robot.mjs'
import {courtMoves} from '../src/authoring/court.mjs'
import {aerialMoves} from '../src/authoring/aerial.mjs'
import {springPreview} from './aerial-springs.mjs'
import {flipProfile} from './flip-fit.mjs'
import {fitBody} from './planted-fit.mjs'
import {aerialBounds,aerialView,framingProfile} from './aerial-view.mjs'

export function preview($){
 const el=$('canvas'),renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 el.append(renderer.domElement)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.01,60)
 const controls=new OrbitControls(camera,renderer.domElement)
 controls.enablePan=false
 controls.maxPolarAngle=Math.PI*.51
 const sun=new T.DirectionalLight(0xfff8ed,2.12)
 sun.position.set(3,6,4);sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-2,right:2,bottom:-2,top:2})
 sun.shadow.normalBias=.008
 const rim=new T.DirectionalLight(0xcedfff,2.5)
 rim.position.set(-3,3,-3)
 const fill=new T.HemisphereLight(0xffffff,0xc6d5ff,1.65)
 scene.add(fill,sun,rim)
 const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({opacity:.17,color:0x243b7a}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
 const grid=new T.GridHelper(12,48,0x90a7cf,0x90a7cf)
 grid.material.transparent=true;grid.material.opacity=.23;scene.add(grid)
 const manager=new T.LoadingManager()
 manager.setURLModifier(url=>{
  if(!/^(blob:|data:)/.test(url))throw Error('外部ファイルを参照するモデルは使えません')
  return url
 })
 const loader=new GLTFLoader(manager).register(p=>new VRMLoaderPlugin(p)).register(p=>new VRMAnimationLoaderPlugin(p))
 const standard=robot()
 let actor=standard,height=1.77,angle=0,mixer,animation,action,t=0,playing=true,loop=true
 let aerial=false,bounds,spinning=false,springMode
 let profile,tail,source,fit
 const useFit=()=>!!fit&&$('fit-flip').checked
 function syncFit(){
  const on=useFit()
  fit?.apply(on)
  $('body-fit').hidden=!fit
  const parts=fit?.parts
  const focus=parts?['feet','wall','temple','flip','glide','kneel','hero','applause','violin','invert','invertedFloat','court'].filter(k=>parts.has(k)).map(k=>({court:'頭の周りの腕の軌道',invert:'逆立ちの接地',invertedFloat:'逆立ちの高さ',feet:'足元',wall:'壁に触れる手',temple:'頭や耳に寄せる手',flip:'宙返り',glide:'ロールの高さ',kneel:'土下座の深さ',hero:'片膝の接地',applause:'拍手の手の間隔',violin:'弦と手の位置'}[k])).join('と'):'宙返り'
  $('fit-name').textContent=parts?focus+'を補正':'このVRMの体型に宙返りを合わせる'
  $('fit-info').textContent=parts?(on?
   parts.has('invertedFloat')?'この体型は両手で支える姿勢を保ちにくいので、逆立ち中は体を浮かせて再生・保存します。':
   'この体型に合わせた動きを再生・保存します。他の体型には標準版をお使いください。':
   parts.has('court')?'標準版では、腕を動かすときに手が頭に重なる場合があります。':
   parts.has('invert')||parts.has('invertedFloat')?'標準版の逆立ちは、手が浮いたり、頭が床に沈んだりする場合があります。':
   parts.has('hero')?'標準版では、膝や拳が床から浮いたり沈んだりする場合があります。':parts.has('applause')?'標準版では、拍手する時に手が重なったり離れたりする場合があります。':parts.has('violin')?'標準版では、弓や指先が仮想の弦からずれる場合があります。':parts.has('kneel')?'標準版では、土下座で頭が床に沈む場合があります。':parts.has('glide')?'標準版では、回転中に頭が床を通り抜ける場合があります。':'標準版を再生・保存します。この体型では接地や手の位置がずれる場合があります。'):on?
   '保存するVRMAも、この体型の高さに合わせます。他の体型には標準版をお使いください。':
   '標準版を再生・保存します。この体型では回転中に頭が床を通り抜ける場合があります。'
  $('fit-badge').hidden=!on
 }
 function frameTake(){
  bounds=aerial?aerialBounds(actor,action,mixer,height,profile,tail):undefined
  if(bounds&&$('views').querySelector('[aria-pressed="true"]'))view(angle)
 }
 $('fit-flip').onchange=()=>{
  if(!fit||!action)return
  syncFit()
  action.time=t
  mixer.update(0)
  actor.update(0)
  actor.springBoneManager?.reset()
  frameTake()
 }
 function syncSprings(){
  const available=!!springMode&&spinning
  $('spring-mode').hidden=!available
  springMode?.(available&&$('steady').checked)
 }
 $('steady').onchange=syncSprings
 let peakTime=0,raised=false,recline=false,atPeak=false,motion,largeHead=false
 scene.add(actor.scene)
 let chosenView=false
 function view(a){
  angle=a
  for(const b of $('views').children)b.setAttribute('aria-pressed',Number(b.dataset.angle)===a)
  const kneel=['dogeza','A61','A62','A63'].includes(motion)
  // Keep the action between the VRM picker and the view presets. Their
  // pixels aren't in the canvas photograph but they do cover the live pose.
  const bar=$('choose').parentElement,views=$('views')
  const margin=Math.max(bar.offsetTop+bar.offsetHeight,el.clientHeight-views.offsetTop)+5
  const safe=1-2*margin/Math.max(1,el.clientHeight)
  const r=a*Math.PI/180,fit=bounds&&aerialView(bounds,r,camera,safe)
  const framing=Math.max(el.clientHeight<430?2.95:2.68,1.92/Math.max(.34,safe))
  const d=fit?.distance??height*framing*Math.max(1,.91/camera.aspect)*(kneel?.85:raised?1.13:1)
  const y=fit?.y??height*(kneel?.32:recline?.43:raised?.555:.49),z=fit?0:recline?-height*.33:kneel?height*.075:0
  controls.target.set(0,y,z)
  camera.position.set(d*Math.sin(r),y+(fit?.12:recline?.26:kneel?.16:.12)*d,z+d*Math.cos(r))
  controls.update()
 }
 controls.addEventListener('start',()=>{chosenView=true;for(const b of $('views').children)b.setAttribute('aria-pressed',false)})
 for(const b of $('views').children)b.onclick=()=>{chosenView=true;view(Number(b.dataset.angle))}
 new ResizeObserver(()=>{
  const {clientWidth:w,clientHeight:h}=el
  if(!w||!h)return
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  // Changing the number of controls must not reset a hand-rotated view.
  if($('views').querySelector('[aria-pressed="true"]'))view(angle)
 }).observe(el)
 function pause(value){
  playing=!value
  if(playing)atPeak=false
  $('pause-icon').style.display=playing?'':'none'
  $('play-icon').style.display=playing?'none':''
  $('play').title=playing?'一時停止':'再生'
  $('play').setAttribute('aria-label',playing?'一時停止':'再生')
 }
 $('play').onclick=()=>{if(t>=Number($('seek').max))t=0;pause(playing)}
 $('loop').onclick=()=>{loop=!loop;$('loop').setAttribute('aria-pressed',loop)}
 function seek(time){
  pause(true);t=time
  action.time=t;mixer.update(0);actor.update(0)
  if(aerial)actor.springBoneManager?.reset()
  $('seek').value=t;$('current').textContent=t.toFixed(2)
 }
 $('seek').oninput=()=>{atPeak=false;if(action)seek(Number($('seek').value))}
 function preferSide(intent){
  // A flight towards the camera hides both legs. Prefer the leading
  // side until the viewer chooses a preset or moves the camera.
  if(!chosenView){
   const inversion=intent.plan?.split('-').findIndex(id=>id==='invert'||id==='gravity')??-1
   const jumper=intent.plan?.split('-').findIndex(id=>['highfive','jog','warp','nuance'].includes(id)||pulseMoves.includes(id)||strideMoves.includes(id)||courtMoves.includes(id)||stringMoves.includes(id))??-1
   const glide=intent.plan?.split('-').indexOf('glide')??-1
   const support=intent.plan?.split('-').findIndex(id=>id==='hero'||id==='kneel')??-1
   if(inversion>=0){
    const role=intent['role'+(inversion+1)]
    angle=intent.plan.split('-')[inversion]==='gravity'||role==='straddle'?0:role==='split'?90:intent['look'+(inversion+1)]==='left'?35:-35
   }else if(jumper>=0){
    // Look across the supporting palm. The shutter elbow near the
    // observer would otherwise hide the face and the index finger.
    const id=intent.plan.split('-')[jumper]
    // The glove also crosses the eye line on a human during the
    // small after-pose. Use the open side of the silhouette.
    const role=intent['role'+(jumper+1)]??'peek'
    const across=['highfive','warp'].includes(id)||id==='nuance'&&!['shy','loss','pride'].includes(role)||id==='shutter'||pulseMoves.includes(id)
    angle=(intent['hand'+(jumper+1)]==='left')!==across?35:-35
   }
   else angle=support>=0?(intent['hand'+(support+1)]==='left'?35:-35):glide>=0?(intent['hand'+(glide+1)]==='left'?35:-35):intent.plan?.split('-').includes('airswim')?35:0
  }
 }
 function bind(next,anim,input=source){
  const clip=createVRMAnimationClip(anim,next)
  if(!clip.tracks.length||!(clip.duration>0))throw Error('再生できる動きがありません')
  if(mixer){mixer.stopAllAction();mixer.uncacheRoot(actor.scene)}
  if(actor!==next){
   scene.remove(actor.scene)
   if(actor!==standard)VRMUtils.deepDispose(actor.scene)
   actor=next;scene.add(actor.scene)
   springMode=springPreview(actor)
   // Toon shaders can add the rim to the whole face. Keep the extra light
   // for the standard robot only, and match the lab's softer VRM lighting.
   const robotLight=actor===standard
   rim.visible=robotLight
   sun.intensity=robotLight?2.12:1.75
   sun.color.setHex(robotLight?0xfff8ed:0xffffff)
   fill.intensity=robotLight?1.65:1.5
   fill.groundColor.setHex(robotLight?0xc6d5ff:0x8a8f99)
   height=actor===standard?1.77:Math.max(.3,new T.Box3().setFromObject(actor.scene).max.y)
   // Estimate once, in the imported rest pose. Hair and headwear also count
   // toward the clearance a kneeling bow may need.
   const head=actor.humanoid.getNormalizedBoneNode('head')
   largeHead=!robotLight&&!!head&&head.getWorldPosition(new T.Vector3()).y/height<.75
   profile=robotLight?undefined:flipProfile(actor,height)
   tail=robotLight?0:framingProfile(actor,height)
   if(input?.intent)preferSide(input.intent)
   view(angle)
  }
  animation=anim
  source=input
  fit=actor===standard?undefined:fitBody(actor,profile,clip,input.intent,input.bytes)
  syncFit()
  mixer=new T.AnimationMixer(actor.scene)
  action=mixer.clipAction(clip).play()
  action.paused=true
  syncSprings()
  frameTake()
  $('seek').max=clip.duration
  $('end').textContent=clip.duration.toFixed(2)+' s'
 }
 let last=performance.now()
 renderer.setAnimationLoop(now=>{
  const dt=Math.max(0,Math.min(.08,(now-last)/1000));last=now
  if(action){
   if(playing)t+=dt
   const d=action.getClip().duration
   if(t>=d&&playing){if(loop)t%=d;else{t=d;pause(true)}}
   action.time=t;mixer.update(0);actor.update(dt)
   $('seek').value=t;$('current').textContent=t.toFixed(2)
  }
  renderer.render(scene,camera)
 })
 $('choose').onclick=()=>$('file').click()
 $('file').onchange=async()=>{
  const file=$('file').files[0]
  if(!file)return
  $('file').value='';$('file').disabled=$('choose').disabled=$('reset').disabled=true
  $('local').textContent='VRMを読み込んでいます…'
  try{
   if(!file.name.toLowerCase().endsWith('.vrm'))throw Error()
   const g=await loader.parseAsync(await file.arrayBuffer(),'')
   const vrm=g.userData.vrm
   if(!vrm?.humanoid)throw Error()
   VRMUtils.rotateVRM0(vrm)
   if(vrm.lookAt){
    const proxy=new VRMLookAtQuaternionProxy(vrm.lookAt)
    proxy.name='lookAtProxy';vrm.scene.add(proxy)
   }
   vrm.scene.traverse(o=>{o.frustumCulled=false;o.castShadow=true})
   bind(vrm,animation)
   $('avatar').textContent=file.name;$('reset').hidden=false
   $('local').textContent='VRMは端末内でのみ使用します。手の重なりや足元も確認してください。'
  }catch{$('local').textContent='VRMを開けませんでした。単体の .vrm ファイルを選んでください。'}
  finally{$('file').disabled=$('choose').disabled=$('reset').disabled=false}
 }
 $('reset').onclick=()=>{bind(standard,animation);$('avatar').textContent='標準モデル';$('reset').hidden=true;$('local').textContent='ドラッグで回転 ・ ピンチやホイールで拡大'}
 $('choose').disabled=true
 function mark(time,scene){
  peakTime=time
  $('peak').textContent=scene==null?'見せ場で停止':(scene+1)+'場面目で停止'
 }
 function atScene(time,scene){
  mark(time,scene)
  atPeak=true
  seek(time)
 }
 async function load({bytes,intent,peak,scenes,starts},scene,fresh){
  const g=await loader.parseAsync(bytes.buffer,'')
  const anim=g.userData.vrmAnimations?.[0]
  if(!anim)throw Error('VRMAを読み戻せませんでした')
  const focus=scene!=null&&Number.isFinite(scenes?.[scene])&&Number.isFinite(starts?.[scene])
  const compare=focus?!playing:!fresh&&atPeak&&motion===intent.motion
  // A deep bow in a longer standing performance can leave the frame
  // on a large-headed avatar. Include the whole retargeted trajectory.
  aerial=intent.motion==='routine'&&intent.plan.split('-').some(id=>id==='hero'||id==='dogeza'||id==='invert'||id==='gravity'||id==='balance'||pulseMoves.includes(id)||strideMoves.includes(id)||stringMoves.includes(id)||courtMoves.includes(id)||aerialMoves.includes(id))
  spinning=aerial&&(/\b(?:flip|airspin)\b/.test(intent.plan)||Object.keys(intent).some(k=>/^spin[1-6]$/.test(k)))
  preferSide(intent)
  bind(actor,anim,{bytes,intent})
  motion=intent.motion
  // While playing, include the approach. If stopped for comparison,
  // hold the same event at its new time, even after a tempo change.
  t=focus?Math.max(0,starts[scene]-.32):0
  mark(focus?scenes[scene]:peak,focus?scene:undefined)
  if(compare){atPeak=true;seek(peakTime)}
  else pause(false)
  recline=intent.plan?.includes('lie')
  raised=/cheer|jump|wild/.test(intent.plan)||/^[RA]\d+$/.test(intent.motion)||['cheer','wave','stretch','sidebend','hoist'].includes(intent.motion)||intent.leftArm==='up'||intent.rightArm==='up'
  if($('views').querySelector('[aria-pressed="true"]'))view(angle)
  if(!$('file').disabled)$('choose').disabled=false
 }
 // Render again immediately before copying the frame. WebGL may discard its
 // drawing buffer between frames. No private pixels leave this page.
 function photo(){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  const w=canvas.width=renderer.domElement.width,h=canvas.height=renderer.domElement.height
  const bg=ctx.createRadialGradient(w*.5,h*.42,0,w*.5,h*.42,Math.hypot(w*.5,h*.58))
  bg.addColorStop(0,'#fcfeff');bg.addColorStop(1,'#dae6fa')
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
  renderer.render(scene,camera)
  ctx.drawImage(renderer.domElement,0,0)
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG')),'image/png'))
 }
 // The file selector, edit queue and scene may change independently.
 // Only ever export an adjustment made for this exact generation.
 const fitted=bytes=>useFit()&&fit.source===bytes?fit.bytes:undefined
 return {load,atScene,get paused(){return !playing},fitted,peak:()=>{atPeak=true;seek(peakTime)},photo,get largeHead(){return largeHead}}
}

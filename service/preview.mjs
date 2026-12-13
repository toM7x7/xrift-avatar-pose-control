import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm'
import {VRMAnimationLoaderPlugin,createVRMAnimationClip,VRMLookAtQuaternionProxy} from '@pixiv/three-vrm-animation'
import {robot} from './robot.mjs'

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
 let peakTime=0,raised=false,recline=false,atPeak=false,motion,largeHead=false
 scene.add(actor.scene)
 function view(a){
  angle=a
  for(const b of $('views').children)b.setAttribute('aria-pressed',Number(b.dataset.angle)===a)
  const kneel=['dogeza','A61','A62','A63'].includes(motion)
  const r=a*Math.PI/180,d=height*(el.clientHeight<430?2.95:2.68)*Math.max(1,.91/camera.aspect)*(kneel?.85:raised?1.13:1)
  const y=height*(kneel?.32:recline?.43:raised?.555:.49),z=recline?-height*.33:kneel?height*.075:0
  controls.target.set(0,y,z)
  camera.position.set(d*Math.sin(r),y+(recline?.26:kneel?.16:.12)*d,z+d*Math.cos(r))
  controls.update()
 }
 controls.addEventListener('start',()=>{for(const b of $('views').children)b.setAttribute('aria-pressed',false)})
 for(const b of $('views').children)b.onclick=()=>view(Number(b.dataset.angle))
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
  $('seek').value=t;$('current').textContent=t.toFixed(2)
 }
 $('seek').oninput=()=>{atPeak=false;if(action)seek(Number($('seek').value))}
 function bind(next,anim){
  const clip=createVRMAnimationClip(anim,next)
  if(!clip.tracks.length||!(clip.duration>0))throw Error('再生できる動きがありません')
  if(mixer){mixer.stopAllAction();mixer.uncacheRoot(actor.scene)}
  if(actor!==next){
   scene.remove(actor.scene)
   if(actor!==standard)VRMUtils.deepDispose(actor.scene)
   actor=next;scene.add(actor.scene)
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
   view(angle)
  }
  animation=anim
  mixer=new T.AnimationMixer(actor.scene)
  action=mixer.clipAction(clip).play()
  action.paused=true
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
 $('reset').onclick=()=>{bind(standard,animation);$('avatar').textContent='標準モデル';$('reset').hidden=true;$('local').textContent='標準モデルに戻しました。'}
 $('choose').disabled=true
 async function load({bytes,intent,peak}){
  const g=await loader.parseAsync(bytes.buffer,'')
  const anim=g.userData.vrmAnimations?.[0]
  if(!anim)throw Error('VRMAを読み戻せませんでした')
  const compare=atPeak&&motion===intent.motion
  bind(actor,anim);t=0;peakTime=peak;motion=intent.motion
  if(compare)seek(peakTime)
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
 return {load,seek,peak:()=>{atPeak=true;seek(peakTime)},photo,get largeHead(){return largeHead}}
}

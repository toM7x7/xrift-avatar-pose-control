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
 scene.add(new T.HemisphereLight(0xffffff,0xc6d5ff,1.65),sun,rim)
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
 let actor=standard,height=1.77,angle=32,mixer,animation,action,t=0,playing=true,loop=true
 scene.add(actor.scene)
 function view(a){
  angle=a
  for(const b of $('views').children)b.setAttribute('aria-pressed',Number(b.dataset.angle)===a)
  const r=a*Math.PI/180,d=height*(el.clientHeight<430?2.9:2.62)*Math.max(1,.85/camera.aspect)
  controls.target.set(0,height*.49,0)
  camera.position.set(d*Math.sin(r),height*.49+.15*d,d*Math.cos(r))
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
  $('play').textContent=playing?'Ⅱ':'▶'
  $('play').setAttribute('aria-label',playing?'一時停止':'再生')
 }
 $('play').onclick=()=>{if(t>=Number($('seek').max))t=0;pause(playing)}
 $('loop').onclick=()=>{loop=!loop;$('loop').setAttribute('aria-pressed',loop)}
 $('seek').oninput=()=>{pause(true);t=Number($('seek').value)}
 function bind(next,anim){
  const clip=createVRMAnimationClip(anim,next)
  if(!clip.tracks.length||!(clip.duration>0))throw Error('再生できる動きがありません')
  if(mixer){mixer.stopAllAction();mixer.uncacheRoot(actor.scene)}
  if(actor!==next){
   scene.remove(actor.scene)
   if(actor!==standard)VRMUtils.deepDispose(actor.scene)
   actor=next;scene.add(actor.scene)
   height=actor===standard?1.77:Math.max(.3,new T.Box3().setFromObject(actor.scene).max.y)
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
 return async bytes=>{
  const g=await loader.parseAsync(bytes.buffer,'')
  const anim=g.userData.vrmAnimations?.[0]
  if(!anim)throw Error('VRMAを読み戻せませんでした')
  bind(actor,anim);t=0;pause(false)
  if(!$('file').disabled)$('choose').disabled=false
 }
}

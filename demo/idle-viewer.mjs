// Idle VRMA comparison: the same avatar twice, side by side, each playing one .vrma
// the way XRift plays its locomotion clips (GLTFLoader + VRMAnimationLoaderPlugin +
// createVRMAnimationClip + AnimationMixer, LoopRepeat). Avatars load in the browser only.
// ?vrm=/vrm/a.vrm&left=/local-assets/official/standing_idle.vrma&right=/exports/vrma/standing_idle.vrma
// &fit=pose frames the posed copies; &cy=0.3&dist=1.2&gap=0.8 frames a low pose (crouch): camera target height, distance and spacing as fractions of the default.
import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm'
import {VRMAnimationLoaderPlugin,createVRMAnimationClip} from '@pixiv/three-vrm-animation'

const q=new URLSearchParams(location.search)
const ttm=q.get('preset')==='ttm'
let motionPanel=null
const motionSlots=[]
if(ttm){
 q.set('anims','local|会話,local|連打待ち')
 q.set('labels','below')
 if(!q.has('gap'))q.set('gap','1.14')
 q.delete('fit')
}
const crouch=q.get('preset')==='crouch'
if(crouch){
 if(!q.has('anims'))q.set('anims','/artifacts/crouch-idle.vrma|しゃがみ待機,/artifacts/crouch-walk.vrma|しゃがみ歩き')
 if(!q.has('fit'))q.set('fit','pose')
 if(!q.has('labels'))q.set('labels','below')
}
const view=document.getElementById('view'),panel=document.getElementById('panel')
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.outputColorSpace=THREE.SRGBColorSpace;view.append(renderer.domElement)
const scene=new THREE.Scene();scene.background=new THREE.Color(q.get('bg')??'#e9edf1')
const camera=new THREE.PerspectiveCamera(30,1,.05,50)
const controls=new OrbitControls(camera,renderer.domElement)
scene.add(new THREE.HemisphereLight('#ffffff','#8a8f99',1.6))
const sun=new THREE.DirectionalLight('#ffffff',1.8);sun.position.set(1.5,3,2.5);scene.add(sun)
const grid=new THREE.GridHelper(8,32,'#9aa4b0','#c9d0d8');scene.add(grid)

const loader=new GLTFLoader();loader.register(p=>new VRMLoaderPlugin(p));loader.register(p=>new VRMAnimationLoaderPlugin(p))
// &anims=url|label,url|label,... lines up any number of clips instead of left/right.
const slots=q.get('anims')?q.get('anims').split(',').map(x=>{const [url,label]=x.split('|');return {label:label??url.split('/').pop(),anim:null,url}}):[{label:q.get('leftLabel')??'いまの待機（本体）',anim:null,url:q.get('left')??'/local-assets/official/standing_idle.vrma'},{label:q.get('rightLabel')??'新しい待機（ポーズラボ）',anim:null,url:q.get('right')??'/exports/vrma/standing_idle.vrma'}]
const actors=[]
let box=null,vrmBytes=null,vrmName='',height=1.6,time=0,playing=true,clock=new THREE.Clock()

async function loadAnim(slot,src){const g=typeof src==='string'?await loader.loadAsync(src):await new Promise((res,rej)=>loader.parse(src,'',res,rej));slot.anim=g.userData.vrmAnimations?.[0]??null;slot.src=typeof src==='string'?src:'(file)'}
async function loadVrm(bytes,name){vrmBytes=bytes;vrmName=name;await rebuild()}
async function rebuild(){
 for(const a of actors){scene.remove(a.vrm.scene);VRMUtils.deepDispose(a.vrm.scene)}
 actors.length=0
 if(!vrmBytes)return
 for(let i=0;i<slots.length;i++){
  const g=await new Promise((res,rej)=>loader.parse(vrmBytes.slice(0),'',res,rej)),vrm=g.userData.vrm
  VRMUtils.rotateVRM0(vrm);vrm.scene.traverse(o=>{o.frustumCulled=false})
  scene.add(vrm.scene)
  const mixer=new THREE.AnimationMixer(vrm.scene)
  let action=null
  if(slots[i].anim){const clip=createVRMAnimationClip(slots[i].anim,vrm);action=mixer.clipAction(clip);action.setLoop(THREE.LoopRepeat,Infinity);action.play()}
  let idleAction=null
  if(crouch&&i===1&&action&&slots[0].anim){
   idleAction=mixer.clipAction(createVRMAnimationClip(slots[0].anim,vrm))
   idleAction.setEffectiveWeight(0).play()
  }
  const actor={vrm,mixer,action,idleAction,slot:slots[i]}
  if(ttm&&i===1)setupActions(actor)
  actors.push(actor)
 }
 // Height from the rest pose; place the two copies a shoulder-span apart.
 // Frame the whole avatar (big heads and hair included), from its bounding box at rest.
 box=new THREE.Box3().setFromObject(actors[0].vrm.scene)
 height=Math.max(.5,box.max.y*1.04)
 setView(q.get('view')??'front');apply()
}
function setupActions(actor){
 const {vrm,mixer}=actor
 mixer.stopAllAction()
 mixer.uncacheRoot(vrm.scene)
 actor.motion=motionSlots.map(s=>mixer.clipAction(createVRMAnimationClip(s.anim,vrm)).play())
 actor.action=actor.motion[0]
}
let idleWeight=0,transition=null
function apply(){
 for(const a of actors){
  const {action,idleAction,mixer,vrm}=a
  if(a.motion&&motionPanel){
   const p=motionPanel.sample()
   a.motion.forEach((track,i)=>{
    track.time=i===0?time%track.getClip().duration:p.time
    track.setEffectiveWeight(i===0?1-p.weight:i===p.slot?p.weight:0)
   })
   a.slot.label=p.label
   mixer.update(0)
   vrm.update(0)
   continue
  }
  if(idleAction){
   idleAction.setEffectiveWeight(idleWeight)
   action.setEffectiveWeight(1-idleWeight)
  }
  if(action)mixer.setTime(time)
  vrm.update(0)
 }
}
const VIEWS={front:[0,0,1],side:[1,0,0],three:[.75,0,.9],back:[0,0,-1],top:[0,1,.35],hands:[0,0,1]}
function setView(name){const d=new THREE.Vector3(...(VIEWS[name]??VIEWS.front)).normalize(),c=new THREE.Vector3(0,height*(name==='hands'?.42:Number(q.get('cy')??.52)),0),dist=height*(name==='hands'?1.05:2.25)*Number(q.get('dist')??1)*Math.max(1,actors.length/2)
 // The two copies stand a shoulder-span apart across the line of sight, so every view shows both.
 const right=new THREE.Vector3(d.z,0,-d.x).normalize();if(right.lengthSq()<1e-6)right.set(1,0,0)
 actors.forEach((a,i)=>a.vrm.scene.position.copy(right).multiplyScalar((i-(actors.length-1)/2)*Number(q.get('gap')??1)*Math.min(height*.8,Math.max(height*.55,(box?.max.x-box?.min.x||0)*1.1))))
 camera.position.copy(c).addScaledVector(d,dist);controls.target.copy(c);controls.update();currentView=name
 if(q.get('fit')==='pose'&&name!=='hands')fitPose(d)}
// &fit=pose: frame every copy as it is posed now (skinned vertices), so low or odd-shaped avatars all fit.
function fitPose(d){
 apply();const v=new THREE.Vector3(),b=new THREE.Box3()
 for(const a of actors){a.vrm.scene.updateMatrixWorld(true);a.vrm.scene.traverse(o=>{if(!o.isSkinnedMesh)return;const pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i+=5){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);b.expandByPoint(v)}})}
 if(b.isEmpty())return
 b.min.y=Math.min(b.min.y,0);if(q.get('labels')==='below')b.min.y-=(b.max.y-b.min.y)*.12
 const c=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3()),right=new THREE.Vector3(d.z,0,-d.x).normalize()
 const w=Math.abs(size.x*right.x)+Math.abs(size.z*right.z),h=size.y,t=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),m=Number(q.get('margin')??1.08)
 const dist=Math.max(h/2/t,w/2/(t*camera.aspect))*m+Math.abs(size.x*d.x)/2+Math.abs(size.z*d.z)/2
 camera.position.copy(c).addScaledVector(d,dist);controls.target.copy(c);controls.update()
}
let currentView='front'

// Arm angles off the vertical (avatar-independent after retargeting).
function armAngles(actor){
 const h=actor.vrm.humanoid,P=n=>h.getRawBoneNode(n).getWorldPosition(new THREE.Vector3()),out={}
 const fwd=new THREE.Vector3(0,0,1)
 for(const [side,sgn] of [['left',1],['right',-1]]){const s=P(side+'UpperArm'),e=P(side+'LowerArm'),w=P(side+'Hand'),u=e.clone().sub(s),f=w.clone().sub(e)
  out[side]={abd:Math.atan2(u.x*sgn,-u.y)*180/Math.PI,elbow:u.angleTo(f)*180/Math.PI}}
 return out
}
function ground(actor){
 const v=new THREE.Vector3();let lowest=Infinity;actor.vrm.scene.updateMatrixWorld(true)
 actor.vrm.scene.traverse(o=>{if(!o.isSkinnedMesh)return;const pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i+=3){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);if(v.y<lowest)lowest=v.y}})
 const h=actor.vrm.humanoid,f=['leftFoot','rightFoot'].map(n=>h.getRawBoneNode(n).getWorldPosition(new THREE.Vector3()))
 return {soleMm:lowest*1000,footMm:f.map(p=>p.y*1000),footXZmm:f.map(p=>[(p.x-actor.vrm.scene.position.x)*1000,(p.z-actor.vrm.scene.position.z)*1000])}
}
function info(){return {vrm:vrmName,height,time,view:currentView,slots:slots.map(s=>({label:s.label,src:s.src,loaded:!!s.anim})),actors:actors.map(a=>({label:a.slot.label,meta:a.vrm.meta?.metaVersion,arms:armAngles(a),ground:ground(a)}))}}

// --- panel ---------------------------------------------------------------
panel.innerHTML=`<h1>ポーズラボ  /  ループ比較</h1>
<nav class="row"><a href="idle.html">立ち待機</a><a href="idle.html?preset=crouch">しゃがみ待機と歩き</a><a href="idle.html?preset=ttm">日本語入力・連打</a></nav>
<p id="status" role="status">読み込み中…</p>
<label>アバター（VRM・ブラウザ内だけで読む）<input id="vrm" type="file" accept=".vrm"></label>
<details><summary>モーションを差し替える</summary><div id="files"></div></details>
<div class="row">${Object.keys(VIEWS).map(v=>`<button data-view="${v}">${{front:'正面',side:'横',three:'斜め',back:'後ろ',top:'上',hands:'手元'}[v]}</button>`).join('')}</div>
<div class="row"><button id="play">一時停止</button><input id="t" type="range" min="0" max="8" step="0.01" value="0"><span id="tv">0.00</span></div>
<div class="row" id="steps"></div><div id="out"></div>`
const $=id=>document.getElementById(id)
$('vrm').onchange=async e=>{const f=e.target.files[0];if(f)await loadVrm(await f.arrayBuffer(),f.name)}
function status(){
 const missing=slots.filter(s=>!s.anim).map(s=>s.label)
 $('status').textContent=missing.length?'未読込　'+missing.join('、')+(crouch?'。npm run pose -- crouch で作成後に再読み込み。':'。手元のVRMAを選べます。'):slots.map(s=>s.label+' '+Number(s.anim.duration.toFixed(2))+' 秒').join('　/　')
}
for(const [i,slot] of slots.entries()){
 const label=document.createElement('label'),input=document.createElement('input')
 label.textContent=slot.label
 input.id=['leftFile','rightFile'][i]??'file'+i
 input.type='file';input.accept='.vrma'
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return
  try{
   const next={}
   await loadAnim(next,await file.arrayBuffer())
   if(!next.anim)throw new Error()
   Object.assign(slot,next,{label:file.name})
   status();await rebuild()
  }catch{$('status').textContent='VRMAを読み込めませんでした'}
 }
 label.append(input);$('files').append(label)
}
function blend(weight){
 transition=null
 idleWeight=weight
 $('mix').value=String(weight)
 $('amount').textContent=Math.round(weight*100)+'%'
}
if(crouch&&slots.length===2){
 $('out').innerHTML='<label>右の歩きに待機を混ぜる <span id="amount">0%</span><input type="range" id="mix" min="0" max="1" step="0.01" value="0"></label><button id="toggle">止まる / 歩く</button><p>0.3秒の試作。足運びと手の位置を見比べます。XRift本体の補間時間は未確認です。</p>'
 $('mix').oninput=e=>{blend(+e.target.value);apply()}
 $('toggle').onclick=()=>{
  transition={start:idleWeight,end:idleWeight<.5?1:0,elapsed:0}
  playing=true;$('play').textContent='一時停止'
 }
}
function seek(t){
 motionPanel?.seek(t)
 if($('mix'))blend(idleWeight)
 time=t;playing=false;$('play').textContent='再生'
 $('t').value=String(t);$('tv').textContent=t.toFixed(2)
 apply();renderer.render(scene,camera);drawLabels()
}
if(crouch)for(const [name,t] of [['左足着地',0],['右足を運ぶ',.163],['右足着地',.325],['左足を運ぶ',.488]]){
 const button=document.createElement('button')
 button.textContent=name;button.onclick=()=>{if($('mix'))blend(0);seek(t)};$('steps').append(button)
}
panel.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view))
$('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'一時停止':'再生'}
$('t').oninput=e=>seek(+e.target.value)

const labelsEl=document.createElement('div');labelsEl.className='labels';view.append(labelsEl)
function drawLabels(){
 while(labelsEl.childElementCount>actors.length)labelsEl.lastChild.remove()
 const r=renderer.domElement.getBoundingClientRect()
 const below=q.get('labels')==='below'  // &labels=below: names under the feet (low poses would hide faces)
 for(const [i,a] of actors.entries()){const p=a.vrm.scene.position.clone().add(new THREE.Vector3(0,below?-height*.06:height*.98,0)).project(camera);const el=labelsEl.children[i]??document.createElement('div');if(!el.parentNode)labelsEl.append(el);const name=a.idleAction&&idleWeight>0?(idleWeight===1?'停止後':'切り替え中'):a.slot.label;if(el.textContent!==name)el.textContent=name;el.style.left=((p.x+1)/2*r.width)+'px';el.style.top=(below?r.height*.97:(1-p.y)/2*r.height)+'px'}
}
function resize(){const w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize()
function frame(){
 const dt=clock.getDelta()
 if(playing){
  time+=dt
  motionPanel?.step(dt)
  if(transition){
   const tr=transition
   tr.elapsed+=dt
   const u=Math.min(1,tr.elapsed/.3)
   blend(tr.start+(tr.end-tr.start)*u)
   if(u<1)transition=tr
  }
  apply();$('t').value=String(time%8);$('tv').textContent=(time%8).toFixed(2)}renderer.render(scene,camera);drawLabels();requestAnimationFrame(frame)}
frame()

// Close look at one hand from the outside front.
function focusHand(index,side='left'){const a=actors[index];if(!a)return;const h=a.vrm.humanoid.getRawBoneNode(side+'Hand').getWorldPosition(new THREE.Vector3()),s=side==='left'?1:-1
 const d=new THREE.Vector3(.55*s,.15,1).normalize();camera.position.copy(h).addScaledVector(d,height*.32);controls.target.copy(h);controls.update();renderer.render(scene,camera);drawLabels();currentView='hand-'+index+'-'+side}
window.__idle={info,setView,focusHand,setTime:seek,pause:()=>{playing=false},loadVrmUrl:async u=>{const r=await fetch(u);await loadVrm(await r.arrayBuffer(),u.split('/').pop())},ready:false}
if(ttm){
 panel.querySelector('details').hidden=true
 $('vrm').disabled=true
 $('status').textContent='左は会話中の姿勢、右は操作した結果です。'
 const {setupMotionPanel}=await import('./ttm-panel.mjs')
 try{
  motionPanel=await setupMotionPanel({
   ready:()=>actors.length===2,
   play(){playing=true;$('play').textContent='一時停止'},
   async load(buffer,index,label){
    const slot={label}
    await loadAnim(slot,buffer)
    if(!slot.anim)throw new Error('VRMAの読み戻しに失敗しました')
    motionSlots[index]=slot
    if(index<2)Object.assign(slots[index],slot)
    if(actors[1])setupActions(actors[1])
   }
  })
  $('vrm').disabled=false
 }catch(e){$('status').textContent=e.message}
}else for(const s of slots)await loadAnim(s,s.url).catch(e=>{console.warn('VRMA not loaded',s.url,e);s.anim=null})
if(!ttm)status()
if(q.get('vrm'))await window.__idle.loadVrmUrl(q.get('vrm'))
window.__idle.ready=true

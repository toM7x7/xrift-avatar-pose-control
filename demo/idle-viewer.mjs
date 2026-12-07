// Idle VRMA comparison: the same avatar twice, side by side, each playing one .vrma
// the way XRift plays its locomotion clips (GLTFLoader + VRMAnimationLoaderPlugin +
// createVRMAnimationClip + AnimationMixer, LoopRepeat). Avatars load in the browser only.
// ?vrm=/vrm/a.vrm&left=/local-assets/official/standing_idle.vrma&right=/exports/vrma/standing_idle.vrma
import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm'
import {VRMAnimationLoaderPlugin,createVRMAnimationClip} from '@pixiv/three-vrm-animation'

const q=new URLSearchParams(location.search)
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
const slots=[{label:q.get('leftLabel')??'いまの待機（本体）',anim:null,url:q.get('left')??'/local-assets/official/standing_idle.vrma'},{label:q.get('rightLabel')??'新しい待機（ポーズラボ）',anim:null,url:q.get('right')??'/exports/vrma/standing_idle.vrma'}]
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
  actors.push({vrm,mixer,action,slot:slots[i]})
 }
 // Height from the rest pose; place the two copies a shoulder-span apart.
 // Frame the whole avatar (big heads and hair included), from its bounding box at rest.
 box=new THREE.Box3().setFromObject(actors[0].vrm.scene)
 height=Math.max(.5,box.max.y*1.04)
 setView(q.get('view')??'front');apply()
}
function apply(){for(const a of actors){if(a.action){a.mixer.setTime(time%(a.action.getClip().duration||1))}a.vrm.update(0)}}
const VIEWS={front:[0,0,1],side:[1,0,0],three:[.75,0,.9],back:[0,0,-1],top:[0,1,.35],hands:[0,0,1]}
function setView(name){const d=new THREE.Vector3(...(VIEWS[name]??VIEWS.front)).normalize(),c=new THREE.Vector3(0,height*(name==='hands'?.42:.52),0),dist=height*(name==='hands'?1.05:2.25)
 // The two copies stand a shoulder-span apart across the line of sight, so every view shows both.
 const right=new THREE.Vector3(d.z,0,-d.x).normalize();if(right.lengthSq()<1e-6)right.set(1,0,0)
 actors.forEach((a,i)=>a.vrm.scene.position.copy(right).multiplyScalar((i-.5)*Math.min(height*.8,Math.max(height*.55,(box?.max.x-box?.min.x||0)*1.1))))
 camera.position.copy(c).addScaledVector(d,dist);controls.target.copy(c);controls.update();currentView=name}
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
panel.innerHTML=`<h1>待機モーションの比較</h1>
<label>アバター（VRM・ブラウザ内だけで読む）<input id="vrm" type="file" accept=".vrm"></label>
<label>左のVRMA<input id="leftFile" type="file" accept=".vrma"></label>
<label>右のVRMA<input id="rightFile" type="file" accept=".vrma"></label>
<div class="row">${Object.keys(VIEWS).map(v=>`<button data-view="${v}">${{front:'正面',side:'横',three:'斜め',back:'後ろ',top:'上',hands:'手元'}[v]}</button>`).join('')}</div>
<div class="row"><button id="play">一時停止</button><input id="t" type="range" min="0" max="8" step="0.01" value="0"><span id="tv">0.00</span></div>
<div id="labels"></div><pre id="out"></pre>`
const $=id=>document.getElementById(id)
$('vrm').onchange=async e=>{const f=e.target.files[0];if(f)await loadVrm(await f.arrayBuffer(),f.name)}
$('leftFile').onchange=async e=>{const f=e.target.files[0];if(f){await loadAnim(slots[0],await f.arrayBuffer());await rebuild()}}
$('rightFile').onchange=async e=>{const f=e.target.files[0];if(f){await loadAnim(slots[1],await f.arrayBuffer());await rebuild()}}
panel.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view))
$('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'一時停止':'再生'}
$('t').oninput=e=>{playing=false;$('play').textContent='再生';time=+e.target.value;apply()}

const labelsEl=document.createElement('div');labelsEl.className='labels';view.append(labelsEl)
function drawLabels(){
 labelsEl.innerHTML='';const r=renderer.domElement.getBoundingClientRect()
 for(const a of actors){const p=a.vrm.scene.position.clone().add(new THREE.Vector3(0,height*.98,0)).project(camera);const el=document.createElement('div');el.textContent=a.slot.label;el.style.left=((p.x+1)/2*r.width)+'px';el.style.top=((1-p.y)/2*r.height)+'px';labelsEl.append(el)}
}
function resize(){const w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize()
function frame(){const dt=clock.getDelta();if(playing){time+=dt;apply();$('t').value=String(time%8);$('tv').textContent=(time%8).toFixed(2)}renderer.render(scene,camera);drawLabels();requestAnimationFrame(frame)}
frame()

// Close look at one hand from the outside front.
function focusHand(index,side='left'){const a=actors[index];if(!a)return;const h=a.vrm.humanoid.getRawBoneNode(side+'Hand').getWorldPosition(new THREE.Vector3()),s=side==='left'?1:-1
 const d=new THREE.Vector3(.55*s,.15,1).normalize();camera.position.copy(h).addScaledVector(d,height*.32);controls.target.copy(h);controls.update();renderer.render(scene,camera);drawLabels();currentView='hand-'+index+'-'+side}
window.__idle={info,setView,focusHand,setTime:t=>{playing=false;time=t;apply();renderer.render(scene,camera);drawLabels()},pause:()=>{playing=false},loadVrmUrl:async u=>{const r=await fetch(u);await loadVrm(await r.arrayBuffer(),u.split('/').pop())},ready:false}
for(const s of slots)await loadAnim(s,s.url).catch(e=>{console.warn('VRMA not loaded',s.url,e);s.anim=null})
if(q.get('vrm'))await window.__idle.loadVrmUrl(q.get('vrm'))
window.__idle.ready=true

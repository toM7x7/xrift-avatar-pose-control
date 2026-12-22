// A small photo studio for the engine: loads avatars, applies engine poses, draws floor, shadow and overlays.
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm'
import {bodyFromVrm} from '../../../src/body/body.mjs'

export function applyPose(vrm,pose){
 const old=vrm.meta?.metaVersion==='0',h=vrm.humanoid
 for(const [b,q] of Object.entries(pose.q)){const n=h.getNormalizedBoneNode(b);if(n)old?n.quaternion.set(-q.x,q.y,-q.z,q.w):n.quaternion.copy(q)}
 const n=h.getNormalizedBoneNode('hips');old?n.position.set(-pose.hips.x,pose.hips.y,-pose.hips.z):n.position.copy(pose.hips)
}
export async function loadAvatar(data,name){
 const loader=new GLTFLoader().register(p=>new VRMLoaderPlugin(p))
 const gltf=await (typeof data==='string'?loader.loadAsync(data):loader.parseAsync(data,'')),vrm=gltf.userData.vrm
 VRMUtils.rotateVRM0(vrm);vrm.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;o.frustumCulled=false}})
 vrm.scene.updateMatrixWorld(true)
 return {vrm,body:bodyFromVrm(vrm,name),name}
}
function floorTexture(){
 const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d')
 g.fillStyle='#ffffff';g.fillRect(0,0,1024,1024);g.strokeStyle='rgba(40,60,80,.20)';g.lineWidth=5;g.strokeRect(0,0,1024,1024)
 g.strokeStyle='rgba(40,60,80,.09)';g.lineWidth=3;for(const v of [256,512,768]){g.beginPath();g.moveTo(v,0);g.lineTo(v,1024);g.moveTo(0,v);g.lineTo(1024,v);g.stroke()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=16;t.colorSpace=THREE.SRGBColorSpace;return t
}
export class Stage{
 constructor(canvas,{width=1920,height=1080,ratio=1,ink='#e9edf0',shadow=4096,reach=4}={}){
  this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});this.renderer.setPixelRatio(ratio);this.renderer.setSize(width,height,false)
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap
  const s=this.scene=new THREE.Scene();s.background=new THREE.Color(ink);s.fog=new THREE.Fog(ink,9,24)
  this.camera=new THREE.PerspectiveCamera(28,width/height,.05,80)
  s.add(new THREE.HemisphereLight('#ffffff','#cfd6dc',1.5))
  const sun=this.sun=new THREE.DirectionalLight('#fff6ea',1.9);sun.castShadow=true;sun.shadow.mapSize.set(shadow,shadow);sun.shadow.radius=5;sun.shadow.bias=-.0004;sun.shadow.normalBias=.012
  Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach*.9,bottom:-reach*.9,near:.5,far:16});s.add(sun,sun.target)
  const T=this.floorTex=floorTexture(),floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshBasicMaterial({map:T,color:ink}));T.repeat.set(80,80);floor.rotation.x=-Math.PI/2;s.add(floor)
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.ShadowMaterial({opacity:.30,color:'#33475a'}));shade.rotation.x=-Math.PI/2;shade.position.y=.001;shade.receiveShadow=true;s.add(shade)
  this.aim(new THREE.Vector3())
 }
 aim(p,dir=[2.6,6,3]){this.sun.target.position.copy(p);this.sun.position.copy(p).add(new THREE.Vector3(...dir))}
 size(w,h,ratio=1){this.renderer.setPixelRatio(ratio);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()}
 look(from,to,fov=28){this.camera.fov=fov;this.camera.position.set(...from);this.camera.lookAt(...to);this.camera.updateProjectionMatrix()}
 render(){this.renderer.render(this.scene,this.camera)}
}
/** One avatar on stage: a group that travels, holding the avatar in its own body frame. */
export class Actor{
 constructor(stage,avatar){this.group=new THREE.Group();this.avatar=avatar;this.vrm=avatar.vrm;this.body=avatar.body;this.group.add(avatar.vrm?avatar.vrm.scene:avatar.group);stage.scene.add(this.group)}
 place(x,z,heading=0){this.group.position.set(x,0,z);this.group.rotation.y=heading;return this}
 pose(p,dt=0){if(!this.vrm)return this.avatar.pose(p);applyPose(this.vrm,p);this.group.updateMatrixWorld(true);this.vrm.update(dt)}
 settle(){this.vrm?.springBoneManager?.reset()}
}

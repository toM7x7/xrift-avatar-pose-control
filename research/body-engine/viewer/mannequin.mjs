// The plain clay figure: a skinned mesh on the standard body, driven by the same {hips, q} as any avatar.
// Left limbs are tinted blue and right limbs orange, so that legs stay readable from the side.
import * as THREE from 'three'
import {PARENT,forward,standardBody} from '../../../src/body/body.mjs'
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
export const TINT={trunk:'#e8e4dc',left:'#6fa3cf',right:'#e59463'}
/** `fit`: another adult body whose bone lengths the figure should take after binding. */
export function mannequin(data,{tint=TINT,material,fit}={}){
 const body=standardBody(),group=new THREE.Group(),bones={},T=forward(body,{hips:body.hips,q:{}})
 for(const n of data.bones){const b=bones[n]=new THREE.Bone();b.name=n}
 for(const n of data.bones){const core=n.replace(/[01]$/,''),p=PARENT[core];bones[n].position.copy(p?body.bones[core].offset:body.hips);(p?bones[p]:group).add(bones[n])}
 const set=q=>{for(const n of body.order)if(q[n])bones[n].quaternion.copy(q[n]);else bones[n].quaternion.identity()
  // Twist helpers: the upper arm turns gradually from the shoulder, the forearm from the elbow.
  for(const s of ['left','right'])for(const b of ['UpperArm','LowerArm']){const k=bones[s+b].quaternion,a=Math.atan2(k.x*Math.sign(k.w||1),Math.abs(k.w)),un=x=>k.clone().multiply(new THREE.Quaternion(-Math.sin(a*x),0,0,Math.cos(a*x)));bones[s+b+'0'].quaternion.copy(un(1));bones[s+b+'1'].quaternion.copy(un(.5))}}
 const bind={};for(const n in data.bind)bind[n]=new THREE.Quaternion().fromArray(data.bind[n]);set(bind);group.updateMatrixWorld(true)
 const list=data.bones.map(n=>bones[n]),skeleton=new THREE.Skeleton(list),mat=material??new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0})
 const col=Object.fromEntries(Object.entries(tint).map(([k,v])=>[k,new THREE.Color(v)])),limb=n=>/^(left|right)(UpperArm|LowerArm|Hand|UpperLeg|LowerLeg|Foot|Toes|Thumb|Index|Middle|Ring|Little)/.exec(n)?.[1]
 for(const p of data.parts){const g=new THREE.BufferGeometry(),i16=new Int16Array(bytes(p.position).buffer),si=bytes(p.skinIndex),sw=bytes(p.skinWeight),pos=new Float32Array(i16.length),c=new Float32Array(i16.length)
  for(let i=0;i<i16.length;i++)pos[i]=i16[i]*data.scale
  for(let v=0;v<p.count;v++){const k={trunk:0,left:0,right:0};for(let j=0;j<4;j++)k[limb(data.bones[si[v*4+j]])??'trunk']+=sw[v*4+j]/255;const o=v*3;c[o]=c[o+1]=c[o+2]=0;for(const t in k){c[o]+=col[t].r*k[t];c[o+1]+=col[t].g*k[t];c[o+2]+=col[t].b*k[t]}}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(bytes(p.normal).buffer),4,true));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(p.index).buffer),1))
  const m=new THREE.SkinnedMesh(g,mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;group.add(m);m.bind(skeleton,new THREE.Matrix4())}
 if(fit)for(const n of data.bones){const core=n.replace(/[01]$/,'');if(PARENT[core]&&fit.bones[core])bones[n].position.copy(fit.bones[core].offset)}
 return {body:fit??body,group,bones,name:'mannequin',pose(p){bones.hips.position.copy(p.hips);set(p.q);group.updateMatrixWorld(true)}}
}

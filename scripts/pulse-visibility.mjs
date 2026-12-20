// Compare the wrist silhouette with actual animated head and hair
// triangles in a fixed orthographic view. No pixels, textures or model
// identifiers leave the machine. This complements the 3D clearance test.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {AnimationMixer,Box3,LoopOnce,Vector3} from 'three'
import {localRig} from './local-rig.mjs'
import {bindVerified} from './rig-clip.mjs'
import {flipProfile} from '../service/flip-fit.mjs'
import {pulseShots} from './pulse-gallery.mjs'
const {vrm,unpack}=await localRig()
const height=new Box3().setFromObject(vrm.scene).max.y
const profile=flipProfile(vrm,height)
const raw=s=>vrm.humanoid.getRawBoneNode(s)
const head=raw('head')
const size=320,scale=size/(1.72*height)
const groups=new Map()
head.traverse(b=>groups.set(b,1))
for(const [i,side] of ['left','right'].entries()){
 const hand=raw(side+'Hand')
 hand?.traverse(b=>groups.set(b,2+i))
 groups.set(raw(side+'LowerArm'),4+i)
}
const surfaces=[],counts=[0,0,0,0,0,0]
vrm.scene.traverseVisible(mesh=>{
 if(!mesh.isSkinnedMesh)return
 const {skinIndex:j,skinWeight:w}=mesh.geometry.attributes
 if(!w||!j)return
 const nodes=mesh.skeleton.bones.map(b=>groups.get(b)??0)
 if(!nodes.some(Boolean))return
 const tags=Array.from({length:j.count},(_,n)=>{
  let best=.28,g=0
  for(let k=0;k<4;k++)if(w.getComponent(n,k)>best){
   best=w.getComponent(n,k)
   g=nodes[j.getComponent(n,k)]
  }
  return g
 })
 const indices=mesh.geometry.index?.array??tags.map((_,i)=>i)
 const vertices=new Map(),faces=[]
 const point=i=>{
  if(!vertices.has(i))vertices.set(i,{i,p:new Vector3(),screen:new Vector3()})
  return vertices.get(i).screen
 }
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2]
  const g=tags[a]===tags[b]||tags[a]===tags[c]?tags[a]:tags[b]===tags[c]?tags[b]:0
  if(!g)continue
  faces.push([g,point(a),point(b),point(c)])
  counts[g]++
 }
 if(faces.length)surfaces.push({mesh,vertices:Array.from(vertices.values()),faces})
})
function render(buffer,a,b,c){
 const bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y
 const det=bx*cy-by*cx
 if(Math.abs(det)<1e-8)return
 const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))),x1=Math.min(size-1,Math.floor(Math.max(a.x,b.x,c.x)))
 const y0=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y))),y1=Math.min(size-1,Math.floor(Math.max(a.y,b.y,c.y)))
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const u=((x-a.x)*cy-(y-a.y)*cx)/det
  const v=((y-a.y)*bx-(x-a.x)*by)/det
  if(u<0||v<0||u+v>1)continue
  const z=(1-u-v)*a.z+u*b.z+v*c.z
  if(z>buffer[y*size+x])buffer[y*size+x]=z
 }
}
const look=new Float32Array(size*size),palm=new Float32Array(size*size)
function project(angle,lead){
 const t=angle*Math.PI/180
 const z=new Vector3(Math.sin(t),.12,Math.cos(t)).normalize()
 const x=new Vector3(Math.cos(t),0,-Math.sin(t))
 const y=z.clone().cross(x)
 const limb=counts[lead+2]>3?lead+2:lead+4
 assert.ok(counts[limb]&&counts[1])
 look.fill(-Infinity);palm.fill(-Infinity)
 for(const {vertices,faces} of surfaces){
  for(const {p,screen} of vertices)screen.set(size/2+p.dot(x)*scale,size/2+p.dot(y)*scale,p.dot(z))
  for(const [g,a,b,c] of faces)if(g===1||g===limb)render(g===1?look:palm,a,b,c)
 }
 let area=0,out=0,shown=0
 for(let i=0;i<palm.length;i++)if(Number.isFinite(palm[i])){
  area++
  if(!Number.isFinite(look[i]))out++
  if(palm[i]>look[i])shown++
 }
 assert.ok(area>0)
 return [Math.round(100*shown/area),Math.round(100*out/area),area]
}
const args=process.argv.slice(2)
const use=args.includes('--fit')
const second=args.includes('--other')
const rows=pulseShots()
const takes=args.filter(s=>/^\d+$/.test(s)).map(Number)
const input=args.find(s=>s.startsWith('--source='))?.slice(9)
if(input)assert.match(input,/^[a-z0-9-]+$/)
for(const n of takes.length?takes:rows.map((_,i)=>i+1)){
 const {intent,seconds,phases}=rows[n-1]
 const source=input?'artifacts/director-photos/'+input:'artifacts/air/pulse-model-quick'
 const bytes=readFileSync(source+'/'+String(n).padStart(2,'0')+'.vrma')
 const {clip,fit,restore}=await bindVerified(vrm,unpack,bytes,intent,use,profile)
 const mixer=new AnimationMixer(vrm.scene)
 const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
 action.paused=true;action.clampWhenFinished=true
 const lead=intent.hand1==='left'?0:1
 for(const [i,label] of phases.entries()){
  if(!['歓喜','停止','手首が落ちる','手が垂れる','手を振る','復帰','巻き戻る','得意げ'].includes(label))continue
  action.time=seconds[i];mixer.update(0);vrm.update(0);vrm.scene.updateMatrixWorld(true)
  const pivot=head.getWorldPosition(new Vector3())
  for(const {mesh,vertices} of surfaces)for(const {i,p} of vertices)mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).sub(pivot)
  const sample=[0,lead?-35:35,lead?35:-35].map(a=>project(a,second?1-lead:lead))
  console.log(JSON.stringify({n,i:i+1,label,fit:!!fit,sample}))
 }
 mixer.stopAllAction()
 mixer.uncacheRoot(vrm.scene)
 restore()
}

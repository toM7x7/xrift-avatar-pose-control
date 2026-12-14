// Official SprongMotion export, cm, Y up, +Z forward, +X anatomical left.
// FK uses the BVH offsets, not the lengths of the destination avatar.
import {Vector3} from 'three'
import {BVHLoader} from 'three/addons/loaders/BVHLoader.js'
import {DEG,eulerYXZ} from './math.mjs'
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const rad=v=>v/DEG
const angle=(a,b)=>rad(Math.acos(clamp(a.dot(b),-1,1)))
const sides=['l','r']
export function traceBvh(text){
 if(typeof text!=='string'||text.length>500000||!text.startsWith('HIERARCHY')||
    !text.includes('ROOT pelvis')||!/Frames:\s+60\s+Frame Time:\s+0\.05(?:0*)\s/.test(text))throw Error('BVHの形式が異なります')
 const {skeleton,clip}=new BVHLoader().parse(text)
 const root=skeleton.bones[0]
 const bones=new Map(skeleton.bones.map(b=>[b.name,b]))
 const targets=clip.tracks.map(t=>{
  const [name,prop]=t.name.split('.')
  if(!bones.has(name)||t.times.length!==60||!t.values.every(Number.isFinite))throw Error('BVHの関節を読み取れません')
  return [bones.get(name)[prop],t.values,t.getValueSize()]
 })
 const pos=k=>bones.get(k).getWorldPosition(new Vector3())
 const frames=[]
 for(let i=0;i<60;i++){
  for(const [v,values,n] of targets)v.fromArray(values,i*n)
  root.updateMatrixWorld(true)
  const pelvis=pos('pelvis'),axis=pos('neck').sub(pelvis).normalize()
  const shoulders=pos('l_shoulder').sub(pos('r_shoulder')).normalize()
  const yaw=rad(Math.atan2(-shoulders.z,shoulders.x))
  axis.applyQuaternion(eulerYXZ(-yaw,0,0))
  const pitch=rad(Math.atan2(axis.z,axis.y)),roll=rad(Math.atan2(-axis.x,axis.y))
  const local=eulerYXZ(yaw,pitch,roll).invert()
  const gaze=pos('head').sub(pos('neck')).normalize().applyQuaternion(local)
  const data=[yaw,pitch,roll,rad(Math.atan2(gaze.x,gaze.z)),rad(-Math.asin(clamp(gaze.y,-1,1)))]
  for(const side of sides){
   const shoulder=pos(side+'_shoulder'),elbow=pos(side+'_elbow'),wrist=pos(side+'_wrist')
   const upper=elbow.clone().sub(shoulder).normalize().applyQuaternion(local)
   const lower=wrist.sub(elbow).normalize().applyQuaternion(local)
   const d=side==='l'?1:-1
   data.push(rad(Math.acos(clamp(-upper.y,-1,1))),rad(Math.atan2(upper.z,Math.max(.12,d*upper.x))),angle(upper,lower))
  }
  frames.push({data,root:pelvis.toArray(),ankles:sides.map(s=>pos(s+'_ankle').toArray())})
 }
 return frames
}

export function sourceStats(frames){
 const xyz=frames.map(f=>f.root)
 const range=v=>Math.max(...v)-Math.min(...v)
 const travel=xyz.map(([x,,z])=>Math.hypot(x-xyz[0][0],z-xyz[0][2]))
 const maxDelta=selector=>Math.max(...frames.slice(1).map((f,i)=>Math.abs(selector(f)-selector(frames[i]))))
 return {driftCm:Math.max(...travel),jumpCm:range(xyz.map(v=>v[1])),
  yawStep:maxDelta(f=>f.data[0]),pitch:range(frames.map(f=>f.data[1])),
  roll:range(frames.map(f=>f.data[2])),
  arm:Math.max(...[5,8].map(k=>range(frames.map(f=>f.data[k]))))}
}

// Represent a generated motion as anatomy-relative channels. Keep the
// underlying lab support, flight, contact times and hand selection intact.
export function toTrack(frames){
 if(frames.length!==60||frames.some(f=>f.data.length!==11||!f.data.every(Number.isFinite)))throw Error('軌道が不正です')
 const raw=frames.map(f=>f.data.slice())
 for(let i=1;i<raw.length;i++)for(const k of [0,3]){
  raw[i][k]-=360*Math.round((raw[i][k]-raw[i-1][k])/360)
 }
 const widths=[28,32,20,32,22,160,65,122,160,65,122]
 const base=raw[0]
 const rows=raw.map(row=>row.map((v,k)=>{
  if(k<5)v-=base[k]
  return clamp(v,k===5||k===8?14:k===7||k===10?18:-widths[k],widths[k])
 }))
 // Symmetric smoothing leaves the action at its original frame.
 return rows.map((row,i)=>row.map((_,k)=>{
  const w=[1,4,7,10,12,10,7,4,1]
  return w.reduce((n,x,j)=>n+x*rows[clamp(i+j-4,0,59)][k],0)/56
 }))
}

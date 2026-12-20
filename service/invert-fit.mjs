// Fit a copy of the normalized clip on the selected avatar only. Measure
// soles during the toe roll and wrists during load transfer, since the same
// hips height can correspond to very different arm and leg proportions.
import {Vector3,Quaternion} from 'three'
import {heightProbe} from './skin-height.mjs'
import {invertLift} from '../src/authoring/invert.mjs'

const point=b=>b.getWorldPosition(new Vector3())
const sides=['left','right']
const ease=t=>t<=0?0:t>=1?1:t*t*t*(10-15*t+6*t*t)

function surfaceProbe(vrm){
 const classes=new Map()
 const raw=k=>vrm.humanoid.getRawBoneNode(k)
 for(const [i,s] of sides.entries()){
  raw(s+'Hand')?.traverse(n=>classes.set(n,i))
  for(const name of ['Foot','Toes'])classes.set(raw(s+name),i+2)
 }
 classes.set(raw('head'),4)
 classes.delete(null)
 classes.delete(undefined)
 const bins=[]
 vrm.scene.traverseVisible(m=>{
  if(!m.isSkinnedMesh)return
  const {skinIndex:ids,skinWeight:w}=m.geometry.attributes
  if(!ids||!w)return
  const group=m.skeleton.bones.map(n=>classes.get(n)??5)
  const sets=Array.from({length:6},()=>[])
  for(let i=0;i<w.count;i++){
   let hi=.28,k=5
   for(let j=0;j<4;j++){
    const a=w.getComponent(i,j)
    if(a>hi){hi=a;k=group[ids.getComponent(i,j)]??5}
   }
   sets[k].push(i)
  }
  bins.push(heightProbe(m,sets))
 })
 return function measure(indices){
  const low=Array(6).fill(Infinity)
  vrm.humanoid.update()
  vrm.scene.updateMatrixWorld(true)
  for(const measure of bins)measure(low,indices)
  return low
 }
}

export function fitInvert(vrm,clip,step,mixer,action,match,chain,steps=[step]){
 const bone=k=>vrm.humanoid.getNormalizedBoneNode(k)
 const hip=bone('hips'),hands=sides.map(k=>bone(k+'Hand'))
 const track=clip.tracks.find(t=>t.name===hip?.name+'.position')
 const rest=vrm.humanoid.normalizedRestPose.hips.position[1]
 if(!hip||!hands.every(Boolean)||!track||!(rest>.05)||track.times.length!==Math.round(clip.duration*60)+1)return
 const flight=step.gravity
 const shape=flight?.press.invert??step.invert
 const {up,stay}=shape
 const first=Math.round(step.start*60),last=Math.round((step.start+step.length+(flight?.save??0))*60)
 const release=flight?first+Math.round(flight.take*60):last
 const entire=first===0&&last===track.times.length-1
 const phase=i=>Math.min((i-first)/(60*up),flight?1:(last-i)/(60*up),1)
 const sample=t=>{action.time=t;mixer.update(0)}
 const move=(i,delta)=>({track,name:'hips',i,position:hip.parent.worldToLocal(point(hip).add(delta))})
 const mid=()=>point(hands[0]).lerp(point(hands[1]),.5)
 const legs=sides.map(side=>chain(vrm,clip,side,'feet'))
 const toes=sides.map(side=>bone(side+'Toes'))
 // The preceding take can leave hair or a tail bent across the head.
 // Compute the correction from the rig at rest, independent of playback.
 vrm.springBoneManager?.reset()
 const probe=surfaceProbe(vrm)
 // Both sides of a splice use the same neutral height. A single
 // non-flying handstand can keep its original symmetric ankle solve.
 const neutral=!!flight||!entire
 let restLift=0

 // In a release the wrists stop being anchors. Keep the measured offset
 // through liftoff, give way to flight, and match the soles on arrival.
 function land(changes,from,floating){
  if(!flight)return
  const contact=release+Math.round(60*flight.duration)
  const samples=[]
  const count=Math.max(21,Math.ceil((last-contact)/(floating?7:3)))
  for(let j=0;j<=count;j++){
   sample((contact+(last-contact)*j/count)/60)
   const low=Math.min(...probe(floating?[0,1,2,3,4,5]:[2,3]))
   // A hovering avatar may have a very high neutral lower surface.
   // Lifting is allowed, lowering it onto the floor changes the loop.
   samples.push(Number.isFinite(low)?floating?Math.max(0,.009-low):.001-low:0)
  }
  const pins=[]
  if(!floating&&flight.save){
   sample(contact/60)
   for(const leg of legs)pins.push(point(leg.nodes[2]).add(new Vector3(0,samples[0],0)))
  }
  const extra=[]
  if(floating){
   const n=Math.ceil(flight.duration*18)
   for(let j=0;j<=n;j++){
    sample((release+(contact-release)*j/n)/60)
    const y=Math.min(...probe([0,1,2,3,4,5]))
    extra.push(Math.max(0,.024-y))
   }
  }
  function at(list,s){
   const p=Math.max(0,Math.min(1,s))*(list.length-1),i=Math.min(list.length-2,Math.floor(p))
   return list[i]+(list[i+1]-list[i])*(p-i)
  }
  for(let i=release+1;i<=last;i++){
   sample(i/60)
   const u=(i-release)/(contact-release)
   const delta=from.clone().multiplyScalar(1-ease((u-.08)/.36))
   const sole=at(samples,(i-contact)/(last-contact))
   if(floating&&u<1)delta.y=Math.max(delta.y,at(extra,u)*ease(u/.08))
   const blend=ease((u-.76)/.24)
   delta.y+=blend*(sole-delta.y)
   if(i===last)delta.y=restLift
   changes.push(move(i,delta))
   if(!pins.length||i<=contact||i===last)continue
   // The two legs compress unequally when the actor sways. A single
   // root-height adjustment would leave the lighter foot in the air.
   const weight=ease((i-contact)/4)*ease((last-i)/10)
   for(const [k,leg] of legs.entries()){
    const now=point(leg.nodes[2])
    const end=now.lerp(pins[k].clone().sub(delta),weight)
    const solution=match(leg.nodes,end)
    if(!solution)return false
    for(const [j,q] of solution.entries()){
     const track=leg.tracks[j],name=leg.names[j]
     const old=new Quaternion().fromArray(track.values,i*4)
     if(q.dot(old)<0)q.set(-q.x,-q.y,-q.z,-q.w)
     if(!(q.angleTo(old)<.42))return false
     changes.push({name,track,i,q})
    }
   }
  }
 }
 sample(step.start+up)
 const low=probe([0,1,4])
 const handY=Math.min(low[0],low[1])
 const reachable=legs.every(Boolean)&&Number.isFinite(handY)&&Math.abs(low[0]-low[1])<.009&&
  Math.abs(handY)<rest*.2&&low[4]-handY>rest*.07
 // Some avatars have no feet or fingers, or a head which protrudes
 // beyond the outstretched arms. Keep them afloat rather than using the
 // head as the point of support. The UI identifies this separately.
 function hovering(){
  const count=Math.ceil(up*20)
  const pad=[]
  for(let j=0;j<=count;j++){
   sample(step.start+up*j/count)
   const y=Math.min(...probe([0,1,2,3,4,5]))
   if(!Number.isFinite(y))return
   pad.push(Math.max(0,.019-y)*ease(6*j/count))
  }
  const changes=[]
  for(let i=first+1;i<(flight?release+1:last);i++){
   const s=phase(i),k=Math.min(count-1,Math.floor(count*s))
   const offset=pad[k]+(pad[k+1]-pad[k])*(count*s-k)
   if(offset){
    sample(i/60)
    changes.push(move(i,new Vector3(0,offset,0)))
   }
  }
  land(changes,new Vector3(0,pad.at(-1),0),true)
  return changes.length?{changes,floating:true}:undefined
 }
 if(!reachable)return hovering()
 const target=mid()
 target.y+=.00145-handY
 sample(step.start+.57*up)
 target.z=mid().z
 sample(step.start+.43*up)
 const entry=target.clone().sub(mid())
 const pins=legs.map((leg,k)=>toes[k]?point(toes[k]):point(leg.nodes[2]))
 const soles=[]
 for(const s of [0,.10,.18,.26,.30,.34,.39,.43,.45,.46,...Array.from({length:21},(_,i)=>.465+.00775*i)]){
  sample(step.start+up*s)
  const floor=probe([2,3])
  if(!floor.slice(2,4).every(y=>Math.abs(y)<.1*rest))return hovering()
  soles.push({s,dy:[.001-floor[2],.001-floor[3]],move:legs.map((leg,k)=>{
   const delta=pins[k].clone().sub(point(toes[k]??leg.nodes[2]))
   return delta.setY(0)
  })})
 }
 const changes=[]
 if(neutral){
  restLift=Math.min(...soles[0].dy)
  if(!entire&&steps.find(s=>s.gravity||s.invert)===step){
   // Carry the standing reference into adjacent uncorrected beats.
   // Leave other custom contact passes in charge of their own peaks.
   const planted=new Set(['proud','turn','scratch','tilt','wave','bow','clap','nod','shock','cheer','sad','curtain'])
   for(const [j,other] of steps.entries()){
    if(other.invert||other.gravity||steps[j-1]?.gravity?.save)continue
    const lo=Math.round(60*other.start),hi=Math.round(60*(other.start+other.length))
    const stance=other.row.every(id=>planted.has(id))
    // A jump already has its own flight curve. Move the reference
    // plane by the standing offset without pinning its feet in flight.
    const jump=other.row.includes('jump')
    const n=stance?Math.ceil((hi-lo)/4):1
    const offsets=[]
    for(let k=0;k<=n;k++){
     if(!k||k===n){offsets.push(restLift);continue}
     sample((lo+(hi-lo)*k/n)/60)
     const low=Math.min(...probe([2,3]))
     offsets.push(Math.abs(low)<.06*rest?.001-low:restLift)
    }
    for(let i=lo;i<=hi;i++){
     const u=(i-lo)*n/(hi-lo),a=Math.min(n-1,Math.floor(u))
     const h=jump?restLift:stance?offsets[a]+(offsets[a+1]-offsets[a])*(u-a):
      restLift*ease(1-Math.min(i-lo,hi-i)/15)
     if(!h)continue
     sample(i/60)
     changes.push(move(i,new Vector3(0,h,0)))
    }
   }
  }
 }
 const previous=new Map()
 for(let i=first;i<=release;i++){
  const s=phase(i),time=i/60
  sample(time)
  const lift=invertLift(shape,(time-step.start-up)/stay)*rest/.95
  const delta=s<.43?entry.clone().multiplyScalar(ease((s-.25)/.18)):target.clone().sub(mid())
  delta.y+=lift+restLift*ease((.245-s)/.11)
  changes.push(move(i,delta))
  const legWeight=(neutral?ease(s/.12):1)*ease((.765-s)/.14)
  if(!legWeight)continue
  const j=soles.findIndex((o,k)=>k&&o.s>=s)
  const a=soles[j<0?soles.length-2:j-1],b=soles[j<0?soles.length-1:j],t=Math.min(1,(s-a.s)/(b.s-a.s))
  for(const [k,leg] of legs.entries()){
   const offset=a.move[k].clone().lerp(b.move[k],t).setY(a.dy[k]+t*(b.dy[k]-a.dy[k]))
   const end=point(leg.nodes[2]).addScaledVector(offset.sub(delta),legWeight)
   const solution=match(leg.nodes,end)
   if(!solution)return hovering()
   for(const [n,q] of solution.entries()){
    const track=leg.tracks[n],name=leg.names[n],prev=previous.get(name)
    const original=new Quaternion().fromArray(track.values,i*4)
    if(q.dot(original)<0)q.set(-q.x,-q.y,-q.z,-q.w)
    if(!Number.isFinite(q.x)||prev&&prev.i===i-1&&prev.q.angleTo(q)>.35)return hovering()
    changes.push({track,name,i,q})
    previous.set(name,{q,i})
   }
  }
 }
 if(flight){
  sample(release/60)
  if(land(changes,target.clone().sub(mid()),false)===false)return hovering()
 }
 return {changes}
}

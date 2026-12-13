import {Vector3} from 'three'

// This probe is for the uniformly scaled detailed fixture, not arbitrary VRM
// skins. Each box vertex is bound to exactly one bone. Keep its actual bind
// coordinates, including the separate skinned head mesh and finger segments.
export function floorProbes(rig){
 const groups=new Map()
 rig.mesh.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const {position,skinIndex,skinWeight}=m.geometry.attributes
  for(let i=0;i<position.count;i++){
   if(skinWeight.getX(i)!==1)throw Error('Floor probes expect rigid boxes')
   const j=skinIndex.getX(i),bone=m.skeleton.bones[j]
   const p=new Vector3().fromBufferAttribute(position,i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[j])
   if(!groups.has(bone))groups.set(bone,new Map())
   groups.get(bone).set(p.toArray().join(),p)
  }
 })
 return [...groups].map(([bone,points])=>({bone,points:[...points.values()]}))
}

// A conservative footprint between the toe joints and the underside of the
// shins. Never count the hands as support, even at the deepest point. Only
// valid together with the checks that both knees and toes stay planted.
export function dogezaContact(rig){
 const probes=floorProbes(rig),first={},stats={}
 const sides=['left','right']
 function record(key,value,t,limit,min=false){
  if(!Number.isFinite(value))throw Error('Invalid floor metric '+key)
  if(!stats[key]||(min?value<stats[key].value:value>stats[key].value)){
   const status=(min?value>=limit:value<=limit)?'pass':'fail'
   stats[key]={metric:key,value,limit,at:t,status}
  }
 }
 function measure(frame,result,t){
  rig.mesh.updateWorldMatrix(true,true)
  const y={},ground=result.groundY
  let floor=Infinity
  for(const {bone,points} of probes){
   const m=bone.matrixWorld.elements
   let bottom=Infinity
   for(const p of points)bottom=Math.min(bottom,m[1]*p.x+m[5]*p.y+m[9]*p.z+m[13])
   y[bone.name]=(bottom-ground)*1000
   floor=Math.min(floor,y[bone.name])
  }
  record('floorPenetrationMm',Math.max(0,-floor),t,2)
  record('headClearanceMm',y.head,t,0,true)
  let front=Infinity,back=-Infinity,half=Infinity
  for(const side of sides){
   const knee=rig.bones[side+'LowerLeg'].localToWorld(new Vector3(0,0,.055))
   const toe=rig.skeleton.getBoneByName(side+'Toes').getWorldPosition(new Vector3())
   first[side]??=knee.clone()
   record('kneeDriftMm',knee.distanceTo(first[side])*1000,t,2)
   record('kneeGapMm',Math.abs(y[side+'LowerLeg']),t,3)
   record('toeGapMm',Math.abs(y[side+'Toes']),t,2)
   if(frame.layers.breath===1){
    const fingers=['Thumb','Index','Middle','Ring','Little'].map(f=>y[side+f+'Distal'])
    record('fingerGapMm',Math.abs(Math.min(...fingers)),t,3)
    record('palmGapMm',Math.abs(y[side+'Hand']),t,15)
   }
   front=Math.min(front,knee.z);back=Math.max(back,toe.z)
   half=Math.min(half,Math.abs(toe.x),Math.abs(knee.x))
  }
  const [x,,z]=result.com
  result.comMarginMm=Math.min(front-z,z-back,half-Math.abs(x))*1000
 }
 function report(e){
  if(!stats.palmGapMm)throw Error('Missing dogeza floor hold')
  const added=Object.values(stats)
  e.verdicts.push(...added)
  const scored=e.verdicts.filter(v=>v.status!=='n/a')
  e.score=scored.filter(v=>v.status==='pass').length+'/'+scored.length
  return Object.fromEntries(added.map(v=>[v.metric,v.value]))
 }
 return {measure,report}
}

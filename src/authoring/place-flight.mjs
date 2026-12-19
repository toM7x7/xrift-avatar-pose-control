// Apply a rigid displacement after IK. Translating individual feet during
// an inversion would ask the leg solver to bend through the floor.
import {Vector3,Quaternion} from 'three'
import {worldQuaternionOf} from '../world.mjs'
import {eulerYXZ,setWorldPosition,setWorldRotation} from './math.mjs'

// Each launch key belongs to one rig. Store its centre in body metres,
// independently of the host's position, heading, scale and sampling order.
const centres=new WeakMap()
export function launchCentre(launch,k,measure){
 if(!centres.has(launch))centres.set(launch,new Vector3(...measure()).divideScalar(k))
 return centres.get(launch)
}

export function placeFlight(rig,flight,result,{k,origin,heading,feet,groundY,anchor}){
 const {rise,yaw,pitch}=flight
 const com=new Vector3(...result.com)
 const target=anchor.clone().multiplyScalar(k).applyQuaternion(heading).add(origin)
 if(flight.align)target.lerp(com,flight.align)
 target.y+=rise*k
 if(flight.side)target.add(new Vector3(flight.side*k,0,0).applyQuaternion(heading))
 const local=eulerYXZ(yaw,pitch,flight.bank??0)
 // Apply a roll along the pilot's own axis, then pitch into horizontal flight.
 if(flight.roll)local.multiply(eulerYXZ(flight.roll))
 const turn=heading.clone().multiply(local).multiply(heading.clone().invert())
 const move=p=>p.sub(com).applyQuaternion(turn).add(target)
 const transform=xyz=>move(new Vector3(...xyz)).toArray()
 const hips=rig.bones.hips
 const q=worldQuaternionOf(hips,new Quaternion()).premultiply(turn)
 result.hipsWorld=transform(result.hipsWorld)
 result.headWorld=transform(result.headWorld)
 setWorldPosition(hips,new Vector3(...result.hipsWorld))
 setWorldRotation(hips,q)
 result.pelvisHeightM=result.hipsWorld[1]-groundY
 result.pelvisYawDeg+=yaw
 result.chestYawDeg+=yaw
 result.chestPitchDeg+=pitch
 result.com=target.toArray()
 for(const side of ['left','right']){
  const t=result.handTargets[side]
  if(t?.point)t.point=transform(t.point)
  if(t?.wrist)t.wrist=transform(t.wrist)
  // Keep a physical height for support and slide checks. The separate
  // mesh probes also check the inverted head, hands and all foot corners.
  const f=feet[side]
  const ball=new Vector3().set(f.toeJoint.x,groundY+f.lift,f.toeJoint.z)
  result.legs[side].liftMm=(move(ball).y-groundY)*1000
 }
 if(Object.values(result.legs).every(l=>l.liftMm>5)){
  result.supportPolygon=[]
  result.comMarginMm=null
 }
}

import {pulseMoves} from './pulse.mjs'
import {strideMoves} from './stride.mjs'
import {floorProbes} from './dogeza-contact.mjs'
import {hull,signedDistanceToPolygon} from './solve.mjs'
import {aerialMoves} from './aerial.mjs'
import {stringMoves} from './strings.mjs'
import {floorMoves} from './body-scenes.mjs'

// Reference-body millimetres. The static support polygon only applies
// to holds. Preserve the foot-only figure for the moving transfer.
export function sceneContact(rig,scale){
 const probes=floorProbes(rig),stats={}
 const update=(metric,value,t,limit)=>{
  if(!Number.isFinite(value))throw Error('Invalid scene contact: '+metric)
  if(!stats[metric]||value>stats[metric].value)
   stats[metric]={metric,value,at:t,limit,status:value>limit?'fail':'pass'}
 }
 let transfer=0,palms=null
 function measure(frame,result,t){
  const handstand=frame.phase==='invert'?frame.invert:null
  if(!handstand?.planted)palms=null
  if(!handstand&&frame.phase!=='hero'&&!floorMoves.includes(frame.phase)&&!aerialMoves.includes(frame.phase)&&!stringMoves.includes(frame.phase)&&!pulseMoves.includes(frame.phase)&&!strideMoves.includes(frame.phase))return
  rig.mesh.updateWorldMatrix(true,true)
  const y={},ground=result.groundY,points=result.supportPolygon.map(([x,,z])=>({x,y:z}))
  let bottom=Infinity
  for(const {bone,points:vertices} of probes){
   const m=bone.matrixWorld.elements
   let low=Infinity
   for(const p of vertices){
    const h=(m[1]*p.x+m[5]*p.y+m[9]*p.z+m[13]-ground)*1000/scale
    low=Math.min(low,h)
    if(h<=5&&(handstand?
     handstand.planted&&/^(?:left|right)(?:Hand|Index|Middle|Little|Ring|Thumb)/.test(bone.name):
     frame.phase==='hero'&&/^(?:left|right)(?:Middle|Index|Ring|Little)Proximal$/.test(bone.name)||/^(hips|spine|chest|upperChest|leftLowerLeg|rightLowerLeg|(?:left|right)(?:Hand|MiddleDistal|IndexDistal|RingDistal))$/.test(bone.name)))
     points.push({x:m[0]*p.x+m[4]*p.y+m[8]*p.z+m[12],y:m[2]*p.x+m[6]*p.y+m[10]*p.z+m[14]})
   }
   y[bone.name]=low
   bottom=Math.min(bottom,low)
  }
  update('sceneFloorPenetrationMm',Math.max(0,-bottom),t,2)
  update('sceneHeadPenetrationMm',Math.max(0,-y.head),t,0)
  if(handstand){
   update('headClearanceDeficitMm',Math.max(0,80-y.head),t,0)
   if(handstand.planted||handstand.lift>0){
    const gap=handstand.lift*1000,now=[]
    for(const side of ['left','right']){
     update('palmGapErrorMm',Math.abs(y[side+'Hand']-gap),t,10)
     const fingertips=['Index','Middle','Ring','Little'].map(k=>y[side+k+'Distal'])
     update('fingerGapErrorMm',Math.abs(Math.min(...fingertips)-gap),t,3)
     now.push(...rig.bones[side+'Hand'].matrixWorld.elements.slice(12,15))
    }
    if(handstand.planted){
     palms??=now
     for(const i of [0,3])update('palmTravelMm',Math.hypot(...[0,1,2].map(j=>now[i+j]-palms[i+j]))*1000/scale,t,2)
     const [x,,z]=result.com
     if(points.length<3)throw Error('No hand contact')
     result.comMarginMm=signedDistanceToPolygon({x,y:z},hull(points))*1000
     // evaluateTimeline treats raised feet as single support. Require a
     // separate two-hand support verdict for the entire inverted hold.
     update('palmSupportDeficitMm',Math.max(0,20-result.comMarginMm/scale),t,0)
    }
   }
   return
  }
  if(frame.floorProgress===1){
   if(frame.phase==='hero'){
    const s=frame.kneeling
    update('kneelGapMm',Math.abs(y[s+'LowerLeg']),t,4)
    if(frame.plantedFist){
     const knuckles=['Hand','MiddleProximal','IndexProximal','RingProximal','LittleProximal']
     update('knuckleGapMm',Math.abs(Math.min(...knuckles.map(k=>y[s+k]??Infinity))),t,4)
    }
   }else if(frame.phase==='plop'){
    update('seatGapMm',Math.abs(y.hips),t,5)
    update('supportingHandGapMm',Math.min(Math.abs(y.leftHand),Math.abs(y.rightHand)),t,15)
   }else if(frame.phase==='lie'){
    update('hipGapMm',Math.abs(y.hips),t,5)
    update('backGapMm',Math.min(y.chest,y.upperChest,y.spine),t,15)
   }else for(const s of ['left','right']){
    update('kneelGapMm',Math.abs(y[s+'LowerLeg']),t,4)
    if(frame.phase==='dogeza')update('palmGapMm',Math.abs(y[s+'Hand']),t,15)
   }
   const [x,,z]=result.com
   result.comMarginMm=signedDistanceToPolygon({x,y:z},hull(points))*1000
  }else if(frame.floorProgress>0){
   transfer=Math.max(transfer,-result.comMarginMm/scale)
   result.comMarginMm=null
  }
 }
 function report(e){
  const added=Object.values(stats)
  e.verdicts.push(...added)
  const scored=e.verdicts.filter(v=>v.status!=='n/a')
  e.score=scored.filter(v=>v.status==='pass').length+'/'+scored.length
  return {transferFootOnlyDeficitMm:transfer,...Object.fromEntries(added.map(v=>[v.metric,v.value]))}
 }
 return {measure,report}
}

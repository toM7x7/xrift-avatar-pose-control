// Body cues from the stage and the raised orb. The regression is periodic.
// The targets in those items address the palm centre and can be outside reach.
// Reconstruct a bent arm in the shoulder frame before asking IK for the wrists.
import {Vector3,Quaternion} from 'three'
import model from './motion-items-v1.json' with {type:'json'}
import standing from '../../specs/standing-idle.v1.json' with {type:'json'}
import {clamp,DEG,frameYZ,eulerYXZ} from './math.mjs'
import {exerciseNames} from './dynamic-intent.mjs'

const peaks={stretch:.375,swing:.25,sidebend:.25,fold:.3125,hoist:.5,push:.62,alternate:.125,ride:.25}
const unit=x=>clamp(x,0,1)
export function predictItem(motion,phase){
 const rows=model.tracks[motion],n=model.harmonics
 const values=rows[0].slice()
 for(let k=1;k<=n;k++){
  const a=k*phase*2*Math.PI,s=Math.sin(a),c=Math.cos(a)
  for(let j=0;j<values.length;j++)values[j]+=s*rows[k][j]+c*rows[n+k][j]
 }
 return values.map(v=>v/model.scale)
}
export function makeExercise({motion,pace,intensity,side}){
 const duration=pace==='slow'?6.4:pace==='fast'?3.6:4.4
 const power=intensity==='strong'?1:intensity==='soft'?.62:.84
 const base=structuredClone(standing.keys.base)
 for(const [s,d] of [['left',1],['right',-1]]){
  base.feet[s]={pos:[d*.15,0],toeOut:12}
  if(motion==='push')base.feet[s]={pos:[d*.17,d*.068],toeOut:16}
  if(motion==='ride')base.feet[s]={pos:[d*.15,-d*.074],toeOut:14}
  base.elbows[s]=[d*.45,-.7,-.52]
  base.fingers[s]={all:{curl:9,spread:4},thumb:{curl:15,spread:12}}
 }
 return {id:'exercise-'+motion,title:exerciseNames[motion],version:'1.0.0',keys:{base},
  idle:{base:'base',duration,fps:60,repeatFirstFrame:true,exercise:{motion,power,peak:peaks[motion],...(side&&{side})}}}
}

export function arm(frame,info,side,d,angle,plane,flex,roll,inward=1.5,open=0,up=0,shrug=0,fold){
 // Ease from the wider rest at the end of a run. The derivative of
 // this correction stays below one. Preserve the original high poses.
 if(info.strideRest){
  const x=unit((angle-16)/41)
  const room=1-x*x*x*(10+x*(-15+6*x))
  angle+=18.8*room
  inward-=.32*room
  frame.elbows={left:[1,-.6,.54],right:[-1,-.6,.54],weight:1.7}
 }
 const limb=info.limbs[side],scale=.95/info.hipHeight
 const chest=eulerYXZ(...frame.torso.rot),pelvis=eulerYXZ(...frame.pelvis.rot)
 const axis=new Vector3(...frame.pelvis.offset)
 axis.y+=.95
 const lift=unit((angle-50)/100)*16+shrug
 frame.clavicles[side]=[0,lift]
 const shoulder=limb.shoulderLocal.clone().multiplyScalar(scale)
 const socket=limb.clavicleRest?.local.clone().multiplyScalar(scale)??shoulder.clone()
 axis.add(socket.clone().applyQuaternion(pelvis.slerp(chest,.7)))
 axis.add(shoulder.sub(socket).applyAxisAngle(new Vector3(0,0,1),d*lift*DEG).applyQuaternion(chest))
 const a=angle*DEG,b=plane*DEG
 const upper=new Vector3(d*Math.sin(a)*Math.cos(b),-Math.cos(a),Math.sin(a)*Math.sin(b))
 // The natural elbow hinge turns inward as the upper arm moves forward.
 const bend=new Vector3(-inward*d*upper.z,0,1)
 // Hands near the waist. Guide the forearm back in towards the body
 // before projecting the bend direction onto the elbow's hinge plane.
 if(fold)bend.lerp(new Vector3(d*fold[0],fold[1],fold[2]),fold[3])
 if(up)bend.lerp(new Vector3(-.23*d,1,.19),up)
 bend.addScaledVector(upper,-bend.dot(upper)).normalize()
 const hinge=new Vector3().crossVectors(upper,bend).normalize()
 const lower=upper.clone().applyAxisAngle(hinge,flex*DEG)
 const q=frameYZ(lower,new Vector3().crossVectors(hinge,lower))
 q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),d*roll*DEG))
 q.multiply(info.hands[side].toForearm)
 // Present the palm only as the forearm extends. Keep the wrist neutral
 // during the return, so the hands clear the other sleeve.
 if(open)q.premultiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-open*DEG))
 const point=upper.multiplyScalar(scale*limb.upperLength).addScaledVector(lower,scale*limb.foreLength)
 frame.hands[side]={point:'wrist',position:point.applyQuaternion(chest).add(axis).toArray(),q:chest.multiply(q).toArray()}
}

// Extra channels preserve separate wrist travel and torso rotation. The
// original item can move its feet. Here the support stays fixed for a loop.
function sampleGesture(motion,p,row,frame,info){
 const [pitch,lean,dx,dy,dz,bend,,,lx,ly,lz,ry,yaw,hipYaw,rx,rz]=row
 const ride=motion==='ride',push=motion==='push'
 const side=ride?.03:0
 frame.pelvis={offset:[p*(dx+side),ride?-.045+p*dy*.27:-.03+p*dy*.75,ride?dz*.65:-.023+p*dz*.48],
  rot:[hipYaw*p*(ride?.50:.76),p*bend,p*lean*.16]}
 frame.torso.rot=[yaw*p*.86,pitch*p*.80,lean*p*.91]
 frame.head.rot=[yaw*p*.13,p*pitch*.18,lean*p*.16]
 for(const [s,d,x,y,z] of [['left',1,lx,ly,lz],['right',-1,rx,ry,rz]]){
  if(ride){
   // A wider, lower arm on the loaded side, with an opposing rise.
   const spread=unit((d*x-.37)/.24)
   arm(frame,info,s,d,28+p*(28+90*(y-.8)+12*spread),p*(14+43*d*z),26+12*spread,-10)
  }else if(push){
   const reach=unit((z-.23)/.48),load=unit((.29-z)/.47)
   arm(frame,info,s,d,26+p*(62*reach-10*load+14*(y-1)+d*8*load),
    61+p*(18*reach+8*load),75-p*(51*reach+7*load),-18+12*reach,.87,48*reach*p)
  }else{
   const reach=unit((z-.46)/.24)
   arm(frame,info,s,d,17+p*68*reach,44+27*reach,103-p*78*reach,-11,.88,45*reach*p)
  }
 }
}

export function sampleExercise(clip,base,w,info){
 const {motion,power:p}=clip.idle.exercise
 // The second quarter starts at the opposite hand's ready pose.
 const start=motion==='alternate'&&clip.idle.exercise.side==='right'?.25:0
 const row=predictItem(motion,w.time/clip.idle.duration+start)
 const frame=structuredClone(base)
 if(row.length===16){
  sampleGesture(motion,p,row,frame,info)
  return {...frame,weight:1,phase:'idle',layers:w}
 }
 const [pitch,lean,dx,dy,dz,hips,nod,tilt,x,l,z,r]=row
 const fold=motion==='fold',hoist=motion==='hoist',swing=motion==='swing'
 const k=fold?.78:1
 // The item carries the load in one hand with staggered feet. Re-centre
 // the hips over both feet for the two-handed, parallel-stance version.
 frame.pelvis={offset:[p*dx,-.036+p*dy,hoist?.012-.4*p*dz:-.022+p*dz],rot:[0,p*hips,p*lean/7]}
 frame.torso.rot=[0,k*p*pitch,p*lean]
 frame.head.rot=[0,hoist?p*pitch*.8:k*p*nod,p*tilt]
 for(const [side,d,h] of [['left',1,l],['right',-1,r]]){
  const u=unit((h-.8)/1.2)
  let angle=16,plane=6,flex=23,roll=0
  if(fold){
   angle+=p*(.9*Math.max(0,pitch)+12*unit(-pitch/27))
   // Keep both palms apart when the upper body reaches its deepest fold.
   plane+=p*unit(pitch/82)*50
   // Keep enough elbow bend to reach past the flexed spine.
   flex+=p*(42*unit(pitch/82)+32*unit(-pitch/27))
  }else if(hoist){
   const rise=unit((h-1.32)/.73)
   // Cup an imaginary load in front of the face instead of opening into a V.
   angle+=p*(35+116*rise)
   plane+=p*(22+unit(z/.3)*34)
   flex+=p*(35-6*rise)
   roll=-36*rise
  }else if(motion==='sidebend'){
   const reach=unit((u-.17)/.83)
   angle+=p*142*reach
   flex+=p*20*unit(d*lean/-30)
  }else{
   const rise=swing?unit((h-.7)/.92):u
   angle+=p*(swing?107:143)*rise
   plane+=p*unit(z/.62)*(swing?18:62)
   flex-=p*9*unit((x-.21)/.58)
  }
  arm(frame,info,side,d,angle,plane,flex,roll)
 }
 return {...frame,weight:1,phase:'idle',layers:w}
}

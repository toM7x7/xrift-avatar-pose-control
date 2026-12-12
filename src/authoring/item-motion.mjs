// Body cues from the stage and the raised orb. The regression is periodic.
// The targets in those items address the palm centre and can be outside reach.
// Reconstruct a bent arm in the shoulder frame before asking IK for the wrists.
import {Vector3,Quaternion} from 'three'
import model from './motion-items-v1.json' with {type:'json'}
import standing from '../../specs/standing-idle.v1.json' with {type:'json'}
import {clamp,DEG,frameYZ,eulerYXZ} from './math.mjs'
import {exerciseNames} from './dynamic-intent.mjs'

const peaks={stretch:.375,swing:.25,sidebend:.25,fold:.3125,hoist:.5}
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
export function makeExercise({motion,pace,intensity}){
 const duration=pace==='slow'?6.4:pace==='fast'?3.6:4.4
 const power=intensity==='strong'?1:intensity==='soft'?.62:.84
 const base=structuredClone(standing.keys.base)
 for(const [s,d] of [['left',1],['right',-1]]){
  base.feet[s]={pos:[d*.15,0],toeOut:12}
  base.elbows[s]=[d*.45,-.7,-.52]
  base.fingers[s]={all:{curl:9,spread:4},thumb:{curl:15,spread:12}}
 }
 return {id:'exercise-'+motion,title:exerciseNames[motion],version:'1.0.0',keys:{base},
  idle:{base:'base',duration,fps:60,repeatFirstFrame:true,exercise:{motion,power,peak:peaks[motion]}}}
}

function arm(frame,info,side,d,angle,plane,flex,roll){
 const limb=info.limbs[side],scale=.95/info.hipHeight
 const chest=eulerYXZ(...frame.torso.rot),pelvis=eulerYXZ(...frame.pelvis.rot)
 const axis=new Vector3(...frame.pelvis.offset)
 axis.y+=.95
 const lift=unit((angle-50)/100)*16
 frame.clavicles[side]=[0,lift]
 const shoulder=limb.shoulderLocal.clone().multiplyScalar(scale)
 const socket=limb.clavicleRest?.local.clone().multiplyScalar(scale)??shoulder.clone()
 axis.add(socket.clone().applyQuaternion(pelvis.slerp(chest,.7)))
 axis.add(shoulder.sub(socket).applyAxisAngle(new Vector3(0,0,1),d*lift*DEG).applyQuaternion(chest))
 const a=angle*DEG,b=plane*DEG
 const upper=new Vector3(d*Math.sin(a)*Math.cos(b),-Math.cos(a),Math.sin(a)*Math.sin(b))
 // The natural elbow hinge turns inward as the upper arm moves forward.
 const bend=new Vector3(-1.5*d*upper.z,0,1)
 bend.addScaledVector(upper,-bend.dot(upper)).normalize()
 const hinge=new Vector3().crossVectors(upper,bend).normalize()
 const lower=upper.clone().applyAxisAngle(hinge,flex*DEG)
 const q=frameYZ(lower,new Vector3().crossVectors(hinge,lower))
 q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),d*roll*DEG))
 q.multiply(info.hands[side].toForearm)
 const point=upper.multiplyScalar(scale*limb.upperLength).addScaledVector(lower,scale*limb.foreLength)
 frame.hands[side]={point:'wrist',position:point.applyQuaternion(chest).add(axis).toArray(),q:chest.multiply(q).toArray()}
}

export function sampleExercise(clip,base,w,info){
 const {motion,power:p}=clip.idle.exercise
 const [pitch,lean,dx,dy,dz,hips,nod,tilt,x,l,z,r]=predictItem(motion,w.time/clip.idle.duration)
 const frame=structuredClone(base)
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

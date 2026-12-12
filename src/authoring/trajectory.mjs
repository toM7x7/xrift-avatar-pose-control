import model from './motion-trajectory-v1.json' with {type:'json'}
import {resolveKey} from './clip.mjs'

// Same channels, units and order as scripts/train-motion-trajectory.py.
// Only periodic features depend on time. Both values and derivatives repeat.
export function predictTrajectory({style='groove',sway=0,dip=0,bpm=108},phase){
 const angle=phase*2*Math.PI
 let features=[...model.styles.map(name=>Number(style===name)),
  sway/100,dip/100,Math.max(sway,dip)/100,(bpm-110)/40]
 for(let h=1;h<=4;h++)features.push(Math.sin(angle*h),Math.cos(angle*h))
 for(const [i,{w,b}] of model.layers.entries()){
  const next=b.slice()
  for(let j=0;j<w.length;j++){
   const row=w[j]
   for(let k=0;k<row.length;k++)next[j]+=features[k]*row[k]
   if(i<model.layers.length-1)next[j]=Math.tanh(next[j])
  }
  features=next
 }
 return features.map((v,j)=>model.center[j]+v*model.scale[j])
}

// A fixed hand retains its requested shoulder-relative position and orientation.
// For a free hand align its fingers with the direction of the rising forearm.
function wrist(s,x,y,z){
 return {
  anchor:'shoulders',point:'wrist',position:[s*x,y,z],
  fingers:[s*(.14+1.4*(x-.35)),.44+2.2*y,.80-.8*y],
  palm:[-.88*s,-.33,.21]
 }
}

export function applyTrajectory(clip,frame,info,v){
 const plan=clip.idle.trajectory
 const key=clip.keys[clip.idle.base]
 frame.torso.rot[0]+=v[8]
 frame.torso.rot[2]+=v[9]
 frame.head.rot[1]+=v[10]
 const hands={...key.hands}
 for(const [i,side] of ['left','right'].entries()){
  if((plan[side+'Arm']??'auto')!=='auto')continue
  const [x,y,z]=v.slice(i*3,i*3+3)
  // The dance editor also allows a wider stance for the arms. Draw the
  // hands back slightly when opening to keep the wrists in reach.
  const wide=clip.id==='dynamic-dance'&&Math.abs(key.hands[side].position[0])>.4
  hands[side]=wrist(i===0?1:-1,x+(wide?.107:0),y,z-(wide?.057:0))
  frame.clavicles[side][1]=v[6+i]
 }
 frame.hands=resolveKey({pelvis:frame.pelvis,torso:frame.torso,hands},info).hands
 return frame
}

// Sample gestures instead of item effects. Work in metres and degrees.
import {Vector3} from 'three'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import push from '../specs/charge-wave.v1.json' with {type:'json'}
import profile from '../specs/n02-normal-flight.v1.json' with {type:'json'}
import {resolveKey,lerpFrame} from '../src/authoring/clip.mjs'
import {applyNimbusPose} from '../src/nimbus-pose.mjs'
import {captureBones,restoreBones} from '../src/vendor/render-pose.mjs'

function pinned(dir,file,hash){
 const bytes=readFileSync(join(dir,'ki-volley',file))
 if(createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Check ki-volley source and license: '+file)
 return bytes
}
function gesture(keys,support,steps,info){
 const frames=steps.map(([phase,name])=>[phase,resolveKey({...keys[name],feet:keys[support].feet},info)])
 return u=>{
  const i=frames.findIndex(([t])=>t>u)
  const [a,from]=frames[i-1],[b,to]=frames[i]
  const v=(u-a)/(b-a)
  const f=lerpFrame(from,to,v*v*v*(10+v*(-15+6*v)))
  const [x,y,z]=f.hands.left.position,[rx,ry,rz]=f.hands.right.position
  return [f.torso.rot[1],f.torso.rot[2],...f.pelvis.offset,f.pelvis.rot[1],
   f.head.rot[1],f.head.rot[2],x,y,z,ry,f.torso.rot[0],f.pelvis.rot[0],rx,rz]
 }
}

export function sampleGestures(dir,info,rig,fixture){
 pinned(dir,'LICENSE','32b344fe01378d91a75f1277d399ff96004a6dffb0eebd6828cf60e7f5b99c4c')
 const alt=JSON.parse(pinned(dir,'src/pose/volley.v1.json','ee55d8715ff5a424f30f03e778bd105e55d69afc22d2b886da659d5c60cabac5'))
 // New timing for loops, including the in-between pose from the item.
 const neutral=captureBones(rig.skeleton)
 const rows={
  push:gesture(push.keys,'join',[[0,'join'],[.24,'gather'],[.42,'charge'],[.62,'thrust'],[.77,'follow'],[1,'join']],info),
  alternate:gesture(alt.keys,'aim',[[0,'aim'],[.125,'thrustL'],[.25,'aim'],[.375,'thrustR'],[.5,'aim'],
   [.625,'thrustL'],[.75,'aim'],[.875,'thrustR'],[1,'aim']],info),
  ride:u=>{
   // Sweep the original ride solver in place, on level support, without
   // changing the N02 flight profile. Express positions in the stance frame.
   restoreBones(neutral)
   fixture.idle(0)
   const t=2*Math.PI*u,s=Math.sin(t),c=Math.cos(t)
   applyNimbusPose(rig,{...profile.pose,supportHeight:0,supportSoleOffsetM:.0625,
    balance:{leanSide:.23*s,leanForward:.1+.08*c,verticalCompression:.08*Math.cos(2*t)}})
   const point=name=>rig.bones[name].getWorldPosition(new Vector3())
   const scale=.95/info.hipHeight
   const center=point('leftFoot').add(point('rightFoot')).multiplyScalar(.5)
   center.y=0
   const pos=name=>point(name).sub(center).multiplyScalar(scale)
   const hips=pos('hips'),l=pos('leftHand'),r=pos('rightHand')
   const shoulders=pos('leftUpperArm').add(pos('rightUpperArm')).multiplyScalar(.5)
   const d=shoulders.clone().sub(hips),line=pos('leftUpperArm').sub(pos('rightUpperArm'))
   const angle=(a,b)=>Math.atan2(a,b)*180/Math.PI
   return [angle(d.z,d.y),-angle(d.x,d.y),hips.x,hips.y-.95,hips.z,0,0,0,
    l.x,l.y,l.z,r.y,-angle(line.z,line.x),50,r.x,r.z]
  }
 }
 const tracks={}
 for(const [name,sample] of Object.entries(rows)){
  tracks[name]=Array.from({length:264},(_,i)=>{
   const row=sample(i/264)
   if(row.length!==16||!row.every(Number.isFinite))throw Error('Invalid '+name+' target')
   return row.map(v=>+v.toFixed(6))
  })
 }
 return tracks
}

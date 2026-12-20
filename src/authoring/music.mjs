import {Quaternion,Vector3} from 'three'
import {eulerYXZ} from './math.mjs'
import {arm} from './item-motion.mjs'
import {handFrame} from './hand.mjs'
import {musicAt} from './music-poses.mjs'
import {musicTeacher} from './music-teacher.mjs'

const mix=(x,y,t)=>x+(y-x)*t
const sat=x=>Math.max(0,Math.min(1,x))
const ramp=(x,a,b)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)}
const violinRoles=[[null,'長い弓'],['quick','細かい弓'],['pluck','指で弾く'],['snap','弦が切れる']]
export const musicMoves=['violin','conduct']
export function musicFields(field,speed,power,id){
 const cue=id==='conduct'
 return [
  ...(!cue?[field('role','奏法',violinRoles)]:[]),
  field('meter','拍子',[['3','三拍子'],['4','四拍子']],'4'),
  field('rate','テンポ',speed),
  field('size',cue?'振り幅':'表現の大きさ',power),
  field('beats','小節数',[['1','1小節'],['2','2小節'],['3','3小節']],'1')
 ]
}
export function musicTitle(r,j,id){
 const part=r['role'+j],tempo=r['rate'+j],size=r['size'+j]
 const pulse=(r['meter'+j]==='3'?'三拍子':'四拍子')+'を'+(r['beats'+j]??'1')+'小節'
 const feeling=(size==='soft'?'小さく':size==='strong'?'大きく':'')+(tempo==='slow'?'ゆっくり':tempo==='fast'?'軽快に':'')
 if(id==='conduct')return pulse+'、'+feeling+'指揮して音を切る'
 const action=part==='pluck'?'指で弾く':part==='quick'?'弓を細かく返す':part==='snap'?'弾く途中で弦が切れる':'弓を長く引く'
 return 'バイオリンで'+pulse+'、'+feeling+action
}
export function musicTiming(r,j,id,start){
 const cue=id==='conduct'
 const role=cue?'cue':r['role'+j]??'smooth',meter=Number(r['meter'+j]??4)
 const beats=Number(r['beats'+j]??1)
 const step=(r['rate'+j]==='fast'?32:r['rate'+j]==='slow'?48:40)/60
 const power=r['size'+j]==='strong'?1:r['size'+j]==='soft'?.53:.78
 const length=(meter*beats+5)*step
 return {row:[id],start,length,beats,role,power,peak:(2.5+meter*.5)*step/length,
  music:{meter,step,key:role+meter+beats,...(typeof __AIR_TEACHERS__!=='undefined'&&__AIR_TEACHERS__&&{teacher:true})}}
}
const v=(...a)=>new Vector3(...a)
const fingers=(a,b)=>handFrame(v(...a),v(...b))
// A grip must turn with the forearm on the way to the instrument.
// Use the bend plane to transport a neutral wrist; the final few degrees
// are articulated by the player. A world-space blend alone can fold it.
function support(info,s,d,base,chest,f,reach,hint,hand,angle){
 const limb=info.limbs[s],scale=.95/info.hipHeight,a=limb.upperLength*scale,b=limb.foreLength*scale
 const lift=d*f.clavicles[s][1]*Math.PI/180
 const joint=limb.clavicleRest?.local??limb.shoulderLocal
 const start=limb.shoulderLocal.clone().sub(joint).applyAxisAngle(v(0,0,1),lift).add(joint).multiplyScalar(scale)
  .sub(v(0,.425,-.01)).applyQuaternion(chest).add(base)
 const line=reach.clone().sub(start)
 const length=Math.max(Math.abs(a-b)+.003,Math.min(a+b-.002,line.length()))
 const along=(a*a-b*b+length*length)/(2*length)
 line.normalize()
 const pole=v(...hint).addScaledVector(line,-line.dot(v(...hint))).normalize()
 const lower=line.clone().multiplyScalar(length-along).addScaledVector(pole,-Math.sqrt(a*a-along*along)).normalize()
 const natural=handFrame(lower,pole.negate())
  .multiply(new Quaternion().setFromAxisAngle(v(0,1,0),angle*d*Math.PI/180))
  .multiply(info.hands[s].toForearm)
 return natural.slerp(hand,0.32)
}
function violin(role,p,power){
 const x=.692,z=Math.sqrt(1-x*x)
 const axis=v(x,0,z)
 const anchor=v(.076,.071,.036)
 const bridge=anchor.clone().addScaledVector(axis,.175)
 const angle=(25+p[9])*Math.PI/180
 const bow=v(-z*Math.cos(angle),-Math.sin(angle),x*Math.cos(angle))
 const offset=.368+(.087+.15*power)*(p[5]-.5)*2
 const q=fingers([.63-.37*p[5],.03-.32*p[5],.92],[.39,-1,-.02])
 const grip=bridge.clone().addScaledVector(bow,role==='pluck'?.102:offset)
 const right=grip.clone().sub(v(0,.087,.032).applyQuaternion(q)).add(v(...p.slice(22,25)))
 if(role==='pluck')right.add(v(.012,-.031,.048))
 // Shift the stopping hand up the neck for pizzicato so both hands read in silhouette.
 const left=anchor.addScaledVector(axis,role==='pluck'?.399:.347).add(v(.085,-.119+.014*p[6],.006))
 return [[left,fingers([-.52,1,.22],[-1,.72,.18]),[.25,-1,-.21]],
  [right,q,role==='pluck'?[-1,-.175,-.36]:[-1,.36-.66*p[5],-.36]]]
}
function orchestra(p,power){
 const left=v(.352,-.077,.234).addScaledVector(v(...p.slice(25)),power)
 // Move the arc beside the face. Pull the hand back as the elbow opens.
 const right=v(-0.39,-0.063,0.277).addScaledVector(v(...p.slice(22,25)),power)
 right.z+=0.296*Math.min(0,p[22])*power
 return [[left,fingers([.65,.25,.93],[-.29,1,-.06]),[.85,-.59,-.52]],
  [right,fingers([.32,.54+1.6*p[23],1],[.97,-.41,-.02]),[-.81,-.58,-.57]]]
}
export function sampleMusic(f,info,stage,u){
 const {power,role,music:{key,teacher}}=stage
 const at=typeof __MOTION_NOTE_ONLY__==='undefined'&&teacher?musicTeacher:musicAt
 const p=at(key,sat(u)),cue=role==='cue'
 const [ready,,left,right,,,note,cut]=p.map(sat)
 f.pelvis={offset:[p[10]*power,-.042+p[11]*power,p[12]*power-.022],rot:p.slice(13,16)}
 f.torso.rot=p.slice(16,19)
 f.head.rot=p.slice(19,22)
 const chest=eulerYXZ(...f.torso.rot)
 const base=v(...f.pelvis.offset)
 base.y+=.95
 base.add(v(0,.425,-.01).applyQuaternion(eulerYXZ(...f.pelvis.rot).slerp(chest,.65)))
 const targets=cue?orchestra(p,power):violin(role,p,power)
 for(const [i,s] of ['left','right'].entries()){
  const rise=i?right:left,d=i?-1:1
  const [target,aim,hint]=targets[i]
  const rest=[16,8,23,0,1.5,0,0]
  const arc=cue?[55,42,89,-3,1.1,0,.59]:i?[67,36,85,28,1.12,0,.39]:[45,71,102,8,1.16,0,.93]
  arm(f,info,s,d,...arc.map((value,j)=>mix(rest[j],value,rise)),3*rise)
  const hand=f.hands[s],weight=ramp(rise,.17,.94)
  const reach=target.applyQuaternion(chest).add(base)
  const arcLift=Math.sin(Math.PI*weight)
  hand.position=v(...hand.position).lerp(reach,weight).add(v(d*.028,-.076,.035).multiplyScalar(arcLift)).toArray()
  const q=new Quaternion(...hand.q)
  f.elbows[s]=f.elbows[s].map((v,j)=>mix(v,hint[j],weight))
  aim.premultiply(chest)
  const elbow=f.elbows[s],angle=cue?(i?19:-47):i?(role==='pluck'?5:27):-49
  const point=v(...hand.position)
  const turn=ramp(rise,.07,.7)
  const wrist=()=>q.clone().slerp(support(info,s,d,base,chest,f,point,elbow,aim,angle),turn)
  let grip=wrist()
  // Moving the wrist rotates the grip. Iterate to keep the virtual frog
  // aligned with the bow, then release that constraint when the string breaks.
  if(i&&!cue&&role!=='pluck'&&weight>0){
   const fixed=point.clone().add(v(0,.087,.032).applyQuaternion(aim))
   const influence=weight*(1-cut)
   for(let k=0;k<6;k++){
    point.copy(fixed).sub(v(0,.087,.032).applyQuaternion(aim.clone().slerp(grip,influence)))
    grip=wrist()
   }
   hand.position=point.toArray()
  }
  hand.q=grip.toArray()
  const curls=cue?i?[56,21,111,124,136]:[23,20,25,32,40].map(v=>v+95*cut):
    i?role==='pluck'?[45,53+53*note,121,133,140]:[73,106,133,136,128].map(v=>v-51*cut):
    [39,103+31*note,111-29*note,98+19*note,76-16*note]
  for(const [j,k] of ['thumb','index','middle','ring','little'].entries()){
   const a=f.fingers[s][k]??f.fingers[s].all
   f.fingers[s][k]={curl:mix(a.curl,curls[j],rise),spread:mix(a.spread,j?3:21,rise)}
  }
 }
 f.elbows.weight=.6+ready*1.26
 return f
}

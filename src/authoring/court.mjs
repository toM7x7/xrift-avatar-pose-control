import {Vector3,Quaternion} from 'three'
import {handFrame} from './hand.mjs'
import {arm} from './item-motion.mjs'
import {comebackAt} from './comeback-poses.mjs'
import {courtAt} from './court-poses.mjs'
import {comebackTarget} from './comeback-teacher.mjs'
import {courtTarget,courtRest} from './court-teacher.mjs'

export const courtNames={shot:'ジャンプシュート',spike:'スパイク',dunk:'ダンク',comet:'光の玉を空中から投げる',receive:'飛んできた球に反応する'}
export const courtMoves=Object.keys(courtNames)
const clamp=t=>t<0?0:t>1?1:t
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const rad=Math.PI/180
const clock=t=>Math.round(t*60)/60
const profiles={
 comet:[.59,.955,1.31,1.13,1,.49],shot:[.196,.25,.38,.84,1,.43],spike:[.395,.55,.74,.88,.94,.56],dunk:[.56,.733,.91,.859,.95,.55],twin:[.56,.733,.91,.859,.95,.55]
}
const endings={face:'おでこに直撃',catch:'受け止める',evade:'しゃがんでよける'}
export function courtFields(field,id,speed,r,j){
 if(id==='receive'){
  const style=r['recoil'+j]??'catch'
  return [field('recoil','飛んできた球',Object.entries(endings),'catch'),field('rate','反応の速さ',speed),
   ...style==='catch'?[]:[field('look',style==='face'?'額を押さえる手':'よける方向',[['right','右'],['left','左']],'right')]]
 }
 const style=r['recoil'+j]
 return [...id==='comet'?[field('hold','宙にいる時間',[['short','短く'],[null,'標準'],['long','長く']])]:[field('hand',id==='dunk'?'決める手':'打つ手',[['right','右手'],['left','左手'],...id==='dunk'?[['both','両手']]:[]],'right')],
  ...id==='comet'||id==='dunk'?[field('spin','空中の回転',[['left1','左1周'],[null,'なし'],['right1','右1周']])]:[],
  field('size','高さ',[['soft','低く'],[null,'標準'],['strong','高く']]),
  field('rate','踏み切りの速さ',speed),
  field('landing','着地',[['normal','標準'],['soft','柔らかく']],'normal'),
  field('recoil',id==='spike'?'打ったあと':id==='dunk'?'決めたあと':'放ったあと',[[null,'そのまま'],['face','おでこに直撃'],['catch','受け止める'],['evade','よける']]),
  ...style==='evade'||style==='face'?[field('look',style==='evade'?'よける方向':'額を押さえる手',[[null,'おまかせ'],['right','右'],['left','左']])]:[]]
}
export function courtTitle(r,j,id){
 if(id==='receive'){
  const key=r['recoil'+j]??'catch',left=r['look'+j]==='left'
  return '飛んできた球'+(key==='face'?'が':'を')+(r['rate'+j]==='fast'?'素早く':r['rate'+j]==='slow'?'ゆっくり':'')+
   (key==='face'?('額に当たり'+(left?'左':'右')+'手でさする'):(key==='evade'?(left?'左':'右')+'に':'')+endings[key])
 }
 return [r['spin'+j]?(r['spin'+j]==='left1'?'左':'右')+'回り':'',id==='comet'?courtNames[id]:(r['hand'+j]==='both'?'両手':r['hand'+j]==='left'?'左手':'右手')+'で'+courtNames[id],
  {short:'短く滞空',long:'長く滞空'}[r['hold'+j]],
  {soft:'低め',strong:'高め'}[r['size'+j]],{slow:'じっくり',fast:'素早く'}[r['rate'+j]],
  r['landing'+j]==='soft'?'柔らかく着地':'',r['look'+j]?(r['recoil'+j]==='face'?'額に当たり'+(r['look'+j]==='left'?'左':'右')+'手でさする':(r['look'+j]==='left'?'左':'右')+'にしゃがんでよける'):{face:'戻ってきて、おでこに直撃',catch:'戻った球を受け止める',evade:'しゃがんでよける'}[r['recoil'+j]]].filter(Boolean).join('・')
}
export function courtTiming(id,r,j){
 if(!courtMoves.includes(id)||id==='receive')return
 const rate=r['rate'+j],size=r['size'+j],hand=r['hand'+j],landing=r['landing'+j]
 const key=id==='dunk'&&hand==='both'?'twin':id
 const scale=rate==='fast'?.9:rate==='slow'?1.24:1
 const profile=profiles[key],idx=size==='soft'?0:size==='strong'?2:1
 const start=clock(profile[3]*scale),speed=[.78,1,1.1][idx]
 const spin=r['spin'+j],hold=r['hold'+j]
 const duration=clock(id==='comet'?(hold==='short'?1.65:hold==='long'?2.8:2.15):Math.sqrt(8*profile[idx]/9.81)),end=clock(start+duration)
 const rise=id==='comet'?profile[idx]:9.81*duration*duration/8
 const recovery=clock(end+(profile[4]+(landing==='soft'?.16:0))*scale)
 const recoil=r['recoil'+j],cue=clock(end+(recovery-end)*.525)
 const length=recoil?clock(cue+3.45):recovery
 const side=hand==='left'?1:-1,look=r['look'+j]
 return {length,peak:(start+duration*profile[5])/length,air:{court:key,recoil,cue,recovery,
  replySide:look?look==='left'?1:-1:side,
  segments:[{start,end,duration,speed,rise,peak:start+duration/2}],scale,
  ...typeof __AIR_TEACHERS__!=='undefined'&&__AIR_TEACHERS__&&{teacher:true},
  landing,spin,turns:1,direction:spin==='left1'?1:-1,side}}
}

export function courtPose(step,t,seg,u,ground){
 const {air,length}=step,{court,side,replySide=side}=air
 const {start,end}=air.segments[0]
 const phase=(seg?1+u:t<start?t/start:2+(t-end)/(air.recovery-end))/3
 const predict=typeof __MOTION_NOTE_ONLY__==='undefined'&&air.teacher?courtTarget:courtAt
 const delta=predict(court,phase)
 const values=delta.map((n,i)=>n+courtRest[i])
 let feedback=0
 if(air.recoil&&t>air.cue){
  const touch=(t-air.cue)/(length-air.cue)
  const k=smooth((t-air.cue)/(air.recovery-air.cue))
  const reply=respond(air,touch)
  // The crease of the elbow and the inward palm axis are local to
  // each arm. Mirror the responding trunk and swap whole arm targets.
  // Keep the outgoing motion and its planted feet untouched.
  const flip=replySide!==side
  for(let i=0;i<22;i++){
   const j=flip&&i>=6?(i<14?i+8:i-8):i
   const v=flip&&i<6&&i%3!==1?-reply[j]:reply[j]
   values[i]+=k*(v-delta[i])
  }
  ground.pelvis=ground.pelvis.map((n,i)=>n+k*reply[22+i]*(i===0?-replySide:1))
  feedback=k*reply[25]
 }
 const trunk=[side*values[0],values[1],side*values[2]]
 const head=[side*values[3],values[4],side*values[5]]
 return d=>{
  const j=d===side?6:14
  const marks=values.slice(j,j+8)
  const back=seg&&court==='spike'?smooth(u/.32)*(1-smooth((u-.48)/.52)):0
  const fold=d===side?1:.53
  const foot=[.15+.05*back,-.215*fold*back,.148*fold*back,12,4.3+18*fold*back]
  if(seg&&court==='comet'){
   const drive=smooth(u/.33)*smooth((1-u)/.39)
   const knee=d===side?0:1
   foot[0]+=.064*drive
   foot[1]+=(-.23+.375*knee)*drive
   foot[2]+=(.135+.245*knee)*drive
   foot[4]+=(33-20*knee)*drive
  }
  if(seg&&(court==='dunk'||court==='twin')){
   const drive=smooth(u/.39)*smooth((1-u)/.59)
   const knee=court==='twin'?.5:d===side?0:1
   foot[0]+=.04*drive
   foot[1]+=(-.254+.401*knee)*drive
   foot[2]+=(.168+.192*knee)*drive
   foot[4]+=(24-13*knee)*drive
  }
  return {...(ground??{foot}),trunk,head,hip:[0,.44*trunk[1],0],
    hand:[16,8,23,0],marks,feedback:d===replySide?0:feedback}
 }
}

export function guideBall(frame,info,side,d,[x,y,z,pitch,roll,yaw,shrug,amount],feedback){
 const blend=clamp(amount)
 if(blend<1e-7)return
 const h=frame.hands[side]
 const a=pitch*rad,b=yaw*rad*d
 const finger=new Vector3(Math.sin(a)*Math.sin(b),-Math.cos(a),Math.sin(a)*Math.cos(b))
 const palm=new Vector3(-Math.cos(a)*Math.sin(b),-Math.sin(a),-Math.cos(a)*Math.cos(b))
 palm.applyAxisAngle(finger,-d*roll*rad)
 const goal=handFrame(finger,palm)
 h.q=new Quaternion().fromArray(h.q).slerp(goal,blend).toArray()
 const [px,py,pz]=frame.pelvis.offset
 const pos=new Vector3(px+d*x,py+1.435+y,pz+z)
 h.reachArc=blend
 h.position=new Vector3().fromArray(h.position).lerp(pos,blend).toArray()
 frame.clavicles[side]=[5*blend,shrug*blend]
 const grip=frame.fingers[side]
 for(const k of ['index','middle','ring','little']){
  grip[k].curl+=(24-grip[k].curl)*blend
  grip[k].spread+=(7-grip[k].spread)*blend
 }
 grip.thumb.curl+=(4-grip.thumb.curl)*blend
 if(feedback>0){
  for(const k of ['index','middle','ring','little'])grip[k].curl+=185*feedback
  grip.thumb.spread+=21*feedback
 }
}

/** Hands still around the ball while the next movement takes over: keep following it and let go by `amount`. */
export function holdBall(frame,info,step,t,side,d,amount){
 const {marks,feedback}=courtPose(step,t,null,0,{pelvis:[0,0,0]})(d)
 guideBall(frame,info,side,d,[...marks.slice(0,7),marks[7]*amount],feedback*amount)
}

function respond(info,phase){
 const predict=typeof __MOTION_NOTE_ONLY__==='undefined'&&info.teacher?comebackTarget:comebackAt
 return predict(info.recoil,phase)
}

// The speaker can be the recipient rather than the player. Reuse
// the learned follow-through without adding a fictional jump.
export function receiveTiming(intent,j){
 const rate=intent['rate'+j]
 const scale=rate==='fast'?.87:rate==='slow'?1.22:1
 const length=clock(3.45*scale)
 const recoil=intent['recoil'+j]??'catch'
 return {length,peak:recoil==='evade'?.45:recoil==='face'?.313:.399,beats:1,
  incoming:{recoil,...typeof __AIR_TEACHERS__!=='undefined'&&__AIR_TEACHERS__&&{teacher:true},side:intent['look'+j]==='left'?1:-1,cue:0}}
}

export function sampleReceive(frame,info,step,u){
 const data=step.incoming,sign=data.side
 const delta=respond(data,u)
 const values=courtRest.map((v,i)=>v+delta[i])
 const [dx,dy,dz,feedback]=delta.slice(22)
 frame.pelvis={offset:[-sign*dx,-.042+dy,-.022+dz],rot:[0,.44*values[1],0]}
 frame.torso.rot=[sign*values[0],values[1],sign*values[2]]
 frame.head.rot=[sign*values[3],values[4],sign*values[5]]
 for(const [side,d] of [['left',1],['right',-1]]){
  const j=d===sign?6:14
  frame.feet[side]={pos:[d*.15,0],lift:0,toeOut:12,heel:0,pivot:0}
  arm(frame,info,side,d,16,8,23,0)
  guideBall(frame,info,side,d,values.slice(j,j+8),d===sign?0:feedback)
 }
 return frame
}

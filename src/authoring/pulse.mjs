import {arm} from './item-motion.mjs'
import {pulseTarget} from './pulse-teacher.mjs'
import {pulseAt} from './pulse-poses.mjs'
import {emotion,lagStyles,endings,unit,ease,connecting,reverseTime} from './pulse-basis.mjs'
export {pulseNames,pulseMoves} from './pulse-basis.mjs'

const order={
 thrill:['lift','smile'],hasty:['lift','soften','breathe'],rescue:['sink','back','smile'],
 swing:['lift','soften','back','smile'],dip:['sink','back','soften','breathe'],wilt:['sink','breathe']
}
const delay=[['short','短く'],[null,'標準'],['long','長く']]
const heights=[['soft','低く'],[null,'標準'],['strong','高く']]
const side=[['right','右'],['left','左']]
const turn=[['left1','左1周'],[null,'回らない'],['right1','右1周']]
// Keep full sentences in the act description and short verbs on buttons.
const concise={
 hasty:'喜んでがっかり',rescue:'落ち込んで大喜び',swing:'喜ぶ→沈む→喜ぶ',dip:'沈む→喜ぶ→沈む',
 paused:'全身が止まる',retry:'巻き戻る',save:'踏ん張る',glitch:'手を振る',wilt:'力が抜ける'
}
const labels=rows=>rows.map(([key,label])=>[key,concise[key]??label])
const moodChoices=labels(emotion),lagChoices=labels(lagStyles),landingChoices=labels(endings)
const plantedEmotion=moodChoices.map(([value,label])=>[value,value==='thrill'?'両手を上げて喜ぶ':label])
const keyOf=(id,r,j)=>r['role'+j]??(id==='lag'?'thaw':'thrill')
export function pulseFields(field,id,speed,r,j){
 const lag=id==='lag',drop=keyOf(id,r,j)==='wilt'
 const air=lag||!drop&&r['signal'+j]!=='stay'
 return [field('role',lag?'止まり方':'気持ちの流れ',lag?lagChoices:air?moodChoices:plantedEmotion,lag?'thaw':'thrill'),
  ...(lag?[field('landing','着地したら',landingChoices,'save')]:drop?[]:[field('signal','足の動き',[['jump','跳び上がる'],['stay','地面につける']],'jump')]),
  ...air?[field('size','跳ぶ高さ',heights),field('spin','回転',turn)]:[],
  ...drop?[]:[field('hand',lag?'突き出す手':'高く上げる手',side,'right')],
  field('hold',lag?'空中で止まる間':'気持ちを見せる間',delay),field('rate','速さ',speed)]
}
export function pulseTitle(r,j,id){
 const key=keyOf(id,r,j),lag=id==='lag',drop=key==='wilt'
 const label=(rows,k)=>rows.find(([v])=>k===v)?.[1]
 const hand=r['hand'+j]==='left'?'左':'右'
 const grounded=r['signal'+j]==='stay'
 const s=label(emotion,key)
 return [lag?'空中で時間が止まる':grounded?s.replace('跳んで','')+'（足は地面に）':s,
  drop?'':hand+(lag?'手で止める':'手を高く'),lag&&label(lagStyles,key),
  lag&&label(endings,r['landing'+j]??'save'),{soft:'低い跳躍',strong:'高い跳躍'}[r['size'+j]],label(turn,r['spin'+j]),
  {short:'一瞬',long:'間を長く'}[r['hold'+j]],{fast:'速く',slow:'ゆっくり'}[r['rate'+j]]].filter(Boolean).join('・')
}

const round=t=>Math.round(t*60)/60
const durations={sink:1.22,soften:1.48,breathe:1.49,smile:1.35}
export function pulseTiming(id,r,j){
 const key=keyOf(id,r,j)
 const d=r['hand'+j]==='left'?1:-1
 const tempo=r['rate'+j],speed=tempo==='fast'?.84:tempo==='slow'?1.21:1
 const wait=r['hold'+j],pause=wait==='short'?.76:wait==='long'?1.55:1
 const power=r['size'+j],level=power==='soft'?-1:power==='strong'?1:0
 const spin=r['spin'+j],grounded=r['signal'+j]==='stay'
 const pieces=[],segments=[]
 let t=0
 // Each piece has its own clock and may have a contact before the
 // end of the shape curve. A slow take must not halve gravity.
 const add=(key,pairs)=>{
  const start=t
  const marks=[[start,0]]
  for(const [duration,phase] of pairs)marks.push([t=round(t+duration),phase])
  pieces.push({key,start,end:t,marks})
 }
 if(id==='lag'){
  const rise=.593+level*.15
  const up=(spin?.81:.62)*speed
  const down=(.54+level*.04)*speed
  const last={glitch:'shrug',wilt:'slump'}[r['landing'+j]]??'land'
  const action={thaw:'stalled',paused:'frozen',retry:'rewind'}[key]
  add('pose',[[.975*speed,.62],[up,1]])
  const peak=t
  add(action,[[(action==='frozen'?1.02:action==='rewind'?1.81:1.53)*speed*pause,1]])
  const resume=t
  add(last,[[down,.296],[(last==='shrug'?1.94:1.3)*speed,1]])
  const start=pieces[0].marks[1][0],end=pieces[2].marks[1][0]
  segments.push({start,end,peak,duration:end-start,resume,rise,turn:!!spin})
  if(last==='slump')add('breathe',[[1.42*speed,1]])
 }else{
  for(const part of order[key]){
   if(part==='lift'||part==='back'){
    const turn=!!spin&&!segments.length
    const flight=round((turn?.835:.6)+level*.1)
    add(part,[[.95*speed,.455],[flight,.745],[.525*speed,1]])
    const [[start],[end]]=pieces.at(-1).marks.slice(1)
    if(!grounded)segments.push({start,end,peak:(start+end)/2,duration:flight,rise:turn?.535+.124*level:9.81*flight**2/8,turn})
   }else{
    const duration=durations[part]*speed
    const joint=part==='breathe'?.46:part==='smile'?.31:part==='soften'?.21:.14
    add(part,[[duration*joint*pause,joint],[duration*(1-joint),1]])
   }
  }
 }
 const pulse={key,pieces,d,speed,grounded,...typeof __AIR_TEACHERS__!=='undefined'&&__AIR_TEACHERS__&&{teacher:true}}
 const peak=segments.length?segments[0].peak:pieces[0].end
 return {pulse,length:t,peak:peak/t,beats:1,...segments.length&&{air:{segments,spin,side:d,direction:spin==='left1'?1:-1,turns:1,scale:speed}}}
}
const rad=Math.PI/180
const pair=[['left',1],['right',-1]]
function phase(piece,t){
 for(let i=1;i<piece.marks.length;i++){
  const [time,q]=piece.marks[i]
  if(t<=time){
   const [prev,p]=piece.marks[i-1]
   return p+(q-p)*unit((t-prev)/(time-prev))
  }
 }
 return 1
}
function shape(pulse,t){
 const piece=pulse.pieces.find(q=>q.end>=t)??pulse.pieces.at(-1)
 const {key}=piece
 let u=phase(piece,t)
 // A planted pause needs zero first and second derivatives. Only
 // change the outer 13% of a piece, never the take-off or landing.
 const soften=x=>x*(1-unit(1-x/.13)**2)
 if(piece===pulse.pieces[0])u=soften(u)
 if(piece===pulse.pieces.at(-1))u=1-soften(1-u)
 const p=connecting(key,u)
 if(key!=='frozen'){
  const getter=typeof __MOTION_NOTE_ONLY__==='undefined'&&pulse.teacher?pulseTarget:pulseAt
  const delta=getter(key,u)
  for(let i=0;i<p.length;i++)p[i]+=delta[i]
 }
 return p
}
const turnCurve=x=>{
 const a=.176
 const u=unit(x)
 if(u<a)return u*u/(2*a*(1-a))
 if(u>1-a)return 1-(1-u)**2/(2*a*(1-a))
 return (u-a/2)/(1-a)
}
function stage(frame,info,step,t){
 const {pulse,air}=step
 const {speed,d}=pulse
 const p=shape(pulse,t)
 let airborne,heel=0,rise=0,yaw=0,fraction=0
 for(const seg of air?.segments??[]){
  const {start,end,peak,resume}=seg
  const up=peak-start,down=end-(resume??peak)
  const take=t-start,land=end-t
  const foot=(dt,v)=>{
   const window=Math.max(.039,.048/v)
   return 6.1*unit(1-Math.abs(dt)/window)**2
  }
  heel+=foot(take,2*seg.rise/up)+foot(land,2*seg.rise/down)
  if(take>1e-9&&land>1e-9){
   airborne=seg
   fraction=resume?unit(take/up)*.5+unit(1-land/down)*.5:unit(take/(end-start))
   rise=seg.rise*(1-(1-unit(take/up))**2)*(1-(1-unit(land/down))**2)
   if(pulse.key==='retry'&&t>=peak&&t<=resume){
    const back=reverseTime((t-peak)/(resume-peak))
    fraction=.5*(1-back)
    rise=seg.rise*(1-back*back)
   }
   if(seg.turn)yaw=air.direction*360*turnCurve((take-.044)/((resume?up:end-start)-.088))
  }else{
   const before=take<=1e-9
   const dt=Math.max(0,before?-take:-land)
   const v=2*seg.rise/(before?up:down)
   const depth=before?.116:resume?.151:.13
   const x=unit(dt*v/(2*depth))
   const release=before?.64:resume?.59:.483
   p[7]-=depth*x*(2-x)*ease((release-dt/speed)/(release-(before?.221:.135)))
  }
 }
 if(pulse.grounded){
  for(const piece of pulse.pieces)if(piece.key==='lift'||piece.key==='back'){
   const dt=(t-piece.marks[1][0])/speed
   p[7]-=.083*ease(-dt/.19)*ease((dt+.61)/.4)
  }
 }
 const [th,tilt,bank,h,look,roll,x,y,z,hip,seat,out]=p
 frame.pelvis={offset:[d*x,-.042+y,-.022+z],rot:[d*hip,seat,0]}
 frame.torso.rot=[d*th,tilt,d*bank]
 frame.head.rot=[d*h,look,d*roll]
 const edge=Math.min(pulse.joinIn?t:Infinity,pulse.joinOut?step.length-t:Infinity)
 frame.knees={out:8+out-2*(1-ease(edge/.24))}
 frame.elbows={left:[1,-.6,.54],right:[-1,-.6,.54],weight:1.7}
 for(const [name,s] of pair){
  const j=d===s?12:22
  const [angle,plane,flex,twist,grip,inward,pron,bend,mix,shrug]=p.slice(j,j+10)
  arm(frame,info,name,s,angle,plane,flex,twist,1.18+inward,0,.8*ease((flex-56)/39),shrug)
  // This is a free reach, so follow the moving shoulder on small
  // or large bodies. Leave support and the rest frame unchanged.
  frame.hands[name].reachArc=ease(mix/.56)
  if(mix>.001){
   frame.armPlan??={}
   frame.armPlan[name]={pronation:rad*pron,flex:rad*bend,dev:0,blend:unit(mix)}
  }
  const fingers=frame.fingers[name]
  for(const k of ['index','middle','ring','little']){
   fingers[k].curl+=grip
   fingers[k].spread*=1-.9*unit(grip/80)+.73*unit(-grip/9)
  }
  fingers.thumb.curl+=.24*grip
  const foot=d===s?32:37
  const [thigh,knee,shoe,opening,w]=p.slice(foot,foot+5)
  const weight=airborne?unit(w):0
  frame.feet[name]={pos:[s*.15,0],lift:0,heel,toeOut:12+((step.row[0]==='lag'&&s!==d)?16:s!==d?-21:-6)*weight,pivot:0,
   ...weight>0&&{swing:[weight,thigh*rad,knee*rad,shoe],opening:weight*opening}}
 }
 if(airborne){
  const {start,end}=airborne
  const align=1-ease(Math.min(t-start,end-t)/.113)
  return {seg:airborne,yaw,rise,align,pitch:0,toward:ease(fraction)}
 }
}
const endpoints=new WeakMap()
export function samplePulse(frame,info,step,u){
 const t=u*step.length
 let links=endpoints.get(info)
 if(!links)endpoints.set(info,links=new WeakMap())
 const pair=step.air?.segments.find(s=>t>s.start+1e-9&&t<s.end-1e-9)
 if(pair&&!links.has(pair)){
  const pose=time=>{
   const anchor=structuredClone(frame)
   stage(anchor,info,step,time)
   return anchor
  }
  links.set(pair,{launch:pose(pair.start),arrival:pose(pair.end)})
 }
 const path=stage(frame,info,step,t)
 if(path)frame.flight={...links.get(pair),...path}
 return frame
}

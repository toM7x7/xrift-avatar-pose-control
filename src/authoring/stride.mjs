// Skip on a fixed mark. Circles of the hands and landings of the
// feet share the same counter. A double under is still a single jump.
import {Quaternion} from 'three'
import {arm} from './item-motion.mjs'
import {guideBall} from './court.mjs'
import {strideTarget} from './stride-teacher.mjs'
import {strideAt} from './stride-poses.mjs'

export const strideNames={skip:'縄跳び',skyrun:'空中を走る'}
export const strideMoves=Object.keys(strideNames)
const styles=[['basic','前跳び'],['double','二重跳び'],['cross','交差跳び'],['step','かけ足跳び']]
const runners=[['sprint','全力で走る'],['moon','大股で弾む']]
const heights=[['soft','低く'],[null,'標準'],['strong','高く']]
const rotations=[['left1','左1周'],[null,'なし'],['right1','右1周']]
const hands=[['right','右'],['left','左']]
const count=(lo,unit)=>Array.from({length:9-lo},(_,i)=>[String(i+lo),i+lo+unit])
export function strideFields(field,id,speed,r,j){
 const skip=id==='skip',style=r['role'+j]
 const side=skip?(style==='cross'?'上に重ねる腕':style==='step'?'最初に上げる脚':'引っかかる足'):'先に踏み出す脚'
 const hand=field('hand',side,hands,'right')
 return [field('role',skip?'跳び方':'走り方',skip?styles:runners,skip?'basic':'sprint'),
  field('beats',skip?'跳ぶ回数':'空中の歩数',skip?count(1,'回'):count(2,'歩'),skip?'3':'4'),
  field('size',skip?'跳ぶ高さ':'地面からの高さ',heights),field('rate','速さ',speed),
  ...(!skip?[field('spin','走りながら回転',rotations)]:[]),
  field('landing','最後',skip?[['normal','跳び終える'],['snag','足に引っかかる']]:
   [['normal','着地する'],['panic','足場が消える']],'normal'),
  ...(!skip||style==='cross'||style==='step'||r['landing'+j]==='snag'?[hand]:[]),
  ...(skip&&r['landing'+j]==='snag'&&['step','cross'].includes(style)?
    [field('foot','引っかかる足',hands,r['hand'+j]??'right')]:[])]
}
export function strideTitle(r,j,id){
 const skip=id==='skip',role=r['role'+j],count=r['beats'+j]??(skip?'3':'4')
 const side=r['hand'+j]==='left'?'左':'右'
 const foot=r['foot'+j]?r['foot'+j]==='left'?'左':'右':side
 const type=(skip?styles:runners).find(([k])=>k===role)?.[1]??(skip?'前跳び':'全力で走る')
 const body=skip?(role==='cross'?side+'腕を上にして':role==='step'?side+'脚から':'')+type+'を'+count+'回':
  side+'脚から空中を'+count+'歩、'+type
 return [body,{left1:'左へ1回転',right1:'右へ1回転'}[r['spin'+j]],
  {soft:'低め',strong:'高め'}[r['size'+j]],{slow:'ゆっくり',fast:'速く'}[r['rate'+j]],
  {snag:foot+'足に引っかかる',panic:'足場が消えて慌てる'}[r['landing'+j]]].filter(Boolean).join('・')
}

const clock=s=>Math.round(60*s)/60
export function strideTiming(id,r,j){
 const skip=id==='skip',key=r['role'+j]??(skip?'basic':'sprint')
 const rate=r['rate'+j],speed=rate==='fast'?.84:rate==='slow'?1.23:1
 const size=r['size'+j],level=size==='soft'?-1:size==='strong'?1:0
 const n=Number(r['beats'+j]??(skip?3:4))
 const d=r['hand'+j]==='left'?1:-1,spin=r['spin'+j]
 const snag=r['landing'+j]==='snag',panic=r['landing'+j]==='panic'
 const segments=[]
 let start,end,period,landing,length
 if(skip){
  const twice=key==='double',cross=key==='cross'
  // Never shrink the airborne part to increase the cadence. Spend
  // less time on the ground, and keep a minimum landing window.
  const flight=(twice?27+3*level:19+2*level)/60
  period=clock(flight+Math.max(.2,clock((twice?.25:cross?.39:.28)*speed+(speed-1)*flight)))
  start=clock(.75*speed+.15)
  end=clock(start+n*period)
  landing=clock(end+(snag?2.12:1.12)*speed)
  length=landing
  for(let i=0;i<n;i++){
   const peak=start+period*(i+.5)
   segments.push({start:peak-flight/2,end:peak+flight/2,peak,duration:flight,rise:9.81*flight**2/8})
  }
 }else{
  const moon=key==='moon'
  period=clock((moon?.59:.364)*speed)
  start=clock(1.36*speed)
  end=clock(start+period*n)
  const launch=clock(start-.54*speed)
  landing=clock(end+(panic?2.36:.77)*speed)
  length=clock(landing+1*speed)
  segments.push({start:launch,end:landing,peak:start+.5*period,duration:landing-launch,
   rise:(moon?.59:.435)+level*.155})
 }
 const foot=r['foot'+j]?r['foot'+j]==='left'?1:-1:d
 const strides={d,foot,key,n,speed,start,end,period,landing,level,snag,panic,
  ...typeof __AIR_TEACHERS__!=='undefined'&&__AIR_TEACHERS__&&{teacher:true}}
 return {length,beats:n,peak:segments[0].peak/length,strides,
  air:{segments,spin,side:d,direction:spin==='left1'?1:-1,turns:1,scale:speed}}
}

const rad=Math.PI/180
const clamp=x=>Math.max(0,Math.min(1,x))
const fade=x=>clamp(x)**3*(10+clamp(x)*(-15+clamp(x)*6))
const sample=(c,key,x)=>typeof __MOTION_NOTE_ONLY__==='undefined'&&c.teacher?strideTarget(key,x):strideAt(key,x)
const pair=[['left',1],['right',-1]]

// Repeat *inside* a moving cycle. Never splice two whole animations:
// the first and last poses are at rest and would add a pause per step.
function read(step,t){
 const c=step.strides,{start,end,period,key,panic,snag,n}=c
 const skip=step.row[0]==='skip'
 const unit=skip?.5:.25
 const x=(t-start)/period
 const last=t>=end
 const i=Math.min(n-1,Math.max(0,Math.floor(x)))
 const phase=skip?x-i:x-2*Math.floor(i/2)
 const lead=!skip&&n%2&&last?-c.d:c.d
 // The last arm pass is symmetric again. Change the caught foot
 // here so a left-over-right cross can still catch the right shoe.
 const sign=snag&&last?c.foot:skip&&key==='step'&&i%2&&!last?-lead:lead
 // On a long, low double under pull both low passes towards the
 // apex. The extra time belongs to the preparation on the floor.
 const tour=key==='double'?Math.max(0,.25-.405*step.air.segments[0].duration/period):0
 const adjusted=phase-tour*Math.sin(phase*Math.PI*2)
 const at=t<start?.25*clamp(skip?t/start:1+x):last?.75+.25*clamp((t-end)/(period*(skip?.55:1))):.25+unit*adjusted
 const p=sample(c,key,at)
 if(last&&(panic||snag)){
  const time=(t-end)/((panic?step.length-.39*c.speed:step.length)-end)
  const accent=sample(c,panic?'alarm':'snag',time)
  for(let j=0;j<p.length;j++)p[j]+=accent[j]
 }
 return {p,d:sign,i}
}
function body(frame,info,p,d,cycling=0,style=''){
 const [yaw,pitch,bank,h,look,roll,x,y,z,hip,seat]=p
 frame.pelvis={offset:[d*x,-.042+y,-.022+z],rot:[d*hip,seat,0]}
 frame.torso.rot=[d*yaw,pitch,d*bank]
 frame.head.rot=[d*h,look,d*roll]
 frame.elbows={left:[1,-.6,.54],right:[-1,-.6,.54],weight:1.7}
 for(const [name,s] of pair){
  const j=d===s?11:23
  const [angle,plane,flex,twist,grip,mx,my,mz,a,b,c,f]=p.slice(j,j+12)
  const delta=clamp(1-Math.abs(plane)/75)
  // Open briefly at the ribs. The elbow trails the wrist at full extension.
  const front=0.92,out=-0.32,lift=6
  const back=fade(-(plane+8)/34)
  const inward=1.18+cycling*((front-1.18)*(1-back)+(out-1.18)*back)
  arm(frame,info,name,s,16+angle+delta*(18.8-lift*cycling),8+plane,23+flex,twist,inward)
  const amount=clamp(f)
  if(amount>1e-6){
   const gripTurn=fade(amount/.31)
   const prior=frame.hands[name].q
   guideBall(frame,info,name,s,[.33+mx,-.35+my,.14+mz,56+a,68+b,18+c,3,amount],0)
   if(gripTurn<1){
    frame.hands[name].q=new Quaternion().fromArray(prior).slerp(new Quaternion().fromArray(frame.hands[name].q),gripTurn).toArray()
   }
   const across=fade((.4-(.33+mx))/.44)*amount
   // Lower the elbows for a small turn of the grips. A cross needs
   // a separate path under the leading hand and room at the waist.
   const swing=style!=='cross'?fade(amount)*(1-across):0
   const step=style==='step'
   frame.elbows.weight+=9*across-(step?.14:.2)*swing
   frame.elbows[name]=[s,-.6+(s===d?.32:1.06)*across-(step?.18:.32)*swing,
    .54+across*1.16-(step?.64:.68)*swing]
   frame.armPlan??={}
   frame.armPlan[name]={blend:clamp(amount*(1.47-.52*amount)),dev:0,pronation:rad*((32-.5*c)*gripTurn-26*(1-gripTurn)),flex:rad*(4-a*.54)}
  }
  const pose=frame.fingers[name]
  for(const key of ['index','middle','ring','little']){
   pose[key].curl+=grip
   pose[key].spread*=1-.92*clamp(grip/80)
  }
  pose.thumb.curl+=grip*.24
 }
}
// Ease the ankle through toe-off. The toe takes the vertical impulse
// while the heel carries part of its speed through the contact.
// Approximate 1.8 mm of ankle height per degree near toe-off.
function flexToe(dt,v,top=7.3){
 const window=Math.max(.037,top*4*.0018/Math.max(.1,v))
 const k=clamp(1-Math.abs(dt)/window)
 return top*k*k
}
function bounce(frame,info,step,t){
 const {strides:c}=step
 const {n,start,end,key,period,snag,speed}=c
 const {p,d,i}=read(step,t)
 const seg=step.air.segments[i]
 // Longer pauses can wait in the loaded stance. Increasing the knee
 // bend for the full duration of a slow beat would drive the ankle
 // beyond its available range.
 const half=Math.min((period-seg.duration)*.5,.426/(9.81*seg.duration))
 const delta=Math.abs(t-seg.peak)
 const air=delta<seg.duration*.5-1e-9
 // A parabolic compression matches vertical speed on both sides of
 // the launch. The heel is already high when the last toe leaves.
 const land=clamp((delta-seg.duration/2)/half)
 const spring=1-(1-land)**2
 const prepare=t<start?fade((t-start+.45*speed)/(.45*speed)):1
 const relax=t>end?1-fade((t-end)/((snag?.28:.54)*speed)):1
 const squat=prepare*relax
 const depth=9.81*seg.duration*half/4
 const compress=spring*squat
 const press=flexToe(delta-seg.duration*.5,9.81*seg.duration*.5,5)
 const rise=air?seg.rise*(1-(delta/(seg.duration*.5))**2):0
 const fly=air?fade(1-delta/(seg.duration*.5)):0
 p[7]+=rise+squat*.024-compress*(depth-.002)
 p[1]+=compress*8
 p[4]+=compress*4
 p[8]+=squat*.024
 body(frame,info,p,d,0,key)
 const u=clamp((t-end)/(step.length-end))
 const trip=snag?fade((u-.047)/.224)*(1-fade((u-.382)/.36)):0
 const first=step.air.segments[0],last=step.air.segments[n-1]
 const together=fade((t-first.start)/first.duration)*(1-fade((t-last.start)/last.duration))
 const move=.051*together
 for(const [name,s] of pair){
  const front=d===s
  const stagger=key==='step'?(front?1:-1):0
  const toe=front?trip:0
  const lift=rise+fly*(stagger===1?.127:0)+toe*.222
  frame.feet[name]={pos:[s*(.15-move),stagger*fly*.116+toe*.311],
   lift,heel:Math.max(0,2.3*(1-spring)*squat+press+18.7*fly+(stagger===-1?19*fly:0)),
   toeOut:12-6*together,pivot:0}
 }
 return frame
}

// The launch, swing and look down take place at different times.
// A rotating runner must clear the floor before turning and finish
// the rotation before the feet find support again.
function dash(frame,info,step,t){
 const c=step.strides,{start,end,period,panic,speed}=c
 const seg=step.air.segments[0],a=seg.start,b=seg.end
 const up=t>a+1e-9&&t<b-1e-9
 const {p,d}=read(step,t)
 const blend=(key,x,weight)=>{
  const q=sample(c,key,x)
  for(let i=0;i<p.length;i++)p[i]+=q[i]*weight
 }
 const ready=a-.68*speed
 if(t>ready&&t<start)blend('windup',(t-ready)/(start-ready),1-fade(1+(t-start)/period))
 if(t>end&&!panic)blend('settle',(t-end)/(step.length-end),fade((t-end)/period))
 const take=fade((t-a+.68*speed)/(.43*speed))*(1-fade((t-a+.25*speed)/(.25*speed)))
 const land=fade((t-b)/(.293*speed))*(1-fade((t-b-.293*speed)/(.673*speed)))
 const brace=take+(panic?1.16:1)*land
 // Carry momentum through the last supported toe and absorb the
 // incoming speed with a knee bend of matching initial slope.
 const descent=(panic?.44:.58)*speed
 const squash=(dt,depth,time)=>{
  const v=2*seg.rise/time
  const q=clamp(dt*v/(depth*2))
  return depth*q*(2-q)
 }
 p[7]-=squash(a-t,.127,start-a)*fade((t-a+.68*speed)/(.43*speed))+
   squash(t-b,.127*(panic?1.16:1),descent)*(1-fade((t-b-.293*speed)/(.673*speed)))
 p[8]-=.027*brace
 p[1]+=17*brace
 p[4]+=6*brace
 p[10]+=8*brace
 if(panic&&t>end){
  // Catch the landing with the arms out above the knees.
  const open=13*fade((t-b+.21*speed)/(.29*speed))*(1-fade((t-b-.19*speed)/(.73*speed)))
  p[11]+=open;p[23]+=open
 }
 body(frame,info,p,d,fade((t-start+period)/period)*(1-fade((t-end)/period)))
 const depart=clamp((t-a)/(start-a))
 const arrive=clamp((b-t)/descent)
 const rhythm=Math.sin(Math.PI*2*(t-start)/period)*fade((end-t)/(.31*period))
 const rise=(1-(1-depart)**2)*(1-(1-arrive)**2)*
  (seg.rise+fade(depart)*fade(arrive)*(t<end||!panic?
   (c.key==='moon'?.055:.021)*rhythm:.036*fade((t-end)/(.48*speed))))
 const heel=flexToe(t-a,2*seg.rise/(start-a))+flexToe(t-b,2*seg.rise/descent)
 const spread=fade(Math.min((t-a)/(.41*speed),(b-t)/(.38*speed)))
 for(const [name,s] of pair){
  const j=d===s?35:38
  const pitch=p[j],knee=p[j+1],shoe=p[j+2]
  const weight=up?spread*fade(knee/17):0
  frame.feet[name]={pos:[s*.15,0],lift:0,heel,toeOut:12-5*weight,pivot:0,
    ...weight&&{swing:[weight,pitch*rad,knee*rad,shoe]}}
 }
 if(up){
  const portion=clamp((t-a)/(b-a))
  const w=fade(Math.min((t-a),(b-t))/(.103*speed))
  const x=clamp((t-a-.12*speed)/(end-a+.1*speed))
  const yaw=step.air.spin?step.air.direction*360*(x-Math.sin(2*Math.PI*x)/(2*Math.PI)):0
  return {toward:fade(portion),align:1-w,rise,yaw,pitch:0}
 }
}
const launches=new WeakMap()
function grounded(info,step,base){
 let cache=launches.get(info)
 if(!cache)launches.set(info,cache=new WeakMap())
 if(!cache.has(step)){
  const boundary=t=>{
   const pose=structuredClone(base)
   dash(pose,info,step,t)
   return pose
  }
  const seg=step.air.segments[0]
  cache.set(step,{launch:boundary(seg.start),arrival:boundary(seg.end)})
 }
 return cache.get(step)
}
export function sampleStride(frame,info,step,u){
 const t=u*step.length
 if(step.row[0]==='skip')return bounce(frame,info,step,t)
 const endpoints=grounded(info,step,frame)
 const path=dash(frame,info,step,t)
 if(path)frame.flight={...endpoints,...path}
 return frame
}

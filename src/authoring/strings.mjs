// The operator and the doll have different centres of attention.
// Hands are guided in metres relative to the same 95 cm hip reference
// as the ball games. Face, palm and finger curves have their own timing.
import {arm} from './item-motion.mjs'
import {guideBall} from './court.mjs'
import {stringTarget} from './strings-teacher.mjs'
import {stringAt} from './strings-poses.mjs'

export const stringNames={
 shutter:'写真を撮る',puller:'糸を操る',limp:'操り人形の踊り',puppet:'糸で吊り上げられる',
 tangle:'操る自分が吊られる',drifter:'無重力で漂う',beamup:'空へ吸い上げられる'
}
export const stringMoves=Object.keys(stringNames)
const flying=new Set(['puppet','tangle','drifter','beamup'])
const hands=[['right','右手'],['left','左手']]
const rotations=[['left1','左1周'],[null,'なし'],['right1','右1周']]
const height=[['soft','低く'],[null,'標準'],['strong','高く']]
const timing=[['short','短く'],[null,'標準'],['long','長く']]
const angle=[['front','正面'],['up','見上げる'],['low','低い構え']]
const counts=[['1','1回'],['2','2回'],['3','3回']]
const repeats=id=>['shutter','limp','puller'].includes(id)
export function stringFields(field,id,speed){
 const common=[field('rate','速さ',speed)]
 if(repeats(id))return [
  field('hand',id==='shutter'?'シャッターを切る手':'先に上げる手',hands,'right'),
  ...(id==='shutter'?[field('look','カメラの構え',angle,'front')]:[]),
  field('beats',id==='shutter'?'写真の枚数':'くり返し',id==='shutter'?counts.map(([k])=>[k,k+'枚']):counts,'1'),...common
 ]
 const puppet=id==='puppet'||id==='tangle'
 return [field('hand',puppet?'引かれる手':id==='drifter'?'先に漂う手':'もがく手',hands,'right'),
  field('spin','空中の回転',rotations),field('size','浮かぶ高さ',height),
  field('hold','滞空時間',timing),...common]
}
export function stringTitle(r,j,id){
 const side=r['hand'+j]==='left'?'左':'右'
 const beat=Number(r['beats'+j]??1)
 const shot=id==='shutter'
 const action=shot?side+'手で'+({up:'見上げて',low:'かがんで'}[r['look'+j]]??'正面から')+'写真を'+beat+'枚撮る':
  repeats(id)?side+'手から'+(beat===1?'':beat+'回')+(id==='limp'?'操り人形のように踊る':'糸を操る'):
  (id==='tangle'?'糸を引くと自分の'+side+'手が吊られる':id==='puppet'?side+'手から吊り上げられる':
   id==='drifter'?side+'手からふわりと漂う':side+'手を伸ばして空へ吸われる')
 return [action,{soft:'低め',strong:'高め'}[r['size'+j]],
  {left1:'左へ1回転',right1:'右へ1回転'}[r['spin'+j]],
  {short:'短く',long:'長く'}[r['hold'+j]],{slow:'ゆっくり',fast:'速く'}[r['rate'+j]]].filter(Boolean).join('・')
}
const clock=t=>Math.round(t*60)/60
// Seconds, main reveal, start and end of the moving middle. A repeated
// hand or foot rhythm must re-enter at exactly the same phase and tangent.
const cues={
 shutter:[3.6,.54,.42,.64],puller:[3.85,.42,.25,.75],limp:[4.2,.42,.26,.74],
 puppet:[4.5,.485,.305,.815],tangle:[6.4,.61,.46,.866],
 drifter:[5.6,.54,.18,.82],beamup:[4.15,.49,.23,.82]
}
export function stringTiming(id,r,j){
 const [seconds,peak,from,to]=cues[id]
 const rate=r['rate'+j],speed=rate==='fast'?.82:rate==='slow'?1.23:1
 const n=Number(r['beats'+j]??1)
 const count=repeats(id)?n:1,hold=r['hold'+j]
 const middle=hold==='short'?.8:hold==='long'?1.49:1
 const start=clock(from*seconds*speed)
 const cycle=clock((to-from)*seconds*speed*middle)
 const end=clock(start+cycle*count)
 const length=clock(end+(1-to)*seconds*speed)
 const d=r['hand'+j]==='left'?1:-1
 const aim=r['look'+j],key=id==='shutter'?({up:'up',low:'low'}[aim]??id):id
 const strings={key,from,to,start,end,cycle,d,count,
  ...typeof __AIR_TEACHERS__!=='undefined'&&__AIR_TEACHERS__&&{teacher:true}}
 const timing={strings,length,beats:n,peak:(start+cycle*(peak-from)/(to-from))/length}
 if(flying.has(id)){
  const spin=r['spin'+j],h=r['size'+j]
  const scale=h==='strong'?1.29:h==='soft'?.72:1
  timing.air={side:d,spin,direction:spin==='left1'?1:-1,turns:1,scale:speed,
   segments:[{start,end,duration:cycle,rise:scale,peak:length*timing.peak}]}
 }
 return timing
}

const clamp=v=>Math.max(0,Math.min(1,v))
const fade=x=>clamp(x)**3*(10+clamp(x)*(-15+6*clamp(x)))
const spinCurve=x=>{
 const edge=.245
 if(x<edge)return x*x/(2*edge*(1-edge))
 if(x>1-edge)return 1-(1-x)**2/(2*edge*(1-edge))
 return (x-edge/2)/(1-edge)
}
function phase(step,t){
 const {strings:{start,end,cycle,from,to}}=step
 if(t<start)return from*t/start
 if(t>=end)return to+(1-to)*(t-end)/((step.strings.full??step.length)-end)
 return from+(to-from)*((t-start)%cycle)/cycle
}

const restHand=[.31,-.51,.14,30,79,-6,1,0]
const rest=[0,0,0,0,0,0,...restHand,...restHand]
function pose(frame,info,step,time){
 const {strings:{key,d,teacher},air}=step
 const source=typeof __MOTION_NOTE_ONLY__==='undefined'&&teacher?stringTarget:stringAt
 const p=source(key,phase(step,time))
 const leg=key==='limp'||(key==='tangle'&&time<step.strings.start)
 const forward=air&&time>step.strings.start&&time<step.strings.end
 const [yaw,pitch,bank]=p
 frame.pelvis={offset:[d*p[22],-.042+p[23],-.022+p[24]],rot:[0,.39*pitch,0]}
 frame.torso.rot=[d*yaw,pitch,d*bank]
 frame.head.rot=[d*p[3],p[4],d*p[5]]
 for(const [name,s] of [['left',1],['right',-1]]){
  const lead=d===s
  const j=lead?6:14
  const marks=p.slice(j,j+8).map((v,k)=>v+rest[j+k])
  arm(frame,info,name,s,16,8,23,0)
  guideBall(frame,info,name,s,marks,0)
  const fingers=frame.fingers[name],amount=clamp(marks[7])
  if(amount>0){
   const camera=step.row[0]==='shutter'
   const raised=clamp((marks[1]+.41)/.64)
   // When the thread has taken the weight, let the palm drop in
   // the forearm's own plane. The fingers should lag, never invert.
   const deg=Math.PI/180
   const thread=lead&&(key==='puppet'||key==='tangle')?fade((marks[1]-.1)/.24):0
   frame.armPlan??={}
   frame.armPlan[name]={
    blend:amount*(camera?(lead?.53:.76):.93),dev:0,
    pronation:deg*(camera?(lead?11:-(16+47*fade(amount))):18+raised*43-39*thread),
    flex:deg*(camera?(lead?4:-16*amount):16+raised*42+7*thread)
   }
  }
  const curl=p[lead?36:38]
  for(const k of ['index','middle','ring','little']){
   const base=k==='index'&&lead?p[37]:curl
   fingers[k].curl+=amount*(base-24)
  }
  fingers.thumb.curl+=amount*Math.min(39,curl*.24)
  const i=lead?25:29
  const clear=forward?fade(Math.min(time-step.strings.start,step.strings.end-time)/.12):1
  // Contact positions are exact on the floor. A reconstructed sub-mm
  // residual must not turn into a different planted pivot.
  const lifts=forward||leg&&p[i+2]>.001
  frame.feet[name]={pos:[s*(.15+(lifts?p[i]*clear:0)),lifts?p[i+1]*clear:0],
   lift:lifts?Math.max(0,p[i+2]):0,toeOut:12,heel:Math.max(0,p[i+3]),pivot:0}
 }
 return p
}
const anchors=new WeakMap()
function contacts(step,info,rest){
 let cache=anchors.get(info)
 if(!cache)anchors.set(info,cache=new WeakMap())
 if(!cache.has(step)){
  const make=time=>{
   const f=structuredClone(rest)
   pose(f,info,step,time)
   return f
  }
  cache.set(step,{launch:make(step.strings.start),arrival:make(step.strings.end)})
 }
 return cache.get(step)
}
export function sampleStrings(frame,info,step,u){
 const {air,strings:{start,end,d}}=step
 const t=u*step.length
 const during=air&&t>start+1e-10&&t<end-1e-10
 const anchor=during?contacts(step,info,frame):null
 const p=pose(frame,info,step,t)
 if(during){
  const x=(t-start)/(end-start),smooth=fade(Math.min(x,1-x)/.085)
  // Do not yaw until the toes are clear. Near touchdown the
  // hands are already dropping; follow the moving contact centre.
  const turn=clamp((x-.052)/.896)
  const spin=air.spin?air.direction*360*spinCurve(turn):0
  frame.flight={...anchor,toward:fade(x),align:1-smooth,yaw:spin,
   rise:Math.max(0,p[33])*air.segments[0].rise,
   bank:d*p[34]*smooth,pitch:p[35]*smooth,side:d*p[39]*smooth}
 }
 return frame
}

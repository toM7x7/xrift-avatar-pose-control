import {arm,makeExercise} from './item-motion.mjs'
import {resolveKey} from './clip.mjs'

const scores={
 R62:['推し発見',2.4,[.17,.38,.54,.72]],
 R64:['ずっこけ寸前',2.3,[.20,.43,.56,.72]],
 R67:['一瞬の白鳥',2.5,[.23,.39,.56,.74]],
 R69:['一等賞',1.9,[.25,.41,.49,.7]],
 R70:['片足だけ熱い',2.6,[.22,.38,.57,.73]],
 R75:['かわいさ過積載',2.2,[.22,.39,.56,.74]],
 R78:['脚長チャレンジ',2.7,[.23,.39,.58,.73]],
 R80:['バネ人間',2.5,[.21,.398,.58,.72]],
 A36:['透明な階段の手すり',6,[.18,.335,.52,.69]]
}
export const balancePhases=Object.fromEntries(Object.entries(scores).map(([id,row])=>[id,row[2]]))
export function makeBalance(id){
 if(!Object.hasOwn(scores,id))throw Error('Unknown balance '+id)
 const clip=makeExercise({motion:'stretch'})
 delete clip.idle.exercise
 const [title,duration]=scores[id]
 clip.id=id
 clip.title=title
 Object.assign(clip.idle,{duration,masterBalance:id})
 if(id==='R69')clip.keys.base.fingers.right={all:{curl:69,spread:0},thumb:{curl:29,spread:2}}
 return clip
}
const smooth=x=>x<=0?0:x>=1?1:x*x*x*(10+x*(-15+6*x))
const rest=[16,8,23,0,1.5,0,0]
const armBlend=(pose,x)=>rest.map((v,i)=>v+((pose[i]??v)-v)*x)

// The model fits the upper body and pelvis. Both passes use exactly the
// same foot trajectory, including changes in the stance width and heel lift.
export function balanceFeet(id,u){
 const feet={}
 for(const [s,d] of [['left',1],['right',-1]])feet[s]={pos:[.125*d,0],toeOut:6,heel:0,pivot:0,lift:0}
 const h=smooth((u-.214)/(.443-.214))-smooth((u-.59)/(.786-.59))
 const leg=feet.right
 if(id==='R62'||id==='R64'||id==='R67'||id==='R70'||id==='R75'){
  leg.pos[0]+=.142*h
  const [lift,z,heel,angle]={
   R62:[.328,-.286,57,0],R64:[.27,-.48,69,-9],R67:[.34,-.638,69,-9],
   R70:[.392,.136,19,22],R75:[.29,.084,19,-13]
  }[id]
  leg.lift=lift*h
  leg.pos[1]=z*h
  leg.heel=heel*h
  leg.toeOut=6+angle*h
 }
 return feet
}

export function sampleBalance(clip,info,t){
 const {masterBalance:id,duration}=clip.idle
 const time=((t%duration)+duration)%duration,u=time/duration
 const f=resolveKey(clip.keys.base,info)
 const ramp=(a,b)=>smooth((u-a)/(b-a))
 const hold=(a,b,c,d)=>ramp(a,b)-ramp(c,d)
 const set=(x,y,z,pitch,lean=0,yaw=0,nod=0,tilt=0,look=0)=>{
  f.pelvis={offset:[x,y,z],rot:[.24*yaw,.28*pitch,0]}
  f.torso.rot=[yaw,pitch,lean]
  f.head.rot=[look,nod,tilt]
 }
 const pose=(fn)=>{
  for(const [s,d] of [['left',1],['right',-1]])arm(f,info,s,d,...fn(d))
 }
 f.feet=balanceFeet(id,u)
 if(id==='R69'||id==='R80'){
  // Reference-body ballistic arc. Bend and stretch on the floor so that
  // the hip reaches take-off speed before the foot leaves the ground.
  const spring=id==='R80',apex=spring?1:.93,half=spring?.17:.16
  const dt=time-apex,edge=Math.abs(dt)-half
  const down=dt<0
  const compression=down?(spring?.19:.155):.134
  const drive=2*compression/(9.81*half)
  const air=Math.max(0,4.905*(half*half-dt*dt))
  const cushion=edge<=0?0:edge<drive?compression*(2-edge/drive)*edge/drive:
   compression*(1-smooth((edge-drive)/(down?.35:.32)))
  const after=spring?.064*hold(.595,.66,.667,.722)+.031*hold(.717,.777,.785,.859):0
  const tuck=.065*Math.max(0,1-(dt/half)**2)**2
  const z=cushion+after
  // Unroll through the ankle as the toes depart. Zero toe velocity at
  // contact, then converge smoothly onto the arc during the first 85 ms.
  const push=9.81*half*Math.max(0,-edge)*Math.max(0,1+edge/.085)**3
  for(const foot of Object.values(f.feet))foot.lift=air-push+tuck
  const launch=hold(.18,.43,.52,.82)
  set(0,-.066-z+air,-.024-.31*z,95*z-5*launch,0,0,63*z-13*launch)
  pose(d=>armBlend(spring?[153,13,20]:d<0?[154,19,24]:[46,39,90,12,1.5,0,.76],launch))
 }else if(id==='A36'){
  const reach=hold(0,.155,.824,1)
  const sink=(ramp(.19,.31)+ramp(.37,.49)+ramp(.55,.67)-3*ramp(.72,.83))/3
  set(0,-.065,-.038,5)
  arm(f,info,'right',-1,...armBlend([50,47,40,-8],reach))
  // The wrist and palm stay in world space while the torso sinks.
  set(0,-.065-.17*sink,-.038-.061*sink,5+13*sink,2*sink,0,15*sink)
  arm(f,info,'left',1,...armBlend([54,11,39],sink))
 }else if(id==='R78'){
  // Transfer weight onto the left foot, extend the right foot and plant
  // it before lowering into the lateral lunge. Reverse to recover.
  const shift=hold(.01,.175,.825,.99),step=hold(.169,.355,.65,.831)
  const lunge=hold(.335,.485,.57,.67)
  f.feet.right.pos=[-.125-.24*step,0]
  f.feet.right.lift=.077*Math.sin(Math.PI*step)
  f.feet.right.toeOut=6+42*step
  set(.14*shift+.014*step-.105*lunge,-.054-.10*shift-.082*lunge,-.024-.085*lunge,28*lunge,15*lunge,-22*lunge,36*lunge,12*lunge,-37*lunge)
  pose(d=>armBlend(d<0?[29,13,36,-27]:[68,8,25],lunge))
 }else{
  // Transfer onto the left foot before bringing the right heel off the
  // floor, with both feet down again before shifting back to centre.
  const support=hold(.02,.235,.765,.98)
  const h=hold(.214,.443,.59,.786)
  if(id==='R62'){
   const spot=hold(.01,.156,.18,.365)
   const greet=hold(.18,.4,.64,.88)
   set(.139*support,-.067-.135*spot,-.028-.052*spot,24*spot-4*h,-3*h,0,10*spot-12*h)
   pose(d=>armBlend([127+15*Math.sin(14*Math.PI*u+d*.31),17,53,17,1.5,0,.72],greet))
  }else if(id==='R64'||id==='R67'){
   const stumble=id==='R64'
   const p=(stumble?54:52)*h
   set(.14*support,-.078-.011*h,-.025-.09*h,p,0,0,(stumble?45:27)*h)
   const sweep=hold(.13,.405,.655,.9)
   pose(d=>armBlend(stumble?[88+26*d*Math.sin(8*Math.PI*u),41+29*d*Math.cos(8*Math.PI*u),58,0]:[87+17*h,8,47,-13],sweep))
  }else if(id==='R70'){
   set(.14*support+.018*h,-.073-.024*h,-.028-.057*h,29*h,8*h,-21*h,49*h,9*h,-25*h)
   pose(d=>armBlend(d<0?[41,54,36]:[85,14,21],h))
  }else if(id==='R75'){
   set(.14*support,-.07,-.029-.032*h,9*h,-6*h,9*h,3*h,-17*h)
   pose(d=>armBlend([74+d*4,39,115,19,1.5,0,.95],hold(.115,.37,.69,.903)))
  }else throw Error('Unknown balance '+id)
 }
 return {...f,weight:1,phase:'idle',layers:{time,breath:0,sway:.5}}
}

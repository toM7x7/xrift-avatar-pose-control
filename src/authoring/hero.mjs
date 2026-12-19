import {Vector3,Quaternion} from 'three'
import {handFrame} from './hand.mjs'
import {arm} from './item-motion.mjs'
import {restPoint,eulerYXZ} from './math.mjs'
import {clamp,ease,mix,vec,entry,wrap,stance,getUp,heroBase} from './hero-basis.mjs'
import {heroTeacher} from './hero-teacher.mjs'
import {heroAt} from './hero-poses.mjs'

// Reconstruct the moving shoulder using the same chest weights as the
// solver. Ease into the last part of the reach to avoid elbow pops.
function joint(f,info,side,d){
 const {rig,torso,basisInv,limbs}=info
 const limb=limbs[side],k=.95/info.hipHeight
 const b=rig.bones,hip=restPoint(rig,b.hips)
 const chest=eulerYXZ(...f.torso.rot),pelvis=eulerYXZ(...f.pelvis.rot)
 const pos=new Vector3(...f.pelvis.offset)
 pos.y+=.95
 const from=new Vector3()
 const follow=(to,q)=>{
  pos.addScaledVector(to.clone().sub(from).applyQuaternion(q),k)
  from.copy(to)
 }
 let local=pelvis
 for(const [i,bone] of torso.entries()){
  follow(restPoint(rig,bone).sub(hip).applyQuaternion(basisInv),local)
  const w=f.torso.weights[i]??(i+1)/torso.length
  local=pelvis.clone().slerp(chest,w)
 }
 const armQ=local.clone()
 if(limb.clavicleRest){
  follow(limb.clavicleRest.local,local)
  const [prot,lift]=f.clavicles[side]
  armQ.multiply(eulerYXZ(-d*prot,0,d*lift))
 }
 follow(limb.shoulderLocal,armQ)
 return pos
}
function bendReach(f,info,side,d){
 const shoulder=joint(f,info,side,d)
 const limb=info.limbs[side],k=.95/info.hipHeight
 const hand=f.hands[side],v=new Vector3(...hand.position).sub(shoulder)
 const dist=(limb.upperLength+limb.foreLength)*k
 const length=v.length()/dist
 if(length>.93){
  const q=clamp((length-.93)/.096)
  hand.position=v.setLength((.93+.048*q*(2-q))*dist).add(shoulder).toArray()
 }
}
export function heroTiming(intent,j,id){
 const role=intent['role'+j],hold=intent['hold'+j]
 const rate=intent['rate'+j],size=intent['size'+j],spin=intent['spin'+j],hand=intent['hand'+j]
 const hero=period({rate:rate==='fast'?.88:rate==='slow'?1.23:1,
  height:size==='soft'?.38:size==='strong'?.87:.57,
  spin:spin==='left1'?1:spin==='right1'?-1:0,comedy:role==='sting',burst:role==='burst',offer:id==='kneel',vow:role==='vow',holdTime:hold==='short'?-.47:hold==='long'?1.14:0})
 hero.hand=hand??'right'
 const mark=hero.comedy?1.79:hero.burst?2.125:hero.offer?1.51:.887
 return {length:hero.length,peak:(hero.end+mark*hero.rate)/hero.length,hero}
}
export function sampleHero(frame,info,step,t){return hero(frame,info,step.hero,t)}
export function heroFields(field,speed,hands,id){
 if(id==='kneel')return [
  field('role','片膝をついて',[['offer','手を差し出す'],['vow','胸に拳を寄せて礼']],'offer'),
  field('hand','使う手',hands.slice(0,2),'right'),
  field('hold','ひざまずく長さ',[['short','短く'],[null,'標準'],['long','長く']]),
  field('rate','動く速さ',speed)
 ]
 return [
  field('role','着地したら',[['stare','顔を上げる'],['sting','痛くて手を振る'],['burst','手のひらで放つ']],'stare'),
  field('hand','床につく手',hands.slice(0,2),'right'),
  field('spin','空中で回転',[['left1','左1周'],[null,'なし'],['right1','右1周']]),
  field('size','ジャンプの高さ',[['soft','低く'],[null,'標準'],['strong','高く']]),
  field('rate','踏み切りと着地',speed)
 ]
}
export function heroTitle(intent,j,id){
 const side=intent['hand'+j]==='left'?'左':'右'
 const spin=intent['spin'+j]
 const rise=({soft:'低く',strong:'高く'})[intent['size'+j]]??''
 const pace=({fast:'素早く',slow:'ゆっくり'})[intent['rate'+j]]??''
 if(id==='kneel'){
  const hold=({short:'一瞬',long:'じっくり'})[intent['hold'+j]]??''
  return pace+'片膝をつき、'+hold+(intent['role'+j]==='vow'?side+'の拳を胸に寄せて礼':side+'手を差し出す')
 }
 return rise+'跳んで'+(spin?(spin==='left1'?'左':'右')+'に1周、':'')+pace+side+'の拳と片膝で着地し、'+
   (intent['role'+j]==='burst'?'手のひらから放つ':intent['role'+j]==='sting'?'痛くて手を振る':'顔を上げる')
}
function reflect(f){
 for(const {rot:q} of [f.pelvis,f.torso,f.head]){q[0]*=-1;q[2]*=-1}
 f.pelvis.offset[0]*=-1
 for(const field of ['feet','hands','fingers','clavicles','elbows']){
  const pair=f[field],right=pair.right
  pair.right=pair.left
  pair.left=right
 }
 for(const s of ['left','right']){
  f.hands[s].position[0]*=-1
  f.hands[s].q[1]*=-1
  f.hands[s].q[2]*=-1
  f.elbows[s][0]*=-1
  f.feet[s].pos[0]*=-1
 }
 return f
}
const angle=(a,b,u)=>new Quaternion(...a).slerp(b,u).toArray()
const clock=v=>Math.round(v*60)/60
function period({height=.56,spin=0,rate=1,comedy=false,burst=false,offer=false,vow=false,holdTime=0}={}){
 const duration=clock(2*Math.sqrt(2*height/9.81))
 const start=clock(.82*rate)
 const end=clock(start+duration)
 if(offer){
  const kneel=clock(1.93*rate),stand=2.67+holdTime
  return {offer,vow,holdTime,start:0,end:kneel,stand,rate,duration:0,spin:0,length:clock(kneel+(stand+1.94)*rate)}
 }
 const stand=comedy?2.69:burst?3.52:1.30
 return {start,end,stand,rate,duration,spin,comedy,burst,length:clock(end+(stand+1.94)*rate)}
}
const anchors=new WeakMap()
function hero(base,info,stage,seconds){
 const {start,end,rate,duration,spin,stand,comedy,offer,burst}=stage
 const f=structuredClone(base)
 const u=offer?1:clamp((seconds-start)/duration)
 const when=(seconds-end)/rate
 const since=offer?stand+Math.max(0,-when,when-stand):when
 const t=offer?1:(seconds-start)/rate
 const inAir=u>1e-8&&u<1-1e-8
 const crouch=ease(t,-.79,-.31)*(1-ease(t,-.31,0))
 const spring=ease(t,-.302,0)*(1-ease(u,0,.44))
 const wide=ease(u,.05,.90)
 const profile=typeof __MOTION_NOTE_ONLY__==='undefined'&&stage.teacher?heroTeacher:heroAt
 const vault=inAir?profile('vault',u):null
 const star=clamp(vault?.[23]??0),knee=clamp(vault?.[24]??0)
 const reach=ease(u,.4,1)
 const down=offer?1:1-(1-clamp((since-.018*ease(since,0,.046))/.318))**3
 const bend=ease(since,-.136,.25)
 const {up,reset}=getUp(since,stand)
 const hold=down*(1-up)
 const advance=ease(since,stand+.51,stand+.918)
 const back=ease(since,stand+1.21,stand+1.61)
 const stride=Math.sin(Math.PI*advance),retreat=Math.sin(Math.PI*back)
 const ready=wide*(1-reset)
 const low=reach*(1-reset)
 const deep=bend*(1-up)
 const enter=entry(offer)
 let beat
 if(when>=enter){
  const delta=profile(stance(stage),(when-enter)/(wrap(stand)-enter))
  beat=heroBase(offer,when,stand,comedy||burst).map((x,i)=>x+delta[i])
 }
 const liftHand=beat?clamp(beat[22]):+Boolean(offer)
 f.pelvis.offset=[
  .066*(ready-hold)+.164*ease(since,stand-.008,stand+.584)*(1-ease(since,stand+.816,stand+1.331))
  -.112*ease(since,stand+.844,stand+1.286)*(1-ease(since,stand+1.451,stand+1.81)),
  -.042-.17*crouch+.013*spring-.146*ready-(.95-.5115-.042-.146)*hold-.045*retreat-.098*up*(1-advance)-.038*ease(since,stand+1,stand+1.214)*(1-ease(since,stand+1.224,stand+1.45)),
  -.022-.085*crouch+.018*spring-.103*ready+.05*hold+.211*ease(since,stand,stand+.586)*(1-ease(since,stand+.893,stand+1.321))+.069*stride+.027*ease(since,stand+.155,stand+.50)*(1-ease(since,stand+.517,stand+.704))]
 f.pelvis.rot=[6*low,10*crouch+3*star+12*low+39*deep,0]
 f.torso.weights=[1/3+(.67-1/3)*deep,2/3+(.88-2/3)*deep,1]
 f.torso.rot=beat?.slice(0,3)??[10*low+34*deep,26*crouch-6*star+23*low+54*deep,5*low+43*deep]
 f.head.rot=beat?.slice(3,6)??[3*low,mix(-6*star+10*crouch+7*low,60,deep),5*deep]
 f.legs.maxKnee=124
 f.knees.out=6-5*ready
 f.feet.left={pos:[.15+.086*wide*(1-back),.304*wide*(1-back)],toeOut:12,heel:4.3*spring,pivot:0,lift:.082*retreat+.0012*spring}
 f.feet.right={pos:[-.15+.004*wide*(1-advance),-.591*wide*(1-advance)],toeOut:12-20*wide*(1-advance),
   heel:4.3*spring+69*wide*(1-advance)+29*stride+10*ease(since,stand+.736,stand+.844)*(1-ease(since,stand+.946,stand+1.049)),lift:.0012*spring+(.0022-.0007*down)*wide*(1-advance)+.101*stride+.00149*ease(since,stand+.77,stand+.88)*(1-ease(since,stand+1.043,stand+1.068)),pivot:0}
 if(inAir){
  const entry=key=>{
   let byRig=anchors.get(stage)
   if(!byRig)anchors.set(stage,byRig=new WeakMap())
   let cache=byRig.get(info)
   if(!cache)byRig.set(info,cache=new Map())
   if(!cache.has(key))cache.set(key,hero(base,info,stage,key))
   return cache.get(key)
  }
  f.feet.left.swing=[knee,1.82,1.46,13]
  f.feet.right.swing=[knee,.37,1.44,12]
  f.flight={launch:entry(start),arrival:entry(end),rise:4.905*duration**2*u*(1-u),yaw:spin*360*ease(u,.03,.968),pitch:0,toward:u}
 }
 const wind=16+31*crouch+61*spring+95*star
 const high=vec([wind,8-86*crouch+22*spring,23+11*star,-14*star],[68,-64,18,0],low)
 const wing=beat?.slice(6,10)??vec(high,[38,-39,14,0],deep)
 arm(f,info,'left',1,...wing)
 const main=vec([wind,8-86*crouch,23+16*star,0],[29,8,33,4],low)
 const handArc=beat?.slice(10,17)??[...main,1.5-.3*low,0,0]
 arm(f,info,'right',-1,...handArc)
 const place=ease(deep,.18,.98)*(1-liftHand)
 f.clavicles.right[0]+=35*place
 const hand=f.hands.right
 const target=[-.31,.1109,.161]
 const knuckles=handFrame(new Vector3(.045,-1,.04),new Vector3(1,.05,.213))
 hand.position=vec(hand.position,target,place)
 hand.position[0]+=beat?.[20]??0
 hand.q=angle(hand.q,knuckles,place)
 if(burst&&beat){
  const stop=handFrame(new Vector3(.20,1,.341),new Vector3(.142,-.28,1))
  hand.q=angle(hand.q,stop,clamp(beat[21]))
 }
 f.elbows.right=vec(f.elbows.right,[-.4,.03,-.74],place)
 const fist=ease(u,.45,.96)*(1-Math.max(liftHand,ease(up,.29,.93)))
 for(const [k,v] of Object.entries(f.fingers.right)){
  v.curl=mix(v.curl,k==='thumb'?56:172,fist)
  v.curl+=beat?.[k==='thumb'?17:18]??0
  if(k!=='thumb')v.spread+=-4*fist+(beat?.[19]??0)
 }
 bendReach(f,info,'right',-1)
 bendReach(f,info,'left',1)
 const planted=hold>=.99999
 const moving=ready>0&&!planted||stride>1e-6||retreat>1e-6
 f.floorProgress=planted?1:moving?.5:0
 f.phase='hero'
 f.kneeling=stage.hand??'right'
 f.plantedFist=planted&&place>=.99999
 return f.kneeling==='left'?reflect(f):f
}

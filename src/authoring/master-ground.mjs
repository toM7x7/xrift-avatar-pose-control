// Lab-only floor studies. Time 0 is an authored contact pose, not a
// standing entry. Rotation is anatomical [yaw, pitch, roll] in degrees.
import {makeExercise,arm} from './item-motion.mjs'
import {resolveKey} from './clip.mjs'
import {makeFloor,sampleFloor} from './master-floor.mjs'

const studies={
 A66:['体育座り',7,.05,.32,.55,.78],
 A68:['大の字',8,.04,.29,.47,.63],
 A69:['五体投地・伏せた姿勢から',9,.04,.26,.46,.72],
 A78:['床ウェーブ・膝立ち',8,.14,.37,.49,.62],
 A87:['開脚フィニッシュ・座位',8,.04,.31,.55,.73],
 A94:['床が大好き',7,.05,.34,.49,.74],
 A95:['透明な椅子消失',6,.14,.44,.59,.72],
 A100:['強制終了キャンセル・座位',9,.29,.50,.70,.84]
}
export const groundPhases=Object.fromEntries(Object.entries(studies).map(([id,s])=>[id,s.slice(2)]))
export function makeGround(id){
 if(!Object.hasOwn(studies,id))throw Error('Unknown floor study')
 const [title,duration]=studies[id]
 const clip=id==='A78'?makeFloor('A61'):makeExercise({motion:'stretch'})
 if(id==='A69'||id==='A94')clip.keys.base.hands=makeFloor('A61').keys.lower.hands
 delete clip.idle.exercise
 delete clip.idle.masterFloor
 return {...clip,id,title,idle:{...clip.idle,duration,masterGround:id}}
}

function smooth(x){
 const s=Math.min(1,Math.max(0,x))
 return s*s*s*(10+s*(-15+6*s))
}
function hold(u,a,b,c,d){
 return smooth((u-a)/(b-a))*smooth((d-u)/(d-c))
}
const D=Math.PI/180
// Keep the hip joint at the indicated height while the torso rotates.
// This is particularly important when rolling from seated onto the back.
function spine(f,h,z,hip,chest,head,yaw=0,roll=0){
 f.pelvis={rot:[0,hip,0],offset:[0,h+.06*Math.cos(hip*D)-.95,z+.06*Math.sin(hip*D)]}
 f.torso.rot=[0,chest,roll]
 f.head.rot=[yaw,head,roll]
 f.knees.out=0
}
function foot(f,s,x,z,angle,lift=0,heel=0){
 f.feet[s]={pos:[x,z],toeOut:angle,pivot:0,heel,lift}
}
const sides=[['left',1],['right',-1]]
function onBack(f,info,id,u){
 const cancel=id==='A100'
 const down=cancel?hold(u,.02,.25,.54,.72):hold(u,.02,.32,.72,.98)
 const spread=hold(u,.25,.46,.64,.82)
 const hand=cancel?hold(u,.38,.51,.88,.99):0
 const wave=hold(u,.67,.77,.87,.96)
 spine(f,.108+.004*down,0,-4-85*down,-8-80*down,1-84*down)
 for(const [s,d] of sides){
  const z=.51+.22*down
  const x=.02+.196*spread
  const lift=.020*(1-(1-4*down*(1-down))*(1-4*spread*(1-spread)))
  foot(f,s,d*(.09+x),z,Math.atan2(x,z)/D,lift)
  const up=s==='right'?hand:0
  const shake=wave*Math.sin(24*Math.PI*u)
  arm(f,info,s,d,36+39*spread+up*(40+shake*9),20-spread*18+up*52,38-20*spread+up*37*wave,0,1.5,0,up*wave)
 }
}
function seated(f,info,id,u){
 const split=id==='A87',drop=id==='A95'
 const settle=drop?hold(u,.27,.42,.76,.99):hold(u,.06,.34,.78,.98)
 const look=hold(u,.39,.55,.70,.83)
 const up=hold(u,.33,.55,.70,.88)
 const angle=split?10+57*settle:0
 const height=drop?.65-.54*settle:.11
 const hip=drop?-6*settle:2
 const turn=drop?-56*look:split?0:46*look
 spine(f,height,drop?-.38*settle:0,hip,drop?8-25*settle:split?-5:6+12*settle,
  drop?3+14*settle:split?-11*up:10+24*settle,turn)
 for(const [s,d] of sides){
  if(split){
   const r=.68+.06*settle
   foot(f,s,d*(.09+r*Math.sin(angle*D)),r*Math.cos(angle*D),angle,.018*4*settle*(1-settle))
   arm(f,info,s,d,42+105*up,5+8*up,30,0)
  }else if(drop){
   foot(f,s,d*.09,.10,0)
   const startle=hold(u,.25,.42,.49,.62)
   arm(f,info,s,d,25+28*(1-settle)+47*startle,42-32*settle,29+44*startle,0,1.5,0,startle)
  }else{
   foot(f,s,d*.09,.445,0)
   arm(f,info,s,d,47+15*settle,40+29*settle,39+44*settle,0)
  }
 }
}
function prone(f,info,id,u){
 const flat=id==='A69'
 const push=flat?1-hold(u,.02,.35,.70,.98):hold(u,.08,.38,.44,.63)
 const reach=flat?hold(u,.13,.44,.63,.87):0
 spine(f,.146,0,89-13*push,88-23*push,76-32*push,flat?0:-40+22*push)
 for(const [s,d] of sides){
  foot(f,s,d*.09,-.93,0,0,69)
  f.elbows.weight=2
  f.elbows[s]=[d*.95,.16,-.26]
  const hand=f.hands[s]
  hand.position=[d*(.30-.117*reach),.052+.006*reach,.635+.302*reach]
 }
}
export function sampleGround(clip,info,t){
 const {masterGround:id,duration}=clip.idle
 const time=((t%duration)+duration)%duration,u=time/duration
 if(id==='A78'){
  // Chest lowers first, then the abdomen folds, then the torso unrolls.
  const f=sampleFloor(clip,info,t)
  const pulse=hold(u,.34,.47,.50,.64)
  f.torso.rot[1]-=19*pulse
  f.head.rot[1]-=19*pulse
  return f
 }
 const f=resolveKey(clip.keys.base,info)
 if(id==='A68'||id==='A100')onBack(f,info,id,u)
 else if(id==='A69'||id==='A94')prone(f,info,id,u)
 else seated(f,info,id,u)
 return {...f,weight:1,phase:'floor',layers:{time,breath:0,sway:.5}}
}

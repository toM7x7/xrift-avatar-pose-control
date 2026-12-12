import bounce from '../../specs/crouch-bounce.v1.json' with {type:'json'}

const titles={dance:'ダンス',vertical:'上下のリズム',lateral:'左右のスウェー'}
const sides=[['left',1],['right',-1]]

// The two-beat side transfer and the one-beat knee pulse run on independent
// layers. Wrists follow the shoulders. Neither foot leaves its contact point.
export function makeDynamicPose({motion,pace,intensity,arms}){
 if(!Object.hasOwn(titles,motion))throw Error('未対応の動作です')
 const dance=motion==='dance',vertical=motion==='vertical'
 const beat=pace==='slow'?.8:pace==='fast'?.4:.55
 const power=intensity==='soft'?.48:intensity==='strong'?1:.74
 const open=arms==='open'
 const stride=(vertical?.012:dance?.116:.165)*power
 const drop=(vertical?.288:dance?.12:.046)*power
 const bend=(vertical?24:dance?10:4)*power
 const z=vertical?-.044:-.052
 const y=vertical?-.035:-.068
 const width=vertical?.14:dance?.17:.2
 const base=structuredClone(bounce.keys.base)
 base.pelvis={offset:[0,y,z],rot:[0,4,0]}
 base.torso={rot:[0,6,0]}
 base.head.rot=[0,-2,0]
 for(const [side,s] of sides){
  base.feet[side]={pos:[s*width,0],toeOut:13}
  base.clavicles[side]=[2,2]
  base.hands[side]={
   anchor:'shoulders',point:'wrist',position:[s*(open?.446:.31),-.17,.265],
   fingers:[s*.4,.37,.85],palm:[-s*.9,-.36,.18]
  }
 }
 // All pulses compress the legs while the upper body folds slightly. The
 // accent varies over four beats without changing the planted foot targets.
 const pulse={
  pelvis:{offset:[0,y-drop,z-drop*.37],rot:[0,4+bend*.54,0]},
  torso:{rot:[0,6+bend,0]},head:{rot:[0,-2+bend*.26,0]},hands:{}
 }
 for(const [side,s] of sides){
  const [x,h,f]=base.hands[side].position
  pulse.hands[side]={position:[x+s*(vertical?.075:.01)*power,h+(vertical?.146:.05)*power,f]}
 }
 function sideKey(sign){
  const d=sign*power
  const key={
   pelvis:{offset:[sign*stride,y,z],rot:[d*(dance?-8:3),4,d*3]},
   torso:{rot:[d*(dance?16:vertical?3:10),6,d*(dance?10:vertical?2:-10)]},
   head:{rot:[d*(dance?12:6),-2,d*(dance?6:-4)]},hands:{},clavicles:{}
  }
  for(const [side,s] of sides){
   const high=s*d
   if(dance){
    key.clavicles[side]=[2,6+6*high]
    key.hands[side]={
     position:[s*((open?.472:.336)+high*.018),-.065+high*.277,.245-high*.026],
     fingers:[s*.19,.36+high*.77,.68-high*.33],palm:[-s*.7,-.3,.44]
    }
   }else if(!vertical){
    key.hands[side]={
     position:[s*((open?.548:.406)-high*.018),-.213-high*.077,.19+high*.036],
     fingers:[s*.63,.10-high*.39,.69],palm:[-s*.66,-.78,.13]
    }
   }
  }
  return key
 }
 const keys={base,pulse,right:sideKey(-1),left:sideKey(1)}
 const idle={
  duration:4*beat,fps:60,base:'base',repeatFirstFrame:true,
  breath:{key:'pulse',period:beat,inhaleShare:.5,depths:[1,.77,.92,.82]},
  sway:{from:'right',to:'left',period:2*beat,phase:0,amount:1}
 }
 return {id:'dynamic-'+motion,title:titles[motion],version:'1.0.0',keys,idle}
}

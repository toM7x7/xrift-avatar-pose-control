import bounce from '../../specs/crouch-bounce.v1.json' with {type:'json'}
import {checkComposedIntent} from './composed-intent.mjs'

const sides=[['left',1],['right',-1]]

// Wrist, fingertips and palm normal in a shoulder frame. Mirroring the three
// vectors together lets one arm hold a pose while the other follows the beat.
function hand(style,s,accent,energy){
 const target=(x,y,z,fx,fy,fz,px,py,pz)=>({
  anchor:'shoulders',point:'wrist',position:[s*x,y,z],
  fingers:[s*fx,fy,fz],palm:[s*px,py,pz]
 })
 switch(style){
  case 'up':return target(.465,.357,.169,.42,.82,.18,-.22,-.05,1)
  case 'open':return target(.61,-.077,.12,.9,.09,.36,-.3,-.88,.4)
  case 'front':return target(.239,-.105,.46,.11,.13,.97,-.68,-.68,.08)
  case 'down':return target(.295,-.446,.117,.12,-.91,.42,-.92,-.14,-.20)
  // Let the fingers turn inward with a hanging forearm. A fixed outward angle
  // exceeds 30° of side bend at small amplitudes, even when both extremes pass.
  case 'auto':return target(.295+.064*energy,-.446+.33*energy+.238*accent,.117+.14*energy,
   -.02+.19*energy,-.91+1.21*energy+.64*accent,.42+.37*energy-.23*accent,
   -.89,-.16-.2*energy,-.16+.5*energy)
 }
}

export function makeComposedPose(intent={}){
 checkComposedIntent(intent)
 const {sway=0,dip=0,bpm=108,leftArm='auto',rightArm='auto',turn=0}=intent
 const x=sway/100,y=dip/100,active=x>0||y>0
 const beat=60/bpm,energy=Math.max(x,y)
 const width=.12+.064*x+.017*y
 const arms={left:leftArm,right:rightArm}
 const base=structuredClone(bounce.keys.base)
 for(const [side,s] of sides){
  base.feet[side]={pos:[s*width,0],toeOut:12}
  const style=arms[side]
  base.clavicles[side]=[style==='front'?5:0,style==='up'?16:style==='open'?6:1]
 }
 // The stronger transfer rolls the pelvis one way and rotates the chest
 // back toward the leading foot. Gaze remains independent of that turn.
 function key(sign,amount){
  const d=sign*x,a=amount*y
  const pose={
   pelvis:{offset:[d*.14,-.029-.028*x-.242*a,-.026-.026*energy-.076*a],
    rot:[-5*d,3+9*a,2*d]},
   torso:{rot:[10*d,3+17*a+(active?0:-1.4*amount),-5*d]},
   head:{mode:'body',rot:[32*turn,-1+3*a,-3*d],neck:.5},hands:{}
  }
  for(const [side,s] of sides){
   const style=arms[side]
   const target=hand(style,s,s*d,energy)
   if(style==='auto')target.position[1]+=.065*a
   pose.hands[side]=target
  }
  return pose
 }
 Object.assign(base,key(0,0))
 const keys={base,pulse:key(0,1),right:key(-1,0),left:key(1,0)}
 // Keep exactly four beats at the requested BPM. An integer number of frames
 // per beat avoids a fractional last sample even at odd tempos like 113 BPM.
 const idle={base:'base',duration:4*beat,fps:Math.round(60*beat)/beat,repeatFirstFrame:true,
  breath:{key:'pulse',period:active?beat:4*beat,inhaleShare:.5,depths:active?[1,.83,.92,.78]:[1]},
  sway:{from:'right',to:'left',period:2*beat,phase:0,amount:1}
 }
 if(active||intent.style&&intent.style!=='groove'){
  idle.trajectory={style:intent.style??'groove',leftArm,rightArm,sway,dip,bpm}
 }
 return {id:'compose',version:'1.1.0',title:'動きの組み合わせ',keys,idle}
}

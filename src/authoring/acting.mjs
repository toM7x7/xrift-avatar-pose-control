import {arm} from './item-motion.mjs'

const sides=[['left',1],['right',-1]]
function ease(x){
 const t=Math.min(1,Math.max(0,x))
 return t*t*t*(10+t*(6*t-15))
}
export function actingTiming(row,rate,hold){
 const speed=rate==='slow'?1.22:rate==='fast'?.86:1
 if(row.includes('approach'))return {length:Math.round(3.6*speed*60)/60,peak:.37}
 if(row.includes('release')){
  // Extend only the hold. Release and recovery keep their original duration.
  const delay=hold==='long'?1.2:hold==='short'?-.58:0
  return {length:Math.round((3.6+delay)*speed*60)/60,peak:(1.87+delay)/(3.6+delay),delay}
 }
}

// The neutral pose matches the entry and exit of other scenes.
export function act(frame,info,step,u){
 const {power:p,hand}=step
 if(step.row[0]==='approach'){
  const reply=step.role==='reply'
  const raised=ease((u-(reply?.19:.055))/.21)*(1-ease((u-.66)/.29))
  const walk=reply?0:ease(u/.14)*(1-ease((u-.45)/.21))
  const lean=ease((u-.52)/.17)*(1-ease((u-.77)/.22))
  const wave=2*Math.PI*(u-(reply?.20:.07))*4.1
  const stride=2*Math.PI*(u-.045)*3.35
  const swing=Math.sin(stride),shift=Math.cos(stride)
  frame.pelvis.offset=[.047*walk*shift,-.042-.029*walk*shift**2-.023*lean,-.022-.027*lean]
  frame.pelvis.rot=[walk*7*swing,lean*4,walk*3*shift]
  frame.torso.rot=[-walk*8*swing,walk*9+lean*16,4*walk*shift-lean*5]
  frame.head.rot=[walk*4*swing,lean*6-8*raised,lean*14+raised*3]
  for(const [s,d] of sides){
   frame.feet[s].lift=.104*walk*Math.max(0,d*swing)**2
   if(hand===s||hand==='both'){
    arm(frame,info,s,d,16+raised*(53+18*p+17*p*Math.sin(wave)),8+raised*27,
     23+raised*(79+10*p*Math.sin(wave)),raised*25,1.5,0,raised)
   }else arm(frame,info,s,d,16+walk*(13+9*d*swing),8+walk*(9+34*d*swing),23+walk*(35+16*d*swing),0)
  }
  return
 }
 const t=u*(3.6+step.delay)
 const side=hand==='left'?1:-1
 const draw=ease(t/.85)
 const send=ease((t-1.20-step.delay)/.57)
 const back=ease((t-2.32-step.delay)/1.28)
 const wind=draw*(1-send),reach=send*(1-back)
 const recoil=step.recoil==='big'?ease((t-1.80-step.delay)/.50)*(1-ease((t-2.30-step.delay)/1.04)):0
 frame.pelvis.offset=[side*(.057*wind-.03*reach),-.042-p*(.099*wind+.052*reach)+.024*recoil,-.022-.045*wind+.053*reach-.096*recoil]
 frame.pelvis.rot=[side*(21*wind-6*reach),8*wind+6*reach-9*recoil,side*3*wind]
 frame.torso.rot=[side*(43*wind-4*reach),11*wind+(8+9*p)*reach-29*recoil,side*(6*wind-7*recoil)]
 frame.head.rot=[side*8*wind,5*wind+5*reach-12*recoil,0]
 for(const [s,d] of sides){
  const near=d===side
  arm(frame,info,s,d,16+(near?5:18)*wind+(59+11*p)*reach-13*recoil,
   8+(near?3:57)*wind+59*reach,23+(near?64:72)*wind+(42-34*p)*reach+16*recoil,
   -13*wind-6*reach,.88,42*reach)
 }
}

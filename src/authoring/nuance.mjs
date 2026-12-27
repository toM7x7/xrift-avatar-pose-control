import {stanceFeatures} from './stance-features.mjs'
import beta from './stance-weights.v1.json' with {type:'json'}
import {arm} from './item-motion.mjs'

export const nuanceNames={nuance:'気持ちを表す'}
export const nuanceRoles={
 peek:'そっと覗き込む',recoil:'びくっと引く',relief:'ほっと息をつく',joy:'喜びがあふれる',
 shy:'照れて目をそらす',resolve:'覚悟を決める',loss:'がっかりする',pride:'得意げに見せる'
}
const focus={peek:'覗く側',recoil:'かばう手',relief:'胸元に寄せる手',joy:'高く上げる手',
 shy:'顔に寄せる手',resolve:'握る手',loss:'傾く側',pride:'広げる手'}
const footwork=[['stay','その場で'],['forward','前に一歩'],['back','後ろに一歩']]
const direction=key=>({resolve:'forward',recoil:'back'})[key]??'stay'
const style=(r,j)=>r['role'+j]??'peek'
const side=[['right','右'],['left','左']]
const size=[['soft','控えめ'],[null,'標準'],['strong','大きく']]
const linger=[['short','短く'],[null,'標準'],['long','長く']]
export function nuanceFields(field,speed,r,j){
 const k=style(r,j)
 return [field('role','反応',Object.entries(nuanceRoles),'peek'),
  field('hand',focus[k],side,'right'),field('signal','足の運び',footwork,direction(k)),
  field('size','身振り',size),field('hold','余韻',linger),field('rate','速さ',speed)]
}
export function nuanceTitle(r,j){
 const k=style(r,j)
 const label=(choices,v)=>choices.find(([x])=>x===v)?.[1]
 return [nuanceRoles[k],focus[k]+'は'+label(side,r['hand'+j]??'right'),label(footwork,r['signal'+j]??direction(k)),
  label(size,r['size'+j]),r['hold'+j]&&'余韻を'+label(linger,r['hold'+j]),{slow:'ゆっくり',fast:'速く'}[r['rate'+j]]].filter(Boolean).join('・')
}

// Read, strike, settle, linger, release. Durations are in seconds.
const beats={
 peek:[.48,.63,.54,.34,.77],recoil:[.14,.32,.55,.22,.72],
 relief:[.68,.82,.84,.19,.68],joy:[.49,.48,.53,.43,.69],
 shy:[.47,.58,.66,.26,.7],resolve:[.62,.49,.37,.33,.69],
 loss:[.62,.7,.56,.39,.82],pride:[.53,.56,.79,.29,.72]
}
const round=x=>Math.round(x*60)/60
export function nuanceTiming(r,j,linked=false){
 const key=style(r,j)
 const tempo=r['rate'+j],rate=tempo==='fast'?.84:tempo==='slow'?1.25:1
 const wait=r['hold'+j],extra=wait==='long'?.62:wait==='short'?-.17:0
 const d=r['hand'+j]==='left'?1:-1
 const level=r['size'+j],gain=level==='soft'?.76:level==='strong'?1.105:1
 const signal=r['signal'+j]??direction(key),walk=signal!=='stay'
 const stride=walk?(signal==='back'?-.17:.216)*gain:0
 const [ready,accent,tail,pause,reset]=beats[key]
 const out=round(Math.max(ready,key==='recoil'?.441:.52)*rate)
 const land=round(out+(key==='recoil'?.385:.49)*rate)
 const prep=round(ready*rate)
 const peak=round(walk&&key!=='recoil'?land+.205*rate:(ready+accent)*rate)
 const settle=round(Math.max(peak,walk?land:0)+tail*rate)
 const release=round(settle+pause+extra)
 const back=round(release+.48*rate)
 const home=round(back+.476*rate)
 const length=round(walk?home+.54*rate:release+(linked?.44:reset)*rate)
 return {length,nuance:{key,d,rate,gain,stride,prep,peak,settle,release,...walk&&{out,land,back,home}}}
}

// The staged action has separate clocks for looking, carrying the body
// and finishing the gesture. +X is the actor's left, +Z is forward.
// Body key: thorax yaw/pitch/bank, head yaw/pitch/bank in world space,
// pelvis yaw/pitch, pelvis delta in mm (x, y, z). Arm key: elevation,
// plane, elbow flexion, curl delta, pronation, wrist bend, shoulder hike.
// First arm always follows the performing side. Values are mirrored in
// the sampler, not by running one side of the body backwards in time.
const restArm=[34.8,8,23,0,0,0,0]
const rest=[Array(11).fill(0),restArm,restArm]
const score={
 peek:[
  [[14,3,1, 34,-2,7, 4,1, 15,-9,1],[26,27,52,11,7,0,2],[26,4,29,1,7,0,0]],
  [[16,36,-12, 30,17,-21, 5,12, 47,-53,7],[63,45,112,-9,57,-5,5],[25,-34,25,5,14,6,-2]],
  [[18,21,-6, 12,16,-5, 5,8, 43,-43,-14],[51,52,105,-6,50,-5,2],[23,-27,25,5,14,5,-3]]],
 recoil:[
  [[1,2,0, 10,3,2, 0,1, 0,-8,-1],[33,14,31,2,9,1,2],[31,12,28,2,8,1,2]],
  [[-8,-17,9, 9,-1,-5, -8,-4, -35,-86,-28],[68,42,34,-14,65,-30,6],[54,25,88,-12,59,-24,11]],
  [[-12,-4,5, 13,4,-3, -6,-1, -15,-51,-22],[57,59,61,-10,52,-18,4],[43,29,78,-5,48,-21,3]]],
 relief:[
  [[-6,-6,-1, 5,-13,-5, 1,-1, 4,-4,7],[34,54,109,22,25,9,8],[33,30,71,17,14,3,7]],
  [[7,23,4, 2,28,10, 4,7, -19,-55,-27],[42,66,108,-3,19,1,-3],[30,-12,23,-6,33,19,-6]],
  [[3,11,3, -9,0,6, 2,4, -30,-25,-18],[20,24,47,-5,19,11,-4],[22,-6,19,-3,12,10,-4]]],
 joy:[
  [[-7,13,5, -9,4,6, -3,5, -21,-77,-20],[30,29,90,55,16,4,4],[28,33,82,50,24,4,3]],
  [[12,-6,-6, -4,-16,-9, -4,0, 36,8,11],[145,21,24,67,10,-6,3],[101,12,78,65,9,-7,2]],
  [[8,4,-5, 9,-2,-11, -1,2, 32,-37,-4],[76,21,105,58,10,3,3],[55,17,108,49,18,0,1]]],
 shy:[
  [[-4,-1,1, 12,-6,3, 2,1, -13,-6,1],[29,26,61,13,16,4,4],[24,16,36,4,8,3,3]],
  [[-20,17,10, -42,23,17, -5,6, -39,-57,-28],[45,50,117,14,16,-2,8],[22,54,48,26,16,5,5]],
  [[-11,14,8, -19,18,12, -4,4, -38,-44,-16],[37,58,108,6,21,2,6],[23,60,55,14,12,3,1]]],
 resolve:[
  [[10,14,-3, 4,25,-5, -2,6, -12,-41,-13],[24,24,45,47,8,0,1],[29,4,27,43,12,3,1]],
  [[-25,11,2, 4,-9,-1, 9,3, 29,-52,23],[56,58,113,69,5,-1,3],[41,-27,55,62,26,1,-3]],
  [[-12,5,0, 3,-1,-1, 8,2, 39,-36,19],[33,51,97,69,10,0,1],[31,-12,43,58,14,0,-2]]],
 loss:[
  [[-4,-7,-1, 8,-14,2, 1,0, 13,-3,7],[56,54,74,-2,-7,1,5],[54,44,76,0,-10,2,4]],
  [[9,46,-6, 2,63,-11, 3,18, 23,-107,-78],[34,40,26,-2,27,15,-5],[38,35,19,-1,24,21,-6]],
  [[6,32,-4, 0,51,-8, 3,12, 30,-74,-52],[30,38,28,1,19,13,-5],[34,34,20,0,18,18,-5]]],
 pride:[
  [[-15,10,2, -5,18,-1, -6,4, -23,-40,-17],[34,43,88,24,45,1,1],[27,25,53,33,26,1,0]],
  [[18,-11,-5, 2,-22,5, 8,-2, 47,4,14],[76,12,35,-10,-60,-4,2],[62,-7,99,42,12,0,1]],
  [[17,-6,-3, 0,-6,-4, 6,-1, 48,-11,9],[79,11,28,-9,-25,-7,-1],[57,-7,95,41,12,0,1]]]
}

const unit=x=>Math.min(1,Math.max(0,x))
const ease=x=>(x=unit(x),x*x*x*(10+x*(-15+6*x)))
const deg=Math.PI/180
// Signed offsets in seconds. A startle contracts almost as a unit.
// Relief moves through the ribcage, then the hands. Shyness and
// curiosity start with the eyes and resolve at different speeds.
const accents={
 peek:[-.11,.02,.06,.13],recoil:[-.015,0,.006,.012],relief:[.055,-.045,.07,.115],joy:[-.025,0,.018,.098],
 shy:[-.088,.005,.057,.116],resolve:[-.073,.023,.056,.128],loss:[.05,-.03,.117,.075],pride:[.012,-.04,.064,.026]
}

// One contact is two events: load the stance leg, then clear the
// moving foot. Leave the horizontal position locked at either end
// until the sole is above the contact threshold, including on return.
export function transfer(n,t){
 const {stride,out,land,back,home,rate}=n
 if(!stride)return {load:0,lift:0,heel:0,place:0}
 const go=t<(land+back)/2
 const swing=go?(t-out)/(land-out):(t-back)/(home-back)
 const u=unit(swing)
 const move=ease((u-.142)/.716)
 const place=go?move:1-move
 const arch=Math.sin(Math.PI*u)**2
 const lift=.051*arch
 const heel=8*ease((swing+.22)/.48)*ease((.91-swing)/.54)+
  (stride<0?13*ease((t-out)/(land-out)*1.6)*ease((home-t)/(home-back)*1.6)*(.48+.52*Math.max(ease((land+.28*rate-t)/(.455*rate)),ease((t-back+.28*rate)/(.45*rate)))):0)
 // Carry a slightly larger lateral displacement over a broader interval.
 // The shorter timing remains available for training and paired audits.
 const load=n.uncorrected?
  ease((t-.018*rate)/(out+.003*rate))*ease((land+.435*rate-t)/(.475*rate))+
   ease((t-n.release)/(.506*rate))*ease((home+.52*rate-t)/(.54*rate)):
  ease(t/(out+.049*rate))*ease((land+.49*rate-t)/(.53*rate))+
   ease((t-n.release+.034*rate)/(.56*rate))*ease((home+.532*rate-t)/(.57*rate))
 return {place,lift,heel,load}
}
// A change of thought does not require a return to the bind pose.
// Keep a trace of the outgoing gesture while the gaze and leading hand
// anticipate the next one. Never overlap the loop seam or foot schedules.
// Store only numerical deltas so the clip stays portable and acyclic.
export function linkNuances(steps){
 for(let i=1;i<steps.length;i++){
  const a=steps[i-1].nuance,b=steps[i].nuance
  if(!a||!b)continue
  const from=score[a.key][2],to=score[b.key][0]
  const cue=(slot,k,source,target)=>{
   if(slot===0&&k>=6||slot!==0&&k>=3)return 0
   const turn=source.d!==target.d
   const s=slot&&turn?3-slot:slot
   const sign=!slot&&turn&&k%3!==1?-1:1
   const old=source===a
   const scale=old?(!slot?(k<3?.58:.67):.66):(!slot?.38:.30)
   return sign*source.gain*scale*((old?from:to)[s][k]-rest[s][k])
  }
  const join=target=>({
   span:Math.max(.302*b.rate,Math.min(b.prep,.49*b.rate)),
   tail:(a.stride?.66:.402)*a.rate,
   values:rest.map((part,s)=>part.map((_,k)=>[cue(s,k,a,target),cue(s,k,b,target)]))
  })
  a.leaving=join(a)
  b.arriving=join(b)
 }
}
function carry(values,slot,link,t){
 if(!link||t<=-link.tail||t>=link.span)return values
 // Accelerate through the join. Sharing a position alone would leave
 // both clips at zero velocity for a perceptible frame.
 const ready=ease(1+t/link.tail)
 const leave=ease((link.span-t)/(link.span+.155))
 const enter=ease((t+.24)/.38)*ease(1-t/link.span)
 return values.map((v,k)=>{
  const [a,b]=link.values[slot][k]
  return v+ready*(a*leave+b*enter)
 })
}

function keys(n,step,t,start,delay,slot){
 const [pre,high,end]=score[n.key]
 const home=rest[slot],a=pre[slot],b=high[slot],c=end[slot]
 const read=ease((t-start)/(n.prep+delay-start))
 const push=ease((t-n.prep-delay+.055*n.rate)/(n.peak-n.prep+.055*n.rate))
 const settleDelay=n.key==='pride'?.296:n.key==='peek'?.116:-.04
 const after=ease((t-n.peak-delay-settleDelay*n.rate)/(n.settle-n.peak-settleDelay*n.rate))
 const fade=1-ease((t-n.release-delay)/(step.length-n.release-delay))
 const v=home.map((value,i)=>value+n.gain*fade*((a[i]-value)*read+(b[i]-a[i])*push+(c[i]-b[i])*after))
 if(!n.arriving&&!n.leaving)return v
 return carry(carry(v,slot,n.arriving,t),slot,n.leaving,t-step.length)
}

export function sampleNuance(frame,info,step,t){
 const n=step.nuance
 const {d,key,stride,rate}=n
 const {load,lift,heel,place}=transfer(n,t)
 const [eyes,chest,main,other]=accents[key]
 const [yaw,pitch,bank]=keys(n,step,t,Math.max(0,.045+chest)*rate,chest*rate,0)
 const [,,,look,nod,roll]=keys(n,step,t,Math.max(0,eyes)*rate,eyes*rate,0)
 const [,,,,,,hip,seat,x,y,z]=keys(n,step,t,.022*rate,0,0)
 const reach=stride*place
 const shift=(1-load)*(.001*x+.022*place)-(.166+Math.max(-.006,-bank*.00165))*load
 const dip=.001*y*(1-.39*load)-.017*load-.015*place*(1-load)-.023*place*load*ease((y+46)/32)
 // An opening chest counterbalances a forward step. Keep the combined
 // mass above the diagonal between the two feet at the presentation.
 const forward=key==='resolve'?.125:.16*ease(-pitch/9)
 const advance=(1-load)*(.001*z+(.394+forward)*reach)+.013*load
 const echo=key==='joy'?ease((t-n.settle+.083*rate)/(.244*rate))*ease((n.release+.206*rate-t)/(.363*rate)):0
 const glance=key==='shy'?ease((t-n.settle+.25*rate)/(.278*rate))*ease((n.release+.24*rate-t)/(.29*rate)):0
 frame.pelvis={offset:[d*shift,-.042+dip+.031*echo,-.022+advance],rot:[d*hip,seat,0]}
 frame.torso.rot=[d*yaw,pitch,d*bank]
 frame.head.rot=[d*(look+20*glance),nod-glance*6-echo*4,d*roll]
 frame.knees={out:6}
 frame.elbows={left:[1,-.6,.54],right:[-1,-.6,.54],weight:1.7}
 for(const [name,s] of [['left',1],['right',-1]]){
  const lead=d===s
  const lag=(lead?main:other)*rate
  const [elevation,plane,flex,grip,twist,bend,shrug]=keys(n,step,t,lag+.036*rate,lag,lead?1:2)
  const angle=elevation+echo*(lead?19:25)
  const reachUp=ease((t-n.prep-lag)/(n.peak-n.prep))*ease((step.length-t)/(step.length-n.release))
  const akimbo=key==='pride'&&!lead?reachUp:0
  const fold=akimbo?[-.49,-.9,.89,akimbo]:undefined
  const up=.8*ease((flex-56)/39)*(1-akimbo)
  arm(frame,info,name,s,angle,plane,flex,akimbo*17,1.18,0,up,shrug,fold)
  if(lead&&['peek','shy','resolve','relief'].includes(key)){
   const offset=key==='peek'?[s*.178,.093,.218]:
    key==='shy'?[s*.112,-.061,.196]:
    key==='resolve'?[s*.275,-.046,.307]:[s*.078,-.204,.184]
   const releasePalm=key==='relief'?.88*(1-ease((t-n.peak)/(n.settle-n.peak))):.94
   frame.hands[name].atHead={offset,mix:reachUp*releasePalm}
  }
  const active=(n.arriving?1:ease(t/(.31*rate)))*(n.leaving?1:ease((step.length-t)/(.34*rate)))
  const quiet=active*ease((66-angle)/32)*ease((80-flex)/38)
  frame.elbows[name]=[s*(1-.48*quiet),-.6-.08*quiet,.54-1.12*quiet]
  frame.hands[name].reachArc=active
  if(active>0){
   frame.armPlan??={}
   frame.armPlan[name]={pronation:deg*twist,flex:deg*bend,dev:0,blend:active}
  }
  const digits=frame.fingers[name]
  const fist=key==='joy'||key==='resolve'?ease((grip-15)/43):0
  for(const finger of ['index','middle','ring','little']){
   digits[finger].curl+=Math.max(-9,grip)+fist*({index:102,middle:117,ring:121,little:121}[finger])
   digits[finger].spread*=1-.9*unit(grip/80)+.66*unit(-grip/11)
  }
  digits.thumb.curl+=.24*grip+fist*31
  digits.thumb.spread*=1-.85*fist
  frame.feet[name]={pos:[s*.15,lead?reach:0],lift:lead?lift:0,heel:lead?heel:0,toeOut:12,pivot:0}
 }
 // Adjust the centre of the moving upper body in concert, leaving
 // both foot anchors untouched. Use a soft saturation to avoid a jerk
 // when a pose reaches the correction bound. Never drive it from text.
 if(load>0&&!n.uncorrected&&!n.timingOnly){
  const x=stanceFeatures(frame,n,{place,load,lift})
  const mm=x.reduce((sum,v,i)=>sum+v*beta[i],0)
  const dx=-d*.026*Math.tanh(mm/22)*load
  frame.pelvis.offset[0]+=dx
  frame.hands.left.position[0]+=dx
  frame.hands.right.position[0]+=dx
 }
 return frame
}

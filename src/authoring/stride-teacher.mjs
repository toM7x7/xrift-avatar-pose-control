// One local cycle begins at 1/4 and ends at 3/4.
// Supply an approach and follow-through outside the repeat.
// The entry and exit gestures are separate one-shot performances.
import {curve} from './pose-curve.mjs'

const rad=Math.PI/180,turn=2*Math.PI
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**3*(10-15*clamp(x)+6*clamp(x)**2)
const blend=(a,b,k)=>a+(b-a)*k
const zero=()=>Array(41).fill(0)
const tail=t=>smooth(Math.min(t,1-t)*4)
// Each arm has a local upper-arm direction, elbow and forearm twist,
// grip and a second wrist target for passes in front of the stomach.
function carry(pitch,flex,spread,twist,curl){
 spread+=.35
 const s=Math.sin(pitch*rad),c=Math.cos(pitch*rad)
 return [Math.atan2(Math.hypot(spread,s),c)/rad-16,Math.atan2(s,spread)/rad-8,flex-23,twist,curl,0,0,0,0,0,0,0]
}
const ropeHand=(x,y,z,p,r,w,amount,bend=22)=>[0,0,bend,0,111,x-.33,y+.35,z-.14,p-56,r-68,w-18,amount]
const empty=[0,0,0,0,0,0]

function rope(key,t){
 const phase=(t-.25)*2
 const cross=key==='cross',alternate=key==='step',twice=key==='double'
 // Start with the grips behind the hips. Never start winding a
 // double under or crossing the arms while still on the ground.
 const lead=twice?.111:.194
 const x=phase<0?lead*Math.tanh(phase/lead):phase>1?1+lead*Math.tanh((phase-1)/lead):phase
 const v=turn*x
 const mix=cross?Math.sin(Math.PI*clamp(x))**2:0
 const orbit=twice?2*v:v,s=Math.sin(orbit),c=Math.cos(orbit)
 const drive=alternate?Math.sin(clamp(x)*Math.PI)**4:0
 const w=tail(t)
 const hands=[1,-1].flatMap(a=>{
  // The upper forearm is also closer to the lens. Releasing the
  // hands on separate arcs keeps wrists apart while crossing.
  const amount=twice?.056:.074
  const stagger=a*mix*(1+.61*(1-mix))
  // Give the raised knee and the turning jacket room to pass.
  const y=(cross?-.36:alternate?-.374:-.40)+amount*c+stagger*.158+.258*mix
  const z=(cross?.135:alternate?.205:.20)+amount*s+.28*mix+stagger*.099+(.39+.64*clamp(-s))*mix*(1-mix)
  const open=(cross?.497:alternate?.47:.44)+.028*s-.03*drive*a
  return ropeHand(blend(open,-.161-.033*a,mix),y,z,56+14*c+16*mix,68+14*s,18+11*s-73*mix,1)
 })
 const chest=4-2*c-(cross?8:0)*mix
 const trunk=[drive*7,chest,drive*4,-drive*4,6-2*c,drive*2,
    -.019*drive,0,.015-.008*c,-2*drive,2+drive]
 return [...trunk,...hands,...empty].map(v=>v*w)
}
// A tug at the shoe. The gaze follows before the free foot reaches
// its highest point. Pull the grips back while the shoulders tip forward.
function snag(t){
 const [weight,look,tip,rear,open]=curve([
  [0,0,0,0,0,0],[.092,.25,5,3,0,.28],[.186,.82,37,11,.25,.94],
  [.26,1,54,30,.83,1],[.34,.96,40,34,1,.95],[.49,.84,34,17,.61,.77],
  [.65,.66,51,12,.22,.59],[.75,.46,32,13,0,.36],[.865,.11,-4,3,-.1,0],
  [1,0,0,0,0,0]
 ],t)
 const hands=[1,-1].flatMap(a=>carry(-73*rear-7*weight+5*open*a,23+11*open-15*rear,
  .45+.21*open+a*.048*weight-.47*rear,29*open,91*open))
 return [8*weight,tip,8*weight,16*weight,look,-5*weight,
  -.128*weight,-.099*weight,-.059*weight,0,tip*.42,...hands,...empty]
}
// Express advancing and receding feet by the angles of the actual
// thigh and shin. A shoe travelling back folds *after* the hip.
const sprint=[
 [0,17,42,15],[.12,-7,33,22],[.225,-22,49,25],[.34,-14,91,19],
 [.455,12,113,13],[.565,56,115,8],[.68,77,100,1],[.74,78,83,0],
 [.838,62,55,4],[.94,32,46,8],[1,17,42,15]
]
function pulse(u,moon){
 u-=Math.floor(u)
 const [hip,knee,shoe]=cycle(sprint,u)
 return moon?[hip*.71+8,knee*.83,shoe+6]:[hip,knee,shoe]
}
const loops=new Map()
function cycle(row,u){
 if(!loops.has(row))loops.set(row,[
  [-1+row.at(-2)[0],...row.at(-2).slice(1)],...row,[1+row[1][0],...row[1].slice(1)]
 ])
 return curve(loops.get(row),u)
}
function flight(key,t){
 const moon=key==='moon'
 // Begin and end as the thighs pass. Dissipate the asymmetric
 // stride into paired legs before the next knee can rise.
 const x=(t-.25)*2
 const u=(x<0?.027*Math.tanh(x/.027):x>1?1+.022*Math.tanh((x-1)/.022):x)-.016
 const phase=turn*(u+.5),w=tail(t)
 const L=pulse(u+.5,moon),R=pulse(u,moon)
 const accent=-Math.sin(phase+.075),lag=-Math.sin(phase-.27)
 const shoulders=moon?9:14
 const p=moon?6:15
 const trunk=[shoulders*accent,p+2*Math.cos(2*phase),-3*lag,3*lag,p*.35,1.8*lag,
  .02*accent,0,.015,-5*lag,4]
 const hands=[1,-1].flatMap(a=>{
  const push=-a*lag
  const room=blend(0.39,0.22,push**2)-.35
  const drive=1.13*push,fist=17*push*smooth(.5+push*3)
  return moon?carry(2+31*drive,63+14*push+fist,0.36-.16*push+room,-14,36):
   carry(-6+48*drive,79+14*push+fist,0.32-0.11*push+room,-7+9*push,95+16*push)
 })
 return [...trunk,...hands,...L,...R].map(v=>w*v)
}
// Momentum comes from the backward sweep before liftoff. The two
// knees are level here: a run with a specified number of steps must
// not begin with a hidden stride.
function windup(t){
 const [front,elbow,open,asym,head,pitch,tuck]=curve([
  [0,0,23,.29,0,0,0,0],
  [.15,-4,26,.35,3,4,5,0],
  [.363,-50,27,.53,5,9,8,0],
  [.448,-44,39,.47,8,4,7,0],
  [.544,2,56,.42,18,-6,6,.12],
  [.638,34,62,.47,18,-10,5,.68],
  [.757,35,55,.46,19,-7,6,1],
  [.884,19,48,.42,14,2,5,.74],
  [1,0,23,.29,0,0,0,0]
 ],t)
 const w=smooth(Math.min(t,1-t)/.13)
 const hands=[1,-1].flatMap(a=>carry(front+a*asym,elbow+a*.32*asym,open+a*.04,4,39))
 const legs=[16*tuck,33*tuck,16*tuck]
 return [-.35*asym,pitch,0,0,head,0,0,0,0,0,0,...hands,...legs,...legs].map(v=>v*w)
}
// The hands spread before the soles touch, then sweep back. During
// the comic ending the flailing arms already perform this job.
function settle(t){
 const [pitch,open,flex,look,bend,tuck]=curve([
  [0,0,.29,23,0,0,0],
  [.158,12,.59,34,6,4,.68],
  [.318,21,1.22,38,16,9,1],
  [.44,15,1.42,37,23,13,.86],
  [.533,3,1.02,30,16,8,.21],
  [.667,-24,.69,32,6,4,0],
  [.764,-27,.48,28,1,3,0],
  [.906,3,.38,28,-5,0,0],
  [1,0,.29,23,0,0,0]
 ],t)
 const arms=[1,-1].flatMap(a=>carry(pitch+3*a,flex+a,open,-7,-8))
 const w=smooth(Math.min(t,1-t)/.154)
 const legs=[13*tuck,25*tuck,11*tuck]
 return [0,bend,1,0,look,0,0,0,0,0,0,...arms,...legs,...legs].map(v=>v*w)
}
function alarm(t){
 const [look,tip,bend,open,peak,feet,heel,brake]=curve([
  [0,0,0,0,0,0,0,0,0],[.11,45,14,4,.13,.35,.28,0,0],
  [.205,60,18,2,.49,1,.23,.35,0],[.316,62,15,1,.59,.97,.21,.42,0],
  [.39,38,3,-4,.75,1,.21,.61,.18],[.513,-14,-22,-17,1,1,1,1,1],
  [.657,8,-6,15,.95,.87,.93,.78,.81],[.78,23,13,-6,.84,.65,.48,.47,.28],
  [.874,39,25,2,.52,.41,.32,.08,.12],[1,0,0,0,0,0,0,0,0]
 ],t)
 const waving=brake*Math.cos((t-.503)*turn*3.12)
 const hands=[1,-1].flatMap(a=>carry(10+12*open+62*a*waving,
  23+.1*tip+19*open+16*a*waving,.526+.96*open+.31*a*waving,
  16*open+17*waving*a,-13*peak))
 const legs=[1,-1].flatMap(a=>[
    18*feet+17*peak+45*a*waving,46*feet+13*peak-38*a*waving,17*peak+14*heel])
 return [13*waving,tip,bend,10*brake,look,-8*waving,0,-.077*brake,0,0,.43*tip,...hands,...legs]
}
export function strideTarget(key,t){
 if(!(t>0&&t<1))return zero()
 if(key==='windup')return windup(t)
 if(key==='settle')return settle(t)
 if(key==='snag'||key==='alarm'){
  const w=smooth(Math.min(t,1-t)/.096)
  return (key==='snag'?snag(t):alarm(t)).map(v=>w*v)
 }
 if(key==='sprint'||key==='moon')return flight(key,t)
 return rope(key,t)
}

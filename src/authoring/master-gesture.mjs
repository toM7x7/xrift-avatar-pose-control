import {arm,makeExercise} from './item-motion.mjs'
import {resolveKey} from './clip.mjs'
import active from './active-scores.json' with {type:'json'}
import acting from './acting-scores.json' with {type:'json'}
import performance from './performance-scores.json' with {type:'json'}
import social from './gesture-scores.json' with {type:'json'}

const scores={...social,...active,...acting,...performance}
// Arm abduction, forward plane, elbow flex, roll and upward hinge blend.
// Each pair of hands is specified separately in avatar right/left order.
const poses={
 _:[16,8,23],formal:[11,9,16],loose:[12,3,11],wide:[78,15,20],open:[87,10,21],
 side:[86,5,15],openLow:[48,39,51],stretch:[158,13,18],yay:[124,9,22],yawn:[98,8,74,0,.8],
 high:[108,15,62,20,1],hello:[73,26,98,19,1],wave:[61,23,85,19,1],
 curl:[29,46,85],pump:[43,43,108,18,.78],chest:[29,64,116,8,.44],
 stop:[71,63,72,11,.96],shock:[53,34,82,17,.88],offer:[49,63,34,-30],
 present:[54,37,61,-42],reach:[74,72,23],pat:[65,65,30],ear:[91,16,121,0,1],
 cheek:[68,51,122,0,.95],hair:[103,19,127,0,1],prayer:[38,73,102,6,.65],
 hip:[33,5,80,0,0],guard:[48,54,104,12,.89],cross:[51,82,88,0,.34],
 chin:[54,76,118,0,.64],arch:[137,11,84,0,1],toast:[80,48,54,3,.85],clap:[47,77,77,0,.42]
}
const fields=name=>{
 const [a,b,c,r=0,h=0]=poses[name]
 return [a,b,c,r,h]
}
const rest=[...fields('_'),...fields('_'),0,0,0,0,0,0,0,0]
const curves=new Map()
export function makeGesture(id){
 if(!Object.hasOwn(scores,id))throw Error('Unknown gesture')
 const [title,duration]=scores[id],clip=makeExercise({motion:'stretch'})
 delete clip.idle.exercise
 return {...clip,id,title,idle:{...clip.idle,duration,masterGesture:id}}
}
function compile(id){
 const [, ,keys]=scores[id]
 let last=0
 const frames=keys.map(([at,right,left,...body])=>{
  if(!(at>last&&at<1)||body.length>8)throw Error('Invalid key in '+id)
  last=at
  return [at,[...fields(right),...fields(left),...body,...Array(8-body.length).fill(0)]]
 })
 return [[0,rest],...frames,[1,rest]]
}
export function sampleGesture(clip,info,t){
 const {masterGesture:id,duration}=clip.idle
 const time=((t%duration)+duration)%duration,u=time/duration
 if(!curves.has(id))curves.set(id,compile(id))
 const keys=curves.get(id),k=keys.findIndex(([at])=>at>u)
 const [a,p]=keys[k-1],[b,q]=keys[k],v=(u-a)/(b-a)
 const m=v*v*v*(10+v*(-15+6*v))
 const values=p.map((x,i)=>x+(q[i]-x)*m)
 const [turn,pitch,lean,yaw,nod,tilt,shift,dip]=values.slice(10)
 const f=resolveKey(clip.keys.base,info)
 f.pelvis={offset:[shift/1000,-.042-dip/1000,-.022-.00132*Math.max(0,pitch)-dip*.00017],rot:[turn*.28,pitch*.29,0]}
 f.torso.rot=[turn,pitch,lean]
 f.head.rot=[yaw,nod,tilt]
 for(const [side,d,i] of [['left',1,5],['right',-1,0]]){
  const [angle,plane,flex,roll,up]=values.slice(i)
  arm(f,info,side,d,angle,plane,flex,roll,1.5,0,up)
 }
 return {...f,weight:1,phase:'idle',layers:{time,breath:0,sway:.5}}
}
export const gesturePhases=Object.fromEntries(Object.entries(scores).map(([id,[,,keys]])=>{
 const phases=keys.map(k=>k[0])
 // Fill a short score's gaps with in-betweens, retaining the hold at index 2.
 const [a,b,c]=phases
 if(phases.length===2)return [id,[a*.65,a,b,b+(1-b)*.5]]
 if(phases.length===3)return [id,[a,(a+b)/2,b,c]]
 return [id,[0,1,2,3].map(i=>phases[Math.round((phases.length-1)*i/3)])]
}))

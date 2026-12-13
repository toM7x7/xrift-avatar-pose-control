// Catalog teachers A22 (four pulses) and A71 (eight-count step-touch).
import {makeExercise,arm} from './item-motion.mjs'
import {resolveKey} from './clip.mjs'

const titles={A22:'縦ノリ',A71:'ダンス'}
const smooth=v=>{
 const x=Math.min(1,Math.max(0,v))
 return x*x*x*(10+x*(-15+6*x))
}

export function makeDance(id){
 if(!Object.hasOwn(titles,id))throw Error('Unknown dance '+id)
 const clip=makeExercise({motion:'stretch'})
 clip.id=id
 clip.title=titles[id]
 delete clip.idle.exercise
 clip.idle.masterDance=id
 clip.idle.duration=id==='A71'?8:5
 for(const s of ['left','right']){
  clip.keys.base.feet[s].toeOut=8
  clip.keys.base.fingers[s]={all:{curl:id==='A71'?9:55,spread:4},thumb:{curl:20,spread:10}}
 }
 return clip
}

// The leading foot opens the stance, the other follows. Both are on
// the floor during the weight transfer. The reverse half mirrors this.
export function danceStep(b){
 const phase=b%4
 const hip=smooth((phase-.66)/.68)-smooth((phase-2.66)/.68)
 const shift=2*hip-1
 const beat=b%1
 const swing=smooth((beat-.18)/.64)
 const lift=.062*Math.sin(Math.PI*swing)
 const pos=phase<1?[swing,0]:phase<2?[1,swing]:phase<3?[1,1-swing]:[1-swing,0]
 return {
  shift,
  left:{pos:[.01+.16*pos[0],0],lift:phase<1||phase>=3?lift:0},
  right:{pos:[-.17+.16*pos[1],0],lift:phase>=1&&phase<3?lift:0},
 }
}

export function sampleDance(clip,info,t){
 const {masterDance:id,duration}=clip.idle
 const time=((t%duration)+duration)%duration
 const frame=resolveKey(clip.keys.base,info)
 const lateral=id==='A71'
 const b=time/duration*(lateral?8:4),a=Math.PI*b
 const dip=Math.sin(a)**2
 const step=lateral?danceStep(b):null
 if(step)for(const s of ['left','right'])Object.assign(frame.feet[s],step[s])
 const shift=step?.shift??Math.sin(a)
 const accent=.5-.5*Math.sin(a)
 const hit=dip*(.55+.45*accent)
 const wave=.5-.5*Math.cos(a/4)
 frame.pelvis={offset:[shift*(lateral?.172:.035),-.059-(lateral?.064*dip:.17*hit),-.032-.025*hit],rot:[5*shift,4+6*hit,1.8*shift]}
 frame.torso.rot=[-9*shift,6+9*hit,-6*shift]
 frame.head.rot=[4*shift,3+8*hit,-2*shift]
 for(const [s,d] of [['left',1],['right',-1]]){
  if(lateral){
   const raise=.5+.5*Math.sin(a-.42)
   arm(frame,info,s,d,26+raise*(54+68*wave)+7*d*shift,22+9*raise,68-46*raise,7)
  }else{
   // Pull both elbows in on every other pulse.
   const pull=hit*accent
   arm(frame,info,s,d,31+40*(1-dip)-15*pull,54-46*pull,47+56*pull,-14)
  }
 }
 return {...frame,weight:1,phase:'idle',layers:{time,breath:0,sway:.5}}
}

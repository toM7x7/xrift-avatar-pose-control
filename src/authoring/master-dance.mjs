// Catalog teachers A22 (four pulses) and A71 (eight-count step-touch).
import {makeExercise,arm} from './item-motion.mjs'
import {resolveKey} from './clip.mjs'

const titles={A22:'縦ノリ',A71:'ダンス',A21:'ゆらゆら',A23:'肩ウェーブ',A24:'ロボット',A25:'盆踊り',A26:'指揮者',A27:'ペンライト',A28:'タコ踊り',A29:'キメの四拍',A30:'静と動',A42:'遅延アバター',A44:'プリン',A45:'首がリモコン',A46:'肩のシーソー',A47:'透明な糸',A48:'だるま式起動',A50:'人間メトロノーム'}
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
 clip.idle.duration=durations[id]??(id==='A71'?8:5)
 for(const s of ['left','right']){
  clip.keys.base.feet[s].toeOut=8
  clip.keys.base.fingers[s]={all:{curl:['A22','A27'].includes(id)?55:9,spread:4},thumb:{curl:20,spread:10}}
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
 if(extraDance[id])return phrase(id,frame,info,time/duration,time)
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
// A phase is sampled independently so the same performance can be exported
// as a loop or used for a strip of explicitly chosen silhouettes.
export const extraDance={
 A21:[0,.125,.25,.375],A23:[.06,.19,.36,.75],A24:[.10,.22,.43,.59],
 A25:[.05,.24,.43,.74],A26:[.04,.17,.34,.49],A27:[.11,.23,.36,.49],
 A28:[0,.125,.25,.375],A29:[.17,.37,.57,.84],A30:[.12,.30,.58,.86],
 A42:[.18,.36,.55,.73],A44:[.12,.21,.33,.47],A45:[.12,.30,.53,.72],
 A46:[.125,.375,.625,.875],A47:[.22,.43,.61,.81],A48:[.155,.43,.68,.91],A50:[0,.25,.5,.75]
}
const durations={A21:6,A23:6,A24:8,A25:8,A26:6,A27:6,A28:7,A29:4,A30:8,A42:7,A44:6,A45:7,A46:5,A47:8,A48:6,A50:6}
const {cos,sin,PI}=Math
function phrase(id,f,info,u,time){
 const a=2*PI*u
 const ramp=(start,end)=>smooth((u-start)/(end-start))
 const hold=(start,inEnd,outStart,end)=>ramp(start,inEnd)-ramp(outStart,end)
 const pose=(shift,dip,turn,pitch,tilt,look,nod=0,roll=0)=>{
  f.pelvis={offset:[shift,-.052-dip,-.03-.24*dip],rot:[turn*.33,pitch*.4,-tilt*.2]}
  f.torso.rot=[turn,pitch,tilt]
  f.head.rot=[look,nod,roll]
 }
 const both=fn=>{
  for(const [side,d] of [['left',1],['right',-1]])
   arm(f,info,side,d,...fn(d))
 }
 if(id==='A21'){
  // Relaxed hands pendulum follows the shoulders, shoulders trail the hips.
  const hip=sin(2*a),shoulder=sin(2*a-.63)
  pose(.105*hip,.045*(1-hip*hip),12*shoulder,4,-8*shoulder,6*hip,1,5*hip)
  both(d=>[22+8*d*sin(2*a-1.18),17+11*d*shoulder,42+10*d*shoulder,4])
 }else if(id==='A23'){
  // A single crest passes along the arm and comes back on the opposite side.
  const crest=c=>((1+cos(a-2*PI*c))*.5)**6
  pose(.062*cos(a),.03+.03*cos(2*a),7*sin(a),4,10*(crest(.06)-crest(.76)),22*cos(a-.9))
  both(d=>{
   const elbow=crest(d>0?.19:.63),hand=crest(d>0?.32:.50)
   return [69+35*elbow-13*hand,16,43+22*hand,-4+29*hand,1.5,0,.55*hand]
  })
 }else if(id==='A24'){
  // Turn one channel at a time and hold, then unwind in the reverse order.
  const eyes=hold(.01,.085,.915,.99),chest=hold(.12,.21,.79,.88)
  const arms=hold(.24,.35,.65,.76),lower=hold(.39,.47,.53,.61)
  pose(.063*chest,.10*lower,-29*chest,3,-6*lower,-46*eyes)
  both(d=>[18+68*arms,9,82,0,1.5,0,d<0?arms:0])
 }else if(id==='A25'){
  const side=sin(a),fan=side*side
  pose(.085*side,.073*(1-fan),27*side,5,-7*side,27*side,-7*fan)
  // Keep the finger tips on their own side at the centre beat.
  both(d=>[73+fan*(43+16*d*side),65-23*fan*d*side-6*fan,61-22*fan,-25])
 }else if(id==='A26'){
  const beat=2*a,rise=.5+.5*cos(beat),sweep=sin(beat)
  pose(.048*sweep,.04*(1-rise),7*sweep,8-5*rise,-4*sweep,9*sweep,6*(1-rise))
  both(d=>d<0?[42+52*rise+10*sin(2*beat),52+22*sweep,46,-13]:
   [35+29*(1-cos(a)),44,48+14*sin(a),-31])
 }else if(id==='A27'){
  const arc=sin(2*a)
  pose(.082*arc,.03+.03*sin(4*a),14*arc,3,-10*arc,9*arc,-9)
  both(d=>d<0?[142+21*arc,24+13*arc,41,15]:[24-8*arc,31,53-13*arc,-11])
 }else if(id==='A28'){
  const sway=sin(2*a)
  pose(-.086*sway,.058+.044*cos(4*a),-14*sway,8,10*sway,5*sway,-5,17*cos(2*a))
  both(d=>[64+d*37*sway,12+d*10*cos(2*a),55+d*29*cos(2*a),d*27*sin(2*a-.8)])
 }else if(id==='A29'){
  // The loop starts on the held key, so beat four can stop for a full count.
  const shoulder=hold(0,.19,.51,.71),elbow=hold(.21,.39,.51,.71)
  const hip=hold(.40,.52,.55,.71)
  pose(.057-.12*hip,.012+.084*hip,9-21*shoulder,3+9*hip,-7+11*shoulder,-24+32*shoulder,-5)
  both(d=>d<0?[128-69*shoulder,18,41+43*elbow,9]:[28+29*elbow,13,49+18*elbow,-6])
 }else if(id==='A30'){
  const circle=ramp(0,.49),open=sin(PI*circle)**2
  const ticks=sin(PI*3*Math.min(1,Math.max(0,(u-.49)/.32)))**2,stop=hold(.79,.86,.93,1)
  pose(.049*sin(2*PI*circle),.085*ticks+.143*stop,12*sin(2*PI*circle),4+9*stop,-5*stop,0)
  both(d=>[24+115*open+43*ticks+57*stop,36+23*sin(2*PI*circle),38+3*open+30*stop,-9])
 }else if(id==='A42'){
  const head=hold(.04,.17,.49,.64),bow=hold(.21,.36,.66,.82),arms=hold(.38,.47,.84,.98)
  pose(0,.041*bow,0,34*bow,0,0,34*head)
  both(()=>[18+27*arms,16+33*arms,41,-8])
 }else if(id==='A44'){
  const wobble=t=>sin(8*PI*t)*smooth(t/.09)*(1-smooth(t/.80))
  const hip=wobble(u),lag=wobble(u-.055)
  pose(.11*hip,.034*hip*hip,9*lag,4,-13*lag,0,0,-21*wobble(u-.12))
  both(d=>[31+14*d*lag,18,40-11*d*hip,0])
 }else if(id==='A45'){
  const right=hold(.14,.26,.51,.64),left=hold(.56,.68,.85,.97)
  const stare=hold(.02,.11,.43,.52)-hold(.43,.52,.76,.84)
  pose(0,.022*(left+right),3*(left-right),3,0,-53*stare)
  both(d=>[19+93*(d<0?right:left),9,29,0])
 }else if(id==='A46'){
  const rock=sin(2*a),elbows=rock*hold(.48,.62,.89,1)
  pose(.018*rock,0,0,2,14*rock,0)
  both(d=>[43+32*d*elbows,13,54-15*d*elbows,-9])
 }else if(id==='A47'){
  const wrist=hold(.03,.20,.68,.78),elbow=hold(.25,.42,.68,.78),head=hold(.46,.6,.68,.78)
  const slump=hold(.68,.80,.86,1)
  pose(0,.048*(1-head)+.093*slump,0,9*(1-head)+18*slump,0,0,20-33*head+22*slump)
  both(d=>d<0?[18+63*wrist,23,26+70*wrist,-8,1.5,0,wrist]:[18+74*elbow,13,27+46*elbow,6])
 }else if(id==='A48'){
  const lean=hold(0,.16,.19,.32)-.87*hold(.32,.44,.47,.59)+.38*hold(.59,.69,.72,.87)
  pose(-.072*lean,.05*lean*lean,-5*lean,3,20*lean,-8*lean,0,20*lean)
  both(d=>[31+17*d*lean,17,46,0])
 }else if(id==='A50'){
  const tilt=cos(2*a)
  pose(.038*tilt,0,0,1,17*tilt,0,0,17*tilt)
  both(d=>[66,10,48,28*d*Math.tanh(4*sin(2*a))])
 }
 return {...f,weight:1,phase:'idle',layers:{time,breath:0,sway:.5}}
}

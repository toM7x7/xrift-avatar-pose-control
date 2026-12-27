// Partner gestures and short in-place travel. No root teleportation.
// All timings share the 60 Hz key grid with the exporter.
import {Quaternion,Vector3} from 'three'
import {arm} from './item-motion.mjs'
import {handFrame} from './hand.mjs'

export const encounterNames={highfive:'ハイタッチ',jog:'その場で走る',warp:'瞬間移動の構え'}
export const encounterMoves=Object.keys(encounterNames)
const sides=[['right','右'],['left','左']]
const levels=[['soft','小さく'],[null,'標準'],['strong','大きく']]
const steps=['2','4','6','8'].map(k=>[k,k+'歩'])
const hold=[['short','一瞬'],[null,'標準'],['long','長め']]
const heights=[['soft','肩の高さ'],[null,'顔の高さ'],['strong','頭の上']]
export function encounterFields(field,id,speed){
 return [field('hand',id==='jog'?'踏み出す足':'使う手',sides,'right'),
  field('size',id==='jog'?'もも上げ':id==='highfive'?'合わせる高さ':'沈み込み',id==='highfive'?heights:levels),
  id==='jog'?field('beats','歩数',steps,'4'):field('hold',id==='highfive'?'手を合わせる間':'集中する間',hold),
  field('rate','速さ',speed)]
}
export function encounterTitle(r,j,id){
 const level=r['size'+j],wait=r['hold'+j],side=r['hand'+j]==='left'?'左':'右'
 const speed={slow:'ゆっくり',fast:'速く'}[r['rate'+j]]
 if(id==='jog')return [side+'足からその場で'+(r['beats'+j]??4)+'歩走る',speed,
  level==='strong'?'ももを高く':level==='soft'?'ももを低く':''].filter(Boolean).join('・')
 const detail=id==='highfive'?(level?heights:[]).find(([k])=>k===level)?.[1]:level&&'沈み込みを'+levels.find(([k])=>k===level)?.[1]
 return [side+'手で'+encounterNames[id],detail,wait&&'間を'+hold.find(([k])=>k===wait)?.[1],speed].filter(Boolean).join('・')
}
const round=t=>Math.round(60*t)/60
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>{const v=clamp(x);return v*v*v*(10+v*(-15+6*v))}
const windowAt=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
const sidesOf=[['left',1],['right',-1]]
export function encounterTiming(id,r,j){
 const hand=r['hand'+j],speed=r['rate'+j]
 const size=({soft:-1,strong:1})[r['size'+j]]??0
 const d=hand==='left'?1:-1
 const rate=speed==='fast'?.84:speed==='slow'?1.24:1
 const linger=({short:-.12,long:.46})[r['hold'+j]]??0
 if(id==='jog'){
  const count=Number(r['beats'+j]??4)
  const period=round(.327*rate),start=round(.53*rate)
  const flight=round((.074+size*.012)*rate),span=period+flight
  const end=start+(count-1)*period+span
  const length=round(end+.56*rate)
  return {length,peak:(start+span*.52)/length,encounter:{id,d,size,rate,count,period,start,span,end}}
 }
 const length=round((id==='highfive'?2.45:2.87)*rate+linger)
 const hit=round((id==='highfive'?1.04:1.06)*rate)
 const leave=round(hit+(id==='highfive'?.178:.37)*rate+linger)
 return {length,peak:hit/length,encounter:{id,d,size,rate,hit,leave}}
}
function grip(frame,name,amount){
 const digits=frame.fingers[name]
 for(const finger of ['index','middle','ring','little']){
  digits[finger].curl+=amount*(amount>0?98:10)
  digits[finger].spread*=1-amount*.75
 }
 digits.thumb.curl+=amount*23
 digits.thumb.spread*=1-amount*.68
}
function salute(frame,info,n,t){
 const {d,size,rate,hit,leave}=n
 // Spot the partner first, cock the forearm at one side and approach
 // palm-first. Let the elbow recoil after contact before dropping it.
 const ready=windowAt(t,.1*rate,.69*rate,leave+.12*rate,leave+1.14*rate)
 const reach=windowAt(t,.55*rate,hit,leave,leave+.48*rate)
 const glance=windowAt(t,0,.36*rate,leave+.38*rate,leave+1.1*rate)
 const down=windowAt(t,.043*rate,.45*rate,.51*rate,hit)
 const after=windowAt(t,leave,leave+.17*rate,leave+.18*rate,leave+.73*rate)
 frame.pelvis={offset:[d*(-.029*down+.034*reach),-.042-.043*down+.013*reach-.021*after,-.022-.025*down+.066*reach],rot:[d*(9*down-6*reach),3*down,0]}
 frame.torso.rot=[d*(17*down-14*reach),9*down+7*reach-5*after,d*(5*down-5*reach)]
 frame.head.rot=[d*(11*glance-8*reach),-4*glance-8*size*reach+6*after,-d*6*ready]
 for(const [name,s] of sidesOf){
  if(s!==d){
   arm(frame,info,name,s,34.8-7*ready+14*reach,8+28*down-34*reach,23+30*down+5*ready,0,1.18)
   grip(frame,name,.22*ready)
   continue
  }
  arm(frame,info,name,s,34.8+21*ready+(18+size*11)*reach,8+14*ready+35*reach,23+79*ready-52*reach,0,1.18,0,.81*ready,5*ready+4*reach)
  const hand=frame.hands[name]
  const q=handFrame(new Vector3(d*.094,1,.08),new Vector3(0,-.08,1))
  const target=new Vector3(s*.268,1.55+size*.154,.483-.039*size)
  target.sub(info.hands[name].points.palmCenter.clone().multiplyScalar(.95/info.hipHeight).applyQuaternion(q))
  hand.position=new Vector3().fromArray(hand.position).lerp(target,reach).toArray()
  hand.q=new Quaternion().fromArray(hand.q).slerp(q,reach).toArray()
  hand.reachArc=ready
  grip(frame,name,-.83*ready)
 }
}
function blink(frame,info,n,t){
 const {d,size,rate,hit,leave}=n
 // First gather at the temple. A rapid, asymmetric change of silhouette
 // gives the return a direction even in a VRMA without external effects.
 const gather=windowAt(t,.055*rate,hit,leave,leave+.415*rate)
 const gaze=windowAt(t,0,.45*rate,leave,leave+.5*rate)
 const vanish=windowAt(t,leave-.035*rate,leave+.22*rate,leave+.23*rate,leave+.63*rate)
 const open=windowAt(t,leave+.21*rate,leave+.61*rate,leave+.79*rate,leave+1.375*rate)
 const settle=windowAt(t,leave+.54*rate,leave+.804*rate,leave+.81*rate,leave+1.26*rate)
 const h=1+size*.26
 frame.pelvis={offset:[d*(.046*gather-.073*open),-.042-h*(.038*gather+.143*vanish+.05*settle)+.019*open,-.022-.053*vanish+.026*open],rot:[d*(9*gather-17*open),7*vanish,0]}
 frame.torso.rot=[d*(21*gather-33*open),11*gather+31*vanish-9*open+7*settle,d*(4*gather-8*open)]
 frame.head.rot=[d*(23*gaze-43*open),14*gather+25*vanish-5*open,-5*d*gaze]
 for(const [name,s] of sidesOf){
  const lead=d===s
  const shape=windowAt(t,.04*rate,hit,leave+.053*rate,leave+.473*rate)
  const up=lead?shape:.48*shape
  arm(frame,info,name,s,34.8+(lead?16:0)*shape+(lead?22:51)*open,8+(lead?32:49)*shape+(lead?-29:32)*open,23+(lead?96:52)*shape+(lead?15:3)*open,0,1.18,0,up*.83,4*open)
  const hand=frame.hands[name]
  hand.reachArc=clamp(shape+open)
  if(lead){
   hand.atHead={offset:[s*.157,.034,.162],mix:.96*shape**2}
   frame.armPlan={[name]:{pronation:.54,flex:-.15,dev:0,blend:windowAt(t,.03*rate,.31*rate,leave+.39*rate,leave+.76*rate)}}
  }
  grip(frame,name,lead?-.27*shape-.56*open:.58*shape-.6*open)
  if(lead)for(const k of ['ring','little'])frame.fingers[name][k].curl+=124*shape
 }
}
// Foot stays exactly on its own plant until toe clearance. The return
// stroke leads with the heel, then the knee passes the stance leg. The
// next toe leaves shortly before the other foot touches down.
export function jogFoot(n,t,s){
 const {count,d,period,start,span,size}=n
 let x=.15
 for(let i=d===s?0:1;i<count;i+=2){
  const a=start+i*period
  const u=clamp((t-a)/span),up=Math.sin(Math.PI*u)**2
  const width=i>=count-2?.15:.082
  if(t<a)return {pos:[s*x,0],lift:0,heel:0}
  if(t<=a+span){
   const sweep=ease((u-.069)/.862)
   const sign=Math.sin(2*Math.PI*(sweep-.48))
   const z=(.078+.018*size)*sign*Math.sin(Math.PI*sweep)
   const rise=(.127+.035*size)*up
   const heel=(18+4*size)*windowAt(u,0,.31,.39,.86)
   return {pos:[s*(x+(width-x)*sweep),z],lift:rise,heel}
  }
  x=width
 }
 return {pos:[s*x,0],lift:0,heel:0}
}
function jog(frame,info,n,t){
 const {d,start,end,period,span,size,rate}=n
 const ready=windowAt(t,.035*rate,start+.016*rate,end,end+.48*rate)
 const run=windowAt(t,start-.157*rate,start+.14*rate,end-.14*rate,end+.147*rate)
 const launch=windowAt(t,.035*rate,start-.12*rate,start+.022*rate,start+.32*rate)
 const brake=windowAt(t,end-.32*rate,end-.022*rate,end+.075*rate,end+.514*rate)
 const phase=(t-start-span/2)/period
 const wave=Math.cos(Math.PI*phase),chase=Math.cos(Math.PI*(phase-.076))
 const cross=d*wave*run
 const compression=(.5+.5*Math.cos(2*Math.PI*phase))*run
 const height=.022*run-.047*compression
 const drive=1+size*.086
 const lateral=-d*(.109*launch-.11*brake)-.035*cross
 frame.pelvis={offset:[lateral,-.042+height-.034*(launch+brake),-.022+.036*ready],rot:[-6*cross,3*ready,-4*cross]}
 frame.torso.rot=[15*cross,(12+size*3)*ready+7*brake,3*cross]
 frame.head.rot=[3*cross,4*ready+7*brake,-2*cross]
 for(const [name,s] of sidesOf){
  frame.feet[name]={...jogFoot(n,t,s),toeOut:12,pivot:0}
  const swing=-s*d*chase*run
  const a=34.8-10*ready+drive*(swing>0?14:21)*swing*swing
  arm(frame,info,name,s,a,8-4*ready+60*drive*swing,23+59*ready+9*swing,0,1.18,0,.32*ready+.27*swing,2*ready)
  frame.hands[name].reachArc=ready
  grip(frame,name,.69*ready)
 }
}
export function sampleEncounter(frame,info,step,t){
 const n=step.encounter
 frame.knees={out:6}
 frame.elbows={left:[1,-.6,.54],right:[-1,-.6,.54],weight:1.7}
 for(const [name,s] of sidesOf)frame.feet[name]={pos:[s*.15,0],lift:0,heel:0,toeOut:12,pivot:0}
 if(n.id==='jog')jog(frame,info,n,t)
 else if(n.id==='warp')blink(frame,info,n,t)
 else salute(frame,info,n,t)
 return frame
}

import {arm} from './item-motion.mjs'
import {supportPose} from './invert-body.mjs'
import {invertAt} from './invert-poses.mjs'
import {invertTarget} from './invert-teacher.mjs'
import {pressPhase,top,ease} from './invert-clock.mjs'
const grips=[[null,'まっすぐ'],['split','前後に開脚'],['straddle','左右に開脚'],['pedal','空中で自転車こぎ'],['float','逆さで浮かぶ']]
const legs=[[null,'片膝を曲げる'],['split','前後に開く'],['straddle','左右に開く'],['pedal','自転車こぎ']]
export function invertFields(field,speed,power,spin,role,gesture){
 const shape=role==='float'?gesture:role
 const fields=[field('role','逆立ちの形',grips),field('rate','上げ下げの速さ',speed)]
 if(role==='float')fields.push(field('signal','浮いている間の脚',legs))
 if(shape==='pedal'||shape==='split'){
  fields.push(field('look',shape==='pedal'?'先に曲げる膝':'前に出す脚',[['right','右'],['left','左']],'right'))
  if(role!=='float')fields.push(field('size',role==='pedal'?'こぐ大きさ':'前後の開き',power))
  if(shape==='pedal')fields.push(field('beats','こぐ回数',[['1','1回'],['2','2回'],['3','3回']],'2'))
 }
 if(role==='straddle')fields.push(field('size','左右の開き',power))
 if(role==='float')fields.push(field('size','浮く高さ',[['soft','低く'],[null,'標準'],['strong','高く']]),field('spin','逆さで回転',spin))
 if(role!=='pedal')fields.push(field('hold',role==='float'?'浮かぶ時間':'逆立ちを保つ時間',[['short','短く'],[null,'標準'],['long','長く']]))
 return fields
}
export function invertTitle(r,j){
 const role=r['role'+j],spin=r['spin'+j],side=r['look'+j]==='left'?'左':'右'
 const rate=r['rate'+j]==='slow'?'ゆっくり':r['rate'+j]==='fast'?'素早く':''
 const size=r['size'+j],how=size==='strong'?'大きく':size==='soft'?'小さく':''
 const hold=r['hold'+j]==='short'?'一瞬':r['hold'+j]==='long'?'長く':''
 const gesture=r['signal'+j]
 const moving=gesture==='pedal'?'・'+side+'膝から'+(r['beats'+j]??'2')+'回こぐ':gesture==='split'?'・'+side+'脚を前に開く':gesture==='straddle'?'・左右に開く':''
 return rate+'逆立ち'+(role==='pedal'?'して'+side+'膝から'+how+(r['beats'+j]??2)+'回こぐ':
  role==='split'?'して'+side+'脚を前に'+how+'開いて'+hold+'保つ':
  role==='straddle'?'して脚を左右に'+how+'開いて'+hold+'保つ':
  role==='float'?'して'+(size==='strong'?'高く':size==='soft'?'低く':'')+hold+(spin?'浮かんで'+(spin.startsWith('left')?'左':'右')+'に'+spin.at(-1)+'回転':'浮かぶ')+moving:'を'+hold+'保つ')
}
export function invertTiming(r,j,start){
 const role=r['role'+j]??'press',spin=r['spin'+j],side=r['look'+j]==='left'?1:-1
 const rate=r['rate'+j],up=rate==='slow'?190:rate==='fast'?114:150
 const span=r['hold'+j]==='short'?0:r['hold'+j]==='long'?2:1
 const beats=Number(r['beats'+j]??2),turns=spin?(spin.startsWith('left')?1:-1)*Number(spin.at(-1)):0
 // Footwork and attitude share one flight interval. Let the slower
 // layer determine the minimum so three cycles never get compressed
 // into a brief float and a turn still finishes before landing.
 const signal=role==='float'?r['signal'+j]:undefined
 const minimum=signal==='pedal'?78+beats*57:signal?131:0
 const stay=role==='pedal'?42+beats*57:(role==='float'?Math.max(minimum,98+54*Math.abs(turns)):role==='split'||role==='straddle'?82:24)+[0,54,142][span]
 const length=(up*2+stay)/60
 const size=r['size'+j]??'normal'
 const shape=signal??role
 const key=shape==='press'||shape==='float'?shape:(shape==='pedal'?shape+beats:shape)+'-'+(signal?'normal':size)
 const peak=shape==='pedal'?(up+stay*(.05+.225/beats))/(up*2+stay):.5
 const teacher=typeof __AIR_TEACHERS__!=='undefined'&&__AIR_TEACHERS__
 return {row:['invert'],start,length,peak,invert:{role,key,...signal&&{signal},up:up/60,stay:stay/60,beats,side,turns,size,...(teacher&&{teacher:true})}}
}
export function invertLift({role,size,stay},w){
 return role==='float'?(size==='soft'?.14:size==='strong'?.64:.36)*ease(stay*Math.min(w,1-w)/.6):0
}
export function sampleInvert(frame,info,step,t){
 frame.pelvis={offset:[0,-.042,-.022],rot:[0,0,0]}
 frame.torso.rot=frame.head.rot=[0,0,0]
 for(const [side,d] of [['left',1],['right',-1]])arm(frame,info,side,d,16,8,23,0,1.5,0,0,0)
 const {role,key,up,stay,side,turns}=step.invert
 const a=Math.max(0,Math.min(t/up,(step.length-t)/up,1))
 const s=pressPhase(a)
 const w=Math.max(0,Math.min(1,(t-up)/stay))
 const predict=typeof __MOTION_NOTE_ONLY__==='undefined'&&step.invert.teacher?invertTarget:invertAt
 const rise=predict('rise',s).map((x,j)=>x+top[j]*ease(s))
 const accent=predict(key,w)
 const h=supportPose(frame,info,s,rise,accent,side)
 const lift=invertLift(step.invert,w)
 let angle=0
 if(role==='float'){
  angle=turns*2*Math.PI*ease((w*stay-.44)/(stay-.88))
  h.pelvis.offset[1]+=lift
  for(const k of ['left','right'])h.hands[k].position[1]+=lift
 }
 h.invert={...h.invert,planted:s>=.43&&lift===0,lift,angle,pivot:.315,s}
 return h
}

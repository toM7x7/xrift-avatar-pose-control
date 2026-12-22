// What a person may turn on each movement. Only the few things that carry its meaning are listed:
// a shy wave asks how far the head hangs, a double jump asks how high the second leap goes.
import {ADULT_LEG} from './body.mjs'
import {GAITS} from './styles.mjs'
import {WAVES,JUMPS} from './wave.mjs'
import {BODY} from './params.mjs'
import {planGait} from './gait.mjs'
import {planStand} from './stand.mjs'

const k=(path,label,min,max,step,unit='°',o={})=>({path,label,min,max,step,unit,...o}),cm={of:.01}
export const MOVES={
 walk:{kind:'gait',spec:GAITS.walk,knobs:[k('speed','速さ',.5,1.8,.05,'m/s'),k('set.crouch','腰を落とす',0,22,1),k('set.lean','前かがみ',-6,14,1,'°',{add:BODY.lean}),k('set.armSwing','腕の振り',-15,25,1,'°',{add:BODY.armSwing}),k('set.pelvisYaw','骨盤のひねり',-4,8,.5,'°',{add:BODY.pelvisYaw})]},
 crouchRun:{kind:'gait',spec:GAITS.crouchRun,old:true,fixed:true,knobs:[k('set.crouch','腰を落とす',64,90,1),k('duty','足が着いている割合',.49,.53,.01,'%',{of:.01}),k('set.lean','前かがみ',24,46,1),k('set.clear','足を上げる高さ',.01,.04,.005,'cm',{leg:100})]},
 sneak:{kind:'gait',spec:GAITS.sneak,knobs:[k('speed','速さ',.25,.55,.05,'m/s'),k('set.crouch','腰を落とす',40,86,1),k('duty','足が着いている割合',.62,.75,.01,'%',{of:.01}),k('set.clear','足を上げる高さ',.02,.08,.005,'cm',{leg:100})]},
 plain:{spec:WAVES.plain,knobs:[k('wave.count','振る回数',2,7,.5,'回'),k('wave.f','振る速さ',1.4,3.2,.1,'回/秒'),k('wave.fore','振る大きさ',8,34,1),k('pose.uEl','肘の高さ',-50,20,1)]},
 shy:{spec:WAVES.shy,knobs:[k('wave.hand','手首の振り',4,24,1),k('body.headPitch','うつむき',4,32,1),k('body.chestYaw','体をそむける',-34,0,1,'°',{sign:-1}),k('body.shrug','肩をすくめる',0,12,1)]},
 friend:{spec:WAVES.friend,knobs:[k('hops.0.height','跳ぶ高さ',.05,.11,.005,'cm',{leg:100}),k('wave.fore','振る大きさ',14,32,1),k('time.prep','予備の沈みと引き',0,.2,.01,'%',{of:.01}),k('body.sideUp','体のしなり',0,3,.5)]},
 proud:{spec:WAVES.proud,knobs:[k('body.lean','胸を反らす',-20,0,1,'°',{sign:-1}),k('body.headPitch','あごを上げる',-28,4,1,'°',{sign:-1}),k('wave.f','振る速さ',.6,1.6,.05,'回/秒'),k('body.list','腰を寄せる',0,9,.5)]},
 drunk:{spec:WAVES.drunk,knobs:[k('body.sway','重心のふらつき',.1,.75,.05,'%',{of:.01}),k('wave.odd','振りのむら',0,.65,.05,'%',{of:.01}),k('body.headSideUp','首のかしげ',0,20,1),k('loose.shoulder','腕のつき方',1.1,3.4,.1,'Hz')]},
 robot:{spec:WAVES.robot,knobs:[k('stepped.tick','動き出す間隔',.3,.5,.05,'秒'),k('stepped.move','一動作の時間',.25,.6,.01,'秒'),k('stepped.ring','止まりぎわの揺れ',0,.08,.005,'%',{of:.01})]},
 ghost:{spec:WAVES.ghost,knobs:[k('float.height','浮く高さ',.18,.5,.01,'cm',{leg:100}),k('float.drift','流れる幅',0,.16,.01,'cm',{leg:100}),k('pose.wrist','手首の垂れ',20,76,1),k('body.headPitch','うつむき',0,32,1)]},
 tired:{spec:WAVES.tired,knobs:[k('body.headPitch','頭の重さ',8,38,1),k('body.curl','背中の丸まり',2,24,1),k('time.rise','腕を上げる時間',.6,1.4,.05,'秒'),k('sigh.amp','ため息の深さ',0,3.4,.1,'倍')]},
 jump:{spec:JUMPS.jump,knobs:[k('hops.0.height','跳ぶ高さ',.08,.42,.01,'cm',{leg:100}),k('hops.0.dip','沈み込み',.13,.3,.01,'cm',{leg:100})]},
 double:{spec:JUMPS.double,knobs:[k('hops.0.height','1 回目の高さ',.2,.4,.01,'cm',{leg:100}),k('hops.0.again.height','2 回目の高さ',.15,.4,.01,'cm',{leg:100})]},
 moon:{spec:JUMPS.moon,knobs:[k('gravity','重力',.25,.8,.05,'倍'),k('hops.0.height','跳ぶ高さ',.12,.5,.01,'cm',{leg:100})]},
}
export const GROUPS=[['歩く',['walk','crouchRun','sneak']],['手を振る',['plain','shy','friend','proud','drunk','robot','ghost','tired']],['跳ぶ',['jump','double','moon']]]
const at=(o,p)=>p.split('.').reduce((a,b)=>a?.[b],o),put=(o,p,v)=>{const l=p.split('.'),n=l.pop();l.reduce((a,b)=>a[b]??={},o)[n]=v}
/** The value a knob starts from. */
export const start=(move,knob)=>knob.add?0:at(MOVES[move].spec,knob.path)??0
/** The full specification for a movement with some knobs turned: values is {path: value}. */
export function tune(move,values={},{promise=true}={}){
 const m=MOVES[move],s=structuredClone(m.spec);for(const knob of m.knobs){const v=values[knob.path];if(v===undefined)continue;put(s,knob.path,knob.add?[knob.add[0]+v,knob.add[1]]:v)}
 // More waves, or slower ones, need a longer phrase.
 if(s.wave?.count){const d=s.wave.count/s.wave.f-m.spec.wave.count/m.spec.wave.f;s.time.hold+=d;s.D+=d}
 if(!promise)s.contract={}
 return s
}
/** Plan a tuned movement on a body. Speeds and strides are given for an adult leg and scale with its square root;
 * a speed the platform fixes (`fixed`) stays as it is for every adult-sized leg. */
export function planMove(body,move,values,opt){const s=tune(move,values,opt);if(MOVES[move].kind!=='gait')return planStand(body,s)
 const f=MOVES[move].fixed&&body.leg>.7?1:Math.sqrt(body.leg/ADULT_LEG);return planGait(body,{...s,speed:s.speed*f,...(s.stride?{stride:s.stride*f}:{})})}

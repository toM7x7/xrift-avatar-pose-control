// Standard and limit cases for numerical checks and local photos.
// No avatars, prompts or photos are embedded in the public build.
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {aerialMoves} from '../src/authoring/aerial.mjs'

export const referenceTakes=[
 {plan:'tuck'},{plan:'airspin'},{plan:'levitate'},{plan:'boost'},{plan:'star'},
 {plan:'rebound'},{plan:'flip'},{plan:'flip',flip1:'back'},{plan:'airspin',look1:'left',turns1:'2'}
].map(x=>({motion:'routine',...x}))

export const edgeTakes=referenceTakes.flatMap((sample,i)=>[true,false].map(low=>{
 const {plan}=sample
 return {...sample,rate1:low?'fast':'slow',size1:low?'soft':'strong',
  ...(plan==='levitate'?{hand1:'left',hold1:low?'short':'long'}:low?{}:{landing1:'soft'}),
  ...(plan==='boost'?{hand1:'left'}:{}),...(plan==='rebound'?{beats1:'2'}:{}),
  ...(plan==='airspin'?{look1:i===1?'left':'right'}:{})}
}))

export const kickTakes=[
 {},{hand1:'left'},
 {rate1:'fast',size1:'soft'},{hand1:'left',rate1:'slow',size1:'strong',landing1:'soft'},
 {rate1:'fast',size1:'strong'},{hand1:'left',rate1:'slow',size1:'soft',landing1:'soft'}
].map(item=>({motion:'routine',plan:'airkick',...item}))

export const hoverTakes=[
 {spin1:'left1'},{spin1:'right2',hand1:'left'},
 {spin1:'left2',rate1:'fast',size1:'soft',hold1:'short'},
 {spin1:'right1',hand1:'left',rate1:'slow',size1:'strong',hold1:'long'},
 {spin1:'right2',rate1:'slow',size1:'strong',hold1:'short'},
 {spin1:'left2',hand1:'left',rate1:'fast',size1:'soft',hold1:'long'}
].map(r=>({motion:'routine',plan:'levitate',...r}))

export const signalTakes=['right','left','both','pulse','flail','shieldLeft','shieldRight','flap'].map(signal1=>({motion:'routine',plan:'levitate',signal1}))

// Exercise every combination of hand, raised knee, speed, time, height,
// and spin. The reference gestures have no spin for the photo review.
export function* signalCases(){
 for(const {signal1} of signalTakes)for(const r of airCases())if(r.plan==='levitate'){
  yield {...r,signal1}
  for(const spin1 of ['left1','right1','left2','right2'])yield {...r,signal1,spin1}
 }
}

export function* hoverCases(){
 for(const r of airCases())if(r.plan==='levitate'){
  for(const spin1 of ['left1','right1','left2','right2'])yield {...r,spin1}
 }
}

export function airShots(intent){
 const step=makeRoutine(intent).idle.routine[0]
 const {air}=step,[s,b,c]=air.segments
 const at=u=>s.start+s.duration*u
 const data=[
  [s.start-.217*air.scale,'予備動作'],[at(.235),'上昇'],[s.peak,'頂点'],[at(.765),'下降'],[s.end+.217*air.scale,'着地']
 ]
 switch(intent.plan){
 case 'airkick':
  data[1]=[at(.312),'引き上げ'];data[2]=[at(.538),'伸ばす'];data[3]=[at(.748),'引き戻す']
  break
 case 'flip':
 case 'airspin':
  data[1]=[at(.325),'回転前半'];data[2][1]=intent.plan==='flip'?'倒立点':air.turns===2?'一周':'背面'
  data[3]=[at(.675),'回転後半']
  break
 case 'boost':
  data[1]=[at(.255),'一段目'];data[2]=[at(.425),'空中の溜め'];data[3]=[s.peak,'二段目']
  break
 case 'star':
  data[2][1]='大の字';data[3][1]='あわてる'
  break
 case 'levitate':
  if(intent.signal1){
   const times=intent.signal1==='pulse'?[[.16,'上昇'],[.32,'溜め'],[.526,'放つ'],[.666,'反動'],[.837,'降下']]:
    intent.signal1.startsWith('shield')?[[.2,'構える'],[.38,'受ける'],[.555,'吸収'],[.708,'押し返す'],[.845,'ほどく']]:
    intent.signal1==='flap'?[[.193,'肘から'],[.294,'高く'],[.468,'押し下げる'],[.64,'もう一度'],[.818,'押し切る']]:
    intent.signal1==='flail'?[[.139,'浮く'],[.26,'右手'],[.37,'左手'],[.49,'右手'],[.783,'持ち直す']]:
    [[.149,'上げる'],[.245,'内へ'],[.383,'外へ'],[.493,'内へ'],[.632,'外へ']]
   data.splice(0,data.length,...times.map(([u,label])=>[at(u),label]))
   break
  }
  data[2][1]=intent.spin1?(air.turns===2?'一周':'背面'):'浮遊';data[3][1]='降下'
  break
 case 'rebound':
  data.splice(0,data.length,[s.start-.2*air.scale,'予備動作'],[s.peak,'一跳び'],[(s.end+b.start)/2,'接地'],[b.peak,'二跳び'],c?[c.peak,'三跳び']:[b.end+.2*air.scale,'着地'])
  break
 }
 return {intent,title:routineText(intent),seconds:data.map(([t])=>+t.toFixed(4)),phases:data.map(([,label])=>label)}
}

export function* airCases(){
 for(const plan of aerialMoves){
  for(const rate1 of [null,'fast','slow'])for(const size1 of [null,'soft','strong']){
   const options={motion:'routine',plan,...(size1&&{size1}),...(rate1&&{rate1})}
   const extra={
    airspin:[{},{look1:'left'},{turns1:'2'},{look1:'left',turns1:'2'}],
    flip:[{},{flip1:'back'}],rebound:[{},{beats1:'2'}],boost:[{},{hand1:'left'}],
    airkick:[{},{hand1:'left'}],levitate:[{},{hand1:'left'}]
   }[plan]??[{}]
   for(const mode of extra)for(const variant of plan==='levitate'?[{},{hold1:'short'},{hold1:'long'}]:[{}, {landing1:'soft'}])
    yield {...options,...mode,...variant}
  }
 }
}

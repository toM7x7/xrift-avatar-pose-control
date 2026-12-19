import {makeRoutine,routineText} from '../src/authoring/routine.mjs'

export const landingMoves=['jump','tuck','airkick','star','flip','airspin','boost','levitate','rebound','airdash','glide','airswim','skybeat','floatbeat','spinkick']
export function landingIntent(k,extra={},beat=null){
 const first=k==='skybeat'?{beats1:'3'}:k==='floatbeat'?{spin1:'left1',beats1:'2',meet1:'above'}:k==='spinkick'?{look1:'left'}:
  k==='airdash'?{look1:'left'}:k==='glide'?{spin1:'right1',hand1:'left'}:
  k==='airswim'?{beats1:'2',recoil1:'shrug'}:k==='airspin'?{look1:'left',turns1:'2'}:k==='levitate'?{signal1:'left'}:k==='flip'?{flip1:'back'}:{}
 const intent={motion:'routine',plan:k+'-plop',...first,...extra}
 if(k==='levitate')delete intent.landing1
 if(k==='jump'){
  intent.beats1=extra.rate1==='slow'?'3':extra.rate1==='fast'?'2':'1'
  intent.swing1=extra.size1==='strong'?'left':'both'
 }
 if(beat){
  intent.plan=k+'-'+beat+'-plop'
  for(const key of Object.keys(intent))if(key.endsWith('2')){
   intent[key.slice(0,-1)+'3']=intent[key]
   delete intent[key]
  }
  if(extra.rate2)intent.rate2=extra.rate2
  if(extra.size2)intent.size2=extra.size2
  if(beat==='tilt'&&extra.hand2)intent.look2=extra.hand2
 }
 return intent
}
export function landingShots(){
 return landingMoves.map(k=>{
  const intent=landingIntent(k)
  const [a,b]=makeRoutine(intent).idle.routine
  const air=a.air?.segments.at(-1)
  const apex=air?(air.start+air.end)/2:a.jumpLength/2
  const contact=air?.end??apex+Math.sqrt(.38*a.power/9.81)
  const {length,skip}=b.arrival
  const seconds=[apex,contact,...[.19,.36,.555].map(v=>b.start-skip+v*length)].map(t=>Math.round(t*60)/60)
  return {intent,title:routineText(intent),seconds,phases:['空中','つま先が着く','体勢を崩す','尻もち','照れ隠し']}
 })
}

export function reactionLandings(soft=false){
 const settings=soft?{rate1:'fast',size1:'soft',rate2:'slow',size2:'soft',hand2:'left'}:{}
 return ['airkick','flip','levitate'].flatMap(k=>[null,'shock','tilt'].map(beat=>{
  const intent=landingIntent(k,settings,beat)
  if(k==='flip')intent.flip1='front'
  if(k==='levitate')intent.signal1='flail'
  const steps=makeRoutine(intent).idle.routine
  const seg=steps[0].air.segments.at(-1),b=steps.at(-1)
  const {length,skip}=b.arrival
  const seconds=[seg.peak,seg.end,...[.149,.206,.36].map(u=>b.start-skip+u*length)].map(t=>Math.round(t*60)/60)
  if(soft&&beat)seconds[2]=Math.round((steps[1].start+steps[1].peak*steps[1].length)*60)/60
  return {intent,title:routineText(intent),seconds,phases:['空中','着地','とっさの反応','支えに移る','尻もち']}
 }))
}

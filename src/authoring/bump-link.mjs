// The reaction has its own controls and timeline markers. On a hit,
// start the recoil while airborne and keep one continuous motion through
// the head pat. A hand keyed after a normal landing remains independent.
const pace=x=>x==='fast'?.77:x==='slow'?1.30:1
const weight=x=>x==='strong'?1:x==='soft'?-.85:0

export function impactHand(intent,rows,i){
 const impact=intent['impact'+(i+1)]
 if(impact!=='linked')return impact
 const at=rows[i+1]?.join('.')==='shock'?i+2:i+1
 return rows[at]?.[0]==='bonk'&&intent['hand'+(at+1)]==='left'?'left':'right'
}
export function connectImpacts(steps,intent){
 let time=0
 for(let i=0;i<steps.length;i++){
  const step=steps[i]
  step.start=time
  const mode=intent['impact'+(i+1)]
  if(mode!=='linked'){time+=step.length;continue}
  const part=step.bump??step
  const [{end,hit}]=part.air.segments
  const shock=steps[i+1]?.row.join('.')==='shock'?steps[i+1]:null
  const at=shock?i+2:i+1
  const pat=steps[at]?.row.join('.')==='bonk'?steps[at]:null
  if(!shock&&!pat){time+=step.length;continue}
  const recoil=shock?.length?pace(intent['rate'+(i+2)]):0
  const hold=pat?.length?pace(intent['rate'+(at+1)]):0
  const style={recoil:shock?weight(intent['size'+(i+2)]):0,depth:pat?weight(intent['size'+(at+1)]):0}
  const original=step.bump?{...step,bump:{...step.bump,style}}:{...step,style}
  // Time before touchdown still belongs to the original jump. Stretch
  // only the recovery, with the same entry velocity at the splice.
  const extra=Math.round(60*(.31*recoil+.66*hold))/60
  const play={original,end,length:original.length+extra}
  const mark=Math.round(60*hit)/60
  step.play=play;step.length=mark;step.peak=1
  if(shock){
   shock.play=play;shock.start=time+mark
   shock.length=pat?Math.round(60*(end-mark+.12*recoil))/60:play.length-mark
   shock.peak=Math.min(.88,.26*(end-hit)/shock.length)
   i++
  }
  if(pat){
   pat.play=play;pat.start=time+mark+(shock?.length??0)
   pat.length=play.length-(pat.start-time);pat.peak=.25
   i++
  }
  time+=play.length
 }
 return time
}

export function linkedPhase(play,time){
 const {original,end,length}=play
 const t=Math.max(0,time-original.start)
 if(t<=end)return t/original.length
 const v=Math.min(1,(t-end)/(length-end))
 // Use the rational easing with an initial derivative of one and
 // non-negative speed, including a fast jump into a very slow recovery.
 const k=(length-end)/(original.length-end)
 const u=k*v/(1+(k-1)*v)
 return (end+u*(original.length-end))/original.length
}

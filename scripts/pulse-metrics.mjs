// Independent measurements made on a reloaded VRMA, after retargeting.
// The clock selects a window, never a target joint position.
import assert from 'node:assert/strict'
import {atRest,separation} from './limb-readback.mjs'
const low=(a,fn)=>Math.min(...a.map(fn))
const high=(a,fn)=>Math.max(...a.map(fn))
const aim=(f,i)=>{
 const eyes=f.xyz[1].clone()
 eyes.y+=.064
 const target=f.xyz[2+i].clone().lerp(f.band.index[i],.72).sub(eyes)
 return target.angleTo(f.face)*180/Math.PI
}
const point=(part,x)=>{
 for(let i=1;i<part.marks.length;i++){
  const [time,q]=part.marks[i]
  if(x<=q){
   const [prev,p]=part.marks[i-1]
   return prev+(time-prev)*(x-p)/(q-p)
  }
 }
 throw Error('phase out of bounds')
}
export function pulseMeasures(frames,step){
 const {key,d,pieces}=step.pulse
 const index=t=>Math.round((step.start+t)*60)
 const at=t=>frames[index(t)]
 const range=(t,u)=>frames.slice(index(t),index(u)+1)
 const take=range(0,step.length)
 const i=d===1?0:1,j=1-i
 const turn=f=>f.yaw-take[0].yaw
 const cuts=[atRest(frames,index(0)),atRest(frames,index(step.length))]
 const sep=(f,n)=>f.xyz[n].clone().sub(f.xyz[n+1]).applyQuaternion(f.band.hips.clone().invert()).x
 const m={key,cuts,floor:low(take,f=>f.clearance),chin:low(take,f=>f.xyz[1].y),
  wrist:low(take,f=>f.xyz[2].distanceTo(f.xyz[3])),arms:low(take,separation),
  head:low(take,f=>Math.min(...[2,3].map(k=>f.xyz[k].distanceTo(f.xyz[1])))),
  knee:low(take,f=>sep(f,4)),ankle:low(take,f=>sep(f,6)),
  turn:turn(take.at(-1)),accel:high(take.slice(1,-1),(f,k)=>3600*Math.abs(take[k].xyz[0].y+take[k+2].xyz[0].y-2*f.xyz[0].y))}
 m.planted=high(take.filter(f=>!f.airborne),f=>Math.min(Math.abs(turn(f)),Math.abs(turn(f)-m.turn)))
 m.jumps=[]
 let airborne=false
 for(const f of take){
  if(f.airborne&&!airborne)m.jumps.push(0)
  if(f.airborne)m.jumps[m.jumps.length-1]=Math.max(m.jumps.at(-1),f.clearance)
  airborne=f.airborne
 }
 m.cues=[]
 for(const part of pieces){
  const pose=x=>at(point(part,x))
  const a=pose(0),b=pose(1)
  const cue={beat:part.key}
  if(part.key==='lift'||part.key==='back'){
   const f=pose(.6),g=pose(.312),hit=pose(.745)
   cue.height=f.xyz[0].y-g.xyz[0].y
   cue.heel=f.xyz[6+j].y-f.xyz[6+i].y
   cue.finger=f.band.index[i].y-f.xyz[1].y
   cue.reach=f.band.index[i].distanceTo(f.xyz[2+i])
   cue.knee=f.xyz[4+j].y-f.xyz[4+i].y
   cue.lead=f.xyz[2+i].y-f.xyz[1].y
   cue.gap=f.xyz[2+i].y-f.xyz[2+j].y
   cue.punch=hit.xyz[2+i].y-hit.xyz[1].y
   cue.pull=hit.xyz[1].y-hit.xyz[2+j].y
   cue.open=f.xyz[2].distanceTo(f.xyz[3])
   cue.eyes=f.face.y
   cue.stillUp=Math.min(...[2,3].map(k=>hit.xyz[k].y-hit.xyz[1].y))
   cue.land=hit.clearance
   cue.jump=f.clearance
  }else if(['sink','soften','slump'].includes(part.key)){
   const mid=pose(.48),low=pose(.79)
   cue.nod=low.face.y
   cue.bow=low.xyz[1].z-low.xyz[0].z
   cue.hang=low.xyz[1].y-Math.max(low.xyz[2].y,low.xyz[3].y)
   if(part.key==='soften'){
    // First the wrist folds, then the shoulder falls. Do not let
    // the head collapse while both hands are still in the air.
    const first=pose(.38)
    cue.wrist=first.band.index[i].y-first.xyz[2+i].y
    cue.earlyEyes=mid.face.y
    cue.delay=mid.xyz[2+j].y-mid.xyz[2+i].y
    cue.fall=a.xyz[2+i].y-mid.xyz[2+i].y
   }
  }else if(part.key==='breathe'){
   const f=pose(.34)
   cue.glance=f.face.x*d
   cue.forward=f.xyz[1].z-f.xyz[0].z
  }else if(part.key==='pose'){
   cue.height=b.clearance
   cue.knee=b.xyz[4+j].y-b.xyz[4+i].y
   cue.hand=b.band.index[i].y-b.xyz[1].y
   cue.face=aim(b,i)
   cue.before=pose(.434).xyz[1].y-a.xyz[1].y
  }else if(['frozen','stalled','rewind'].includes(part.key)){
   const group=range(part.start,part.end)
   cue.lower=high(group,f=>high([0,4,5,6,7],k=>f.xyz[k].distanceTo(a.xyz[k])))
   cue.passive=high(group,f=>f.xyz[2+j].distanceTo(a.xyz[2+j]))
   cue.active=high(group,f=>f.xyz[2+i].distanceTo(a.xyz[2+i]))
   cue.finger=high(group,f=>f.band.index[i].distanceTo(a.band.index[i]))
   cue.return=high([0,2,3,4,5,6,7],k=>a.xyz[k].distanceTo(b.xyz[k]))
   cue.air=low(group,f=>f.clearance)
   const f=pose(.51)
   if(part.key==='stalled'){
    cue.gaze=high([.365,.5,.59,.72],x=>aim(pose(x),i))
    cue.down=f.band.index[i].y-f.xyz[2+i].y
    cue.turn=a.band.hands[i].angleTo(f.band.hands[i])*180/Math.PI
    cue.tap=pose(.59).band.index[i].distanceTo(f.band.index[i])
   }else if(part.key==='rewind'){
    cue.down=a.xyz[0].y-f.xyz[0].y
    cue.knee=a.xyz[4+j].y-f.xyz[4+j].y
    // Compare the replay to the recorded ascent in a hip frame
    // (a separate user-directed spin is allowed), and compare both
    // directions of the rewind frame by frame in the world.
    const seg=step.air.segments[0]
    const x=60*(step.start+seg.start+.26*(seg.peak-seg.start))
    const left=frames[Math.floor(x)],right=frames[Math.ceil(x)]
    const limb=(p,k)=>p.xyz[k].clone().sub(p.xyz[0]).applyQuaternion(p.band.hips.clone().invert())
    cue.match=high([1,2,3,4,5,6,7],k=>limb(f,k).distanceTo(limb(left,k).lerp(limb(right,k),x%1)))
    cue.mirror=high(group,(p,t)=>high([0,1,2,3,4,5,6,7],k=>p.xyz[k].distanceTo(group.at(-1-t).xyz[k])))
   }
  }else if(part.key==='shrug'){
   // Count two changes of direction of the waving fingertips.
   const sweep=[.532,.622,.704,.79].map(x=>pose(x).band.index[i].x*d)
   cue.sweep=Math.min(sweep[0]-sweep[1],sweep[2]-sweep[1],sweep[2]-sweep[3])
   cue.hand=pose(.7).band.index[i].y-pose(.7).xyz[1].y
   cue.duck=pose(.55).xyz[0].y-b.xyz[0].y
  }else if(part.key==='land'){
   cue.squat=pose(.41).xyz[0].y-b.xyz[0].y
   cue.arms=pose(.33).xyz[2].distanceTo(pose(.33).xyz[3])
  }else if(part.key==='smile'){
   cue.pull=pose(.39).xyz[2+i].y-pose(.39).xyz[2+j].y
  }
  m.cues.push(cue)
 }
 return m
}

export function checkPulse({traits},step,m){
 assert.ok(m.cuts.every(c=>c.mm<=3&&c.deg<=1),'moving at transition')
 assert.ok(traits.seam<1e-6&&traits.maxStep<1400/60+.001,'loop or step')
 assert.ok(m.floor>-.003&&m.chin>1.1&&m.head>.32,'floor or face')
 assert.ok(m.wrist>.5&&m.arms>.44&&m.knee>.21&&m.ankle>.19,'crossed limbs')
 const expected=step.air?.spin?360*step.air.direction:0
 assert.ok(Math.abs(m.turn-expected)<.1&&m.planted<14,'turn before take-off or after landing')
 assert.ok(m.accel<60,'sharp vertical hip acceleration')
 const n=step.pulse.grounded||m.key==='wilt'?0:m.key==='swing'?2:1
 assert.equal(m.jumps.length,n,'flight count')
 for(const c of m.cues){
  switch(c.beat){
   case 'back':
    // A second jump in a two-jump act must be legible without seeing
    // the setup again. Flex the fingers and raise the other knee.
    assert.ok(c.reach<.144&&c.lead>.36&&c.gap>.51&&c.eyes>.29,'expected a high fist')
    assert.ok(c.punch>.14&&c.pull>.12&&c.land<.003,'lost the punch on touchdown')
    if(n)assert.ok(c.height>.3&&c.knee>.37&&c.jump>.17,'missing high knee')
    else assert.ok(c.height>.08&&Math.abs(c.heel)<.004&&c.jump<.003,'grounded comeback')
    break
   case 'lift':
    assert.ok(c.finger>.4&&c.open>1.15&&c.eyes>.29&&c.reach>.15&&Math.abs(c.knee)<.09,'missed high diagonal')
    assert.ok(c.stillUp>.047&&c.land<.003,'arms dropped before the feet landed')
    if(!n)assert.ok(c.height>.08&&Math.abs(c.heel)<.004&&c.jump<.003,'planted version')
    else assert.ok(c.height>.3&&c.heel>.52&&c.jump>.17,'heel flick or jump')
    break
   case 'sink':case 'soften':case 'slump':
    assert.ok(c.nod<-.75&&c.bow>.23&&c.hang>.48,'incomplete slump')
    if(c.beat==='soften')assert.ok(c.wrist<-.065&&c.delay>.022&&Math.abs(c.earlyEyes)<.065&&c.fall>.5,'missing delayed drop')
    break
   case 'breathe': assert.ok(c.glance>.42&&c.forward>.17,'missing sideways glance');break
   case 'smile': assert.ok(c.pull>.23,'missing fist pump');break
   case 'pose': assert.ok(c.height>.36&&c.knee>.35&&c.hand>.18&&c.face>50&&c.before<-.1,'freeze silhouette');break
   case 'frozen':case 'stalled':case 'rewind':
    assert.ok(c.return<.003&&c.air>.16,'did not resume the airborne pose')
    if(c.beat==='rewind'){
     assert.ok(c.down>.15&&c.knee>.54,'insufficient reversal')
     assert.ok(c.match<.006&&c.mirror<.004,'not replaying the same rise')
    }else{
     assert.ok(c.lower<.003&&c.passive<.003&&c.active<.003,'body drifting during pause')
     if(c.beat==='stalled')assert.ok(c.finger>.224&&c.down<-.064&&c.gaze<6&&c.turn>95&&c.tap>.015,'missing glove reaction')
     else assert.ok(c.finger<.004,'hand still moving')
    }
    break
   case 'shrug': assert.ok(c.sweep>.115&&c.hand>.12&&c.duck<-.052,'missing low wave');break
   case 'land': assert.ok(c.squat<-.115&&c.arms>1.16,'missing landing recoil');break
   default: throw Error('No inspection for '+c.beat)
  }
 }
}

import {seatedLanding} from './aerial.mjs'
import {jumpLanding} from './body-scenes.mjs'
import {holdBall} from './court.mjs'

// A direct fall continues the preceding bend. Recompute starts before
// linking any later collisions. Never cut a jump with a collision.
export function connectFalls(steps){
 let time=0
 for(const [i,step] of steps.entries()){
  const beat=steps[i+1]
  const linked=beat?.row.length===1&&['shock','tilt'].includes(beat.row[0])&&steps[i+2]?.row[0]==='plop'
  const next=linked?steps[i+2]:beat
  if(next?.row[0]==='plop'&&step.fallTo==null){
   const landing=seatedLanding(step)??jumpLanding(step)
   if(landing){
    if(!step.air)step.jumpLength=step.length
    step.peak=landing.peak
    step.length=landing.at
    // A slow, cushioned hover has a longer compression than a jump.
    // The seat is reached about a fifth of a cycle after the link.
    // Count that extra time toward the descent without delaying the
    // reaction relative to the hands catching the fall.
    const touch=step.air?.segments.at(-1).end??step.length
    const compression=step.length-touch
    const limit=Math.round((1.6-compression)/.2*60)/60
    const length=Math.min(next.length,limit)
    let skip=Math.round(length*.084*60)/60
    const react={}
    if(linked){
     // The change of expression happens on the way down. Split the
     // fall's clock so scrubbing and the controls can still name it.
     const part=beat.length<2.4?.06:beat.length>3?.093:.078
     beat.length=Math.round(length*part*60)/60
     beat.peak=.84
     beat.fallTo=i+2
     react.beat={at:skip,kind:beat.row[0],power:beat.power,side:beat.look==='left'?-1:1}
     skip+=beat.length
    }
    next.arrival={pose:landing.pose,length,skip,...landing.ball&&{ball:landing.ball},...react}
    next.length=length-skip
    next.peak=(next.peak*length-skip)/next.length
   }
  }
  step.start=time
  time+=step.length
 }
 return time
}

const end=.19
export function readLanding(steps,step,base,w,info,sample){
 // Reconstruct a jump's final arm and torso controls from this take
 // (including its selected style). Seeking must not rely on a prior frame.
 const arrival=step.arrival
 if(arrival&&!arrival.pose&&(w.time-step.start+arrival.skip)/arrival.length<end+1e-6){
  const prev=steps[steps.indexOf(step)-(arrival.beat?2:1)],controls={}
  const held=sample(prev,base,w,info,1,controls)
  const pose={pelvis:held.pelvis.offset,hip:held.pelvis.rot,
   trunk:held.torso.rot,head:held.head.rot,...controls}
  return {...step,arrival:{...arrival,pose}}
 }
 return step
}

// Crossfade the original shoulder controls, not the two IK results.
// Keep the knees loaded through the change of support. All seat and
// hand contacts are back on the approved curve before the brace.
const smooth=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x)}
function reactDuringFall(v,t,start,peak,beat,sign){
 const envelope=smooth((t-start)/(peak-start))*smooth((.232-t)/(.232-peak))
 const a=envelope*beat.power
 if(beat.kind==='tilt'){
  v[7]+=9*a
  v[9]-=14*a*sign*beat.side
  v[10]+=25*a
  v[11]+=21*a*sign*beat.side
  v[12]-=17*a
  v[20]+=7*a
 }else{
  v[7]-=8*a
  v[10]-=12*a
  // A small surprise can be lost behind the landing arms. Keep the
  // head subtle but make the hands readable above the tilted version.
  const lift=envelope*Math.max(.64,beat.power)
  for(const base of [12,20]){
   v[base]+=24*lift
   v[base+1]-=32*lift
   v[base+2]+=19*lift
   v[base+4]-=.33*lift
   v[base+7]+=3*lift
  }
 }
}
export function followLanding(v,t,{pose,length,skip,beat},sign){
 const start=(beat?.at??skip)/length
 if(t<end)blendLanding(v,t,start,pose,sign)
 if(beat)reactDuringFall(v,t,start,(beat.at+.84*(skip-beat.at))/length,beat,sign)
}
const passed=(t,start)=>{const u=Math.max(0,(t-start)/(end-start));return u**3*(10+u*(-15+6*u))}
// The ball moves place the hands themselves. Let go of it on the way down.
export function releaseBall(frame,info,t,{length,skip,beat,ball},side,d){
 if(ball&&t<end)holdBall(frame,info,ball,ball.at+t*length-(beat?.at??skip),side,d,1-passed(t,(beat?.at??skip)/length))
}
function blendLanding(v,t,start,pose,sign){
 const blend=passed(t,start)
 const source=[sign*pose.pelvis[0],pose.pelvis[1]+.042,pose.pelvis[2]+.022,
  ...[pose.hip,pose.trunk,pose.head].flatMap(r=>[r[0]*sign,r[1],r[2]*sign])]
 const ordered=sign===1?['left','right']:['right','left']
 for(const side of ordered){
  const [a,b,c,d]=pose.hand??pose[side]
  source.push(a-16,b-8,c-23,d,0,0,0,0)
 }
 // Smoothly select the deeper crouch while the hips travel back.
 // Keeping a narrow transition band avoids a second landing impulse.
 const depth=v[1],band=.038
 const h=Math.max(0,band-Math.abs(depth-source[1]))
 v[1]=Math.min(depth,source[1])-h*h/(4*band)
 for(const [i,x] of source.entries())v[i]=x+blend*(v[i]-x)
}

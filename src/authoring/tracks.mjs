// Hand tracks: actions where each hand moves on its own clock instead of one press→hold→release timeline
// (alternating palm strikes, drumming, waving one hand while the other holds something). Brought back from the
// volley item (items/ki-volley, src/volley/pose.mjs) and made general.
//
// clip.tracks (all optional except rest/strike):
//   rest:   key the hands come back to                         e.g. 'ready'
//   strike: {left:'thrustL', right:'thrustR'} — each hand's out key; the body (pelvis, torso, clavicles, feet)
//           follows the difference of the two (x = eRight − eLeft), so alternating strikes swing the chest.
//   both:   key to lean toward while both hands are out at once ('finish'). Two one-handed keys each twist the chest
//           toward their own hand; mixed together the twists cancel and neither hand reaches. The two-handed key's
//           hands reach without the twist.
//   envelope: {extend:.085, hold:.04, returnScale:1.2, minReturn:.12} — out with smoothstep (a cubic-out start
//           turned the upper arm at 7700°/s at 240 Hz), hold, back with in-out sine over returnScale × interval.
//   finale: {key:'finish', in:.13, hold:.38, out:.5, phase:'finale'} — a two-handed close that takes over.
//   recoil: {back:.018, drop:.006, pitch:2.4, max:1.6, finale:1.4} — per unit of power. The hands travel with the
//           pelvis (the whole body is pushed back); moving only the pelvis left fully extended arms 40–140 mm short.
//   tremor: {amplitude:.003, hz:11} — applied while state.tremor is true.
//   enter / exit: seconds to blend in from the host pose and back out after state.endAt.
//   phase: name of the frames while striking (quality.fastPhases can give it its own speed limit).
//
// state (built with hitHand / startTracks; the caller owns it):
//   {startedAt, endAt, hands:{left:Hit|null, right:Hit|null}, finaleAt:null|number, finalePower, tremor}
//   Hit = {t, interval, power, prevT, prevInterval}. Each hit keeps the interval it was fired at: when the tempo rose
//   mid-return, a shared "current interval" shortened the return and the arm jumped 0.49→0.25 in one frame.
import {resolvedKeys,lerpFrame} from './clip.mjs'

export const DEFAULT_TRACKS=Object.freeze({
 envelope:Object.freeze({extend:.085,hold:.04,returnScale:1.2,minReturn:.12}),
 finale:Object.freeze({in:.13,hold:.38,out:.5,phase:'finale'}),
 recoil:Object.freeze({back:.018,drop:.006,pitch:2.4,max:1.6,finale:1.4}),
 tremor:Object.freeze({amplitude:.003,hz:11}),
 enter:.18,exit:.4,phase:'tracks',
})
const SIDES=['left','right']
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const smooth=u=>u*u*(3-2*u)
const inOutSine=u=>-(Math.cos(Math.PI*u)-1)/2

/** Tracks settings of a clip with the defaults filled in. */
export function tracksOf(clip){
 const t=clip.tracks??{}
 return {...DEFAULT_TRACKS,...t,envelope:{...DEFAULT_TRACKS.envelope,...t.envelope},finale:t.finale?{...DEFAULT_TRACKS.finale,...t.finale}:null,
  recoil:{...DEFAULT_TRACKS.recoil,...t.recoil},tremor:{...DEFAULT_TRACKS.tremor,...t.tremor}}
}

/** How far one strike is out (0..1), s seconds after it, returning in time for the hand's next beat. */
export function strikeEnvelope(s,interval,env=DEFAULT_TRACKS.envelope){
 if(!(s>=0))return 0
 if(s<env.extend)return smooth(s/env.extend)
 if(s<env.extend+env.hold)return 1
 const ret=Math.max(env.minReturn,env.returnScale*interval)
 return Math.max(0,1-inOutSine(clamp((s-env.extend-env.hold)/ret,0,1)))
}
/** Weight of the finale over its own time. */
export function finaleEnvelope(s,fin=DEFAULT_TRACKS.finale){
 if(!(s>=0))return 0
 if(s<fin.in)return smooth(s/fin.in)
 if(s<fin.in+fin.hold)return 1
 return Math.max(0,1-inOutSine(clamp((s-fin.in-fin.hold)/fin.out,0,1)))
}

/** A fresh state; extend it with hitHand / finale. */
export function startTracks(t){return {startedAt:t,endAt:t,hands:{left:null,right:null},finaleAt:null,finalePower:0,tremor:false}}
/**
 * One hand strikes at t. interval: the beat it was fired at (frozen into this hit). power: recoil scale.
 * linger: how long after this hit the action stays on (state.endAt).
 */
export function hitHand(state,side,t,{interval,power=1,linger=1.1}={}){
 const old=state.hands[side]
 state.hands[side]={t,interval,power,prevT:old?.t??null,prevInterval:old?.interval??null}
 state.endAt=Math.max(state.endAt,t+linger)
 return state
}
/** The two-handed close at t. */
export function finaleAt(state,t,{power=1,linger=1.5}={}){state.finaleAt=t;state.finalePower=power;state.endAt=Math.max(state.endAt,t+linger);return state}

function handExtension(h,now,env){
 if(!h)return {e:0,r:0}
 const s=now-h.t,e=strikeEnvelope(s,h.interval,env),pe=h.prevT==null?0:strikeEnvelope(now-h.prevT,h.prevInterval,env)
 // A hand that strikes again before it came back starts from where it is (the older envelope still holds it out).
 const r=s>=0?h.power*(1-Math.exp(-s/.02))*Math.exp(-s/.09):0
 return {e:Math.max(e,pe),r}
}

/**
 * The solver frame at `now`, or null when the action has no weight.
 * Adds `extension:{left,right}` (0..1) for drivers that place effects at the hands.
 */
export function sampleTracks(clip,info,state,now){
 const cfg=tracksOf(clip),keys=resolvedKeys(clip,info)
 const rest=keys[cfg.rest],outL=keys[cfg.strike.left],outR=keys[cfg.strike.right],both=cfg.both?keys[cfg.both]:null
 const L=handExtension(state.hands.left,now,cfg.envelope),R=handExtension(state.hands.right,now,cfg.envelope)
 const x=R.e-L.e
 let body=x<0?lerpFrame(rest,outL,-x):lerpFrame(rest,outR,x)
 let left=lerpFrame(rest,outL,L.e),right=lerpFrame(rest,outR,R.e)
 const together=Math.min(L.e,R.e)
 if(both&&together>.001){body=lerpFrame(body,both,together);left=lerpFrame(left,both,together);right=lerpFrame(right,both,together)}
 let frame={...body,hands:{...body.hands,left:left.hands.left,right:right.hands.right},fingers:{left:left.fingers.left,right:right.fingers.right},elbows:{...body.elbows,left:left.elbows.left,right:right.elbows.right}}
 frame.armPlan=left.armPlan?.left&&right.armPlan?.right?{left:left.armPlan.left,right:right.armPlan.right}:undefined
 let phase=cfg.phase
 const fin=cfg.finale&&state.finaleAt!=null?finaleEnvelope(now-state.finaleAt,cfg.finale):0
 // lerpFrame returns fresh arrays: the recoil below may write into the result.
 frame=fin>0?lerpFrame(frame,keys[cfg.finale.key],fin):lerpFrame(frame,frame,0)
 if(fin>0)phase=cfg.finale.phase
 const fs=state.finaleAt!=null?now-state.finaleAt:-1
 const fr=fs>=0?state.finalePower*(1-Math.exp(-fs/.03))*Math.exp(-fs/.18):0
 const rec=Math.min(cfg.recoil.max,L.r+R.r)+fr*cfg.recoil.finale
 if(rec>0){
  frame.pelvis.offset[2]-=cfg.recoil.back*rec;frame.pelvis.offset[1]-=cfg.recoil.drop*rec;frame.torso.rot[1]-=cfg.recoil.pitch*rec
  for(const s of SIDES)if(frame.hands[s])frame.hands[s].position[2]-=cfg.recoil.back*rec
 }
 if(state.tremor&&fin===0){const w=cfg.tremor.amplitude*Math.sin(now*2*Math.PI*cfg.tremor.hz);for(const s of SIDES)if(frame.hands[s])frame.hands[s].position[1]+=w}
 const wIn=inOutSine(clamp((now-state.startedAt)/cfg.enter,0,1)),wOut=now>state.endAt?1-inOutSine(clamp((now-state.endAt)/cfg.exit,0,1)):1
 const weight=Math.min(wIn,wOut)
 if(weight<=0)return null
 return {...frame,weight,phase,extension:{left:L.e,right:R.e}}
}

/**
 * Replay a script of hits into states over time: script = [{t, hand, interval, power} | {t, finale:true, power}].
 * Returns stateAt(t) (the state with every event up to t applied). Used by the checker and tests.
 */
export function scriptedTracks(script,{linger=1.1,finaleLinger=1.5}={}){
 const events=[...script].sort((a,b)=>a.t-b.t)
 return function stateAt(t){
  const first=events[0];if(!first||t<first.t)return null
  const s=startTracks(first.t)
  for(const e of events){if(e.t>t)break;if(e.finale)finaleAt(s,e.t,{power:e.power??1,linger:finaleLinger});else hitHand(s,e.hand,e.t,{interval:e.interval,power:e.power??1,linger});if(e.tremor!=null)s.tremor=e.tremor}
  return s
 }
}

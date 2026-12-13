import {makeDogeza} from './dogeza.mjs'
import {resolveKey,lerpFrame} from './clip.mjs'

// Start and end on both knees. Keeping the planted feet and knees stationary
// distinguishes the actual bow from a separately authored transition to kneeling.
export function makeFloor(id){
 if(!['A61','A63'].includes(id))throw Error('Unknown floor teacher')
 const clip=makeDogeza({depth:'low'})
 // Bring the underside of the fingers closer to the floor without pushing the
 // palm off it. This is the same correction on both sides throughout the hold.
 for(const hand of Object.values(clip.keys.lower.hands))hand.position[1]=.04085
 clip.id=id
 clip.title=id==='A61'?'土下座':'土下座チラ見'
 clip.idle.masterFloor=id
 clip.idle.duration=clip.idle.breath.period=8
 return clip
}
function ramp(x){
 const u=Math.max(0,Math.min(1,x))
 return u*u*u*(10+u*(-15+6*u))
}
export function sampleFloor(clip,info,t){
 const {duration,masterFloor}=clip.idle
 const time=((t%duration)+duration)%duration,u=time/duration
 const a=resolveKey(clip.keys.base,info),b=resolveKey(clip.keys.lower,info)
 const amount=ramp(Math.min((u-.04)/.31,(.96-u)/.32))
 const hands=ramp(Math.min((u-.04)/.29,(.96-u)/.30))
 const frame=lerpFrame(a,b,amount)
 frame.hands=lerpFrame(a,b,hands).hands
 const hip=frame.pelvis.rot[1]*Math.PI/180
 frame.pelvis.offset=[0,.364-.95+.06*Math.cos(hip),-.1172+.06*Math.sin(hip)]
 const peek=masterFloor==='A63'?ramp(Math.min((u-.397)/.10,(.618-u)/.10)):0
 // Keep both palms anchored. At vertical, chest and face change projected
 // direction together. A gentle counter-tilt leads into the upward glance.
 const pitch=frame.torso.rot[1]-43*peek
 frame.torso.rot[1]=pitch
 frame.head.rot[1]=pitch+(pitch-90)*peek**1.5*58.5/20.5
 return {...frame,weight:1,phase:'kneel',layers:{time,breath:amount,sway:.5}}
}

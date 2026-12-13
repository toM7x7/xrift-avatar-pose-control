import {makeDogeza} from './dogeza.mjs'
import {resolveKey,lerpFrame} from './clip.mjs'

// Start and end on both knees. Keeping the planted feet and knees stationary
// distinguishes the actual bow from a separately authored transition to kneeling.
export function makeFloor(id){
 if(!['A61','A62','A63'].includes(id))throw Error('Unknown floor teacher')
 const clip=makeDogeza({depth:'low'})
 // Bring the underside of the fingers closer to the floor without pushing the
 // palm off it. This is the same correction on both sides throughout the hold.
 for(const hand of Object.values(clip.keys.lower.hands))hand.position[1]=.04085
 clip.id=id
 clip.title=({A61:'土下座',A62:'高速土下座',A63:'土下座チラ見'})[id]
 clip.idle.masterFloor=id
 clip.idle.duration=clip.idle.breath.period=id==='A62'?4:8
 return clip
}
function ramp(x){
 const u=Math.max(0,Math.min(1,x))
 return u*u*u*(10+u*(-15+6*u))
}
export function anchorKneel(frame){
 frame.feet.left.pos=[0.4575,-0.2459]
 frame.feet.right.pos=[-0.4575,-0.2459]
 for(const foot of Object.values(frame.feet)){foot.toeOut=-36.4;foot.heel=68.7;foot.lift=0}
 frame.knees.out=-12.26
}
export function bowWeight(masterFloor,u){
 return ramp(Math.min((u-.04)/(masterFloor==='A62'?.21:.31),(.96-u)/.32))
}
export function sampleFloor(clip,info,t){
 const {duration,masterFloor}=clip.idle
 const time=((t%duration)+duration)%duration,u=time/duration
 const a=resolveKey(clip.keys.base,info),b=resolveKey(clip.keys.lower,info)
 const quick=masterFloor==='A62'
 const amount=bowWeight(masterFloor,u)
 const hands=ramp(Math.min((u-.04)/(quick?.19:.29),(.96-u)/.30))
 const frame=lerpFrame(a,b,amount)
 frame.hands=lerpFrame(a,b,hands).hands
 // Spread the feet outside the knees and place weight on the shins.
 // Reference shin boxes touch at their inside edge, so the hip pivot is
 // 31.6 mm higher than the narrow kneel and the knee can unfold.
 anchorKneel(frame)
 const hip=frame.pelvis.rot[1]*Math.PI/180
 frame.pelvis.offset=[0,0.3956-.95+.06*Math.cos(hip),-.117+.06*Math.sin(hip)]
 const peek=masterFloor==='A63'?ramp(Math.min((u-.397)/.10,(.618-u)/.10)):0
 // Keep both palms anchored. At vertical, chest and face change projected
 // direction together. A gentle counter-tilt leads into the upward glance.
 const pitch=frame.torso.rot[1]-1.6*amount-41.4*peek
 frame.torso.rot[1]=pitch
 frame.head.rot[1]=pitch+(pitch-90)*peek**1.5*58.5/20.5
 return {...frame,weight:1,phase:'kneel',layers:{time,breath:amount,sway:.5}}
}

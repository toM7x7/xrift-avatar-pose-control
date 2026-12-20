// Act only between leaving the hands and landing on both feet.
// These offsets are fitted independently of yaw and the height envelope.
import {ease} from './invert-clock.mjs'
const pulse=(x,a,b,c,d)=>ease((x-a)/(b-a))-ease((x-c)/(d-c))
export function gravityTarget(role,u){
 const swim=pulse(u,.057,.206,.526,.752)
 const spread=swim*ease((.65-u)/.16)
 const wave=role==='flail',arc=role==='sail'
 const alive=wave?1:arc?.46:.12
 const beat=(u-.142)*2*Math.PI*3.28
 const lock=pulse(u,.12,.285,.53,.69)
 const sway=Math.sin(Math.PI*2*(u-.205))
 const q=[26*pulse(u,.002,.102,.122,.258),swim*alive*ease((u-.05)/.18),swim*(wave?8*sway:arc?-4:6),.019*swim*(wave?sway:arc?.78:0)]
 for(const d of [1,-1]){
  const t=wave?d*Math.sin(beat):arc?d*.89:0
  const knee=wave?swim*(.5+.5*t):arc?lock*(.30+.28*d):lock*.05
  const tilt=(wave?69:60)*knee+(wave?swim*17*d*Math.cos(beat):0)
  const angle=wave?swim*(22-24*t):arc?lock*(16+31*d):lock*44
  q.push(tilt,(wave?108:89)*knee,spread*(wave?20+8*t:arc?25:5),-18*knee,angle*ease((u-.16)/.14))
 }
 return q
}

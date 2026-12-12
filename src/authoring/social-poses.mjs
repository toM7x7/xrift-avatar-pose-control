import standing from '../../specs/standing-idle.v1.json' with {type:'json'}

// Wrist targets in shoulder coordinates. Positive X is the performer's left.
const signOf=side=>side==='left'?1:-1
function hand(side,position,fingers,palm){
 const mirror=([x,y,z])=>[signOf(side)*x,y,z]
 return {anchor:'shoulders',point:'wrist',position:mirror(position),fingers:mirror(fingers),palm:mirror(palm)}
}

const titles={wave:'手を振る',present:'片手で案内',welcome:'両腕で迎える',cheer:'ばんざい'}
const openFingers={
 thumb:{curl:10,spread:18},index:{curl:5,spread:5},middle:{curl:7,spread:0},
 ring:{curl:11,spread:3},little:{curl:14,spread:8}
}

export function makeSocialPose({motion,side='right',pace,height,width}){
 if(!Object.hasOwn(titles,motion))throw Error('未対応のポーズ')
 const {keys:{base,inhale}}=structuredClone(standing)
 const one=motion==='wave'||motion==='present'
 const sides=one?[side]:['left','right']
 const w=width==='narrow'?-1:width==='wide'?1:0
 const h=height==='low'?-1:height==='high'?1:0
 const direction=signOf(side)
 const yaw=motion==='present'?direction*12:motion==='wave'?direction*4:0
 const tilt=motion==='wave'?direction*3:0
 base.torso.rot=[yaw,1,tilt]
 inhale.torso.rot=[yaw*.95,0,tilt*.9]
 base.head.rot=[yaw*.35,0,tilt*.5]
 for(const s of sides){
  const shoulder=motion==='cheer'?16:motion==='wave'?12:1
  base.clavicles[s]=[-1,shoulder]
  inhale.clavicles[s]=[-1,shoulder+1]
  base.elbows[s]=[.35*signOf(s),-.85,-.35]
  base.fingers[s]=structuredClone(openFingers)
  let pose
  if(motion==='wave'){
   pose=hand(s,[.42,.24,.205],[.04,1,.35],[-.12,-.35,1])
  }else if(motion==='present'){
   // Cant the palm toward the viewer. Palm straight up put the shoulder
   // against the external rotation limit on the highest setting.
   pose=hand(s,[.45+.022*h,-.135+.115*h,.315],[.70,.29+.2*h,.72],[-.68,1,.55])
  }else if(motion==='welcome'){
   // Bring the narrow pose back toward the shoulders so the near palm
   // also clears the torso in a three-quarter photograph.
   const [x,z,spread]=[[.42,.30,.40],[.50,.285,.59],[.575,.24,.75]][w+1]
   pose=hand(s,[x,-.17,z],[spread,.2,.83],[-.58,.78,.18])
  }else{
   pose=hand(s,[.47+.09*w,.417-.073*w,.13],[.52+.22*w,.83,.13],[-.22,-.05,1])
  }
  base.hands[s]=pose
  const [x,y,z]=pose.position
  inhale.hands[s]={position:[x,y+.009,z+.007]}
 }
 const keys={base,inhale}
 // Reuse the recorded first rotations at the seam. IK continuity can yield
 // slightly different rotations on the second pass through the same targets.
 const idle={duration:4,fps:30,base:'base',repeatFirstFrame:true,breath:{key:'inhale',period:4,inhaleShare:.42,depths:[1]}}
 if(motion==='wave'){
  const period=pace==='slow'?1.2:pace==='fast'?.6:.9
  idle.duration=idle.breath.period=period*4
  idle.sway={from:'inside',to:'outside',period,phase:0,amount:1}
  // Keep the inner stroke clear of the cheek even with a large head.
  keys.inside={hands:{[side]:hand(side,[.36,.237,.225],[-.30,1,.35],[-.1,-.38,1])}}
  keys.outside={hands:{[side]:hand(side,[.48,.235,.18],[.20,1,.35],[-.16,-.3,1])}}
 }
 return {id:'social-'+motion,version:'1.0.0',title:titles[motion],keys,idle}
}

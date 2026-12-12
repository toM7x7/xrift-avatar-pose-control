// Kneel on the toes, bow, pause with both hands down and rise onto the knees.
// Body metres and rotations refer to the reference +Z rig. Both legs are
// stationary. Rotate the pelvis around the hip joints (6 cm below its pivot)
// instead of allowing linear blend of the two root positions to lift the knees.
const D=Math.PI/180
const hipOffset=angle=>[0,.364-.95+.06*Math.cos(angle*D),-.1172+.06*Math.sin(angle*D)]
export function makeDogeza({pace,depth,headroom}={}){
 const duration=pace==='fast'?2.4:pace==='slow'?5:3.6
 // With a large head the forehead can cross the floor well before the
 // palms land. Shorten the reach, lower the shoulders through the pelvis
 // and keep some neck extension instead of translating the whole body up.
 const extra=headroom==='extra'
 const level=depth==='low'?2:depth==='high'?0:1
 const pitch=extra?[75,78,82][level]:[98,106,112.5][level]
 const pose=(chest,lower)=>{
  // A modest initial tilt keeps a long tail off the floor. On the
  // large-head profile a neutral pelvis helps clear a rounded belly.
  const hip=lower?(extra?[81,78,76][level]:chest-22):(extra?8:32)
  const head=extra&&lower?[46,56,66][level]:chest
  const foot=x=>({pos:[x,-.345],toeOut:0,heel:69,pivot:0})
  const hand=s=>({
   point:'wrist',
   position:lower?[s*(extra?.22:.196),.042,extra?.43:.54]:[s*.225,.415,.112],
   // Begin with fingers slightly out and palms down. This avoids hitting
   // the wrist's radial limit as the hands roll towards the floor.
   fingers:lower?[-s*.26,-.19,1]:[s*.15,-.76,.65],
   palm:lower?[-s*.12,-1,0]:[-s*.72,-1.1,-.4]
  })
  return {
   pelvis:{offset:hipOffset(hip),rot:[0,hip,0]},
   torso:{rot:[0,chest,0]},head:{mode:'body',rot:[0,head,0]},
   knees:{out:0},legs:{maxKnee:155},
   feet:{left:foot(.09),right:foot(-.09)},
   hands:{left:hand(1),right:hand(-1)}
  }
 }
 return {id:'dogeza',version:'1.0.0',title:'土下座',keys:{base:pose(12,false),lower:pose(pitch,true)},
  idle:{base:'base',duration,fps:60,repeatFirstFrame:true,dogeza:true,
   breath:{key:'lower',period:duration,inhaleShare:.46,depths:[1]}}}
}

// Load both hands a little before the forehead reaches its lowest point.
// The held pause occupies 18% of the period and spans the preview marker.
export function dogezaWeight(u,speed=1){
 const a=Math.min(1,u/.37*speed,(1-u)/.45*speed)
 return a*a*(3-2*a)
}
export function sampleDogeza(keys,w,duration,blend){
 const frame=blend(keys.base,keys.inhale,w.breath)
 const hands=dogezaWeight(w.time/duration,1.04)
 if(hands!==w.breath)frame.hands=blend(keys.base,keys.inhale,hands).hands
 frame.pelvis.offset=hipOffset(frame.pelvis.rot[1])
 return {...frame,weight:1,phase:'kneel',layers:w}
}

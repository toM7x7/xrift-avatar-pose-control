import standing from '../../specs/standing-idle.v1.json' with {type:'json'}

// One greeting per cycle. The hips retreat as the trunk inclines. Shoulders
// rotate with the trunk, but the wrists hang near the outside of the thighs.
export function makeBow({pace,depth}={}){
 const duration=pace==='slow'?3.2:pace==='fast'?1.6:2.4
 const pitch=depth==='low'?42:depth==='high'?15:28
 const a=pitch*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
 const base=structuredClone(standing.keys.base)
 const lower={
  pelvis:{offset:[-.003,-.002-.03*s,-.105*s],rot:[0,pitch*.78,0]},
  torso:{rot:[0,pitch,0]},head:{rot:[0,pitch+3,0]},
  hands:{}
 }
 for(const [side,sign] of [['left',1],['right',-1]]){
  // Counterrotate part of the arm so that the hands don't sweep behind the body.
  lower.hands[side]={
   position:[sign*.256,-.476*c-.014*s,.476*s+.07*c-.14*s],
   fingers:[.045*sign,-.97*c-.18*s,.97*s+.18*c]
  }
 }
 return {id:'social-bow',title:'お辞儀',version:'1.0.0',keys:{base,lower},
  idle:{base:'base',duration,fps:60,breath:{key:'lower',period:duration,inhaleShare:.44,depths:[1]}}}
}

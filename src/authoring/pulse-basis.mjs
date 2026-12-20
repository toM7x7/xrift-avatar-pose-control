// Use the same handedness in the take-off and frozen pose. A drawing
// may quietly swap the legs between keys. The body cannot do that.
export const pulseNames={pulse:'喜びと落胆',lag:'空中で時間が止まる'}
export const pulseMoves=Object.keys(pulseNames)
export const emotion=[
 ['thrill','跳んで喜ぶ'],['hasty','喜んだ途端にがっかり'],
 ['rescue','落ち込んでから大喜び'],['swing','喜び、落胆、また喜ぶ'],
 ['dip','落胆、希望、ぬか喜び'],['wilt','力が抜ける']
]
export const lagStyles=[
 ['thaw','手が先に動く'],['paused','ぴたりと止まる'],['retry','姿勢が巻き戻る']
]
export const endings=[['save','勢いを受け止める'],['glitch','照れ隠しに手を振る'],['wilt','気力も切れる']]
// Replay 74% of the upward stroke backwards, then forwards. Keep the
// airborne turn separate, so a requested single turn stays single.
export const reverseTime=x=>.74*ease((Math.min(x,1-x)-.056)/.421)
const top=[34.8,8,23,0,0,0,0,0,0,0]
// angles of a lead arm then the other arm. Abduction, plane, elbow,
// forearm twist, fist, inward offset, pronation, wrist, blend, shrug.
const up=[143,18,22,0,-6,-.15,9,-13,.7,4]
const open=[124,22,24,0,-5,-.13,9,-9,.66,3]
const low=[51,46,23,-3,4,-.72,51,23,.93,-4]
const foot=[0,0,0,0,0]
const standing=[0,0,0, 0,0,0, 0,0,0, 0,0, 0]
const rest=[...standing,...top,...top,...foot,...foot]
export const home={
 rest,
 // (torso, head) YXZ, pelvic offset in metres, hip yaw, pitch, knee splay
 high:[-4,1,3, -3,-12,4, .012,-.012,-.007, 3,1,0,...up,...open,...foot,...foot],
 low:[6,39,-3, -6,52,8, .032,-.071,-.065, 4,15,3,
  ...low, 50,47,25,-4,6,-.72,52,26,.93,-3,...foot,...foot],
 // A gesture can start or end inside another motion. The toes and
 // shoulders are already in the position that the next beat expects.
 set:[6,-4,9, -3,-9,3, .006,0,0, 6,0,0,
  99,36,20,0,-13,-.75,43,-45,.98,4,
  69,-12,109,0,91,-.39,14,-6,.91,1,
  -10,18,16,23,1, 94,106,21,17,1]
}
export const pulseParts={
 lift:['rest','high'], sink:['rest','low'], soften:['high','low'],
 back:['low','high'], smile:['high','rest'], breathe:['low','rest'],
 pose:['rest','set'], stalled:['set','set'], frozen:['set','set'], rewind:['set','set'],
 land:['set','rest'], shrug:['set','rest'], slump:['set','low']
}
export const signalSize=rest.length
export const unit=x=>Math.min(1,Math.max(0,x))
export const ease=x=>unit(x)**3*(10+unit(x)*(-15+6*unit(x)))
export function connecting(key,u){
 const [from,to]=pulseParts[key]
 const w=ease(u)
 return home[from].map((a,i)=>a+(home[to][i]-a)*w)
}

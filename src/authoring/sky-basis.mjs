// The solver owns space (hand contact and stance); the model supplies
// the timing of the approach, clap, recoil and extension. One beat is
// a pair of palms closing, not a second takeoff.
export const isSkyBeat=id=>id==='skybeat'||id==='floatbeat'
export const onStage=id=>isSkyBeat(id)||id==='spinkick'
export const isHover=id=>id==='levitate'||id==='floatbeat'
const base={
 skybeat:[80,37,31,0,.15,0,0,12,4.3],
 floatbeat:[30,15,25,0,.15,0,0,12,4.3],
 spinkick:[71,18,34,0,0,0,0,12,0]
}
export const skyStart=id=>base[id].slice(0,4)
export const skyBase=id=>[0,0,0,0,0,0,...base[id],...base[id],0,0,0]
export function clapMarks(id,count){
 const interval=id==='floatbeat'?.19:count===3?.205:.265
 return Array.from({length:count},(_,j)=>.5+(j-(count-1)/2)*interval)
}

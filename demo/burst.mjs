// Real-time demo control. One tap holds an ordinary crouch. Only a second
// tap starts a burst. Further taps extend playback without resetting phase.
export function createBurst(){
 let last=-Infinity,start=-Infinity,end=-Infinity
 const windowSeconds=.36,duration=.8,fade=.16
 return {
  tap(t){
   if(t>=last&&t-last<=windowSeconds){
    if(t>=end)start=t
    // End on a complete half-cycle, with the body low again before returning to idle.
    const period=duration/2
    end=start+duration+Math.ceil((t-start)/period)*period
   }
   last=t
  },
  at(t){
   const k=Math.min(1,Math.max(0,(t-start)/fade),Math.max(0,(end-t)/fade))
   return {weight:k*k*(3-2*k),time:t>=start&&t<end?t-start+.176:0,active:t>=start&&t<end}
  },
  reset(){last=start=end=-Infinity}
 }
}

// Check the downloaded clip at 60 Hz, not the planned cue times.
// Count local minima in distinct near-contact windows and require the
// hands to reopen before the next stroke.
import assert from 'node:assert/strict'

export function checkLandingClap({frames,traits},jump,clap){
 assert.equal(jump.row.join('.'),'jump')
 assert.ok(clap.afterJump)
 const from=Math.round(60*jump.start),to=Math.round(60*(clap.start+clap.length))
 const gaps=frames.slice(from,to+1).map(f=>f.xyz[2].distanceTo(f.xyz[3]))
 const tip=clap.meet==='tips',edge=tip?.27:.13
 const peaks=[]
 for(const [i,d] of gaps.entries()){
  if(d>=edge)continue
  if(i===0||gaps[i-1]>=edge)peaks.push(i)
  else if(d<gaps[peaks.at(-1)])peaks[peaks.length-1]=i
 }
 for(let j=1;j<peaks.length;j++)assert.ok(Math.max(...gaps.slice(peaks[j-1],peaks[j]))>.35,'release the palms')
 const intervals=traits.intervals.filter(([a,b])=>a>=from&&b<=to)
 assert.equal(intervals.length,jump.beats,'jump count')
 assert.ok(traits.seam<1e-6)
 const last=intervals.at(-1)[1]-from
 assert.equal(peaks.length,clap.beats,'clap count '+peaks.map(k=>k-last))
 const delay=peaks[0]-last
 const gap=gaps[peaks[0]]
 assert.ok(delay>=1&&delay<=10,'gap to touchdown '+delay)
 assert.ok(tip?gap>.20&&gap<.27:gap>.078&&gap<.11,'wrist distance '+gap)
 return {gap,delay}
}

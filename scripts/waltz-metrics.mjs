// Quantify the decoded VRMA on a standard avatar. A supporting heel
// may rise. Its toe must stay fixed even when the centre of mass moves.
import assert from 'node:assert/strict'
const range=xs=>Math.max(...xs)-Math.min(...xs)
export function waltzMeasures(frames,step){
 const {waltz:{step:seconds,d}}=step
 const hz=Math.round(seconds*60)
 const at=b=>frames[Math.round((step.start+(2.5+b)*seconds)*60)].xyz
 const turns=step.beats
 const result={lift:1,slip:0,stride:1,transfer:1,closes:0,rise:1,spread:1,air:0}
 for(let k=0;k<6*turns;k++){
  const m=(k+(d<0?1:0))%2
  const a=at(k),b=at(k+1),mid=at(k+.5)
  const front=k%3===0
  const moving=8+m,fixed=9-m
  const distance=front?(b[moving].z-a[moving].z)*d*(k%6===0?1:-1):
    (b[moving].x-a[moving].x)*d*(k%6<3?-1:1)
  if(front)result.stride=Math.min(result.stride,distance)
  else result.transfer=Math.min(result.transfer,distance)
  result.lift=Math.min(result.lift,mid[moving].y-a[moving].y)
  if(k%3===2)result.closes=Math.max(result.closes,Math.abs(b[8].z-b[9].z))
  for(let t=0;t<=hz;t++){
   const p=at(k+t/hz)
   result.slip=Math.max(result.slip,a[fixed].distanceTo(p[fixed]))
   result.spread=Math.min(result.spread,p[2].distanceTo(p[3]))
   result.air=Math.max(result.air,Math.min(p[8].y-at(0)[8].y,p[9].y-at(0)[9].y))
  }
  if(front)result.rise=Math.min(result.rise,range([0,.5,1,1.5,2,2.5,3].map(v=>at(k+v)[0].y)))
 }
 return result
}
export function checkWaltz(step,m){
 const close=(key,expected,tolerance)=>assert.ok(Math.abs(m[key]-expected)<tolerance,key+' '+m[key])
 close('lift',.053,.0005)
 close('stride',step.waltz.distance,.0002)
 close('transfer',step.waltz.travel,.0002)
 for(const key of ['slip','closes','air'])close(key,0,.0002)
 assert.ok(m.rise>.051&&m.spread>.53,'rise or frame')
}

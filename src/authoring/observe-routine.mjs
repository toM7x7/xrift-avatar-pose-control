// Sample the solved reference skeleton, never the user's avatar.
// Nine equal phase bins keep the input length independent of tempo.
const bins=9
const points=['hips','head','leftHand','rightHand','leftFoot','rightFoot']
export function observeRoutine(steps){
 const rows=steps.map(()=>Array.from({length:bins},()=>({count:0,sum:[]})))
 let rest
 function observe(t,rig){
  const i=steps.findIndex(s=>t>=s.start&&t<s.start+s.length)
  if(i<0)return
  const v=[]
  for(const key of points){
   const m=rig.bones[key].matrixWorld.elements
   v.push(m[12],m[13],m[14])
  }
  const head=rig.bones.head.matrixWorld.elements
  for(const j of [4,5,6,8,9,10])v.push(head[j]*.35)
  rest??=v
  const step=steps[i],k=Math.min(bins-1,Math.floor((t-step.start)*bins/step.length))
  const bin=rows[i][k]
  bin.count++
  for(let j=0;j<v.length;j++)bin.sum[j]=(bin.sum[j]??0)+v[j]-rest[j]
 }
 const features=()=>rows.map(row=>row.flatMap(({sum,count})=>sum.map(x=>Math.round(1000*x/count))))
 return {observe,features}
}

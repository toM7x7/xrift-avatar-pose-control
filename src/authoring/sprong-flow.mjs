// Fit only non-contact channels. A single envelope shares the authored
// support and zero-velocity entry/exit. No generated root translation.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export function followTrack(step,frame,u,weight){
 const {flow,row,power}=step
 if(!flow)return
 const t=clamp(u,0,1)*(flow.length-1),i=Math.min(flow.length-2,Math.floor(t))
 const mix=t-i
 const sample=flow[i].map((x,j)=>x+(flow[i+1][j]-x)*mix)
 const w=power*weight
 const [yaw,pitch,roll,look,chin]=sample
 const turn=row.includes('turn')
 const vertical=row.some(id=>['proud','shock','sad','nod','jump','dip'].includes(id))
 frame.pelvis.rot[0]+=w*yaw*.18
 frame.torso.rot[0]+=w*yaw*(turn?.15:.56)
 frame.torso.rot[1]+=w*pitch*(vertical?.19:.44)
 frame.torso.rot[2]+=w*roll*.58
 frame.head.rot[0]+=w*look*(turn?.16:.52)
 frame.head.rot[1]+=w*chin*(vertical?.24:.45)
 // Only a small weight transfer, bounded independently from arm swing.
 if(!row.some(k=>['sway','dance','jump','stomp','wild'].includes(k)))
  frame.pelvis.offset[0]-=w*clamp(roll*.002,-.027,.027)
 return {sample,w,tilt:clamp(frame.torso.rot[2],-8,8)}
}

export function armTrack(style,row,active,d,angle,plane,flex,overhead=false){
 const i=d===1?5:8
 const target=style.sample
 const explicit=row.some(id=>['wave','scratch','reach','open','cheer'].includes(id))
 const locked=active&&row.some(id=>['wave','scratch','reach'].includes(id))
 // A flinch with folded elbows sends both sets of fingertips
 // inwards. Preserve the blocking of the hands and let the learned
 // response lead with the chest, eyes and a small change in arm height.
 const flinch=row.includes('shock')&&!explicit&&!overhead
 const blend=style.w*(locked?.09:flinch?.1:explicit?.29:.65)
 const maxDelta=locked?24:explicit?56:95
 // Bent elbows projected in front of the chest can turn pride into
 // surprise. Keep the elbows out and the hands below the sternum.
 const proud=row.includes('proud')&&!explicit
 const reach=flinch?Math.min(24,target[i+1]):proud?Math.min(12,target[i+1]):target[i+1]
 const bend=flinch?Math.min(92,target[i+2]):proud?Math.min(59,target[i+2]):target[i+2]
 // Follow the lateral transfer with opposite shoulder heights. This
 // keeps a wide, sustained opening from reading as a rigid T pose.
 const lift=row.includes('sway')&&!locked?d*style.tilt*1.85:0
 // Poles near the torso are ill-conditioned. Suppress a backward elbow
 // or an inward sweep before solving the wrist and fingers on each rig.
 return [
  clamp(angle+lift+blend*clamp(target[i]-angle,-maxDelta,maxDelta),13,165),
  plane+blend*clamp(reach-plane,-29,48),
  flex+blend*clamp(bend-flex,-maxDelta,maxDelta)
 ]
}

// The standard motion already owns the rhythm. Preserve palm orientation
// and vary only the distance between wrists on a retargeted skeleton.
import {Quaternion,Vector3} from 'three'
import {clapMarks} from '../src/authoring/sky-basis.mjs'

const at=node=>node.getWorldPosition(new Vector3())
const ramp=x=>{const t=Math.min(1,Math.max(0,x));return t*t*t*(10+t*(-15+6*t))}
const order=(a,b)=>at(a).sub(at(b))

export function fitApplause(pair,step,mixer,action,match,vrm){
 if(pair.some(p=>!p))return
 const [l,r]=pair.map(x=>x.nodes)
 const {air,row:[id],start}=step
 const seg=air.segments[0]
 const times=clapMarks(id,air.claps)
 const from=Math.round(60*(start+seg.start)),to=Math.round(60*(start+seg.end))
 const sample=i=>{action.time=i/60;mixer.update(0)}
 const axis=()=>order(l[0],r[0]).normalize()
 sample(from)
 const mids=['left','right'].map(side=>vrm.humanoid.getNormalizedBoneNode(side+'MiddleProximal'))
 const spans=pair.map(({nodes:[a,b,c]})=>order(a,b).length()+order(b,c).length())
 const span=Math.min(...spans)
 const fingers=mids.every(Boolean)
 const palm=fingers?Math.min(...mids.map((n,k)=>order(n,pair[k].nodes[2]).length())):0
 if(!(span>.04&&Math.max(...spans)<span*1.26))return
 const width=fingers?Math.min(.27*span,Math.max(.105*span,palm*1.02)):.348*span
 const offsets=times.map(u=>{
  sample(Math.round(from+(to-from)*u))
  return .5*(width-order(l[2],r[2]).dot(axis()))
 })
 const offset=offsets.reduce((a,b)=>a+b)/times.length
 if(!(Math.abs(offset)>.003*span&&Math.abs(offset)<span*.375))return
 // If a short arm cannot reach the midline, preserve an arc rather
 // than snapping to full extension over one or two frames.
 for(const amount of [1,.84,.68,.52,.36,.20]){
  const fit=applyOffset(offset*amount)
  if(fit)return fit
 }
 function applyOffset(shift){
  const changes=[],previous=new Map()
  for(let i=from+1;i<to;i++){
   const u=(i-from)/(to-from)
   const w=ramp(u/times[0])*ramp((1-u)/(1-times.at(-1)))
   sample(i)
   const dir=axis()
   for(const [j,{nodes,names,tracks}] of pair.entries()){
    const wrist=at(nodes[2]),target=wrist.clone().addScaledVector(dir,shift*w*(1-2*j))
    if(shift<0){
     const root=at(nodes[0]),v=target.clone().sub(root),axisOffset=dir.dot(v)
     const reach=spans[j]*(.998-.042*w)
     if(v.length()>reach){
      const room=reach**2-axisOffset**2
      if(!(room>0))return
      v.addScaledVector(dir,-axisOffset).setLength(Math.sqrt(room))
      target.copy(root).add(v).addScaledVector(dir,axisOffset)
     }
    }
    const corrected=match(nodes,target)
    if(!corrected)return
    for(const [k,q] of corrected.entries()){
     const name=names[k],track=tracks[k]
     const local=nodes[k].quaternion
     if(q.dot(local)<0)q.set(-q.x,-q.y,-q.z,-q.w)
     const diff=q.clone().multiply(local.clone().invert())
     if(!(Math.abs(track.times[i]-i/60)<.001&&q.angleTo(local)<.65&&
       diff.angleTo(previous.get(name)??new Quaternion())<.105))return
     previous.set(name,diff)
     changes.push({name,track,i,q})
    }
   }
  }
  if([...previous.values()].some(d=>d.angleTo(new Quaternion())>.105))return
  return {part:'applause',changes}
 }
}

import {jogFoot} from '../src/authoring/encounter.mjs'
import {transfer} from '../src/authoring/nuance.mjs'

// Retarget a traveling foot in the local avatar's own space. Two targets
// for each step (start, far plant). During roll, constrain the ball rather
// than the ankle. Retain the original stride and pitch in flight. Only
// existing local bone tracks are adjusted. No mesh needs to leave memory.
export function stepAnchors(vrm,pair,step,at,start,pos){
 const n=step.nuance,lead=n.d>0?0:1
 const ball=pair.map((p,j)=>vrm.humanoid.getNormalizedBoneNode((j?'right':'left')+'Toes')??p.nodes[2])
 const origin=ball.map(pos)
 if(!n.stride)return ()=>pair.map(({nodes},j)=>pos(nodes[2]).sub(pos(ball[j])).add(origin[j]))
 at(start+Math.round(60*(n.settle+n.release)*.5))
 const travel=pos(ball[lead]).sub(origin[lead])
 travel.y=0
 const scale=travel.length()/Math.abs(n.stride)
 if(!(scale>0))return
 return i=>{
  const {lift,place}=transfer(n,(i-start)/60)
  return pair.map(({nodes},j)=>{
   const ankle=pos(nodes[2]).sub(pos(ball[j])).add(origin[j])
   if(j===lead){
    ankle.addScaledVector(travel,place)
    ankle.y+=lift*scale
   }
   return ankle
  })
 }
}

// For a run the shoes alternately plant on a narrow inside lane and
// return to their starting width. Transform both the lane and the swing
// into the local avatar basis. Never pin an airborne foot to its start.
export function runAnchors(vrm,pair,step,start,pos){
 const n=step.encounter
 const ends=pair.map((p,j)=>vrm.humanoid.getNormalizedBoneNode((j?'right':'left')+'Toes')??p.nodes[2])
 const base=ends.map(pos)
 const span=pos(pair[0].nodes[2]).sub(pos(pair[1].nodes[2])).setY(0)
 if(span.lengthSq()<1e-9)return
 const scale=pair.reduce((sum,{nodes:[a,b,c]})=>sum+pos(a).distanceTo(pos(b))+pos(b).distanceTo(pos(c)),0)/1.72
 const left=span.normalize()
 const forward=left.clone().set(-left.z,0,left.x)
 return i=>pair.map(({nodes},j)=>{
  const side=j?-1:1
  const foot=jogFoot(n,(i-start)/60,side)
  const ankle=pos(nodes[2]).sub(pos(ends[j])).add(base[j])
  ankle.addScaledVector(left,(foot.pos[0]-.15*side)*scale)
  ankle.addScaledVector(forward,foot.pos[1]*scale)
  ankle.y+=foot.lift*scale
  return ankle
 })
}

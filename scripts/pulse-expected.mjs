// Ranking the intended performance requires the requested finale,
// side, height and timing. Do not add an unrequested spin or jump.
export function pulseDefaults(plan,options){
 const exact={...options}
 for(const [index,id] of plan.split('-').entries()){
  if(id!=='pulse'&&id!=='lag')continue
  for(const key of ['role','landing','signal','spin','hand'])exact[key+(index+1)]??=null
 }
 return exact
}

// A faster jump cannot count as a new story. Include each landing and
// change of emotion in the identity, even when the plan is just "lag".
export function pulseStory(r){
 return r.plan.split('-').map((id,i)=>[id,r['role'+(i+1)],r['landing'+(i+1)]].join('/')).join('-')
}

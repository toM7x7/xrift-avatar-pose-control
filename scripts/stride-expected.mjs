// Disallow adding a trip or a vanishing floor to the first take
// just because the language model predicts that such a gag is likely.
// The same constraint applies to the kind of step and body rotation.
export function strideDefaults(plan,options){
 const controls={...options}
 for(const [i,key] of plan.split('-').entries()){
  if(key!=='skip'&&key!=='skyrun')continue
  for(const field of ['role','landing','spin'])controls[field+(i+1)]??=null
 }
 return controls
}

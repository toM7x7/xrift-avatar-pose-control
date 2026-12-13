// Binary character n-grams, shared by the two small Japanese classifiers.
// Do not interpret an output if the vocabulary contains only single letters.
export function rankPhrases(model,value){
 const grams=new Set()
 for(let n=1;n<=3;n++)for(let i=0;i+n<=value.length;i++)grams.add(value.slice(i,i+n))
 const scores=model.bias.slice()
 let matches=0
 for(const key of grams){
  if(!Object.hasOwn(model.weights,key))continue
  if(key.length>=2)matches++
  model.weights[key].forEach((weight,i)=>{scores[i]+=weight/1000})
 }
 const top=Math.max(...scores)
 if(!matches)return []
 const total=scores.reduce((s,x)=>s+Math.exp(x-top),0)
 return scores.map((x,i)=>({label:model.classes[i],confidence:Math.exp(x-top)/total}))
  .sort((a,b)=>b.confidence-a.confidence)
}
export function classifyPhrase(model,value){
 const first=rankPhrases(model,value)[0]
 if(first?.confidence>=.7&&first.label!=='reject')return first.label
}

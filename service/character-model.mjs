// Binary character n-grams, shared by the two small Japanese classifiers.
// Do not interpret an output if the vocabulary contains only single letters.
export function classifyPhrase(model,value){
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
 const label=model.classes[scores.indexOf(top)]
 const confidence=1/scores.reduce((s,x)=>s+Math.exp(x-top),0)
 if(matches&&confidence>=.7&&label!=='reject')return label
}

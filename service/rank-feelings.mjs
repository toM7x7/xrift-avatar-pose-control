import {contextVotes} from './nuance-event.mjs'
import model from './nuance-rank.v1.json' with {type:'json'}
import {evidence} from './nuance-features.mjs'

const width=model.classes.length+2
let bank
// Inflate only on the first unconstrained request. One small table in
// the bundle, no fetch, session, cloud call or local model installation.
function table(){
 const bytes=Uint8Array.from(atob(model.data),c=>c.charCodeAt(0))
 const data=new DataView(bytes.buffer)
 const index=new Map(model.terms.split(' ').map((w,i)=>[w,i*width]))
 return {data,index}
}
export function rankFeelings(s){
 const context=contextVotes(s)
 const input=evidence(s,model.v>=2,context)
 const {data,index}=bank??=table()
 const scores=Array(model.classes.length).fill(0)
 let l2=0,cues=0,words=0
 for(const [word,gain] of input){
  const i=index.get(word)
  if(i===undefined)continue
  const x=data.getUint16(i,true)/1000*gain
  if(word[0]==='#')cues++
  else if(word.length>1)words++
  for(let j=0;j<scores.length;j++)scores[j]+=x*data.getInt8(i+j+2)
  l2+=x*x
 }
 const scale=model.gain*Math.sqrt(l2||1)
 const order=scores.map((value,i)=>({key:model.classes[i],score:value/scale})).sort((a,b)=>b.score-a.score)
 const [{key,score},second]=order
 return {order,key,score,context,gap:score-second.score,cues,words}
}

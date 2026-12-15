import model from './stage-model.json' with {type:'json'}
import {tokenize} from './acting-model.mjs'

// The two scores are regressions, not probabilities. Token indices are
// shared with the Japanese acting classifier to avoid a second vocabulary.
let tables
function decode(payload,Type){
 const bytes=Uint8Array.from(atob(payload),s=>s.charCodeAt(0))
 return new Type(bytes.buffer)
}
function initialize(){
 const {grams,idf,scale,weights}=model
 return tables??={lookup:new Map(grams.map((g,i)=>[g,i])),
  idf:decode(idf,Uint16Array),scale:decode(scale,Uint16Array),packed:decode(weights,Uint8Array)}
}
export function stageScores(text){
 const {lookup,idf,scale,packed}=initialize()
 const n=model.labels.length
 const scores=model.bias.slice()
 const add=(id,factor)=>{
  const k=scale[id]*factor/(4096*7)
  for(let i=0;i<n;i++){
   const pair=packed[id*n+i]
   scores[i*2]+=( (pair&15)-7)*k
   scores[i*2+1]+=((pair>>4)-7)*k
  }
 }
 const normalized=text.normalize('NFKC').trim().toLowerCase()
 const tokens=tokenize(normalized)
 for(const id of tokens)add(id,1/tokens.length)
 const chars=Array.from(normalized),grams=new Set()
 for(let i=0;i<chars.length;i++)for(let len=1;len<=3&&i+len<=chars.length;len++){
  const id=lookup.get(chars.slice(i,i+len).join(''))
  if(id!=null)grams.add(id)
 }
 const norm=Math.hypot(...Array.from(grams,id=>idf[id]))
 for(const id of grams)add(model.vocabSize+id,idf[id]/norm)
 const rank=offset=>model.labels.map((key,i)=>({key,score:scores[i+offset]})).sort((a,b)=>b.score-a.score)
 return {start:rank(0),end:rank(n)}
}

import {tokenize} from './acting-model.mjs'

// Packed pairs of 4-bit signed weights. Scores are regressions, not
// probabilities. Share the vocabulary and token boundaries across heads.
import {asTable as decode} from './lexicon.mjs'
export function packedScorer(model){
 let tables
 function initialize(){
  if(tables)return tables
  const {grams,idf,scale,weights}=model
  return tables={lookup:new Map(grams.map((g,i)=>[g,i])),
   idf:decode(idf,Uint16Array),scale:decode(scale,Uint16Array),packed:decode(weights,Uint8Array)}
 }
 return text=>{
  const {lookup,idf,scale,packed}=initialize()
  const n=Math.ceil(model.bias.length/2)
  const scores=model.bias.slice()
  const add=(id,factor)=>{
   const k=scale[id]*factor/(4096*7)
   for(let i=0;i<n;i++){
    const pair=packed[id*n+i]
    scores[i*2]+=((pair&15)-7)*k
    if(i*2+1<scores.length)scores[i*2+1]+=((pair>>4)-7)*k
   }
  }
  const normalized=text.normalize('NFKC').trim().toLowerCase()
  const tokens=tokenize(normalized)
  for(const id of tokens)add(id,1/tokens.length)
  // Two centred moments distinguish "win then lose" from "lose
  // then win", and either from a reversal in the middle. No second
  // tokenizer or embedding network on the client.
  if(model.order===2&&tokens.length>1){
   const n=tokens.length,offset=model.vocabSize+lookup.size
   const meanSquare=(1-1/(n*n))/3
   tokens.forEach((id,i)=>{
    const t=(2*i+1)/n-1
    add(offset+id,1.5*t/n)
    add(offset+model.vocabSize+id,2*(t*t-meanSquare)/n)
   })
  }
  const chars=Array.from(normalized),grams=new Set()
  for(let i=0;i<chars.length;i++)for(let len=1;len<=3&&i+len<=chars.length;len++){
   const id=lookup.get(chars.slice(i,i+len).join(''))
   if(id!=null)grams.add(id)
  }
  const norm=Math.hypot(...Array.from(grams,id=>idf[id]))
  for(const id of grams)add(model.vocabSize+id,idf[id]/norm)
  return scores
 }
}

// The motion and story models use the same token basis and projection. Each owns
// its own calibration and feature bank. Keep negative scores visible
// to the caller, who may also need to enforce a physical constraint.
export function cueRanker(model,features){
 const predict=packedScorer(model)
 return text=>{
  const scores=predict(text)
  const signals=features(text.normalize('NFKC').toLowerCase())
  if(signals.length!==model.detail.length)throw Error('演出モデルと特徴量の版が一致しません')
  signals.forEach((v,i)=>{
   if(v)model.detail[i].forEach((w,k)=>scores[k]+=w*v)
  })
  return model.labels.map((key,i)=>({key,score:scores[i]})).sort((a,b)=>b.score-a.score)
 }
}

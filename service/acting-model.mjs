// Frozen Japanese embeddings followed by a Colab-trained linear head.
// Vocabulary, segmentation costs, lexical features and projected scores.
import model from './imagination.json' with {type:'json'}

function unpack(s,ArrayType){
 const raw=atob(s)
 const bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 return new ArrayType(bytes.buffer)
}
let table
function getTable(){
 return table??={
  ids:new Map(model.tokens.map((t,i)=>[t,i])),
  max:model.tokens.reduce((n,t)=>Math.max(n,t.length),0),
  costs:unpack(model.costs,Uint16Array),
  grams:new Map(model.grams.map((t,i)=>[t,i])),
  idf:unpack(model.idf,Uint16Array),
  scale:unpack(model.scale,Uint16Array),
  weights:unpack(model.weights,Int8Array)
 }
}

// SentencePiece Unigram. Unknown code points advance by one character and
// do not vote. Ignore extra markup and don't let a token cross whitespace.
export function tokenize(text){
 const {ids,max,costs}=getTable()
 const parts=text.normalize('NFKC').toLowerCase().trim().split(/\s+/)
 return parts.flatMap(part=>{
  const s='▁'+part,n=s.length
  const best=Array(n+1).fill(Infinity),prev=[],tokens=[]
  best[0]=0
  for(let i=0;i<n;i++){
   if(!Number.isFinite(best[i]))continue
   const end=i+(s.codePointAt(i)>65535?2:1)
   for(let j=end;j<=Math.min(n,i+max);j++){
    const id=ids.get(s.slice(i,j))
    if(id==null&&j!==end)continue
    const cost=best[i]+(id==null?50000:costs[id])
    if(cost<best[j]){
     best[j]=cost
     prev[j]=i
     tokens[j]=id
    }
   }
  }
  const out=[]
  for(let j=n;j>0;j=prev[j])if(tokens[j]!=null)out.push(tokens[j])
  return out.reverse()
 })
}
export function evidence(text){
 // Best matching training caption per label. Short matches only count
 // with semantic support. Favor the payoff over a setup in the same clause.
 const scores=rankActing(text)
 const byLabel=new Map(scores.map(s=>[s.key,s]))
 model.examples.forEach((examples,i)=>{
  const row=byLabel.get(model.labels[i])
  let best=0
  for(const example of examples){
   if(example.length<2)continue
   const at=text.lastIndexOf(example)
   if(at<0)continue
   const n=example.length
   if(n===2&&row.score<.035)continue
   const weight=(n===2?.07:Math.min(.36,n*.06))*(.7+.3*(at+n)/text.length)
   best=Math.max(best,weight)
  }
  row.score+=best
 })
 return scores.sort((a,b)=>b.score-a.score)
}

export function rankActing(text){
 const {weights,scale,grams,idf}=getTable(),tokens=tokenize(text)
 const k=model.labels.length
 const scores=model.bias.slice()
 const add=(id,coef)=>{
  const size=scale[id]*coef/(4096*127)
  for(let i=0;i<k;i++)scores[i]+=weights[id*k+i]*size
 }
 for(const id of tokens)add(id,1/tokens.length)
 const chars=Array.from(text.toLowerCase())
 const seen=new Set()
 for(let i=0;i<chars.length;i++)for(let n=1;n<=3&&i+n<=chars.length;n++){
  const id=grams.get(chars.slice(i,i+n).join(''))
  if(id!=null)seen.add(id)
 }
 const norm=Math.hypot(...Array.from(seen,id=>idf[id]))
 for(const id of seen)add(model.tokens.length+id,idf[id]/norm)
 return model.labels.map((key,i)=>({key,score:scores[i]})).sort((a,b)=>b.score-a.score)
}

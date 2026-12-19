import {linkGaps} from './link-features.mjs'
import model from './link-model.json' with {type:'json'}

// A large score is evidence for dividing here, not a probability.
// The original action still passes through its own actor and motion checks.
const values=new Int8Array(Uint8Array.from(atob(model.weights),c=>c.charCodeAt(0)).buffer)
const factors=new Map(model.keys.map((key,i)=>[key,values[i]]))
export function eventLinks(text){
 if(text.length<5||text.length>80)return []
 const rows=linkGaps(text).map(([i,items])=>{
  let sum=0
  for(const name of new Set(items))sum+=factors.get(name)??0
  return {i,score:sum*model.scale-model.blank}
 })
 return rows.sort((a,b)=>b.score-a.score||b.i-a.i)
}

// Score only a few alternatives and respect words spanning a cut. A
// compound like 空中スピン cannot finish at 中 just because 中 can mean
// "during" elsewhere. Keep declarative grammar separate from scoring.
export function* likelyEvents(text){
 for(const {i,score} of eventLinks(text).slice(0,4)){
  if(score<=0)return
  const setup=text.slice(0,i),event=text.slice(i)
  if(/[ァ-ヿー]$/.test(setup)&&/^[ァ-ヿー]/.test(event))continue
  if(/[一-龯々]$/.test(setup)&&/^[一-龯々]/.test(event)&&
    !/(?:あと|直後|瞬間|着地|結果|同時|途中|前後|最後|突然)$/.test(setup))continue
  if(/^(?:[ゅょゃぁぃぅぇぉっんのではにをが、。]|から|たら|ように|まわりながら|ながら|して|したら|まで|スピン|回転|ジャンプ)/.test(event))continue
  yield [setup,event]
 }
}

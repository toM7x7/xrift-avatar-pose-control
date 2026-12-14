import model from './director.json' with {type:'json'}
import {storyPlan,assembleStory,beatFor} from './story.mjs'
import {blocksMotion} from './text-guard.mjs'

// Compare role votes on opposite sides of a cut. Repeated words cannot
// accumulate extra evidence. Require a discriminating phrase on both sides.
function predict(text,weights){
 const votes=new Map(),seen=new Set()
 for(let i=0;i<text.length;i++)for(let n=2;n<=4&&i+n<=text.length;n++){
  const g=text.slice(i,i+n)
  if(seen.has(g)||!Object.hasOwn(weights,g))continue
  seen.add(g)
  for(const [role,v] of Object.entries(weights[g]))votes.set(role,(votes.get(role)??0)+v)
 }
 const [top,next]=[...votes].sort((a,b)=>b[1]-a[1])
 if(top&&top[1]>=250&&top[1]>(next?.[1]??0)*1.2)return {role:top[0],value:top[1]}
}
export function eventPlan(text){
 if(typeof text!=='string'||text.length>80||blocksMotion(text))return
 const s=text.normalize('NFKC').replace(/\s+/g,'')
 if(/[0-9秒+→]|[一二三四五六七八九十百]+回|BPM|禁止|教えて|文章|翻訳|検索|天気|書いて|キャンセル|同時|ながら|つつ|ずに|しない|ないで|せず|静止|なしで|以外|やめ|ゆっくり|速く|強く|激し|大きく|小さく|右|左|両手|手を|腕|腰|ひざ|膝|しゃが|拍手(?!してくれな)|スピン|回転|走って|歩いて|片足|逆立ち|宙返り|地団駄|土下座|ジャンプ|飛び跳|寝転|お辞儀|屈伸/.test(s))return
 // Cut at every boundary of known features, including unpunctuated Japanese.
 let best
 for(let i=2;i<=s.length-2;i++){
  if(![2,3,4].some(n=>Object.hasOwn(model.end,s.slice(i,i+n))))continue
  const a=predict(s.slice(0,i),model.open),b=predict(s.slice(i),model.end)
  if(!a||!b||a.role===b.role)continue
  const score=Math.sqrt(a.value*b.value)
  if(!best||score>best.score)best={a:a.role,b:b.role,score}
 }
 if(!best)return
 return assembleStory([beatFor(best.a),beatFor(best.b)],true)
}

export function directStory(text){
 const story=storyPlan(text)
 // Preserve an explicit third beat and authored controls.
 if(story&&story.roles.length===3&&story.roles[1]!=='notice')return story
 const event=eventPlan(text)
 return event??story
}

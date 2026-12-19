// Offline candidates from SprongMotion. Keep the original intent, contact
// schedule and user's controls. Compare solved poses before choosing a take.
import bank from './gesture-bank.json' with {type:'json'}
import {connectScenes} from './routine.mjs'
import {directAndReview,readPerformance} from './critic.mjs'
import {observeRoutine} from './observe-routine.mjs'
import {reviewLoop} from './review-loop.mjs'
import {canAnimate,seeds} from './sprong.mjs'

const cache=new Map()
function track(id,seed){
 const key=id+'-'+seed
 if(!cache.has(key)){
  const [actual,content]=bank[id][seed]
  const bytes=Uint8Array.from(atob(content),s=>s.charCodeAt(0))
  if(bytes.length!==1320)throw Error('関節データのサイズを確認してください')
  const data=new DataView(bytes.buffer)
  const flow=Array.from({length:60},(_,i)=>Array.from({length:11},(_,j)=>data.getInt16(2*(11*i+j),true)/32))
  cache.set(key,{actual,flow})
 }
 return cache.get(key)
}

const arms=new Set(['wave','cheer','reach','open','scratch'])
const lower=new Set(['sway','dip','dance','jump','stomp','wild'])
export function blendChannels({row,hand,look},seed){
 if(!row.every(k=>Object.hasOwn(bank,k)))return
 const upper=row.find(k=>arms.has(k))
 const beat=row.find(k=>lower.has(k))
 const face=row.find(k=>!arms.has(k)&&!lower.has(k))
 const ids=[beat??face??upper,face??upper??beat,upper??beat??face]
 const [body,head,hands]=ids.map(k=>track(k,seed))
 const side=upper==='wave'||upper==='scratch'||upper==='reach'
 const left=side&&hand==='left'
 const turn=face==='turn'&&look==='left'
 const flow=body.flow.map((a,i)=>{
  const b=head.flow[i],c=hands.flow[i]
  const mirror=face==='turn'?turn:left
  const reflected=side&&hand==='both'
  return [mirror?-a[0]:a[0],a[1],mirror?-a[2]:a[2],mirror?-b[3]:b[3],b[4],
   ...c.slice(left||reflected?8:5,left||reflected?11:8),...c.slice(left?5:8,left?8:11)]
 })
 return {flow,retried:[body,head,hands].some(t=>t.actual!==seed)}
}

const target={wave:'greet',proud:'pride',scratch:'shy',shock:'notice',sad:'down',stomp:'angry',cheer:'triumph',dance:'dance',wild:'dance',jump:'jump'}
function evaluate(clip,seed,progress){
 const scenes=[]
 for(const step of clip.idle.routine){
  if(step.waltz||step.bump||step.play)continue
  const mixed=blendChannels(step,seed)
  if(mixed){
   step.flow=mixed.flow
   scenes.push({row:step.row,substituted:mixed.retried})
  }
 }
 const joins=connectScenes(clip.idle.routine)
 const meter=observeRoutine(clip.idle.routine)
 let n=0
 const {out,failed}=reviewLoop(clip,()=>progress(++n),meter.observe)
 const bodies=Object.values(out.bodies)
 if(failed||bodies.some(b=>b.verdicts.some(v=>v.status==='fail'||v.status==='warn')))return
 // A matching final emotion matters most. The critic's ridge scores are
 // only comparable across alternatives of the same plan.
 const features=meter.features()
 let match=0
 features.forEach((x,i)=>{
  const roles=clip.idle.routine[i].row.map(id=>target[id]).filter(Boolean)
  if(!roles.length)return
  const scores=readPerformance(x)
  const best=Math.max(...roles.map(id=>scores[id]))
  match+=(i===features.length-1?2:1)*best
 })
 const peak=Math.max(...bodies.map(b=>b.maxSpeed.value))
 const score=match-.1*peak/500
 return {clip,bodies,issues:[],arrangement:{seed,scenes,joins,score}}
}

export function perform(intent,{brief,seed=-1,progress=()=>{}}={}){
 progress(12,'最初の動きと見せ場を組み立てています')
 const base=directAndReview(intent,brief)
 if(base.failed)throw Error('品質検査で要修正　'+base.issues.join('、'))
 if(seed===0||!canAnimate(base.intent))return base
 const options=seed===-1?seeds:[seed]
 if(!options.every(k=>seeds.includes(k)))throw Error('未知の演技案です')
 const usable=[]
 for(const [i,key] of options.entries()){
  const label='ABC'[seeds.indexOf(key)]
  const update=n=>progress(Math.round(27+52*(i+n/4)/options.length),
   n===0?'演技案 '+label+' の動きを合成しています':'演技案 '+label+' の骨格検査　'+n+' / 3 体格')
  update(0)
  const take=evaluate(structuredClone(base.clip),key,update)
  if(take)usable.push(take)
 }
 progress(83,seed===-1?'身振りと動きの速さを比較しています':'動きのつながりを確認しています')
 if(!usable.length){
  if(seed!==-1)throw Error('この案は品質検査で見送りました')
  return {...base,arrangement:{seed:0,joins:0,checked:options.length,passed:0}}
 }
 const best=usable.sort((a,b)=>b.arrangement.score-a.arrangement.score)[0]
 best.arrangement.checked=options.length
 best.arrangement.passed=usable.length
 return {...base,...best}
}

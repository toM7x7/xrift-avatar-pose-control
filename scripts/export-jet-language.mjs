// A label describes *how* a flight unfolds. Mirror leftward prototypes
// before pooling so that the lead arm is not erased. Track both feet and
// the fore-aft rotation, which can be lost in front projections.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {approvedFlights} from './export-jet.mjs'
import {jetFeatures} from '../service/jet-features.mjs'
import families from './jet-stories.json' with {type:'json'}
import character from './character-stories.json' with {type:'json'}
import motions from './air-stories.json' with {type:'json'}
import signals from './signal-stories.json' with {type:'json'}
import mime from './mime-stories.json' with {type:'json'}
import responses from './reaction-stories.json' with {type:'json'}
import endings from './ending-stories.json' with {type:'json'}
import contact from './contact-stories.json' with {type:'json'}

const bins={airdash:[],glide:[],roll:[],airswim:[],flounder:[]}
for(const {intent,frames} of await approvedFlights()){
 const key=intent.spin1?'roll':intent.recoil1?'flounder':intent.plan
 const flip=intent.look1==='left'||intent.hand1==='left'
 const pair=(a,b)=>flip?[b,a]:[a,b]
 const start=frames[0].xyz[0]
 bins[key].push(Array.from({length:49},(_,j)=>{
  const {xyz,elbows,face,palms,roll}=frames[Math.round((frames.length-1)*j/48)]
  const [hip,head,l,r,lk,rk,lf,rf]=xyz
  const body=[hip,head,...pair(l,r),...pair(lf,rf),...pair(lk,rk),...pair(...elbows)].map(p=>p.clone().sub(start))
  const dirs=[face,...pair(...palms)].map(v=>v.clone().multiplyScalar(.24))
  return [...[...body,...dirs].flatMap(({x,y,z})=>[flip?-x:x,y,z]),Math.abs(roll)/360]
 }))
}
const trajectories={}
for(const [key,takes] of Object.entries(bins)){
 assert.ok(takes.length>=2)
 trajectories[key]=takes[0].map((row,i)=>row.map((_,j)=>{
  const mean=takes.reduce((s,t)=>s+t[i][j],0)/takes.length
  assert.ok(Number.isFinite(mean))
  return +mean.toFixed(5)
 }))
}
const norm=s=>s.normalize('NFKC').trim().toLowerCase()
const texts=families.flatMap(([key,...items])=>{
 assert.ok(key==='ground'||Object.hasOwn(trajectories,key))
 assert.equal(items.length,4)
 return items.map(norm)
})
const used=new Set(texts)
assert.equal(texts.length,used.size)
// Older captions may describe a proxy for a now playable flight.
const ambiguous=/空ダ|[横宙]っ?[跳飛]|飛行|滑空|泳|[遊浮]泳|空中回避|空中ダッシュ|ロール|エアダ|空を飛|泳法|横転|[漕こ]い|平およぎ/
const anchors=[...motions,...signals,...mime,...responses,...contact,...endings,...character]
 .filter(([k])=>k!=='ground').map(([, ...family])=>family.find(s=>!ambiguous.test(s))).filter(Boolean)
const negatives=[...new Set(anchors.map(norm))].filter(t=>!used.has(t))
const features=[...texts,...negatives].map(jetFeatures)
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/approved-jet.json',JSON.stringify({task:'jet',families,trajectories,negatives,features,definitions:{}}))
console.log({families:families.length,examples:texts.length,anchors:negatives.length,cues:features[0].length})

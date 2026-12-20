// Compare one complete revolution of the legs, one jump, or a whole
// comic ending. Positions come from reloaded, approved VRMAs only.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {approvedStride} from './export-stride.mjs'
import puppets from './strings-stories.json' with {type:'json'}
import {strideFeatures} from '../service/stride-features.mjs'
import families from './stride-stories.json' with {type:'json'}
import court from './court-stories.json' with {type:'json'}
import cast from './cast-stories.json' with {type:'json'}
import inversion from './invert-stories.json' with {type:'json'}
import recovery from './balance-stories.json' with {type:'json'}
import music from './music-stories.json' with {type:'json'}
import waltz from './waltz-stories.json' with {type:'json'}
import hero from './hero-stories.json' with {type:'json'}
import sky from './sky-stories.json' with {type:'json'}
import character from './character-stories.json' with {type:'json'}
import motions from './air-stories.json' with {type:'json'}
import signals from './signal-stories.json' with {type:'json'}
import mime from './mime-stories.json' with {type:'json'}
import responses from './reaction-stories.json' with {type:'json'}
import endings from './ending-stories.json' with {type:'json'}
import contact from './contact-stories.json' with {type:'json'}

import flight from './jet-stories.json' with {type:'json'}

const bins={}
for(const {frames,step,key,accent} of await approvedStride()){
 const {d,n,start,end,period}=step.strides
 const run=step.row[0]==='skyrun'
 const origin=frames[0].xyz[0]
 const up=origin.clone().set(0,1,0)
 const add=(id,side,from,duration)=>{
  const limbs=pair=>side===1?pair:[pair[1],pair[0]]
  const takes=bins[id]??=[]
  takes.push(Array.from({length:61},(_,i)=>{
   const at=Math.round(60*(from+i/60*duration))
   const {xyz,elbows,face,palms,yaw,band}=frames[at]
   const undo=-yaw*Math.PI/180
   const points=[...xyz.slice(0,2),...limbs(xyz.slice(2,4)),...limbs(elbows),
    ...limbs(xyz.slice(4,6)),...limbs(xyz.slice(6,8)),...limbs(band.index)]
    .map(v=>v.clone().sub(xyz[0]).applyAxisAngle(up,undo))
   points[0].copy(xyz[0]).sub(origin)
   const dirs=[face,...limbs(palms)].map(v=>v.clone().applyAxisAngle(up,undo).multiplyScalar(.22))
   return [duration*.1,...[...points,...dirs].flatMap(v=>[v.x*side,v.y,v.z])]
  }))
 }
 add(key,d,start,period*(run?2:1))
 if(accent)add(accent,run?(n%2?-d:d):step.strides.foot,end,step.length-end)
}
const trajectories={}
for(const [key,takes] of Object.entries(bins)){
 assert.ok(takes.length>=3)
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
// Use unrelated scenes for the open-set detector. Never include the
// evaluation files. Avoid ambiguous old descriptions in this anchor set.
const ambiguous=/[縄綱]|なわ|とびなわ|ロープ|交差[跳飛]|二重[跳飛]|[走駆]|マラソン|駆け足|はしる|ランニング|ダッシュ|崖|足場/
const anchors=[...motions,...signals,...mime,...responses,...contact,...endings,...character,...flight,...sky,...music,...waltz,...hero,...recovery,...inversion,...court,...cast,...puppets]
 .filter(([k])=>k!=='ground').map(([, ...family])=>family.find(s=>!ambiguous.test(s))).filter(Boolean)
const negatives=[...new Set(anchors.map(norm))].filter(t=>!used.has(t))
const features=[...texts,...negatives].map(strideFeatures)
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/approved-stride.json',JSON.stringify({task:'stride',families,trajectories,negatives,features,definitions:{}}))
console.log({families:families.length,examples:texts.length,anchors:negatives.length,cues:features[0].length})

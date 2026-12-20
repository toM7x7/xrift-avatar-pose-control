// Align by the start of imbalance, reflecting the indexed limbs and
// lateral axis together. Exclude the airborne lead-in. Include the final
// stable stance, and keep seconds so that timing survives phase alignment.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {approvedBalance} from './export-balance.mjs'
import {balanceFeatures} from '../service/balance-features.mjs'
import families from './balance-stories.json' with {type:'json'}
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

const bins={catch:[],wheel:[],brake:[]}
for(const {step,frames} of await approvedBalance()){
 const {role,balance:{side},length,start}=step
 const origin=frames.at(-1).xyz[0]
 const limbs=arr=>side===1?arr:[arr[1],arr[0]]
 bins[role].push(Array.from({length:61},(_,j)=>{
  const {xyz,elbows,face,palms,shoulders}=frames[Math.round(start*60+j*length)]
  const body=[...xyz.slice(0,2),...limbs(xyz.slice(2,4)),...limbs(elbows),...limbs(shoulders),...limbs(xyz.slice(4,6))]
  const points=body.map(v=>v.clone().sub(origin))
  const dirs=[face,...limbs(palms)].map(v=>v.clone().multiplyScalar(.22))
  return [length*.1,...[...points,...dirs].flatMap(v=>[v.x*side,v.y,v.z])]
 }))
}
const trajectories={}
for(const [key,takes] of Object.entries(bins)){
 assert.ok(takes.length===9)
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
// New classes share airborne and landing cues with many older motions.
// Anchor the gate with unrelated language, never evaluation examples.
const ambiguous=/よろ|よろめ|転|倒|踏[みん]|ふんば|ずっこ|崩|バランス|慣性|戻|持ち直|足場|立て直|滑|つまず|躓|制[御動]|耐え|[ふぐゆ]ら|止ま[るっ]|支え|[安不]定|傾/
const anchors=[...motions,...signals,...mime,...responses,...contact,...endings,...character,...flight,...sky,...music,...waltz,...hero]
 .filter(([k])=>k!=='ground').map(([, ...family])=>family.find(s=>!ambiguous.test(s))).filter(Boolean)
const negatives=[...new Set(anchors.map(norm))].filter(t=>!used.has(t))
const features=[...texts,...negatives].map(balanceFeatures)
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/approved-balance.json',JSON.stringify({task:'balance',families,trajectories,negatives,features,definitions:{}}))
console.log({families:families.length,examples:texts.length,anchors:negatives.length,cues:features[0].length})

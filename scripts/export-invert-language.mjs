// At rehearsal, the same handstand can hold still or escape the floor.
// Align the entry, the action, and recovery separately before averaging.
// Unwind the requested yaw so the model sees the style, not its spin.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {approvedInvert,approvedFlight} from './export-invert.mjs'
import {approvedGravity} from './export-gravity.mjs'
import recovery from './balance-stories.json' with {type:'json'}
import {invertFeatures} from '../service/invert-features.mjs'
import families from './invert-stories.json' with {type:'json'}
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

const bins={press:[],split:[],straddle:[],pedal:[],float:[],flail:[],sail:[],freeze:[],splitAir:[],straddleAir:[],pedalAir:[]}
for(const {step,frames} of [...await approvedInvert(),...await approvedGravity(),...await approvedFlight()]){
 const g=step.gravity,h=step.invert??g.press.invert
 const role=h.signal?h.signal+'Air':g?.role??h.role
 const start=g?.take??h.up,end=start+(g?.duration??h.stay)
 const side=h.side
 const limbs=pair=>side===1?pair:[pair[1],pair[0]]
 const origin=frames.at(-1).xyz[0]
 const up=origin.clone().set(0,1,0)
 bins[role].push(Array.from({length:61},(_,i)=>{
  const t=i<=12?start*i/12:i<=48?start+(end-start)*(i-12)/36:end+(step.length-end)*(i-48)/12
  const {xyz,elbows,face,palms,yaw}=frames[Math.round(t*60)]
  const undo=-yaw*Math.PI/180
  const points=[...xyz.slice(0,2),...limbs(xyz.slice(2,4)),...limbs(elbows),...limbs(xyz.slice(4,6)),...limbs(xyz.slice(6,8))]
   .map(v=>v.clone().sub(xyz[0]).applyAxisAngle(up,undo))
  points[0].copy(xyz[0]).sub(origin)
  const dirs=[face,...limbs(palms)].map(v=>v.clone().applyAxisAngle(up,undo).multiplyScalar(.22))
  return [step.length*.1,...[...points,...dirs].flatMap(v=>[v.x*side,v.y,v.z])]
 }))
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
// New classes share airborne and landing cues with many older motions.
// Anchor the gate with unrelated language, never evaluation examples.
const ambiguous=/倒立|さかだち|逆立|ハンドスタンド|とうりつ|上下逆|天地逆|逆さ|空中自転車|宙[吊づ]/
const anchors=[...motions,...signals,...mime,...responses,...contact,...endings,...character,...flight,...sky,...music,...waltz,...hero,...recovery]
 .filter(([k])=>k!=='ground').map(([, ...family])=>family.find(s=>!ambiguous.test(s))).filter(Boolean)
const negatives=[...new Set(anchors.map(norm))].filter(t=>!used.has(t))
const features=[...texts,...negatives].map(invertFeatures)
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/approved-invert.json',JSON.stringify({task:'invert',families,trajectories,negatives,features,definitions:{}}))
console.log({families:families.length,examples:texts.length,anchors:negatives.length,cues:features[0].length})

// Recover motion families from the audited VRMAs. Normalize time by
// gesture phase, not by overall length. Repeating the shutter three
// times should not teach a different subject from taking one picture.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {approvedStrings} from './export-strings.mjs'
import {stringClock} from './strings-gallery.mjs'
import {stringFeatures} from '../service/strings-features.mjs'
import families from './strings-stories.json' with {type:'json'}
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
for(const {step,frames,key} of await approvedStrings()){
 const {length,strings:{from,to,d:side}}=step
 const limbs=pair=>side===1?pair:[pair[1],pair[0]]
 const origin=frames.at(-1).xyz[0]
 const up=origin.clone().set(0,1,0)
 const takes=bins[key]??=[]
 takes.push(Array.from({length:61},(_,i)=>{
  const u=i<=12?from*i/12:i<=48?from+(to-from)*(i-12)/36:to+(1-to)*(i-48)/12
  const {xyz,elbows,face,palms,yaw,band}=frames[Math.round(stringClock(step,u)*60)]
  const undo=-yaw*Math.PI/180
  const points=[...xyz.slice(0,2),...limbs(xyz.slice(2,4)),...limbs(elbows),...limbs(xyz.slice(4,6)),...limbs(xyz.slice(6,8)),...limbs(band.index)]
   .map(v=>v.clone().sub(xyz[0]).applyAxisAngle(up,undo))
  points[0].copy(xyz[0]).sub(origin)
  const dirs=[face,...limbs(palms)].map(v=>v.clone().applyAxisAngle(up,undo).multiplyScalar(.22))
  return [length*.1,...[...points,...dirs].flatMap(v=>[v.x*side,v.y,v.z])]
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
// Use unrelated scenes for the open-set detector. Never include the
// evaluation files. Avoid ambiguous old descriptions in this anchor set.
const ambiguous=/カメラ|写真|撮[影るらっ]|撮り|連写|レンズ|シャッター|あやつ|操|人形|糸|マリオネット|吊|釣|吸い上|さらわれ|無重力|0[Gg]|[Uu][Ff][Oo]|宇宙人|異星人|重力が|漂/
const anchors=[...motions,...signals,...mime,...responses,...contact,...endings,...character,...flight,...sky,...music,...waltz,...hero,...recovery,...inversion,...court,...cast]
 .filter(([k])=>k!=='ground').map(([, ...family])=>family.find(s=>!ambiguous.test(s))).filter(Boolean)
const negatives=[...new Set(anchors.map(norm))].filter(t=>!used.has(t))
const features=[...texts,...negatives].map(stringFeatures)
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/approved-strings.json',JSON.stringify({task:'strings',families,trajectories,negatives,features,definitions:{}}))
console.log({families:families.length,examples:texts.length,anchors:negatives.length,cues:features[0].length})

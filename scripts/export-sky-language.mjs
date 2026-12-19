// Match combinations of altitude, palm spacing and winding to the
// approved motion. Mirror the leading limbs before averaging.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {approvedSky} from './export-sky.mjs'
import {skyFeatures} from '../service/sky-features.mjs'
import families from './sky-stories.json' with {type:'json'}
import character from './character-stories.json' with {type:'json'}
import motions from './air-stories.json' with {type:'json'}
import signals from './signal-stories.json' with {type:'json'}
import mime from './mime-stories.json' with {type:'json'}
import responses from './reaction-stories.json' with {type:'json'}
import endings from './ending-stories.json' with {type:'json'}
import contact from './contact-stories.json' with {type:'json'}

import flight from './jet-stories.json' with {type:'json'}

const bins={skyhigh:[],skychest:[],floathigh:[],floatchest:[],spinkick:[]}
for(const {intent,frames} of await approvedSky()){
 const hover=intent.plan==='floatbeat'
 const high=(intent.meet1??(hover?'chest':'above'))==='above'
 const key=intent.plan==='spinkick'?'spinkick':(hover?'float':'sky')+(high?'high':'chest')
 const flip=intent.hand1==='left'
 const pair=(a,b)=>flip?[b,a]:[a,b]
 const start=frames[0].xyz[0]
 bins[key].push(Array.from({length:49},(_,j)=>{
  const {xyz,elbows,face,palms,yaw,clearance}=frames[Math.round((frames.length-1)*j/48)]
  const [hip,head,l,r,lk,rk,lf,rf]=xyz
  const body=[hip,head,...pair(l,r),...pair(lf,rf),...pair(lk,rk),...pair(...elbows)].map(p=>p.clone().sub(start))
  const dirs=[face,...pair(...palms)].map(v=>v.clone().multiplyScalar(.24))
  return [...[...body,...dirs].flatMap(({x,y,z})=>[flip?-x:x,y,z]),Math.abs(yaw)/360,
   clearance,l.distanceTo(r),.5*(l.y+r.y)-head.y,Math.abs(lf.y-rf.y)]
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
// Do not teach simultaneous claps or rotating kicks as older substitutes.
const ambiguous=/拍手|クラップ|手拍子|[打叩鳴]ち?|たた[くい]|ぱち|パチ|回し蹴|まわしげり|旋風|回転.*[蹴キ]|キック.*回|足技/
const anchors=[...motions,...signals,...mime,...responses,...contact,...endings,...character,...flight]
 .filter(([k])=>k!=='ground').map(([, ...family])=>family.find(s=>!ambiguous.test(s))).filter(Boolean)
const negatives=[...new Set(anchors.map(norm))].filter(t=>!used.has(t))
const features=[...texts,...negatives].map(skyFeatures)
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/approved-sky.json',JSON.stringify({task:'sky',families,trajectories,negatives,features,definitions:{}}))
console.log({families:families.length,examples:texts.length,anchors:negatives.length,cues:features[0].length})

// The context encoder sees the same contact and release sequence as
// the movement model. Centre the samples at the landing so that a
// longer hold does not blur the distinction between pain and recoil.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {approvedHero} from './export-hero.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {heroFeatures} from '../service/hero-features.mjs'
import families from './hero-stories.json' with {type:'json'}
import sky from './sky-stories.json' with {type:'json'}
import character from './character-stories.json' with {type:'json'}
import motions from './air-stories.json' with {type:'json'}
import signals from './signal-stories.json' with {type:'json'}
import mime from './mime-stories.json' with {type:'json'}
import responses from './reaction-stories.json' with {type:'json'}
import endings from './ending-stories.json' with {type:'json'}
import contact from './contact-stories.json' with {type:'json'}

import flight from './jet-stories.json' with {type:'json'}

const bins={stare:[],sting:[],burst:[],offer:[],vow:[]}
for(const {key:name,intent,frames} of await approvedHero()){
 const key=name.replace(/(?:Short|Normal|Long)$/,'')
 const {hero:h}=makeRoutine(intent).idle.routine[0]
 const flip=h.hand==='left'
 const pair=(a,b)=>flip?[b,a]:[a,b]
 const start=frames[0].xyz[0]
 bins[key].push(Array.from({length:65},(_,j)=>{
  const t=j<16?h.end*j/16:j<53?h.end+(j-16)*h.stand*h.rate/36:
   h.end+h.stand*h.rate+(j-52)*(h.length-h.end-h.stand*h.rate)/12
  const {xyz,elbows,face,palms,yaw,clearance}=frames[Math.round(t*60)]
  const [hip,head,l,r,lk,rk,lf,rf]=xyz
  const body=[hip,head,...pair(l,r),...pair(lf,rf),...pair(lk,rk),...pair(...elbows)].map(p=>p.clone().sub(start))
  const dirs=[face,...pair(...palms)].map(v=>v.clone().multiplyScalar(.24))
  return [...[...body,...dirs].flatMap(({x,y,z})=>[flip?-x:x,y,z]),Math.abs(yaw)/360,
   clearance,l.distanceTo(r),Math.min(l.y,r.y),Math.abs(lk.y-rk.y)]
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
// Protect related scenes the author may want to put before or after
// the landing. Reserve ambiguous or shared vocabulary for contrasts.
const ambiguous=/掌|ひざ|膝|地面に拳|三点|ヒーロー|片手で着地|プロポーズ|騎士|忠誠|誓|着地で|助け起こ|ひざま|手を差し|[地床]を殴/
const anchors=[...motions,...signals,...mime,...responses,...contact,...endings,...character,...flight,...sky]
 .filter(([k])=>k!=='ground').map(([, ...family])=>family.find(s=>!ambiguous.test(s))).filter(Boolean)
const negatives=[...new Set(anchors.map(norm))].filter(t=>!used.has(t))
const features=[...texts,...negatives].map(heroFeatures)
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/approved-hero.json',JSON.stringify({task:'hero',families,trajectories,negatives,features,definitions:{}}))
console.log({families:families.length,examples:texts.length,anchors:negatives.length,cues:features[0].length})

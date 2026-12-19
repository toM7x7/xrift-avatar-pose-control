// Match the first six steps at equal beat positions, across role, speed
// and stride. Keep signed positions so an advancing foot and a retreating
// one are physically distinct. Later boxes repeat the same pattern.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {approvedHero} from './export-hero.mjs'
import {approvedWaltz} from './export-waltz.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {waltzFeatures} from '../service/waltz-features.mjs'
import families from './waltz-stories.json' with {type:'json'}
import sky from './sky-stories.json' with {type:'json'}
import character from './character-stories.json' with {type:'json'}
import motions from './air-stories.json' with {type:'json'}
import signals from './signal-stories.json' with {type:'json'}
import mime from './mime-stories.json' with {type:'json'}
import responses from './reaction-stories.json' with {type:'json'}
import endings from './ending-stories.json' with {type:'json'}
import contact from './contact-stories.json' with {type:'json'}

import flight from './jet-stories.json' with {type:'json'}

const invites=(await approvedHero()).filter(({key})=>key.startsWith('offer'))
assert.equal(invites.length,6)
const bins={lead:[],follow:[],invite:[]}
for(const {intent,frames} of [...await approvedWaltz(),...invites]){
 const {waltz}=makeRoutine(intent).idle.routine[0]
 const origin=frames[0].xyz[0]
 // Normalise the six approved invitations on the same 49-point grid.
 bins[intent.role1??'invite'].push(Array.from({length:49},(_,i)=>{
  const t=waltz?(2.5+i/8)*60*waltz.step:(frames.length-1)*i/48
  const {xyz,elbows,face,palms}=frames[Math.round(t)]
  const body=[...xyz,...elbows].map(p=>p.clone().sub(origin))
  const dirs=[face,...palms].map(v=>v.clone().multiplyScalar(.24))
  return [...body,...dirs].flatMap(v=>v.toArray())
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
// Reserve ballroom language for contrast examples.
const ambiguous=/踊|ダンス|ステップ|ワルツ|後退|二人|ペア|円舞|舞踏|[手腕]を[取と]/
const anchors=[...motions,...signals,...mime,...responses,...contact,...endings,...character,...flight,...sky]
 .filter(([k])=>k!=='ground').map(([, ...family])=>family.find(s=>!ambiguous.test(s))).filter(Boolean)
const negatives=[...new Set(anchors.map(norm))].filter(t=>!used.has(t))
const features=[...texts,...negatives].map(waltzFeatures)
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/approved-waltz.json',JSON.stringify({task:'waltz',families,trajectories,negatives,features,definitions:{}}))
console.log({families:families.length,examples:texts.length,anchors:negatives.length,cues:features[0].length})

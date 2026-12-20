// Compare the last bar and release of each reviewed performance.
// The two meters share one phase grid. Retain left/right, upright
// contact and timing, including a possible failed final note.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {approvedMusic} from './export-music.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {musicFeatures} from '../service/music-features.mjs'
import families from './music-stories.json' with {type:'json'}
import sky from './sky-stories.json' with {type:'json'}
import character from './character-stories.json' with {type:'json'}
import motions from './air-stories.json' with {type:'json'}
import signals from './signal-stories.json' with {type:'json'}
import mime from './mime-stories.json' with {type:'json'}
import responses from './reaction-stories.json' with {type:'json'}
import endings from './ending-stories.json' with {type:'json'}
import contact from './contact-stories.json' with {type:'json'}

import flight from './jet-stories.json' with {type:'json'}

const bins={smooth:[],quick:[],pluck:[],snap:[],cue:[]}
for(const {intent,frames} of await approvedMusic()){
 const {role,music:{meter,step},beats}=makeRoutine(intent).idle.routine[0]
 const origin=frames[0].xyz[0]
 bins[role].push(Array.from({length:73},(_,j)=>{
  const b=j<8?(j-8)/8:j>56?meter+(j-56)/10:meter*(j-8)/48
  const t=(2.5+(beats-1)*meter+b)*step
  const {xyz,elbows,face,palms,band}=frames[Math.round(60*t)]
  const body=[...xyz.slice(0,4),...elbows,...band.index].map(p=>p.clone().sub(origin))
  const dirs=[face,...palms].map(v=>v.clone().multiplyScalar(.24))
  return [...body,...dirs].flatMap(v=>v.toArray())
 }))
}
const trajectories={}
for(const [key,takes] of Object.entries(bins)){
 assert.ok(takes.length===6)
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
// Keep ambiguous instruments and stage roles out of the shared anchors.
const ambiguous=/楽器|合奏|弾[いけく]|弓|弦|奏[で者]|オケ|合唱|指揮|タクト|コンサート|テンポ|バイオリン|曲を|拍子|音楽|楽団|演奏|拍を/
const anchors=[...motions,...signals,...mime,...responses,...contact,...endings,...character,...flight,...sky]
 .filter(([k])=>k!=='ground').map(([, ...family])=>family.find(s=>!ambiguous.test(s))).filter(Boolean)
const negatives=[...new Set(anchors.map(norm))].filter(t=>!used.has(t))
const features=[...texts,...negatives].map(musicFeatures)
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/approved-music.json',JSON.stringify({task:'music',families,trajectories,negatives,features,definitions:{}}))
console.log({families:families.length,examples:texts.length,anchors:negatives.length,cues:features[0].length})

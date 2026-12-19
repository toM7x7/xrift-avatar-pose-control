// Use the photographed motion for each response. Only numeric
// trajectories and authored training text are sent to the trainer.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {audition} from './audit-cast.mjs'
import {castShots} from './cast-gallery.mjs'
import {castFeatures} from '../service/cast-features.mjs'
import approvals from './cast-approved.json' with {type:'json'}
import families from './cast-stories.json' with {type:'json'}
import motion from './air-stories.json' with {type:'json'}
import endings from './ending-stories.json' with {type:'json'}
import body from './character-stories.json' with {type:'json'}
import sky from './sky-stories.json' with {type:'json'}
import mime from './mime-stories.json' with {type:'json'}
import flight from './jet-stories.json' with {type:'json'}

const trajectories={}
const shots=castShots()
assert.equal(approvals.length,shots.length)
for(const [i,{intent}] of shots.entries()){
 const {digest,samples}=await audition(intent)
 assert.deepEqual(approvals[i],{intent,digest},'Recheck the receiver in shot '+(i+1))
 const key=intent.sync2?'landing':intent.plan
 assert.ok(!trajectories[key])
 trajectories[key]=samples
}
const norm=s=>s.normalize('NFKC').trim().toLowerCase()
const texts=families.flatMap(([key,...items])=>{
 assert.ok(key==='ground'||Object.hasOwn(trajectories,key))
 assert.equal(items.length,4)
 return items.map(norm)
})
const used=new Set(texts)
assert.equal(texts.length,used.size)
// Don't train any dual-role or multi-event prompt as a negative by
// accident. The authored contrasts already cover those hard cases.
const anchors=[...motion,...endings,...body,...mime,...flight].filter(([key])=>key!=='ground')
 .map(([, ...xs])=>xs.find(t=>!/拍手|手拍子|クラップ|手を[叩打]|[蹴跳]|キック|ジャンプ/.test(t))).filter(Boolean)
const clear=sky.filter(([key])=>key!=='ground').map(row=>row[1])
const negatives=[...new Set([...anchors,...clear].map(norm))].filter(s=>!used.has(s))
const features=[...texts,...negatives].map(castFeatures)
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/approved-cast.json',JSON.stringify({task:'cast',families,trajectories,negatives,features,definitions:{}}))
console.log({classes:Object.keys(trajectories).length,families:families.length,examples:texts.length,anchors:negatives.length,cues:features[0].length})

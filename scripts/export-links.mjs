// Use only published, author-written phrases. The Colab packet consists
// of integer feature indices, scene groups and one correct gap or "none".
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {motionText} from '../service/air-context.mjs'
import {linkGaps} from '../service/link-features.mjs'
import first from './link-setups.json' with {type:'json'}
import last from './ending-stories.json' with {type:'json'}
import motion from './air-stories.json' with {type:'json'}
import hands from './signal-stories.json' with {type:'json'}

const dir='artifacts/air/'
const rows=[],folds=5,unique=new Map(),counts=new Map()
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s。、,?!]/g,'')
const hash=s=>createHash('sha256').update(s).digest('hex')
// Scene families are assigned to a fold before making any combinations.
// Keep the four variants of every setup and every ending together.
const banks=Array.from({length:folds},(_,i)=>first.filter((_,j)=>j%folds===i).flat())
function add(fold,message,index=0){
 const text=motionText(message)
 if(text.length<4)return
 const id=norm(text)
 if(unique.has(id)){
  assert.equal(unique.get(id),index)
  return
 }
 unique.set(id,index)
 const cuts=linkGaps(text)
 const label=cuts.findIndex(([i])=>i===index)+1
 assert.ok(!index||label>0,'missing boundary in '+text)
 const candidates=cuts.map(([,features])=>[...new Set(features)])
 for(const f of new Set(candidates.flat()))counts.set(f,(counts.get(f)??0)+1)
 rows.push([fold,label,candidates])
}
const offsets=Array(folds).fill(0)
for(const [i,[key,...phrases]] of last.entries()){
 const fold=i%folds
 const bank=banks[fold]
 for(const phrase of phrases){
  const part=bank[(offsets[fold]++*13)%bank.length]
  const start=motionText(part+'■').slice(0,-1)
  const value=motionText(part+phrase)
  assert.ok(value.startsWith(start),'ambiguous prefix')
  add(fold,part+phrase,key==='ground'?0:start.length)
 }
}
for(const [i,group] of first.entries())for(const raw of group)add(i%folds,raw)
for(const [i,[,...phrases]] of [...motion,...hands].entries())
 for(const raw of phrases)add(i%folds,raw)
// Extra pairings only appear in the fit. The score for held-out scenes
// uses the same examples as the one-pair baseline. Both sides of every
// synthetic pairing remain in the same fold.
const primary=rows.length
offsets.fill(0)
for(const [i,[key,...phrases]] of last.entries()){
 const fold=i%folds
 const bank=banks[fold]
 for(const phrase of phrases){
  const origin=offsets[fold]++*13
  for(const delta of [11,29]){
   const part=bank[(origin+delta)%bank.length]
   const start=motionText(part+'■').slice(0,-1)
   assert.ok(motionText(part+phrase).startsWith(start))
   add(fold,part+phrase,key==='ground'?0:start.length)
  }
 }
}
// Do not use a study prompt as an example, even if it came from
// randomly joining two entirely different fragments.
for(const file of readdirSync('scripts').filter(s=>/^air-[a-z0-9-]+\.json$/.test(s)&&!/(?:stories|definitions)\.json$/.test(s))){
 const entries=JSON.parse(readFileSync('scripts/'+file,'utf8'))
 if(!Array.isArray(entries))continue
 for(const row of entries)if(typeof row[1]==='string')assert.ok(!unique.has(norm(row[1])),file+' input overlap')
}
const keys=[...counts.keys()].filter(k=>counts.get(k)>=(k.startsWith('>')||k.startsWith('<')||k.startsWith('p')?58:10)).sort()
const ids=new Map(keys.map((k,i)=>[k,i]))
const data=rows.map(([fold,k,cuts])=>[fold,k,cuts.map(list=>list.filter(f=>ids.has(f)).map(f=>ids.get(f)))])
const payload={primary,size:keys.length,words:hash(JSON.stringify(keys)),data}
const packed=JSON.stringify(payload)
writeFileSync(dir+'link-input.json',packed)
writeFileSync(dir+'link-keys.json',JSON.stringify(keys))
console.log('actions with consequences',data.filter(row=>row[1]).length,'without',data.filter(row=>!row[1]).length,
 'vocabulary',keys.length,'gaps',data.reduce((n,row)=>n+row[2].length,0),'bytes',packed.length,hash(packed))

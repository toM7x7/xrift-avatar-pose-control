// Create a numeric-only training run from a reviewed batch. The browser
// measures hand/foot clearance and the synthetic solver provides the mass
// model. No private skeleton or measured body shape enters the dataset.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {transfer,nuanceRoles} from '../src/authoring/nuance.mjs'
import {stanceFeatures} from '../src/authoring/stance-features.mjs'
import {nuanceTakes} from './nuance-gallery.mjs'
const [out]=process.argv.slice(2)
assert(out)
const read=f=>readFileSync(f,'utf8').replace(/\r/g,'')
const hash=s=>createHash('sha256').update(s).digest('hex')
const approved=JSON.parse(read('scripts/nuance-approved.json'))
const values=[],roles=Object.keys(nuanceRoles)
const mm=v=>Math.round(v*1e5)/1e5
let clips=0
for(const [i,intent] of nuanceTakes.entries()){
 const clip=makeRoutine(intent),n=clip.idle.routine[0].nuance
 if(!n.stride)continue
 n.uncorrected=true
 assert.equal(hash(bakeVrma(clip)),approved[i],'unreviewed source '+i)
 clips++
 const report=reviewLoop(clip,null,(t,rig,body,frame)=>{
  const phase=transfer(n,t)
  if(phase.lift<.00501)return
  const {bodyUnit:k,com:[x,,z]}=body
  // The stance ankle is at 150 mm. Project into its rotated support
  // frame, so that being 3 cm forward isn't counted as medial slip.
  const error=1000*(.15+Math.tan(12*Math.PI/180)*z/k+n.d*x/k)
  const row=[roles.indexOf(n.key),i,mm(error),...stanceFeatures(frame,n,phase).map(mm)]
  assert(row.every(Number.isFinite))
  values.push(row)
 })
 for(const body of Object.values(report.out.bodies)){
  assert(!body.verdicts.some(v=>['fail','warn'].includes(v.status)))
 }
}
assert.equal(clips,18)
const payload=JSON.stringify(values)
assert(/^[0-9.,[\]\-]+$/.test(payload))
const code='NUMERIC='+payload+'\n'+read('scripts/train-stance.py')
mkdirSync(out,{recursive:true})
const path=out+'/train.py'
if(process.argv[3]==='--pack'){
 assert.equal(hash(read(path)),hash(code),'baseline, numeric observations or trainer have changed')
 const {rows,beta}=JSON.parse(read(out+'/stance-export.json'))
 assert.equal(rows,values.length)
 assert.equal(beta.length,values[0].length-3)
 assert(beta.every(Number.isFinite))
 const packed=JSON.stringify(beta)+'\n'
 writeFileSync(process.argv[4]??out+'/model.json',packed)
 console.log('coefficients',beta.length,'sha256',hash(packed))
}else{
 writeFileSync(path,code)
 console.log('clips',clips,'frames',values.length,'sha256',hash(code))
}

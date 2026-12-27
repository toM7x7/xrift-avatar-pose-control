// AIR_VRM=... node scripts/audit-nuance-vrm.mjs tag [--edges] [--photos=dir-name]
// Local only. Compare the preview toggle, the actual downloaded clip and
// the numeric probe. Store summaries without VRM data, names or paths.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {Box3} from 'three'
import {createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {localRig} from './local-rig.mjs'
import {probeNuance} from './nuance-metrics.mjs'
import {encounterShots} from './encounter-gallery.mjs'
import {nuanceTakes,nuanceShots,nuanceCuts} from './nuance-gallery.mjs'
import {verifyPhotos} from './air-photos.mjs'
import {makeRoutine} from '../src/authoring/routine.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {flipProfile} from '../service/flip-fit.mjs'
import {fitBody} from '../service/planted-fit.mjs'
const tag=process.argv[2],edges=process.argv.includes('--edges')
const photos=process.argv.find(a=>a.startsWith('--photos='))?.slice(9)
assert(/^[\w-]+$/.test(tag)&&tag)
if(photos!=null)assert(/^[\w-]+$/.test(photos))
const path='artifacts/director-photos/'+photos+'/'
const meta=photos?JSON.parse(readFileSync(path+'manifest.json','utf8')):null
const meet=process.argv.includes('--meet')
const links=process.argv.includes('--links')
const selected=meet?encounterShots():links?nuanceCuts():nuanceShots(edges?nuanceTakes.slice(8):undefined)
if(meta)assert.equal(meta.length,selected.length)
const {vrm,unpack}=await localRig()
const profile=flipProfile(vrm,new Box3().setFromObject(vrm.scene).max.y)
const read=async bytes=>(await unpack(bytes)).userData.vrmAnimations[0]
const data=[]
const snapshot=clip=>clip.tracks.map(t=>t.values.slice())
const compare=(a,b)=>{
 assert.equal(a.length,b.length)
 let err=0
 for(const [j,t] of a.entries()){
  assert.equal(t.length,b[j].length)
  for(let i=0;i<t.length;i++)err=Math.max(err,Math.abs(t[i]-b[j][i]))
 }
 return err
}
function measure(motion,steps){
 if(steps.length===1)return probeNuance(vrm,motion,steps[0],240)
 const values=steps.map(step=>probeNuance(vrm,motion,step,240,{trace:true}))
 const start=values[0].samples[0].q,end=values.at(-1).samples.at(-1).q
 const seamDeg=Math.max(...Object.keys(start).map(k=>start[k].angleTo(end[k])))*180/Math.PI
 const keys=['contactDrift','contactHeight','stanceDrift','speed','footSpan']
 return {...Object.fromEntries(keys.map(k=>[k,Math.max(...values.map(v=>v[k]))])),
  seamDeg,footLow:Math.min(...values.map(v=>v.footLow)),lifts:values.flatMap(v=>v.lifts)}
}
for(const [j,row] of selected.entries()){
 const {intent}=row,clip=makeRoutine(intent)
 const bytes=bakeVrma(clip),before=bytes.slice()
 const motion=await read(bytes)
 const local=createVRMAnimationClip(motion,vrm)
 const original=snapshot(local)
 const fit=fitBody(vrm,profile,local,intent,bytes)
 const stored=fit?.bytes??bytes
 const adapted=await read(stored)
 assert.deepEqual(before,bytes)
 assert.equal(compare(original,snapshot(local)),0)
 fit?.apply(true)
 const err=compare(snapshot(local),snapshot(createVRMAnimationClip(adapted,vrm)))
 assert(err<1e-6,'preview and exported adaptation differ: '+err)
 fit?.apply(false)
 assert.equal(compare(original,snapshot(local)),0,'changing preview must be reversible')
 const beforeFit=measure(motion,clip.idle.routine)
 const measured=measure(adapted,clip.idle.routine)
 const {contactDrift,contactHeight,stanceDrift,footLow,seamDeg,speed}=measured
 const verified=meta?verifyPhotos(path,j,meta[j],row,stored):undefined
 const issues=[]
 if(contactDrift>1||contactHeight>1||stanceDrift>1||footLow< -1)issues.push('contact')
 if(seamDeg>.001||!(speed<1100))issues.push('angular')
 data.push({intent,fit:[...fit?.parts??[]],err,beforeFit,measured,verified,issues})
}
const max=fn=>Math.max(...data.map(fn)),count=data.filter(x=>x.issues.length).length
const out='artifacts/nuance/'+tag
mkdirSync(out,{recursive:true})
writeFileSync(out+(meet?'/meet':links?'/links':edges?'/edges':'/main')+'.json',JSON.stringify(data,null,2)+'\n')
console.log(tag,data.length,'flagged',count,'images',data.reduce((n,d)=>n+(d.verified?.images??0),0),
 'error',max(d=>d.err),'height',max(d=>d.beforeFit.contactHeight),'->',max(d=>d.measured.contactHeight),
 'drift',max(d=>d.beforeFit.contactDrift),'->',max(d=>d.measured.contactDrift),
 'span',max(d=>d.measured.footSpan),'lift',max(d=>Math.max(...d.measured.lifts)))
assert.equal(count,0)

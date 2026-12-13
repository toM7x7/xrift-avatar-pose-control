// node scripts/review-gallery.mjs input.json artifacts/gallery
// input.json = [{"id":"hello","intent":{"motion":"standing"}}]
// Local drafts and synthetic checks only. Inspect the pictures on actual avatars separately.
import {spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,renameSync,rmdirSync,unlinkSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {AnimationMixer,Line3,LoopOnce,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeMaster} from '../src/authoring/masters.mjs'
import {makeMotion} from '../src/authoring/motion-intent.mjs'
import {reviewLoop} from '../src/authoring/review-loop.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'

const [input,output,...extra]=process.argv.slice(2)
if(!input||!output||extra.length)throw Error('Usage: node scripts/review-gallery.mjs input.json outputDir')
const rows=JSON.parse(readFileSync(input,'utf8').replace(/^\uFEFF/,''))
if(!Array.isArray(rows)||!rows.length)throw Error('Expected a non-empty array of {id,intent}')
const ids=new Set()
for(const {id} of rows){
 if(typeof id!=='string'||!/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(id)||/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(id))
  throw Error('Use a portable alphanumeric id with optional _ or -')
 if(ids.has(id.toLowerCase()))throw Error('Duplicate id: '+id)
 ids.add(id.toLowerCase())
}
const dir=resolve(output)
const reportFile=join(dir,'gallery.json')
if(resolve(input).toLowerCase()===reportFile.toLowerCase())throw Error('Choose a different input file')
mkdirSync(dir,{recursive:true})

// Measure the baked reference skeleton in 3D and two orthographic projections.
// Palm and face centres approximate the boxes in detailed-fixture.mjs. Distances
// are centre-to-centre or to the trunk axis, never signed skin clearance.
async function handDistances(bytes){
 const {scene,animations:[anim]}=await new GLTFLoader().parseAsync(bytes.buffer,'')
 const mixer=new AnimationMixer(scene)
 const action=mixer.clipAction(anim)
 action.clampWhenFinished=true
 action.setLoop(LoopOnce,1).play()
 const nodes=new Map()
 scene.traverse(o=>nodes.set(o.name,o))
 const point=(name,...offset)=>nodes.get(name).localToWorld(new Vector3(...offset))
 // Same azimuth as idle-viewer.mjs. Cameras are level, facing the subject.
 const views={spatial:null,front:new Vector3(0,0,1),three:new Vector3(.75,0,.9).normalize()}
 const result={samples:Math.ceil(anim.duration*60)+1}
 for(let i=0;i<result.samples;i++){
  const t=anim.duration*i/(result.samples-1)
  mixer.setTime(t)
  const positions=[point('leftHand',.047),point('rightHand',-.047),point('head',0,.095,.015),
   ...['hips','spine','chest','upperChest','neck'].map(n=>point(n))]
  for(const [view,normal] of Object.entries(views)){
   const mins=result[view]??={}
   const [left,right,face,...axis]=normal?positions.map(p=>p.clone().projectOnPlane(normal)):positions
   function record(key,distance,side){
    const mm=distance*1000
    if(!Number.isFinite(mm))throw Error('Non-finite '+key)
    if(!mins[key]||mm<mins[key].mm)mins[key]={mm,t,side}
   }
   record('palms',left.distanceTo(right))
   for(const [side,p] of Object.entries({left,right})){
    record('palmToFace',p.distanceTo(face),side)
    for(let j=1;j<axis.length;j++){
     const line=new Line3(axis[j-1],axis[j])
     const q=line.distanceSq()===0?line.start:line.closestPointToPoint(p,true,new Vector3())
     record('palmToTrunkAxis',p.distanceTo(q),side)
    }
   }
  }
 }
 mixer.stopAllAction()
 return result
}

// Run the existing three-vrm reader unchanged so its tolerances stay authoritative.
function readBack(file,spec){
 const checker=fileURLToPath(new URL('check-idle-vrma.mjs',import.meta.url))
 const run=spawnSync(process.execPath,[checker,file,spec,'--json'],{encoding:'utf8'})
 if(run.error)throw run.error
 if(![0,1].includes(run.status)||!run.stdout)throw Error((run.stderr||run.signal||'Read-back failed').slice(0,500))
 const check=JSON.parse(run.stdout)
 if(run.status!==0&&check.ok)throw Error('Unexpected read-back status')
 return check
}

async function measure({id,intent},tmp){
 const clip=intent.motion==='teacher'?makeMaster(intent.id):makeMotion(intent)
 const {out:{bodies},failed}=reviewLoop(clip)
 const bytes=bakeVrma(clip)
 const file=id+'.vrma',spec=join(tmp,'clip.json'),draft=join(tmp,'draft.vrma')
 writeFileSync(spec,JSON.stringify(clip))
 writeFileSync(draft,bytes)
 const check=readBack(draft,spec)
 const hand=await handDistances(bytes)
 const drift=Object.values(check.shapes).some(s=>s.driftMm>=2)
 const warned=Object.values(bodies).some(b=>b.verdicts.some(v=>v.status==='warn'))
 const status=failed||!check.ok?'fail':drift||warned?'warn':'pass'
 // Rename from a fresh private directory. Never write through a pre-existing symlink.
 renameSync(draft,join(dir,file))
 return {id,intent,status,file,bytes:bytes.length,bodies,check,handDistances:hand}
}

const tmp=mkdtempSync(join(dir,'.gallery-'))
try{
 const results=[]
 for(const row of rows){
  let r
  try{r=await measure(row,tmp)}
  catch(error){r={id:row.id,status:'fail',error:error.message}}
  results.push(r)
  console.log(r.status,r.id,r.error??[Object.values(r.bodies).map(b=>b.score).join(' '),
   'read-back '+r.check.worstMm.toFixed(4)+' mm',
   'max seam '+Math.max(...Object.values(r.check.shapes).map(s=>s.seamMm)).toFixed(5)+' mm',
   'max drift '+Math.max(...Object.values(r.check.shapes).map(s=>s.driftMm)).toFixed(2)+' mm'].join(' | '))
 }
 const report={scope:'synthetic',reviewHz:60,results}
 writeFileSync(join(tmp,'gallery.json'),JSON.stringify(report,null,2)+'\n')
 renameSync(join(tmp,'gallery.json'),reportFile)
 if(results.some(r=>r.status==='fail'))process.exitCode=1
}finally{
 for(const f of ['clip.json','draft.vrma','gallery.json']){
  try{unlinkSync(join(tmp,f))}catch(e){if(e.code!=='ENOENT')throw e}
 }
 rmdirSync(tmp)
}

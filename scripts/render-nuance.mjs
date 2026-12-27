// The app and the batch renderer must not share a second interpretation.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMAnimationLoaderPlugin,createVRMAnimationClip} from '@pixiv/three-vrm-animation'
import {robot} from '../service/robot.mjs'
import {readRequest} from '../service/request.mjs'
import {criticBrief} from '../service/critic-brief.mjs'
import {canAnimate} from '../src/authoring/sprong.mjs'
import {perform} from '../src/authoring/perform.mjs'
import {bakeVrma} from '../src/authoring/bake-vrma.mjs'
import {says} from './nuance-labels.mjs'
const [source,tag,part='1/1']=process.argv.slice(2)
const [shard,n]=part.split('/').map(Number)
assert(/^[\w-]+$/.test(tag)&&tag&&Number.isInteger(shard)&&Number.isInteger(n)&&shard>=1&&shard<=n&&n<=32)
const folder='artifacts/nuance/'+tag
mkdirSync(folder,{recursive:true})
const summary=JSON.parse(readFileSync(source,'utf8'))
const loader=new GLTFLoader().register(p=>new VRMAnimationLoaderPlugin(p))
const actor=robot()
const cache=new Map()
const data=[]
for(const [i,row] of summary.rows.entries()){
 if(i%n!==shard-1||row.overlap)continue
 const prompt=row.prompt
 const proposed=readRequest(prompt)
 assert.deepEqual(proposed.intent??null,row.now.plan,'reading changed: '+(i+1))
 const {intent}=proposed
 const line={row:i+1,source:summary.hash,key:row.key,kind:row.kind,first:row.now.first}
 data.push(line)
 if(!intent){line.skipped=true;continue}
 const brief=(proposed.roles||proposed.review)&&intent.motion==='routine'?criticBrief(prompt,intent):null
 const seed=canAnimate(intent)?proposed.seed??-1:0
 const id=JSON.stringify([intent,seed,brief])
 try{
  if(!cache.has(id)){
   const t=performance.now()
   const result=perform(intent,{brief,seed})
   const bytes=bakeVrma(result.clip)
   const buf=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
   const animation=(await loader.parseAsync(buf,'')).userData.vrmAnimations[0]
   const clip=createVRMAnimationClip(animation,actor)
   assert.ok(clip.validate()&&clip.tracks.length&&clip.duration>0)
   assert.ok(Math.abs(clip.duration-result.clip.idle.duration)<.02,'duration')
   assert(clip.tracks.every(t=>t.values.every(Number.isFinite)&&t.times.every(Number.isFinite)))
   const warnings=result.bodies.flatMap(b=>b.verdicts.filter(v=>['warn','fail'].includes(v.status)).map(v=>v.metric))
   const digest=createHash('sha256').update(bytes).digest('hex')
   cache.set(id,{intent:result.intent,changed:JSON.stringify(result.intent)!==JSON.stringify(intent),
    seed:result.arrangement?.seed??0,ms:Math.round(performance.now()-t),duration:clip.duration,
    bytes:bytes.length,tracks:clip.tracks.length,digest,warnings:[...new Set(warnings)],issues:result.issues})
  }
  Object.assign(line,cache.get(id))
  line.correct=says(line.intent,row.key)
 }catch(err){line.error=String(err.message).slice(0,140)}
}
writeFileSync(folder+'/render-'+shard+'-'+n+'.json',JSON.stringify(data,null,2)+'\n')
const count=p=>data.filter(p).length
console.log(shard,'cases',data.length,'unique',cache.size,'files',count(r=>r.bytes),'correct',count(r=>r.correct),
 'revised',count(r=>r.changed),'flagged',count(r=>r.warnings?.length||r.issues?.length),'errors',count(r=>r.error))
if(data.some(r=>r.error)){
 console.log(data.filter(r=>r.error).slice(0,3).map(r=>[r.row,r.error]))
 process.exitCode=1
}

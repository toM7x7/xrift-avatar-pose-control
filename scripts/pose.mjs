// Local orchestrator. Always write drafts under artifacts, never into the release directory.
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

import {parseMotion,makeMotion} from '../src/authoring/motion-intent.mjs'

const targets={bounce:['crouch-bounce'],standing:['standing-idle'],crouch:['crouch-idle','crouch-walk']}
const args=process.argv.slice(2),json=args.includes('--json')
const [target,...extra]=args.filter(arg=>arg!=='--json')
const usage='npm run pose -- standing | crouch | bounce | text <prompt>   (machine output: npm run -s pose -- crouch --json)'
let intent
if(target==='text'){
 try{
  const text=extra.join(' ')
  const {readRequest}=await import('../service/request.mjs')
  const {hasReaction}=await import('../service/reaction-language.mjs')
  const {hasAerial}=await import('../service/air-directives.mjs')
  const candidate=readRequest(text)
  // Preserve the CLI's strict parser for existing ground actions.
  intent=hasAerial(candidate.intent?.plan)||hasReaction(candidate.intent?.plan)?candidate.intent:parseMotion(text)
  const clip=makeMotion(intent)
  clip.id='ttm-'+clip.id
  mkdirSync('artifacts',{recursive:true})
  writeFileSync('artifacts/'+clip.id+'.v1.json',JSON.stringify(clip))
  targets.text=[clip.id]
 }catch(e){
  console.log(json?JSON.stringify({status:'fail',error:e.message}):e.message)
  process.exit(2)
 }
}else if(!Object.hasOwn(targets,target)||extra.length){
 const help=!target||target==='--help'
 console.log(json?JSON.stringify({usage,targets}):usage)
 process.exit(help?0:2)
}

function run(script,args,allowFail=false){
 const path=fileURLToPath(new URL(script+'.mjs',import.meta.url))
 const r=spawnSync(process.execPath,[path,...args],{encoding:'utf8'})
 if(r.error)throw r.error
 if(r.status!==0&&!(allowFail&&r.status===1&&r.stdout&&!r.stderr))
  throw new Error(script+' '+(r.stderr||r.stdout||r.signal).trim().slice(0,400))
 return r.stdout
}
function measure(id){
 const spec=(intent?'artifacts/':'specs/')+id+'.v1.json',file='artifacts/'+id+'.vrma'
 const clip=JSON.parse(readFileSync(spec,'utf8'))
 if(clip.id!==id)throw new Error('Expected id '+id)
 const bake=run('bake-idle-vrma',[spec,'--out',file])
 const check=JSON.parse(run('check-idle-vrma',[file,spec,'--json'],true))
 run('review-idle',[spec],true)
 const review='artifacts/'+id+'-review.json'
 const {bodies}=JSON.parse(readFileSync(review,'utf8'))
 const detail='artifacts/'+id+'-check.json'
 writeFileSync(detail,JSON.stringify({bake,check},null,2))
 const issues=[]
 for(const [body,r] of Object.entries(bodies)){
  for(const v of r.verdicts)if(['fail','warn'].includes(v.status))
   issues.push({body,metric:v.metric,status:v.status,value:v.value,at:v.at})
 }
 const drift=Object.fromEntries(Object.entries(check.shapes).filter(([,s])=>s.driftMm>=2).map(([k,s])=>[k,+s.driftMm.toFixed(1)]))
 const status=!check.ok||issues.some(v=>v.status==='fail')?'fail':issues.length||Object.keys(drift).length?'warn':'pass'
 return {id,status,file,roundTripMm:+check.worstMm.toFixed(4),
  ...(check.shapes.standard.flights?{plantedMm:check.shapes.standard.driftMm,landingMm:check.shapes.standard.landingMm}:{}),...(!check.ok?{maxSeamMm:Math.max(...Object.values(check.shapes).map(s=>s.seamMm)),standardDriftMm:check.shapes.standard.driftMm,duration:check.duration}:{}),
  scaledScores:Object.values(bodies).map(b=>b.score),
  ...(check.speedMps?{fixedSpeedMps:check.speedMps,driftOverLimitMm:drift}:{}),...(issues.length?{issues}:{}),detail,review}
}
const results=targets[target].map(id=>{
 try{return measure(id)}catch(e){return {id,status:'fail',error:e.message}}
})
if(json)console.log(JSON.stringify({scope:'synthetic',intent,results}))
else for(const r of results){
 console.log(r.status.toUpperCase(),r.id,r.error??('→ '+resolve(r.file)))
 if(r.error)continue
 console.log('  読み戻し '+r.roundTripMm+' mm ｜ 自作骨格 0.75 / 1 / 1.3 倍 '+r.scaledScores.join(' ・ '))
 if(r.landingMm!=null)console.log('  接地中のずれ',r.plantedMm.toFixed(3),'mm ｜ 着地位置のずれ',r.landingMm.toFixed(3),'mm')
 if(r.fixedSpeedMps)console.log('  体格に比例した速度で採点。固定 '+r.fixedSpeedMps+' m/s での接地ずれ（2 mm以上）',r.driftOverLimitMm)
 if(r.maxSeamMm!=null)console.log('  継ぎ目 mm',r.maxSeamMm,'標準のずれ mm',r.standardDriftMm,'長さ s',r.duration)
 if(r.issues)console.log(r.issues)
 console.log('  詳細',r.detail,r.review)
}
if(results.some(r=>r.status==='fail'))process.exitCode=1

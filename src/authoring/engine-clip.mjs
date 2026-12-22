// Loops planned by the body engine (src/body) instead of authored keys: `idle.engine` names a movement and
// lists only what differs from it. The host moves the avatar at `speed`; the loop is one stride long.
//   {"idle":{"duration":0.65,"fps":60,"engine":{"move":"crouchRun","speed":2,"set":{"crouch":83}}}}
// One file is worn by many avatars, so the plan never leans on upperChest, which VRM leaves optional.
import {Vector3} from 'three'
import {createDetailedPoseFixture} from '../vendor/detailed-fixture.mjs'
import {audit} from '../body/audit.mjs'
import {makeBody} from '../body/body.mjs'
import {planGait} from '../body/gait.mjs'
import {BODY,LEG} from '../body/params.mjs'
import {GAITS,gaitSpec} from '../body/styles.mjs'
import {wear} from '../body/vrma.mjs'
import {MAP} from './vrm-names.mjs'

const MIN_FPS=60
// The same tempo asks more of a longer body. On sizes that only wear the file, that is a warning, not a fault in it.
const SIZE={balance:'大きい体格での釣り合い',gravity:'大きい体格での重力'}
/** The built-in test body as the engine sees it, optionally at another size. */
export function referenceBody(scale=1){
 const f=createDetailedPoseFixture();f.mesh.updateMatrixWorld(true)
 const by=new Map(f.mesh.skeleton.bones.map(b=>[b.name,b])),pos={}
 for(const [vrm,fix] of MAP){const b=by.get(fix);if(b)pos[vrm]=b.getWorldPosition(new Vector3()).multiplyScalar(scale)}
 f.dispose?.()
 return makeBody('reference',pos)
}
export function engineClipErrors(clip){
 const I=clip.idle,e=I?.engine,errors=[]
 if(!e||typeof e!=='object'||Array.isArray(e))return ['idle.engine must be an object']
 for(const k of Object.keys(e))if(!['move','speed','duty','set'].includes(k))errors.push('invalid engine.'+k)
 if(typeof e.move!=='string'||!Object.hasOwn(GAITS,e.move))errors.push('unknown engine.move '+e.move)
 for(const layer of ['base','gait','sway','breath'])if(I[layer]!==undefined)errors.push('engine cannot be combined with idle.'+layer)
 if(!(Number.isFinite(e.speed)&&e.speed>0))errors.push('engine.speed must be > 0')
 if(e.duty!==undefined&&!(e.duty>=.3&&e.duty<=.8))errors.push('engine.duty must be in [0.3, 0.8]')
 if(e.set!==undefined){
  if(!e.set||typeof e.set!=='object'||Array.isArray(e.set))errors.push('engine.set must be an object')
  else for(const [k,v] of Object.entries(e.set))if(!(Object.hasOwn(LEG,k)||Object.hasOwn(BODY,k))||!Number.isFinite(v))errors.push('invalid engine.set.'+k)
 }
 const n=I.duration*(I.fps??MIN_FPS)
 if(!(Number.isFinite(I.duration)&&I.duration>0))errors.push('idle.duration must be > 0')
 else if(!(I.fps===undefined||Number.isFinite(I.fps)&&I.fps>0)||Math.abs(n-Math.round(n))>1e-6)errors.push(`duration ${I.duration} is not a whole number of frames at ${I.fps} fps`)
 return errors
}
/** One stride of the clip on a body: frames of {hips, q} with q the normalized humanoid's local rotations. */
export function planEngineClip(clip,body=referenceBody()){
 const errors=engineClipErrors(clip);if(errors.length)throw new Error(errors.join('\n'))
 const {duration,engine:{move,speed,duty,set}}=clip.idle
 return planGait(body,{...gaitSpec(move,{set}),speed,stride:duration,shared:true,...(duty?{duty}:{})})
}
/** The audit of src/body in the shape reviewLoop returns, on the reference body and two sizes that wear the same file. */
export function reviewEngineClip(clip,log=null){
 const plan=planEngineClip(clip),{speed}=clip.idle.engine,out={clip:{id:clip.id,version:clip.version},bodies:{}}
 let failed=false
 for(const [label,scale] of [['small-0.75',.75],['standard',1],['tall-1.3',1.3]]){
  const worn=scale===1?plan:{...wear(plan,referenceBody(scale)),speed:speed*scale},a=audit(worn,{speed:speed*scale,contract:{}})
  const verdicts=a.findings.map(f=>{const bad=f.state==='broken',soft=bad&&scale>1&&SIZE[f.rule];return {metric:soft||f.rule,label:f.label,status:soft?'warn':bad?'fail':'pass',value:f.value}}),pass=verdicts.filter(v=>v.status==='pass').length
  const [bone,value]=Object.entries(a.metrics.peak).sort((x,y)=>y[1]-x[1])[0]
  if(verdicts.some(v=>v.status==='fail'))failed=true
  out.bodies[label]={hostSpeedMps:speed*scale,score:pass+'/'+verdicts.length,frames:worn.frames.length,verdicts,maxSpeed:{value,bone},maxSlide:a.metrics.slipMm}
  log?.(label.padEnd(11),'score',out.bodies[label].score,'host',speed*scale,'m/s',`max joint speed ${value.toFixed(0)}°/s (${bone})`,`foot slip per stride ${a.metrics.slipMm.toFixed(2)} mm`,verdicts.filter(v=>v.status!=='pass').map(v=>v.status+':'+v.metric+' '+v.value).join(' / '))
 }
 return {out,failed}
}

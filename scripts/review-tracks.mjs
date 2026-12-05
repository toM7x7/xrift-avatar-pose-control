// Review a hand-tracks clip (clip.tracks, src/authoring/tracks.mjs) on the built-in test body at three sizes:
// a scripted run of alternating hits — on the beat with the tempo rising, mashed, and off the beat — then the
// finale, host idle restored every frame, verdicts against the clip thresholds. No private assets needed.
// Usage: node scripts/review-tracks.mjs [specs/volley.v1.json] [--fps 240]
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {Scene,Group} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {evaluateTracks} from '../src/authoring/quality.mjs'
const args=process.argv.slice(2),fpsAt=args.indexOf('--fps'),fps=fpsAt>=0?Number(args[fpsAt+1]):60
const path=args.find((a,i)=>!a.startsWith('--')&&args[i-1]!=='--fps')??'specs/volley.v1.json',clip=JSON.parse(readFileSync(path,'utf8'))
/** Tempo of the volley item: the beat shortens as the run grows (0.34 → 0.16 s). */
const intervalAt=n=>n>=20?.16:n>=10?.21:n>=4?.27:.34
function script(pattern){
 const out=[];let t=.3,hand='left'
 for(let i=0;i<26;i++){
  const interval=intervalAt(i),power=pattern==='mash'?.35:Math.min(1.4,1+.02*i)
  out.push({t,hand,interval,power,tremor:i>=20})
  hand=hand==='left'?'right':'left'
  t+=pattern==='mash'?.075:pattern==='ragged'?interval+(i%3===0?-.1:i%3===1?.12:0):interval+.01
 }
 out.push({t:t+.12,finale:true,power:2.5})
 return out
}
const out={clip:{id:clip.id,version:clip.version},fps,bodies:{}}
for(const pattern of ['beat','mash','ragged'])for(const [label,scale] of [['small-0.75',.75],['standard',1],['tall-1.3',1.3]]){
 const scene=new Scene(),f=createDetailedPoseFixture(),root=new Group();root.scale.setScalar(scale);root.add(f.mesh);scene.add(root);f.idle(0);scene.updateMatrixWorld(true)
 const rig=prepareRig(inspectHumanoidRigs(scene)[0]),t0=performance.now()
 const e=evaluateTracks(rig,clip,{script:script(pattern),fps,hostPose:t=>f.idle(t)})
 const ms=(performance.now()-t0)/Math.max(1,e.frames.length),key=pattern+'/'+label
 out.bodies[key]={score:e.score,msPerFrame:ms,frames:e.frames.length,verdicts:e.verdicts,maxSpeed:e.maxSpeed,maxJump:e.maxJump,maxSpeedStep:e.maxSpeedStep}
 console.log(key.padEnd(18),'score',e.score,'frames',e.frames.length,'ms/frame',ms.toFixed(2),'step',Math.round(e.maxSpeedStep.value)+'°/s',e.maxSpeedStep.phase??'',e.verdicts.filter(v=>v.status!=='pass'&&v.status!=='n/a').map(v=>`${v.status}:${v.metric}=${v.value?.toFixed(1)}`).join(' '))
 f.dispose()
}
mkdirSync('artifacts',{recursive:true});writeFileSync('artifacts/'+clip.id+'-review.json',JSON.stringify(out,null,1))

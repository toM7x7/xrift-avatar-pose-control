import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Group,Vector3} from 'three'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'
import {inspectHumanoidRigs,prepareRig} from '../src/vendor/render-pose.mjs'
import {authoringRig,applyAuthoredPose,resolveKey,lerpFrame,resolvedKeys,sampleTracks,strikeEnvelope,startTracks,hitHand,finaleAt,evaluateTracks,evaluateTimeline,DEFAULT_TRACKS} from '../src/index.mjs'

const clip=JSON.parse(readFileSync(new URL('../specs/volley.v1.json',import.meta.url),'utf8'))
function body(scale=1,{shortArms=false}={}){
 const scene=new Scene(),f=createDetailedPoseFixture(),root=new Group();root.scale.setScalar(scale);root.add(f.mesh);scene.add(root)
 if(shortArms){for(const s of ['left','right']){f.bones[s+'LowerArm'].position.multiplyScalar(.7);f.bones[s+'Hand'].position.multiplyScalar(.7)}f.mesh.updateWorldMatrix(true,true);f.skeleton.calculateInverses()}
 f.idle(0);scene.updateMatrixWorld(true)
 return {f,rig:prepareRig(inspectHumanoidRigs(scene)[0])}
}

test('strike envelope: out with smoothstep, held, back within the beat',()=>{
 const env=DEFAULT_TRACKS.envelope
 assert.equal(strikeEnvelope(-.01,.3),0)
 assert.equal(strikeEnvelope(env.extend,.3),1)
 assert.equal(strikeEnvelope(env.extend+env.hold*.5,.3),1)
 // Smoothstep starts at 1.5× the average speed, not cubic-out's 3×: the first 10% of the time covers ~3%.
 assert.ok(strikeEnvelope(env.extend*.1,.3)<.04)
 assert.equal(strikeEnvelope(env.extend+env.hold+1.2*.3+.001,.3),0)
})

test('each hit keeps the interval it was fired at (a faster beat later does not snap a returning arm)',()=>{
 const {f,rig}=body(),info=authoringRig(rig)
 const s=startTracks(0);hitHand(s,'left',0,{interval:.34})
 const before=sampleTracks(clip,info,s,.3).extension.left
 // The other hand fires at a faster tempo: the left arm's return must not change.
 hitHand(s,'right',.28,{interval:.16})
 assert.equal(sampleTracks(clip,info,s,.3).extension.left,before)
 // The same hand again before it came back: it starts from where it is, never drops.
 const mid=sampleTracks(clip,info,s,.25).extension.left
 hitHand(s,'left',.25,{interval:.16})
 assert.ok(sampleTracks(clip,info,s,.25).extension.left>=mid)
 f.dispose()
})

test('the body follows the difference of the hands; both out leans toward the two-handed key',()=>{
 const {f,rig}=body(),info=authoringRig(rig),keys=resolvedKeys(clip,info)
 const s=startTracks(-1);hitHand(s,'left',0,{interval:.3,power:0})
 const out=sampleTracks(clip,info,s,DEFAULT_TRACKS.envelope.extend+.01)
 // Left out alone: the chest takes the left strike's twist.
 assert.ok(Math.abs(out.torso.rot[0]-keys.thrustL.torso.rot[0])<1e-6)
 hitHand(s,'right',0,{interval:.3,power:0})
 const both=sampleTracks(clip,info,s,DEFAULT_TRACKS.envelope.extend+.01)
 assert.ok(Math.abs(both.torso.rot[0]-keys.finish.torso.rot[0])<1e-6,'both out: the finish key, not two cancelling twists')
 f.dispose()
})

test('recoil pushes the hands back with the pelvis (fully extended arms keep reaching)',()=>{
 const {f,rig}=body(),info=authoringRig(rig)
 const t=DEFAULT_TRACKS.envelope.extend+.01
 const calm=startTracks(-1);hitHand(calm,'left',0,{interval:.3,power:0})
 const hard=startTracks(-1);hitHand(hard,'left',0,{interval:.3,power:1.4})
 const a=sampleTracks(clip,info,calm,t),b=sampleTracks(clip,info,hard,t)
 const pelvis=b.pelvis.offset[2]-a.pelvis.offset[2],hand=b.hands.left.position[2]-a.hands.left.position[2]
 assert.ok(pelvis<-.005);assert.ok(Math.abs(hand-pelvis)<1e-9)
 const r=applyAuthoredPose(rig,{...b,weight:1},{heading:0,state:{}})
 assert.ok(r.arms.left.reachErrorMm<5,'reach '+r.arms.left.reachErrorMm)
 f.dispose()
})

test('the finale takes over and the action blends out after the last hit',()=>{
 const {f,rig}=body(),info=authoringRig(rig)
 const s=startTracks(0);hitHand(s,'left',0,{interval:.3});hitHand(s,'right',.3,{interval:.3});finaleAt(s,.6,{power:2})
 assert.equal(sampleTracks(clip,info,s,.6+.2).phase,'finish')
 assert.equal(sampleTracks(clip,info,s,.6+1.5+DEFAULT_TRACKS.exit+.01),null)
 f.dispose()
})

test('volley clip passes the checker on three body sizes (on the beat, then the finale)',()=>{
 const script=[];let t=.3,hand='left'
 for(let i=0;i<14;i++){script.push({t,hand,interval:i>=4?.27:.34,power:1});hand=hand==='left'?'right':'left';t+=i>=4?.28:.35}
 script.push({t:t+.1,finale:true,power:2.3})
 for(const scale of [.75,1,1.3]){
  const {f,rig}=body(scale),e=evaluateTracks(rig,clip,{script,hostPose:x=>f.idle(x)})
  const bad=e.verdicts.filter(v=>v.status==='fail')
  assert.deepEqual(bad,[],'scale '+scale+': '+bad.map(v=>v.metric+'='+v.value).join(' '))
  f.dispose()
 }
})

test('the checker reports a velocity step: a cubic-out strike starts faster than smoothstep',()=>{
 const {f,rig}=body(),info=authoringRig(rig),keys=resolvedKeys(clip,info)
 const run=ease=>evaluateTimeline(rig,clip,{fps:240,total:.4,hostPose:x=>f.idle(x),solve(t){
  const u=Math.min(1,Math.max(0,(t-.1)/.085)),frame={...lerpFrame(keys.ready,keys.thrustL,ease(u)),weight:1,phase:'strike'}
  return {frame,result:applyAuthoredPose(rig,frame,{heading:0,state:{}})}
 }}).maxSpeedStep.value
 const smooth=run(u=>u*u*(3-2*u)),cubic=run(u=>1-(1-u)**3)
 assert.ok(cubic>smooth*1.5,`cubic ${cubic.toFixed(0)} vs smoothstep ${smooth.toFixed(0)}`)
 f.dispose()
})

test('a single hand anchored to the shoulders travels with a chest twist; unit arm scales the reach',()=>{
 const {f,rig}=body(),info=authoringRig(rig)
 const hand={position:[0,0,.45],fingers:[0,1,0],palm:[0,0,1],anchor:'shoulders'}
 const still=resolveKey({hands:{left:hand}},info).hands.left.position
 const twisted=resolveKey({torso:{rot:[30,0,0]},hands:{left:hand}},info).hands.left.position
 // 30° of yaw swings a hand 0.45 m in front of the shoulders sideways by ~0.22 m.
 assert.ok(Math.abs(twisted[0]-still[0])>.15,'follows the twist '+(twisted[0]-still[0]))
 const feet=resolveKey({torso:{rot:[30,0,0]},hands:{left:{...hand,anchor:undefined}}},info).hands.left.position
 assert.deepEqual(feet,[0,0,.45],'without an anchor the target stays feet-absolute')
 f.dispose()
 // A short-armed body: the same offset in arm units lands closer to the shoulders.
 const short=body(1,{shortArms:true}),sinfo=authoringRig(short.rig)
 const base=resolveKey({hands:{left:hand}},sinfo).hands.left.position,arm=resolveKey({hands:{left:{...hand,unit:'arm'}}},sinfo).hands.left.position
 const scale=sinfo.armLength*(.95/sinfo.hipHeight)/.53
 assert.ok(Math.abs(scale-1)>.01,'the fixture arm differs from the reference');assert.ok(Math.abs((arm[2]-base[2])-.45*(scale-1))<1e-9,'offset scaled by the arm')
 short.f.dispose()
})

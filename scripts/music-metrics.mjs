// Independent measurements from the decoded VRMA. The hand centre
// approximates the frog. The last index joint is a finger contact proxy,
// not the tip of a deforming mesh or an actual sounding string.
import {Vector3} from 'three'
import assert from 'node:assert/strict'
const v=(...x)=>new Vector3(...x)
const range=a=>Math.max(...a)-Math.min(...a)
const max=a=>Math.max(...a.map(Math.abs))
export function bandAt(frame){
 const {xyz,band:{hips,chest,neck,hands,index}}=frame
 const centre=v(0,.425,-.01).applyQuaternion(hips.clone().slerp(chest,.65)).add(xyz[0])
 const delta=chest.clone().invert()
 const local=p=>p.clone().sub(centre).applyQuaternion(delta)
 const fret=local(xyz[2]),bow=local(xyz[3]),elbow=local(frame.elbows[1])
 const finger=local(index[1]),leftFinger=local(index[0])
 const left=local(v(.087,-.032,0).applyQuaternion(hands[0]).add(xyz[2]))
 const palm=v(0,-1,0).applyQuaternion(hands[0]).applyQuaternion(delta)
 const x=.692,z=Math.sqrt(1-x*x),s=v(x,0,z),h=v(-z,0,x)
 const anchor=v(.076,.071,.036),bridge=anchor.clone().addScaledVector(s,.175)
 const grip=local(v(-.087,-.032,0).applyQuaternion(hands[1]).add(xyz[3]))
 const offset=grip.clone().sub(bridge)
 return {fret,left,leftFinger,palm,bow,grip,elbow,bridge,finger,crown:local(neck),
  drift:offset.dot(s),across:offset.dot(h),lower:-offset.y,
  span:Math.hypot(offset.dot(h),offset.y),
  point:finger.clone().sub(bridge).dot(s),pitch:Math.atan2(-offset.y,offset.dot(h))*180/Math.PI}
}
export function musicMeasures(frames,step){
 const {music:{meter,step:duration},beats,role}=step
 const n=meter*beats
 const grab=b=>frames[Math.round(60*(step.start+(b+2.5)*duration))]
 const at=b=>bandAt(grab(b))
 const trace=frames.slice(Math.round((step.start+2.5*duration)*60),Math.round((step.start+(2.5+n)*duration)*60)+1)
 const active=role==='snap'?trace.slice(0,-Math.ceil(1.23*60*duration)):trace
 const samples=active.map(bandAt)
 const minHands=Math.min(...trace.map(f=>f.xyz[2].distanceTo(f.xyz[3])))
 const slip=Math.max(...trace.flatMap(f=>[8,9].map(j=>f.xyz[j].distanceTo(trace[0].xyz[j]))))
 const r={minHands,slip}
 if(role==='cue'){
  const cuts=Array.from({length:n},(_,i)=>at(i).bow)
  const first=cuts.slice(0,meter)
  const repeat=Math.max(...cuts.map((v,i)=>v.distanceTo(first[i%meter])))
  const raised=first.at(-1),out=first.at(-2)
  return {...r,repeat,drop:raised.y-first[0].y,reach:first[0].x-out.x,
   inward:first[1].x-first[0].x,signal:range(trace.map(x=>bandAt(x).fret.y))}
 }
 const key=k=>samples.map(p=>p[k])
 const p=samples[0].fret
 const focus=grab(n-.12)
 const before=grab(n-1.24)
 const changes=before.face.angleTo(focus.face)*180/Math.PI
 const gap=focus.xyz[3].clone().sub(focus.xyz[1])
 const pitch=key('pitch')
 return {...r,drift:max(key('drift')),distance:range(key('span')),angle:[Math.min(...pitch),Math.max(...pitch)],
  fretDist:Math.max(...samples.map(f=>{
   const d=f.leftFinger.clone().sub(f.bridge),axis=v(.692,0,Math.sqrt(1-.692*.692))
   return d.addScaledVector(axis,-d.dot(axis)).length()
  })),
  left:max(samples.map(x=>p.distanceTo(x.fret))),elbow:range(samples.map(x=>x.elbow.x)),fingering:range(key('point')),
  pluckDist:Math.max(...Array.from({length:n+1},(_,j)=>{
    const f=at(j),d=f.finger.clone().sub(f.bridge)
    d.addScaledVector(v(.692,0,Math.sqrt(1-.692*.692)),-f.point)
    return d.length()
  })),
  changes,look:gap.normalize().dot(focus.face),reaction:at(n-.53).bow.y-at(n-1.18).bow.y}
}
export function checkMusic(step,m){
 assert.ok(m.minHands>.29&&m.slip<.0002,'stance or spacing')
 const near=(name,value,tolerance)=>assert.ok(Math.abs(m[name]-value)<tolerance,name+' '+m[name])
 if(step.role==='cue'){
  near('drop',.495*step.power,.0025)
  near('reach',.267*step.power,.0025)
  near('inward',(step.music.meter===4?.176:-.267)*step.power,.0025)
  assert.ok(m.repeat<.003&&m.signal>.18,'bar geometry')
  return
 }
 assert.ok(m.left<.016&&m.fretDist<.019,'fingerboard '+m.fretDist)
 if(step.role==='pluck'){
  assert.ok(m.pluckDist<.014&&m.fingering>.021,'pluck '+m.pluckDist)
  return
 }
 const short=step.role==='quick'
 near('distance',(.174+.3*step.power)*(short?.41:1),.004)
 assert.ok(m.drift<.0013&&m.angle[0]>16&&m.angle[1]<33,'bow drift '+m.drift)
 assert.ok(m.elbow>(short?.016:.072),'elbow excursion '+m.elbow)
 if(step.role==='snap')assert.ok(m.look>.81&&m.changes>47&&m.reaction>.129,
  'string break '+[m.look,m.changes,m.reaction])
}

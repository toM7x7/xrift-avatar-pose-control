// Read the saved VRMA in the robot's world coordinates. A contact is a
// single minimum between two wider openings, inside one flight. Do not
// rely on a gesture name or the phase used by the authoring function.
import assert from 'node:assert/strict'

const gap=f=>f.xyz[2].distanceTo(f.xyz[3])
const max=(rows,fn)=>Math.max(...rows.map(fn))
const min=(rows,fn)=>Math.min(...rows.map(fn))
const closeWindows=(part,threshold)=>{
 const hits=[]
 for(const [i,f] of part.entries()){
  if(gap(f)>threshold)continue
  if(i===0||gap(part[i-1])>threshold)hits.push([i,i,i])
  const hit=hits.at(-1)
  hit[1]=i
  if(gap(f)<gap(part[hit[2]]))hit[2]=i
 }
 return hits
}

export function skyMeasures(frames,{start,air,row:[plan]}){
 const seg=air.segments[0]
 const from=Math.round(60*(start+seg.start))
 const to=Math.round(60*(start+seg.end))
 const arc=frames.slice(from,to+1)
 const at=t=>arc[Math.round(t*(to-from))]
 const common={phases:arc.filter((f,j)=>f.airborne&&!arc[j-1]?.airborne).length,
  peak:max(arc,f=>f.clearance),floor:min(arc,f=>f.clearance),
  yaw:arc.at(-1).yaw-arc[0].yaw,gap:min(arc,gap)}
 if(plan==='spinkick'){
  const side=air.side===1?0:1
  const length=f=>f.xyz[6+side].distanceTo(f.thighs[side])
  const f=at(.625),ankle=f.xyz[6+side],hip=f.thighs[side]
  const sweep=arc.slice(Math.round(.47*(to-from)),Math.round(.745*(to-from)))
  return {...common,retracted:length(at(.33)),extension:length(f),returned:length(at(.824)),
   lift:ankle.y-hip.y,split:ankle.y-f.xyz[7-side].y,side:(hip.x-ankle.x)*air.direction,
   turn:(f.yaw-arc[0].yaw)*air.direction,clearance:f.clearance,gaze:f.face.z,
   sweep:max(sweep,r=>r.xyz[6+side].z)-min(sweep,r=>r.xyz[6+side].z)}
 }
 const windows=closeWindows(arc,.13)
 return {...common,hits:windows.map(([a,b,i],j)=>{
  const f=arc[i],{xyz,elbows,palms}=f
  const dir=xyz[2].clone().sub(xyz[3]).normalize()
  const lo=j?windows[j-1][1]:0,hi=windows[j+1]?.[0]??(to-from)
  return {u:i/(to-from),gap:gap(f),frames:b-a+1,height:.5*(xyz[2].y+xyz[3].y)-xyz[1].y,
   before:max(arc.slice(lo,i),gap),after:max(arc.slice(i+1,hi+1),gap),
   knee:air.side*(xyz[4].y-xyz[5].y),air:min(arc.slice(a,b+1),r=>r.clearance),
   face:Math.min(-palms[0].dot(dir),palms[1].dot(dir)),oppose:-palms[0].dot(palms[1]),
   span:elbows[0].distanceTo(elbows[1])}
 })}
}

export function checkSky(step,m){
 const {air,row:[id]}=step
 assert.ok(m.phases===1&&m.peak>.15&&m.floor>-.003,'one continuous flight')
 const kick=id==='spinkick'
 assert.ok(Math.abs(m.yaw-(kick||air.spin?360*air.direction:0))<.1,'turn during flight')
 if(kick){
  assert.ok(m.turn>249&&m.turn<300&&m.clearance>.4,'turn first, extend while airborne')
  assert.ok(m.retracted<.595&&m.extension>.797&&m.returned<.695,'knee folds and extends')
  assert.ok(m.side>.632&&m.split>.55&&m.lift>.08&&m.sweep>.89,'sweep the requested foot')
  assert.ok(m.gaze>.25,'face turns toward audience')
  return
 }
 assert.equal(m.hits.length,air.claps,'clap count')
 assert.ok(m.gap>.08,'wrist gap')
 for(const hit of m.hits){
  assert.ok(hit.air>.105&&hit.u>.244&&hit.u<.756,'clap on the flight, not near contact with the floor')
  assert.ok(hit.before>.30&&hit.after>.30,'open arms on each side of every hit')
  assert.ok(hit.gap<.099&&hit.frames<=16&&hit.span>.18,'release the clap')
  assert.ok(hit.oppose>.95&&hit.face>.81,'palms face inward')
  assert.ok(air.meet==='above'?hit.height>.245:hit.height<-.17&&hit.height>-.31,'applause height relative to head')
  if(air.meet==='above')assert.ok(hit.span>.37&&hit.before>.44&&hit.after>.44,'clear the face and open into a V')
  if(id==='floatbeat')assert.ok(hit.knee>.063,'keep the selected knee up')
 }
}

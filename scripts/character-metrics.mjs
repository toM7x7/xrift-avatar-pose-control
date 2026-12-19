// Read back VRMA, independent of the teacher variables or the IK solver.
// Centimetres in the photo guide, metres here, all at the reference scale.
import assert from 'node:assert/strict'

const range=xs=>Math.max(...xs)-Math.min(...xs)
const drift=xs=>Math.max(...xs.map(v=>v.distanceTo(xs[0])))
export function characterMeasures(frames,{row:[id],start,length,hand,look,beats:n,arrival}){
 if(arrival){start-=arrival.skip;length=arrival.length}
 const at=u=>frames[Math.round((start+u*length)*60)]
 const span=(a,b)=>frames.slice(Math.ceil((start+a*length)*60),Math.floor((start+b*length)*60)+1)
 const first=arrival?frames[0]:at(0),j=hand==='left'?0:1
 const lead=f=>f.xyz[2+j],other=f=>f.xyz[3-j]
 const gap=f=>f.xyz[2].distanceTo(f.xyz[3])
 const angle=f=>Math.atan2(f.face.x,f.face.z)*180/Math.PI
 const balance=f=>lead(f).y-other(f).y
 if(id==='plop'){
  const rest=span(.307,.678)
  const down=at(.301),explain=at(.557)
  const x=rest.map(f=>f.xyz[0])
  const high=span(.355,.398)
  const above=f=>Math.min(...f.xyz.slice(6,8).map((v,i)=>v.y-first.xyz[i+6].y))
  return {drop:first.xyz[0].y-down.xyz[0].y,back:first.xyz[0].z-down.xyz[0].z,seat:drift(x),knee:Math.min(...down.xyz.slice(4,6).map(p=>p.y-down.xyz[0].y)),
   brace:Math.max(lead(down).y,other(down).y),handsBack:down.xyz[0].z-Math.max(lead(down).z,other(down).z),
   lift:Math.max(...high.map(above)),supported:drift(rest.map(other)),palm:explain.palms[j].y,
   delay:above(down),level:above(explain),rise:balance(explain),lean:balance(at(.191)),gap:gap(at(.104))}
 }
 if(id==='knock'){
  const hit=Array.from({length:n},(_,i)=>(.98+i*.44)/(2.4+n*.44))
  const peaks=hit.map(t=>Math.max(...span(t-.019,t+.019).map(f=>f.knuckles[j])))
  const dips=hit.map(t=>at(t-.208/(2.4+n*.44)).knuckles[j])
  const recoil=hit.map(t=>at(t+.214/(2.4+n*.44)).knuckles[j])
  const ear=at((1.94+.44*(n-1))/(2.4+.44*n))
  const mids=span(.5/(2.4+n*.44),hit.at(-1)+.093)
  const threshold=Math.min(...peaks)-.025
  let taps=0,inside=false
  for(const f of mids){
   if(!inside&&f.knuckles[j]>=threshold)taps++
   inside=f.knuckles[j]>=threshold
  }
  return {taps,stroke:Math.min(...peaks.map((z,i)=>z-dips[i])),retreat:Math.min(...peaks.map((z,i)=>z-recoil[i])),
   wall:range(peaks),height:Math.min(...hit.map(t=>balance(at(t)))),near:lead(ear).distanceTo(ear.xyz[1]),
   listen:angle(ear)*(j?1:-1),open:ear.palms[j].z}
 }
 if(id==='comfort'){
  const stoop=at(.276),offer=at(.465),both=at(.63),nod=at(.766)
  return {bend:first.xyz[1].y-stoop.xyz[1].y,
   one:lead(offer).z-other(offer).z,open:Math.min(...both.palms.map(o=>o.y),offer.palms[j].y),
   two:Math.min(...both.xyz.slice(2,4).map(p=>p.z-both.xyz[0].z)),
   width:gap(both),nod:offer.face.y-nod.face.y,
   return:lead(nod).z-other(nod).z}
 }
 if(id==='refuse'){
  const track=span(0,1).map(angle)
  const seq=[]
  for(const x of track)if(Math.abs(x)>18&&Math.sign(x)!==seq.at(-1))seq.push(Math.sign(x))
  const turns=Array.from({length:2*n},(_,i)=>at((.72+.28*i)/(1.62+.56*n)))
  return {count:seq.length,side:seq[0]*(look==='left'?1:-1),
   facing:Math.min(...turns.map(f=>Math.abs(angle(f)))),
   hands:Math.min(...turns.flatMap(f=>f.palms.map(p=>p.z))),
   width:Math.min(...turns.map(gap)),return:Math.abs(angle(at(.93)))}
 }
 assert.equal(id,'worry')
 const hold=span(.35,.73),dist=hold.flatMap(f=>f.xyz.slice(2,4).map(p=>p.distanceTo(f.xyz[1])))
 const hug=at(.529)
 return {depth:first.xyz[1].y-hug.xyz[1].y,
  arms:Math.min(...hold.map(f=>f.elbows[0].distanceTo(f.elbows[1]))),
  reach:Math.max(...dist),near:Math.min(...dist),gap:Math.min(...hold.map(gap)),
  peek:at(.718).face.y-hug.face.y,
  bookend:Math.min(...hold.flatMap(f=>[f.xyz[2].x-f.xyz[1].x,f.xyz[1].x-f.xyz[3].x]))}
}
export function checkCharacter({row:[id],beats:n},m){
 assert.ok(Object.values(m).every(Number.isFinite),'nonfinite '+id)
 if(id==='plop'){
  assert.ok(m.drop>.74&&m.back>.42&&m.knee>.24,'must sit back with both knees up')
  assert.ok(m.seat<.003&&m.brace<.04&&m.handsBack>.21,'land on the seat and both hands')
  assert.ok(m.delay<.005&&m.lift>.12&&m.level<.005,'feet leave the ground only after sitting')
  assert.ok(m.rise>.5&&m.palm>.5&&m.supported<.003,'keep one palm down, lift the other')
  assert.ok(m.lean>.16&&m.gap>.43,'make space for the face and stagger the arms')
 }else if(id==='knock'){
  assert.equal(m.taps,n,'knock count')
  assert.ok(m.stroke>.045&&m.retreat>.045&&m.wall<.007&&m.height>.32,'strike the same plane and retract')
  assert.ok(m.near<.26&&m.listen>19&&m.open>.65,'turn and cup one ear')
 }else if(id==='comfort'){
  assert.ok(m.bend>.099&&m.nod>.215,'lower and nod')
  assert.ok(m.one>.238&&m.return>.23&&m.two>.36&&m.open>.64&&m.width>.37,'offer one hand, then both, then one')
 }else if(id==='refuse'){
  assert.ok(m.count===2*n&&m.side===1&&m.facing>24&&m.return<4,'look both ways and face forward')
  assert.ok(m.hands>.65&&m.width>.395,'open both hands')
 }else if(id==='worry'){
  assert.ok(m.depth>.135&&m.peek>.31,'stoop then look up')
  assert.ok(m.arms>.52&&m.near>.16&&m.reach<.273&&m.gap>.273&&m.bookend>.103,'hold the head from both sides')
 }else assert.fail(id)
}

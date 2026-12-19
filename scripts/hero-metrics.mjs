// Decode the exported motion before measuring. Use the requested timeline
// only to locate the beats. Derive flight, contact and gesture from bones.
import assert from 'node:assert/strict'

const max=(rows,fn)=>Math.max(...rows.map(fn))
const min=(rows,fn)=>Math.min(...rows.map(fn))
const drift=(rows,index)=>max(rows,f=>f.xyz[index].distanceTo(rows[0].xyz[index]))

export function heroMeasures(frames,{start,hero:h}){
 const {end,rate,stand,offer,comedy,burst,vow}=h
 const time=t=>Math.round(60*(start+end+t*rate))
 const at=t=>frames[time(t)]
 const part=(a,b)=>frames.slice(time(a),time(b)+1)
 const arc=part(-end/rate,stand+1.83)
 const k=Number(h.hand!=='left'),side=k?-1:1
 const hand=f=>f.xyz[2+k],head=f=>f.xyz[1]
 const locked=part(.365,stand-.03),rest=at(.50)
 const m={flights:arc.filter((f,j)=>f.airborne&&!arc[j-1]?.airborne).length,
  peak:max(arc,f=>f.clearance),floor:min(arc,f=>f.clearance),
  yaw:arc.at(-1).yaw-arc[0].yaw,turn:at(0).yaw-arc[0].yaw+side*6,
  kneeGap:max(locked,f=>Math.abs(f.xyz[4+k].y-.055)),
  otherKnee:min(locked,f=>f.xyz[5-k].y),
  kneeDrift:drift(locked,4+k),shoeDrift:drift(locked,7-k),toeDrift:drift(locked,8+k),
  hip:rest.xyz[0].y,landing:at(0).xyz[0].y,
  handSide:hand(rest).x*side,gap:min(arc,f=>f.xyz[2].distanceTo(f.xyz[3]))}
 if(!offer){
  const window=part(.37,comedy||burst?.81:stand-.04)
  Object.assign(m,{wrist:hand(rest).y,handDrift:drift(window,2+k),
   down:at(.4).face.y,look:at(.835).face.z})
 }
 if(comedy){
  const run=part(1.6,2.56)
  const follow=f=>f.face.dot(hand(f).clone().sub(head(f)).normalize())
  const peaks=run.filter((f,j)=>j&&hand(f).y>.795&&hand(run[j-1]).y<=.795)
  Object.assign(m,{shakes:peaks.length,follow:min(run,follow),
   upwards:max(run,f=>hand(f).y)-min(run,f=>hand(f).y),
   lateral:max(run,f=>hand(f).x)-min(run,f=>hand(f).x)})
 }else if(burst){
  const [a,b,c]=[1.664,2.12,2.54].map(at)
  Object.assign(m,{thrust:hand(b).z-hand(a).z,recoil:hand(b).z-hand(c).z,
   palm:b.palms[k].z,height:hand(b).y,clear:hand(b).x*side,gaze:b.face.z})
 }else if(offer){
  const f=at(1.375)
  Object.assign(m,{palm:f.palms[k].y,extend:hand(f).z-hand(at(.23)).z,
   reach:hand(f).z-head(f).z,height:head(f).y-hand(f).y,side:hand(f).x*side,
   tilt:at(.455).face.y-f.face.y,return:at(stand-.22).face.y-f.face.y})
 }
 return m
}

export function checkHero({hero:h},m){
 const expect=h.spin*360
 assert.ok(m.floor>-.003,'toes below the floor')
 assert.ok(m.flights===Number(!h.offer)&&(h.offer?m.peak<.006:m.peak>.311),'flight')
 assert.ok(Math.abs(m.yaw-expect)<.1&&Math.abs(m.turn-expect)<.1,'turn before landing')
 assert.ok(m.kneeGap<.004&&m.otherKnee>.424&&Math.abs(m.hip-.5115)<.005,'one knee down')
 assert.ok(Math.max(m.kneeDrift,m.shoeDrift,m.toeDrift)<.002,'knee, forward shoe and rear toe stay put')
 assert.ok(m.gap>.12,'separate wrists')
 if(!h.offer){
  assert.ok(m.landing-m.hip>.211&&m.down<-.83&&m.look>.947,'compress, lower head, look up')
  assert.ok(Math.abs(m.wrist-.112)<.004&&m.handDrift<.002&&m.handSide>.295,'plant fist on requested side')
 }
 if(h.comedy){
  assert.ok(m.shakes===2&&m.follow>.85&&m.upwards>.065&&m.lateral>.132,'watch the hand shake twice')
 }else if(h.burst){
  assert.ok(m.thrust>.53&&m.recoil>.27&&m.palm>.89,'thrust and recoil')
  assert.ok(m.clear>.166&&m.height>.855&&m.gaze>.975,'release palm beside face')
 }else if(h.offer&&h.vow){
  assert.ok(m.side<.105&&m.side>.023&&m.reach<.09&&m.height>.182&&m.height<.30,'fist at chest')
  assert.ok(m.tilt>.39&&m.return>.39,'bow then look up')
 }else if(h.offer){
  assert.ok(m.extend>.253&&m.reach>.34&&m.side>.15&&m.palm>.777,'reach forward palm up')
 }
}

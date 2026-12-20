// Follow the incoming ball in the saved animation. Do not infer the
// result from the title, or count a flinch as a second jump.
import assert from 'node:assert/strict'
const peak=(r,f)=>Math.max(...r.map(f)),least=(r,f)=>Math.min(...r.map(f))
export function comebackMeasures(frames,step){
 const {start,length}=step
 const source=step.incoming??step.air
 const {replySide:side=source.side,recoil,cue}=source
 const lead=side===1?0:1
 const t=u=>(start+cue+(length-cue)*u)*60
 const at=u=>frames[Math.round(t(u))]
 const during=(a,b)=>frames.slice(Math.ceil(t(a)-1e-6),Math.floor(t(b)+1e-6)+1)
 const gaze=u=>at(u).face
 const head=u=>at(u).xyz[1]
 const hands=f=>f.xyz[2].distanceTo(f.xyz[3])
 const above=(f,i)=>f.xyz[2+i].y-f.xyz[1].y
 const arm=(u,i=lead)=>at(u).xyz[2+i].clone().sub(head(u))
 const all=during(0,1)
 const m={lookUp:gaze(.171).y,lower:head(.17).y-least(all,f=>f.xyz[1].y),
  feet:peak(all,f=>f.clearance),floor:least(all,f=>f.clearance),minHands:least(all,hands)}
 if(recoil==='face'){
  const rub=during(.574,.792)
  const fromTemple=f=>f.xyz[lead+2].distanceTo(f.xyz[1])
  const near=f=>f.band.index[lead].distanceTo(f.xyz[1])
  Object.assign(m,{recoil:head(.436).z-head(.306).z,
   startle:hands(at(.36)),cross:head(.574).z-head(.306).z,
   rubNear:least(rub,fromTemple),rubFar:peak(rub,fromTemple),
   fingerNear:least(rub,near),fingerFar:peak(rub,near),
   palm:least(rub,f=>-f.palms[lead].z),brow:least(rub,f=>above(f,lead)),
   stroke:arm(.641).y-arm(.574).y,ok:arm(.733,1-lead).z})
 }else if(recoil==='catch'){
  const contact=during(.399,.81)
  const inward=f=>Math.min(-f.palms[0].x,f.palms[1].x)
  Object.assign(m,{open:hands(at(.34)),width:least(contact,hands),maxWidth:peak(contact,hands),
   inwards:least(contact,inward),cushion:arm(.399).z-arm(.54).z,
   pull:arm(.399).y-arm(.54).y,ball:arm(.73).z-arm(.54).z,gaze:gaze(.535).y,pride:gaze(.77).y})
 }else{
  Object.assign(m,{duck:head(.17).y-head(.447).y,
   shift:-side*(head(.446).x-head(.17).x),recover:-side*(head(.45).x-head(.781).x),
   guard:arm(.762,1-lead).y,follow:-side*gaze(.773).x,ready:side*gaze(.437).x,
   reach:hands(at(.453))})
 }
 return m
}
export function checkComeback(step,m){
 const {recoil}=step.incoming??step.air
 const ok=(valid,error)=>assert.ok(valid,'return: '+error)
 ok(Object.values(m).every(Number.isFinite),'non-finite values')
 ok(m.feet<.004&&m.floor>-.003,'ground contact')
 ok(m.minHands>.215,'hands touching')
 ok(m.lookUp>.35&&m.lower>.12,'missed arrival')
 if(recoil==='face'){
  ok(m.recoil>.045&&m.cross>.17&&m.startle>1,'no head recoil or arm startle')
  ok(m.rubNear>.135&&m.rubFar<.245&&m.fingerNear>.115&&m.fingerFar<.312,'temple')
  ok(m.palm>.69&&m.brow>.016&&m.stroke>.006,'forehead stroke')
  ok(m.ok>.28,'no reassurance')
 }else if(recoil==='catch'){
  ok(m.open>.4&&m.inwards>.8,'ready hands')
  ok(m.width>.27&&m.maxWidth<.342&&m.maxWidth-m.width<.03,'ball changed size')
  ok(m.cushion>.127&&m.pull>.12&&m.ball>.2,'no catch or rebound')
  ok(m.gaze<-.12&&m.pride>.18,'watch and present')
 }else{
  ok(m.duck>.25&&m.shift>.155&&m.recover>.21,'head did not clear')
  ok(m.guard>-.09&&m.follow>.59&&m.ready>.15&&m.reach>.9,'tracking after duck')
 }
}

// The body the engine moves: a normalized humanoid (rest = T-pose, every rest rotation identity,
// +X left, +Y up, +Z forward, metres) with a sole measured from the skin and segment masses.
import {DEG,Quaternion,v3} from './math.mjs'

/** Leg length (hip to ankle, m) the published walking data belong to; sizes and speeds are compared against it. */
export const ADULT_LEG=.84
export const PARENT={hips:null,spine:'hips',chest:'spine',upperChest:'chest',neck:'upperChest',head:'neck'}
for(const s of ['left','right'])Object.assign(PARENT,{[s+'Shoulder']:'upperChest',[s+'UpperArm']:s+'Shoulder',[s+'LowerArm']:s+'UpperArm',[s+'Hand']:s+'LowerArm',[s+'UpperLeg']:'hips',[s+'LowerLeg']:s+'UpperLeg',[s+'Foot']:s+'LowerLeg',[s+'Toes']:s+'Foot'})
const SEG=['Proximal','Intermediate','Distal']
export const FINGERS=['Thumb','Index','Middle','Ring','Little']
for(const s of ['left','right'])for(const f of FINGERS)(f==='Thumb'?['Metacarpal','Proximal','Distal']:SEG).forEach((g,i,l)=>PARENT[s+f+g]=i?s+f+l[i-1]:s+'Hand')
export const ORDER=Object.keys(PARENT)

/** pos: rest world position of each bone the avatar has. sole: {heel, toe, y} per side, in metres from the ankle. */
export function makeBody(name,pos,sole=null){
 const bones={},order=ORDER.filter(b=>pos[b]),has=new Set(order)
 for(const b of order){let p=PARENT[b];while(p&&!has.has(p))p=PARENT[p];bones[b]={parent:p,offset:p?pos[b].clone().sub(pos[p]):pos[b].clone()}}
 const legs={},arms={}
 for(const s of ['left','right']){
  const hip=pos[s+'UpperLeg'],knee=pos[s+'LowerLeg'],ankle=pos[s+'Foot'],toe=pos[s+'Toes']??ankle.clone().add(v3(0,-ankle.y*.7,.12*(hip.y/.85)))
  const len=hip.distanceTo(knee)+knee.distanceTo(ankle),m=sole?.[s]
  const ground=m?.y??-ankle.y
  // Without a toe bone the foot is one board: it rolls over its front edge, not over the ball.
  const tip=Math.max(m?.toe??0,toe.z-ankle.z+.055*len/.8)
  legs[s]={board:!pos[s+'Toes'],hip:hip.clone().sub(pos.hips),thigh:knee.clone().sub(hip),shin:ankle.clone().sub(knee),length:len,
   heel:v3(0,ground,m?.heel??-.055*len/.8),ball:v3(0,ground,pos[s+'Toes']?toe.z-ankle.z:tip*.97),tip:v3(0,ground,tip),ballBone:toe.clone().sub(ankle)}
  arms[s]={upper:pos[s+'UpperArm'].distanceTo(pos[s+'LowerArm']),fore:pos[s+'LowerArm'].distanceTo(pos[s+'Hand'])}
 }
 const top=pos.head.y,leg=(legs.left.length+legs.right.length)/2
 // A trunk that is tall for its legs cannot lean or sway as far: the short legs have to bring the feet under it.
 return {name,agile:Math.min(1,leg/(top-pos.hips.y)),bones,order,core:order.filter(b=>!/Thumb|Index|Middle|Ring|Little/.test(b)),legs,arms,hips:pos.hips.clone(),hipHeight:pos.leftUpperLeg.y,leg,headY:top,hipHalf:Math.abs(legs.left.hip.x),shoulderHalf:Math.abs(pos.leftUpperArm.x)}
}
/** How far each trunk bone turns from the pelvis (0) to the shoulders (1). The bones an avatar lacks hand their share
 * down, so the shoulders always arrive. `shared` asks for a clip that many avatars will wear: upperChest is optional
 * in VRM and a player drops its track where it is missing, so nothing may depend on it. */
export function spineShares(body,base,shared=false){
 const use=['spine','chest','upperChest'].filter(b=>body.bones[b]&&!(shared&&b==='upperChest')),k=base[use.at(-1)]??1
 return Object.fromEntries(['spine','chest','upperChest'].map(b=>[b,use.includes(b)?base[b]/k:1]))
}
/** A plain 1.60 m adult for tests and for anyone without an avatar file (own round numbers, no private data). */
export function standardBody(scale=1){
 const p={hips:v3(0,.90,0),spine:v3(0,.99,-.005),chest:v3(0,1.10,-.01),upperChest:v3(0,1.21,-.012),neck:v3(0,1.355,-.02),head:v3(0,1.43,0)}
 for(const [s,x] of [['left',1],['right',-1]])Object.assign(p,{[s+'Shoulder']:v3(.025*x,1.325,-.015),[s+'UpperArm']:v3(.145*x,1.315,-.02),[s+'LowerArm']:v3(.395*x,1.315,-.02),[s+'Hand']:v3(.62*x,1.315,-.02),
  [s+'UpperLeg']:v3(.082*x,.855,0),[s+'LowerLeg']:v3(.082*x,.465,.006),[s+'Foot']:v3(.082*x,.085,-.012),[s+'Toes']:v3(.082*x,.02,.115)})
 for(const [s,x] of [['left',1],['right',-1]]){// fingers, palm down, thumb ahead
  const F={Index:[.028,.038,.023,.018],Middle:[.009,.042,.026,.019],Ring:[-.010,.038,.024,.018],Little:[-.028,.030,.018,.016]}
  for(const f in F){const [z,a,b]=F[f],k=.702-(f==='Little'?.008:f==='Index'?.002:0);[['Proximal',k],['Intermediate',k+a],['Distal',k+a+b]].forEach(([g,q])=>p[s+f+g]=v3(q*x,1.313,z-.02))}
  Object.assign(p,{[s+'ThumbMetacarpal']:v3(.638*x,1.308,.002),[s+'ThumbProximal']:v3(.668*x,1.302,.026),[s+'ThumbDistal']:v3(.694*x,1.300,.043)})}
 for(const k in p)p[k].multiplyScalar(scale)
 const sole={heel:-.055*scale,toe:.185*scale,y:-.085*scale}
 return makeBody('standard',p,{left:sole,right:sole})
}
/** Read a loaded three-vrm avatar: humanoid rest positions and the sole of the skin that follows each foot. */
export function bodyFromVrm(vrm,name='avatar'){
 const old=vrm.meta?.metaVersion==='0',flip=v=>old?v.set(-v.x,v.y,-v.z):v,pos={}
 const nodes=vrm.humanoid.normalizedHumanBones,rest={}
 // Rest translations only: independent of whatever pose the avatar holds right now.
 const world=b=>{if(rest[b])return rest[b];const n=nodes[b]?.node;if(!n)return null;let p=PARENT[b];while(p&&!nodes[p]?.node)p=PARENT[p]
  const o=n.position.clone();if(b==='hips')o.fromArray(vrm.humanoid.normalizedRestPose.hips.position);return rest[b]=p?o.add(world(p)):o}
 for(const b of ORDER){const w=world(b);if(w)pos[b]=flip(w.clone())}
 const sole={},raw=vrm.humanoid.humanBones,name2=new Map(ORDER.filter(b=>raw[b]?.node).map(b=>[raw[b].node,b])),skin={},v=v3()
 // Skin points in the rest pose, grouped by the humanoid bone that holds them most: bone space → rest
 // world through the humanoid rest matrices three-vrm keeps. Hair, tails and skirts on their own bones stay out.
 const rot=vrm.humanoid._normalizedHumanBones?._boneRotations,par=vrm.humanoid._normalizedHumanBones?._parentWorldRotations
 let top=pos.head.y
 vrm.scene.traverse(o=>{if(!o.isSkinnedMesh)return
  const g=o.geometry,P=g.getAttribute('position'),I=g.getAttribute('skinIndex'),W=g.getAttribute('skinWeight'),B=o.skeleton.bones,inv=o.skeleton.boneInverses
  if(!P||!I||!W)return
  for(let i=0;i<P.count;i++){let b=0,w=0;for(let j=0;j<4;j++){const x=W.getComponent(i,j);if(x>w){w=x;b=I.getComponent(i,j)}}
   const n=name2.get(B[b]);if(!n||w<.5||!par?.[n])continue
   v.fromBufferAttribute(P,i).applyMatrix4(o.bindMatrix).applyMatrix4(inv[b]).applyQuaternion(par[n].clone().multiply(rot[n]))
   const q=flip(v.clone()).add(pos[n]);(skin[n]??=[]).push(q);if(n==='head')top=Math.max(top,q.y)}
 })
 for(const s of ['left','right']){
  const out=[...(skin[s+'Foot']??[]),...(skin[s+'Toes']??[])];if(out.length<20)continue
  const a=pos[s+'Foot'],y=Math.min(...out.map(p=>p.y)),low=out.filter(p=>p.y<y+.02*(pos.hips.y/.9))
  sole[s]={y:y-a.y,heel:Math.min(...low.map(p=>p.z))-a.z,toe:Math.max(...low.map(p=>p.z))-a.z}
 }
 const body=makeBody(name,pos,sole.left&&sole.right?sole:null);body.shape=shapeOf(body,pos,skin,top);return body
}
/** What the skin asks of the pose: room under the seat, room beside the body for a hanging arm, depth of the belly. */
function shapeOf(body,pos,skin,top){
 const trunk=['hips','spine','chest','upperChest'].flatMap(b=>skin[b]??[]),legs=['leftUpperLeg','rightUpperLeg'].flatMap(b=>skin[b]??[]);if(trunk.length<50)return {top}
 const nth=(a,k)=>a.sort((x,y)=>x-y)[Math.round((a.length-1)*k)]??0,arm=body.arms.left.upper+body.arms.left.fore,reach=arm*1.3,sh=pos.leftUpperArm,thick=.035*arm/.475
 const out=[...trunk,...legs].flatMap(p=>{const dx=Math.abs(p.x)-sh.x,dy=sh.y-p.y,d=Math.hypot(dx,dy);return dy<.35*arm||d>reach||Math.abs(p.z-sh.z)>.12*arm/.475?[]:[Math.atan2(dx,dy)+Math.asin(Math.min(1,thick/d))]})
 const mid=trunk.filter(p=>Math.abs(p.x)<sh.x&&Math.abs(sh.y-body.arms.left.upper-p.y)<.3*body.arms.left.upper).map(p=>p.z-pos.hips.z)
 return {top,belly:pos.hips.y-nth(trunk.map(p=>p.y),.01),out:out.length?nth(out,.98)/DEG:0,front:mid.length?nth(mid,.98):0,thick}
}
// Segment mass fractions and centres (proximal → distal), rounded from the commonly tabulated adult values.
const MASS=[['hips','spine',.142,.4],['spine','top',.139,.5],['top','neck',.170,.45],['head',null,.076,0]]
for(const s of ['left','right'])MASS.push([s+'UpperArm',s+'LowerArm',.027,.45],[s+'LowerArm',s+'Hand',.016,.44],[s+'Hand',null,.006,0],[s+'UpperLeg',s+'LowerLeg',.123,.41],[s+'LowerLeg',s+'Foot',.045,.44],[s+'Foot',s+'Toes',.014,.4])
/** World positions and rotations of every bone, and the centre of mass, for {hips, q}. */
export function forward(body,pose,core=false){
 const p={},r={}
 for(const b of core?body.core:body.order){const {parent,offset}=body.bones[b],l=pose.q[b]
  if(!parent){p[b]=pose.hips.clone();r[b]=l?l.clone():new Quaternion();continue}
  p[b]=offset.clone().applyQuaternion(r[parent]).add(p[parent]);r[b]=l?r[parent].clone().multiply(l):r[parent].clone()}
 // `top` is the highest rib-cage bone this avatar has; upperChest and chest are optional in VRM.
 let m=0;const com=v3(),top=p.upperChest??p.chest??p.spine,at=b=>b==='top'?top:p[b]
 for(const [a,b,w,f] of MASS){const A=at(a),B=b?at(b):null;if(!A)continue
  const c=B?A.clone().lerp(B,f):a==='head'?A.clone().add(v3(0,.09*(body.leg/.8),.01).applyQuaternion(r[a])):A
  com.addScaledVector(c,w);m+=w}
 return {p,r,com:com.divideScalar(m)}
}

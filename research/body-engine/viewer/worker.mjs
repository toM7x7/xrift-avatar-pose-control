// Plans, audits and measures off the page's thread, so that playback never stutters while a slider moves.
import {ADULT_LEG,forward} from '../../../src/body/body.mjs'
import {MOVES,planMove} from '../../../src/body/moves.mjs'
import {audit} from '../../../src/body/audit.mjs'
import {armSpeeds,legAngles,refAt,vertical} from '../../../src/body/measure.mjs'
import {readVrma,wear,writeVrma} from '../../../src/body/vrma.mjs'
import {Quaternion,Vector3} from 'three'
import reference from '../data/gait-reference.json'
import calibration from '../data/calibration.json'
import crouch from './assets/crouch-v1.json'
import {pack,unpackBody} from './clip.mjs'
const thin=(a,n=240)=>a.length<=n?a:Array.from({length:n+1},(_,i)=>a[Math.round(i/n*(a.length-1))])
const oldClip=()=>({speed:crouch.speed,duration:crouch.duration,frames:crouch.frames.map(a=>({hips:new Vector3(a[0],a[1],a[2]),q:Object.fromEntries(crouch.names.map((n,i)=>[n,new Quaternion(...a.slice(3+i*4,7+i*4))]))}))})
/** Contact times of the left foot, found by the audit rather than taken from the plan. */
const leftSteps=a=>{const c=a.contact.left,n=c.length;for(let i=0;i<n;i++)if(c[i]&&!c[(i+n-1)%n]){let k=0;while(c[(i+k)%n])k++;if(k>.2*n)return i/n}return 0}
function charts(move,plan,a){
 if(MOVES[move].kind==='gait'){const v=plan.speed*Math.sqrt(ADULT_LEG/plan.body.leg),ref=move==='walk'&&!plan.p?.crouch?refAt(reference.walk,v):null,one=legAngles(plan);for(const j of ['hip','knee','ankle'])one[j]=one[j].map(x=>x+calibration.zero[j])
  return {type:'gait',start:plan.steps.find(s=>s.side==='left').t0/plan.duration,cycle:1/plan.strides,series:one,ref,speed:v}}
 if(['jump','double','moon'].includes(move))return {type:'jump',series:Object.fromEntries(Object.entries(vertical(plan)).map(([k,v])=>[k,thin(v)])),air:thin(a.contact.left.map((l,i)=>!l&&!a.contact.right[i]))}
 return {type:'arm',series:Object.fromEntries(Object.entries(armSpeeds(plan)).map(([k,v])=>[k,thin(v)])),lead:[plan.spec.time.start-.1,plan.spec.time.start+plan.spec.time.rise+.35]}
}
/** How high the hands or the head ever get, in heights of the standing body, so that the camera can leave room. */
const topOf=plan=>{const B=plan.body,H=B.headY*1.12;let y=H;for(let i=0;i<plan.frames.length;i+=4){const F=forward(B,plan.frames[i],true);for(const s of ['left','right'])y=Math.max(y,F.p[s+'Hand'].y+.11*H);y=Math.max(y,F.p.head.y+H-B.headY+.04*H)}return y/H}
let last=null
onmessage=({data:{id,type,move,values,body,promise}})=>{try{
 if(type==='save'){const b=writeVrma({body:last.body,frames:last.frames,duration:last.duration,name:move,fps:60});return postMessage({id,bytes:b},[b.buffer])}
 const B=unpackBody(body);let plan,a
 if(type==='old'){const c=oldClip(),own=unpackBody({name:'own',rest:crouch.rest});const k=B.hips.y/own.hips.y;plan={...wear({...c,body:own},B)};a=audit(plan,{speed:crouch.speed});const z=leftSteps(a),L=legAngles({...plan,strides:1,steps:[{side:'left',t0:z*plan.duration}]});for(const j of ['hip','knee','ankle'])L[j]=L[j].map(x=>x+calibration.zero[j])
  const out=pack(plan,{speed:crouch.speed});return postMessage({id,clip:out,audit:{findings:a.findings,contact:a.contact,pass:a.pass},start:z,series:L,scale:k},[out.data.buffer])}
 plan=planMove(B,move,values,{promise});a=audit(plan);last=plan
 const out=pack(plan,{pressure:plan.pressure&&{x:Float32Array.from(plan.pressure.x),z:Float32Array.from(plan.pressure.z)}})
 postMessage({id,clip:out,audit:{findings:a.findings,contact:a.contact,pass:a.pass,metrics:a.metrics},chart:charts(move,plan,a),leg:B.leg,top:topOf(plan)},[out.data.buffer])
}catch(e){postMessage({id,error:e.message})}}

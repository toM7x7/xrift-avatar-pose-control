// Contact sheets for looking at the motion: window.sheet({avatar, spec, views, phases}) → one image.
import {Stage,Actor,loadAvatar} from './stage.mjs'
import {mannequin} from './mannequin.mjs'
import {packBody} from './clip.mjs'
import {planGait,sample} from '../../../src/body/gait.mjs'
import {gaitSpec} from '../../../src/body/styles.mjs'
import {planStand} from '../../../src/body/stand.mjs'
import {JUMPS,WAVES} from '../../../src/body/wave.mjs'
import {audit} from '../../../src/body/audit.mjs'
import {readVrma,wear} from '../../../src/body/vrma.mjs'
const cache=new Map(),get=async n=>{if(!cache.has(n))cache.set(n,n==='clay'?fetch('./assets/mannequin.json').then(r=>r.json()).then(d=>mannequin(d)):loadAvatar('/vrm/'+n,n));return cache.get(n)}
let stage
window.sheet=async({avatar,spec,views,phases,w=360,h=520,label=''})=>{
 stage??=new Stage(document.getElementById('c'),{width:w,height:h});stage.size(w,h)
 for(const a of stage.actors??[])stage.scene.remove(a.group)
 const actor=new Actor(stage,await get(avatar));stage.actors=[actor]
 if(spec.style)spec=gaitSpec(spec.style,spec);if(spec.similar){const k=Math.sqrt(actor.body.leg/.84);spec={...spec,speed:spec.similar*k,...(spec.stride?{stride:spec.stride*k}:{})}}
 const plan=spec.vrma?{...wear(readVrma(Uint8Array.from(atob(spec.vrma),c=>c.charCodeAt(0)),{fps:240}),actor.body),speed:spec.speed??0}:spec.wave?planStand(actor.body,{...WAVES,...JUMPS}[spec.wave]):planGait(actor.body,spec),o=document.getElementById('o'),H=Math.max(actor.body.headY*1.12,(actor.body.shape?.top??0)*1.02)*(spec.zoom??(spec.wave?1.16:1))
 o.width=w*phases.length;o.height=h*views.length+30;const g=o.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,o.width,o.height);g.font='18px sans-serif';g.fillStyle='#222'
 g.fillText(label||JSON.stringify(spec),8,21)
 for(const [r,v] of views.entries())for(let [i,u] of phases.entries()){
  const z=plan.speed*u*plan.duration;if(spec.wave)u=(spec.from??0)+((spec.to??1)-(spec.from??0))*u;actor.place(0,z)
  const p=sample(plan,u*plan.duration);actor.pose(p,0);actor.settle();actor.pose(p,0)
  const d=(v.d??4.2)*H/1.6,a=v.yaw*Math.PI/180,cy=(v.y??.5)*H,t=(v.t??.46)*H;stage.look([Math.sin(a)*d,cy,z+Math.cos(a)*d],[0,t,z],v.fov??26);stage.aim(actor.group.position)
  stage.render();g.drawImage(stage.renderer.domElement,i*w,30+r*h);g.fillStyle='#345';g.fillText(spec.wave?(u*plan.duration).toFixed(2)+' s':(u*100).toFixed(0)+'%',i*w+8,30+r*h+22)
 }
 return {w:o.width,h:o.height,url:o.toDataURL('image/jpeg',.9),foot:actor.body.legs.left.heel.toArray().concat(actor.body.legs.left.tip.toArray(),actor.body.legs.left.ball.toArray()),leg:actor.body.leg,T:plan.duration,over:plan.maxOver??0}
}
/** Audit every clip on one avatar, each gait at the speed that suits its leg length. */
window.auditBody=async file=>{const b=(await get(file)).body,k=Math.sqrt(b.leg/.84),clips=[]
 const add=(id,plan)=>{const a=audit(plan);clips.push({id,pass:a.pass,bad:a.findings.filter(f=>f.state==='broken').map(f=>f.rule+' '+f.value)})}
 for(const id of ['walk','crouchRun','sneak']){const g=gaitSpec(id);add(id,planGait(b,{...g,speed:g.speed*k,...(g.stride?{stride:g.stride*k}:{})}))}
 for(const id in {...WAVES,...JUMPS})add(id,planStand(b,{...WAVES,...JUMPS}[id]))
 return {leg:b.leg,clips}}
/** The measurements the engine reads off an avatar. They describe a private file: keep them out of the repository. */
window.bodyOf=async file=>packBody((await get(file)).body)
window.ready=true

import {MeshBasicMaterial,Mesh,SphereGeometry,CircleGeometry,CylinderGeometry,Quaternion,Vector3,Group} from 'three'
import {Stage,Actor,loadAvatar} from './stage.mjs'
import {mannequin} from './mannequin.mjs'
import {GROUPS,MOVES,start} from '../../../src/body/moves.mjs'
import {ADULT_LEG,standardBody} from '../../../src/body/body.mjs'
import {chart} from './chart.mjs'
import {packBody,read,unpackBody} from './clip.mjs'
import clay from './assets/mannequin.json'
import crouch from './assets/crouch-v1.json'
import PlanWorker from './worker.mjs?worker&inline'

const $=id=>document.getElementById(id),BLUE='#2f7dbd',GRAY='#8a94a3',add=(p,n,cls,t)=>{const e=document.createElement(n);if(cls)e.className=cls;if(t!==undefined)e.textContent=t;p.append(e);return e}
const worker=new PlanWorker(),waiting=new Map();let ticket=0;worker.onmessage=({data})=>{waiting.get(data.id)?.(data);waiting.delete(data.id)}
const ask=m=>new Promise((ok,no)=>{const id=++ticket;waiting.set(id,d=>d.error?no(new Error(d.error)):ok(d));worker.postMessage({...m,id})})
const say=t=>{$('message').textContent=t??'';$('message').hidden=!t}

// --- stage --------------------------------------------------------------------------------------------------
const phone=matchMedia('(max-width:960px)').matches,stage=new Stage($('c'),{shadow:phone?1024:2048,reach:2.4}),GREY={trunk:'#c9ced6',left:'#aab2be',right:'#aab2be'}
const clayActor=()=>new Actor(stage,mannequin(clay)),fitted=(tint)=>new Actor(stage,mannequin(clay,{tint,fit:unpackBody({name:'fit',rest:crouch.rest})}))
const S={move:'walk',values:{},promise:true,compare:false,marks:false,t:0,rate:1,playing:!matchMedia('(prefers-reduced-motion:reduce)').matches,view:null,actor:clayActor(),other:null,vrm:null,clip:null,old:null,from:null,mix:1,walkZ:0,top:1}
const marks=new Group(),dot=new Mesh(new SphereGeometry(.022,24,16),new MeshBasicMaterial({color:'#172238',depthTest:false,transparent:true})),drop=new Mesh(new CylinderGeometry(.0035,.0035,1,8),new MeshBasicMaterial({color:'#172238',transparent:true,opacity:.5,depthTest:false})),press=new Mesh(new CircleGeometry(.035,32),new MeshBasicMaterial({color:'#c0332c',depthTest:false,transparent:true,opacity:.85}));press.rotation.x=-Math.PI/2;for(const m of [dot,drop,press]){m.renderOrder=5;marks.add(m)}stage.scene.add(marks)
const VIEWS={three:['斜め',38,.5,4.6],side:['横',90,.47,4.5],front:['正面',0,.5,4.5],feet:['足もと',90,.1,1.75]},cam={yaw:38,lift:4,dist:4.6,y:.5,to:null}
for(const k in VIEWS){const b=add($('views'),'button','',VIEWS[k][0]);b.onclick=()=>look(k);b.dataset.k=k}
function look(k,jump){const [,yaw,y,d]=VIEWS[k];S.view=k;cam.to={yaw,y,dist:d,lift:k==='feet'?3:5};if(jump){Object.assign(cam,cam.to);cam.to=null}for(const b of $('views').children)b.setAttribute('aria-pressed',b.dataset.k===k)}
{// drag to turn, wheel or pinch to come closer
 const c=$('c'),P=new Map();let gap=0
 c.addEventListener('pointerdown',e=>{P.set(e.pointerId,e);c.setPointerCapture(e.pointerId);cam.to=null})
 c.addEventListener('pointermove',e=>{const a=P.get(e.pointerId);if(!a)return;P.set(e.pointerId,e);if(P.size===2){const [p,q]=[...P.values()],g=Math.hypot(p.clientX-q.clientX,p.clientY-q.clientY);if(gap)cam.dist=Math.min(9,Math.max(1,cam.dist*gap/g));gap=g;return}cam.yaw-=(e.clientX-a.clientX)*.35;if(e.pointerType==='mouse')cam.lift=Math.min(70,Math.max(-2,cam.lift+(e.clientY-a.clientY)*.25));for(const b of $('views').children)b.setAttribute('aria-pressed',false)})
 for(const n of ['pointerup','pointercancel'])c.addEventListener(n,e=>{P.delete(e.pointerId);gap=0})
 c.addEventListener('wheel',e=>{e.preventDefault();cam.to=null;cam.dist=Math.min(9,Math.max(1,cam.dist*Math.exp(e.deltaY*.0012)))},{passive:false})
}
const size=()=>{const r=$('c').parentElement.getBoundingClientRect();stage.size(r.width,r.height,Math.min(2,devicePixelRatio))};new ResizeObserver(size).observe($('c').parentElement);size()

// --- the list of movements and the few knobs each one has ---------------------------------------------------
for(const [name,ids] of GROUPS){const r=add($('moves'),'div','row');add(r,'b','',name);const c=add(r,'div','chips');for(const id of ids){const b=add(c,'button','',MOVES[id].spec.label);b.dataset.move=id;b.onclick=()=>{setPlay(true);choose(id)}}}
const shown=(knob,v)=>{if(knob.leg)v*=knob.leg*(S.actor.body.leg);else if(knob.path==='speed')v*=Math.sqrt(S.actor.body.leg/ADULT_LEG);else if(knob.of)v/=knob.of;if(knob.sign)v=v*knob.sign||0;const d=knob.leg?0:knob.of?0:knob.step<.1?2:knob.step<1?1:0;return (knob.add&&v>0?'+':'')+v.toFixed(d)+(/^[a-zA-Z]/.test(knob.unit)?' ':'')+knob.unit}
function controls(){
 const m=MOVES[S.move],box=$('sliders'),sw=$('switches');box.replaceChildren();sw.replaceChildren();$('why').textContent=`「${m.spec.label}」に効くものだけ`
 for(const knob of m.knobs){const l=add(box,'label','slider');add(l,'span','',knob.label);const i=add(l,'input');Object.assign(i,{type:'range',min:knob.min,max:knob.max,step:knob.step});i.value=S.values[knob.path]??start(S.move,knob);const o=add(l,'output','',shown(knob,+i.value));i.oninput=()=>{S.values[knob.path]=+i.value;o.textContent=shown(knob,+i.value);replan()}}
 const tick=(t,on,f)=>{const l=add(sw,'label','switch'),i=add(l,'input');i.type='checkbox';i.checked=on;add(l,'span','',t);i.onchange=()=>f(i.checked)}
 if(m.old)tick('前の版（crouch-walk 0.1.0）と並べる',S.compare,async v=>{S.compare=v;await bodies();replan(true)})
 const why=Object.values(m.spec.contract??{})[0];if(why)tick(`規則を外す約束をつける（${why}）`,S.promise,v=>{S.promise=v;replan(true)})
 tick('重心と足の圧力を表示',S.marks,v=>{S.marks=v})
 const r=add(sw,'button','reset','調整を元に戻す');r.style.justifySelf='start';r.onclick=()=>{S.values={};controls();replan(true)}
}
async function choose(id){S.move=id;S.values={};S.promise=true;if(!MOVES[id].old)S.compare=false;history.replaceState(null,'','#'+id);for(const b of $('moves').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.move===id);await bodies();controls();replan(true,true)}
/** Who is on stage: one figure, or two of the same build when the published clip stands beside the new one. */
async function bodies(){
 const want=S.vrm?'vrm'+(S.compare?2:1):S.compare?'fit2':'clay';if(want===S.cast)return;for(const a of [S.actor,S.other])if(a)stage.scene.remove(a.group);S.other=null
 if(S.vrm){S.actor=new Actor(stage,S.vrm.avatar);if(S.compare){S.vrm.twin??=await loadAvatar(S.vrm.bytes.slice(0),S.vrm.name);S.other=new Actor(stage,S.vrm.twin)}}
 else if(S.compare){S.actor=fitted();S.other=fitted(GREY)}else S.actor=clayActor()
 S.cast=want;S.clip=S.old=S.from=null;$('names').hidden=!S.compare
}
// --- plan, audit, chart ---------------------------------------------------------------------------------------
let busy=false,again=false,graph=null
async function replan(now,restart){if(busy){again=[now,restart];return}busy=true
 try{const body=packBody(S.actor.body),move=S.move,cast=S.cast,r=await ask({type:'plan',move,values:S.values,promise:S.promise,body});if(cast===S.cast&&S.compare&&!S.old)S.old=await ask({type:'old',body})
  if(move===S.move&&cast===S.cast){const u=S.clip?S.t/S.clip.duration:0;S.from=S.pose?{hips:S.pose.hips.clone(),q:Object.fromEntries(Object.entries(S.pose.q).map(([k,q])=>[k,q.clone()]))}:null;S.mix=S.from?0:1;S.clip=r.clip;S.r=r;S.t=restart?0:u*r.clip.duration;report();say()}
 }catch(e){say('この設定では計算できませんでした：'+e.message)}
 busy=false;if(again){const a=again;again=false;replan(...a)}}
const MARK={ok:['✓','合格'],broken:['×','破綻'],declared:['約','約束どおり'],unused:['–','使わない約束']}
function report(){
 const {audit,chart:c}=S.r,m=MOVES[S.move],old=S.compare?S.old.audit:null,w=$('who');w.replaceChildren(m.spec.label);add(w,'small','',(m.spec.note&&m.spec.note!=='基準'?m.spec.note:'')+(m.fixed&&S.clip.speed<1.9?`（この体の大きさでは ${S.clip.speed.toFixed(2)} m/s）`:''))
 const box=$('audit');box.replaceChildren();const n=audit.findings.filter(f=>f.state==='broken').length,p=audit.findings.filter(f=>f.state==='declared').length
 const tell=(n,p)=>n?`${audit.findings.length} 項目のうち ${n} 項目が破綻しています`:p?`破綻はありません（${p} 項目は約束どおりに規則を外しています）`:`${audit.findings.length} 項目すべて合格です`;add(box,'p','sum',old?`前の版は ${tell(old.findings.filter(f=>f.state==='broken').length,0)}。新しい版は ${tell(n,p)}。`:tell(n,p)+'。')
 const t=add(box,'table'),h=add(t,'tr');add(h,'th','','見ること');if(old)add(h,'th','','前の版');add(h,'th','',old?'新しい版':'結果')
 const cell=(tr,f)=>{const d=add(tr,'td'),s=add(d,'span','state '+f.state);add(s,'i','',MARK[f.state][0]);s.append(MARK[f.state][1]);if(old)add(d,'small','',f.value)}
 audit.findings.forEach((f,i)=>{const tr=add(t,'tr'),d=add(tr,'td','',f.label);if(!old&&(f.value||f.reason))add(d,'small','',[f.value,f.state==='declared'?`約束：${f.reason}`:''].filter(Boolean).join('　'));if(old)cell(tr,old.findings[i]);cell(tr,f)})
 // foot contact beside the time line
 const svg=$('feet'),N=audit.contact.left.length;svg.setAttribute('viewBox','0 0 1000 24');svg.setAttribute('preserveAspectRatio','none');svg.replaceChildren();const bar=(k,y,col)=>{const a=audit.contact[k];for(let i=0;i<N;){if(!a[i]){i++;continue}let j=i;while(j<N&&a[j])j++;const e=document.createElementNS('http://www.w3.org/2000/svg','rect');for(const [q,v] of Object.entries({x:i/N*1000,width:(j-i)/N*1000,y,height:8,fill:col}))e.setAttribute(q,v);svg.append(e);i=j}};bar('left',2,'#6fa3cf');bar('right',13,'#e59463')
 // chart
 const T=S.clip.duration,sec=[...Array(Math.floor(T)+1).keys()].map(s=>[s/T,s+(s===0?' 秒':'')]),seekTo=f=>u=>{S.t=f(u);S.mix=1}
 if(c.type==='gait'){const names={hip:'股関節の曲げ',knee:'膝の曲げ',ankle:'足首（上が背屈）'},o=S.compare?S.old.series:null;$('chart-title').textContent='左脚の関節角';$('chart-note').textContent=c.ref?`左足が着いてから次に着くまで。帯は健康な成人を測った公開データの平均 ± 2 標準偏差（${c.speed.toFixed(2)} m/s 相当）。脚の数値は 0.8・1.2・1.6 m/s の平均に合わせて決めています。`:'左足が着いてから次に着くまで。'+(S.move==='walk'?'':'この動きには比べられる公開データがありません。')
  graph=chart($('chart'),{panels:['hip','knee','ankle'].map(j=>({name:names[j],unit:'°',band:c.ref?.[j],lines:[...(o?[{y:o[j],color:GRAY,label:'前の版'}]:[]),{y:c.series[j],color:BLUE,label:o?'新しい版':''}]})),x:{name:'1 周期',ticks:[[0,'0%'],[.5,'50%'],[1,'100%']],label:u=>'1 周期の '+(u*100).toFixed(0)+'%'},legend:o?[{color:GRAY,label:'前の版'},{color:BLUE,label:'新しい版'}]:c.ref?[{color:BLUE,label:'この動き'},{area:true,label:'公開データ'}]:[],onSeek:seekTo(u=>(c.start+u*c.cycle)*T)});graph.at=u=>(u-c.start)/c.cycle}
 else if(c.type==='arm'){const names={shoulder:'上腕',elbow:'前腕',wrist:'手首'},hi=Math.max(...Object.values(c.series).flat());$('chart-title').textContent='右腕の動く速さ';$('chart-note').textContent='関節ごとの回る速さ。黒い点は腕を上げるときの頂点で、上腕・前腕・手首の順の遅れが分かります。'
  graph=chart($('chart'),{panels:Object.keys(names).map(j=>{const y=c.series[j],n=y.length-1,a=Math.max(0,Math.round(c.lead[0]/T*n)),b=Math.min(n,Math.round(c.lead[1]/T*n));let i=a;for(let k=a;k<=b;k++)if(y[k]>y[i])i=k;return {name:names[j],unit:'°/秒',include:[0,hi],lines:[{y,color:BLUE}],mark:{u:i/n,v:y[i],text:(i/n*T).toFixed(2)+' 秒'}}}),x:{name:'時刻',ticks:sec,label:u=>(u*T).toFixed(2)+' 秒'},onSeek:seekTo(u=>u*T)});graph.at=u=>u}
 else {const n=c.air.length,sh=[];for(let i=0;i<n;){if(!c.air[i]){i++;continue}let j=i;while(j<n&&c.air[j])j++;sh.push([i/(n-1),Math.min(1,j/(n-1))]);i=j}
  $('chart-title').textContent='重心の高さと、下から押す力';$('chart-note').textContent='灰色は両足が床から離れている間。ここで力が 0 でなければ、床のない所で何かが体を押しています。'
  graph=chart($('chart'),{shade:sh,panels:[{name:'重心の高さ（立った位置から）',unit:' cm',lines:[{y:c.series.height,color:BLUE}]},{name:'下から押す力',unit:' 倍',digits:1,include:[0],lines:[{y:c.series.push,color:BLUE}]}],x:{name:'時刻',ticks:sec,label:u=>(u*T).toFixed(2)+' 秒'},onSeek:seekTo(u=>u*T)});graph.at=u=>u}
}
// --- time -----------------------------------------------------------------------------------------------------
const ICON={play:'<svg viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z"/></svg>',stop:'<svg viewBox="0 0 16 16"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>'},setPlay=v=>{S.playing=v;$('play').innerHTML=v?ICON.stop:ICON.play;$('play').setAttribute('aria-label',v?'止める':'再生')}
$('play').onclick=()=>setPlay(!S.playing);$('seek').oninput=()=>{setPlay(false);S.t=+$('seek').value*S.clip.duration;S.mix=1}
addEventListener('keydown',e=>{if(e.code==='Space'&&!/INPUT|BUTTON|SUMMARY/.test(e.target.tagName)){e.preventDefault();setPlay(!S.playing)}})
for(const r of [1,.5,.25]){const b=add($('rate'),'button','',r===1?'1×':r===.5?'½×':'¼×');b.setAttribute('aria-label',`再生の速さ ${r} 倍`);b.setAttribute('aria-pressed',r===1);b.onclick=()=>{S.rate=r;for(const o of $('rate').children)o.setAttribute('aria-pressed',o===b)}}
const bufA={hips:new Vector3(),com:new Vector3(),q:{}},bufB={hips:new Vector3(),com:new Vector3(),q:{}},right=new Vector3()
function draw(dt){
 const c=S.clip;if(!c)return;if(S.playing)S.t=(S.t+dt*S.rate)%c.duration
 const p=S.pose=read(c,S.t,bufA);if(S.mix<1&&S.from){S.mix=Math.min(1,S.mix+dt/.3);const e=S.mix*S.mix*(3-2*S.mix);p.hips.lerpVectors(S.from.hips,p.hips,e);for(const k in p.q)if(S.from.q[k])p.q[k].slerpQuaternions(S.from.q[k],p.q[k].clone(),e)}
 S.walkZ=(S.walkZ+(S.playing?dt*S.rate:0)*c.speed)%1
 const z=c.speed?(S.playing?S.walkZ:S.walkZ):0,H=S.actor.body.headY*1.12,f=H/1.6;if(cam.to){const k=1-Math.exp(-dt*9);for(const n in cam.to)cam[n]+=(cam.to[n]-cam[n])*k;if(Math.abs(cam.to.yaw-cam.yaw)<.05&&Math.abs(cam.to.dist-cam.dist)<.005)cam.to=null}
 const a=cam.yaw*Math.PI/180,l=cam.lift*Math.PI/180;right.set(Math.cos(a),0,-Math.sin(a))
 S.top+=((S.r.top??1)-S.top)*(1-Math.exp(-dt*7));const room=cam.dist<2.4?0:Math.max(0,S.top-1.08),sep=S.compare?.5*f:0,wide=Math.max(1,(S.compare?1.05:.62)/stage.camera.aspect*(cam.dist<2.4?.6:1)),low=!S.compare&&cam.dist>=2.4&&stage.renderer.domElement.clientHeight<480?1:0,d=cam.dist*f*wide*(1+.17*low)*(1+.8*room),ty=(cam.y+.055*low+.5*room)*H // a low picture keeps room for the title above the head
 S.actor.place(right.x*sep,z+right.z*sep);S.actor.pose(p,Math.min(dt,.05)*(S.playing?S.rate:0))
 if(S.other&&S.old){const q=read(S.old.clip,((S.t/c.duration-S.r.chart.start)+S.old.start+1)*S.old.clip.duration,bufB);S.other.place(-right.x*sep,z-right.z*sep);S.other.pose(q,Math.min(dt,.05)*(S.playing?S.rate:0))}
 stage.look([Math.sin(a)*Math.cos(l)*d,Math.max(.03,ty+Math.sin(l)*d),z+Math.cos(a)*Math.cos(l)*d],[0,ty,z],26);stage.aim(new Vector3(0,0,z))
 marks.visible=S.marks&&!!c.pressure;if(marks.visible){marks.position.copy(S.actor.group.position);dot.position.copy(p.com);drop.position.set(p.com.x,p.com.y/2,p.com.z);drop.scale.y=p.com.y;const i=Math.floor(S.t/c.duration*c.pressure.x.length)%c.pressure.x.length;press.position.set(c.pressure.x[i],.004,c.pressure.z[i]);press.visible=S.r.audit.contact.left[Math.floor(S.t/c.duration*S.r.audit.contact.left.length)]||S.r.audit.contact.right[Math.floor(S.t/c.duration*S.r.audit.contact.right.length)]}
 if(S.compare)for(const [i,o] of [[0,S.other],[1,S.actor]])if(o){right.setFromMatrixPosition(o.group.matrixWorld).project(stage.camera);$('names').children[i].style.left=(right.x*.5+.5)*100+'%'}
 stage.render();const u=S.t/c.duration;if(document.activeElement!==$('seek')||S.playing)$('seek').value=u;$('clock').textContent=S.t.toFixed(2)+' / '+c.duration.toFixed(2)+' 秒';graph?.play(graph.at(u))
}
// --- files ------------------------------------------------------------------------------------------------------
const open=async file=>{if(!file)return;say('読み込んでいます');try{const bytes=await file.arrayBuffer(),avatar=await loadAvatar(bytes.slice(0),file.name);S.vrm={bytes,avatar,name:file.name};S.cast='';S.values={};await bodies();controls();await replan(true,true);say()}catch(e){say('この VRM は読み込めませんでした：'+e.message)}}
$('load').onclick=()=>$('file').click();$('file').onchange=e=>open(e.target.files[0]);addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();open(e.dataTransfer.files[0])})
$('save').onclick=async()=>{const r=await ask({type:'save',move:S.move}),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([r.bytes],{type:'model/gltf-binary'}));a.download=S.move+'.vrma';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}

setPlay(S.playing);look('three',true);const q=location.hash.slice(1);await choose(MOVES[q]?q:'walk')
let before=performance.now();const loop=now=>{const dt=Math.min(.1,(now-before)/1000);before=now;draw(dt);requestAnimationFrame(loop)};requestAnimationFrame(loop)
window.app={S,cam,look,choose,draw,replan};window.ready=true

// The comparison film, drawn frame by frame: window.film.open(scene, scale) then window.film.shoot(i) → JPEG to /frame.
import {Vector3,Group,Mesh,MeshBasicMaterial,SphereGeometry,CylinderGeometry,CircleGeometry} from 'three'
import {Stage,Actor} from './stage.mjs'
import {mannequin} from './mannequin.mjs'
import {MOVES,planMove} from '../../../src/body/moves.mjs'
import {ADULT_LEG,forward,standardBody} from '../../../src/body/body.mjs'
import {audit} from '../../../src/body/audit.mjs'
import {legAngles,refAt,vertical} from '../../../src/body/measure.mjs'
import {sample} from '../../../src/body/gait.mjs'
import {unpackBody} from './clip.mjs'
import {bakeVrma} from '../../../src/authoring/bake-vrma.mjs'
import {readVrma} from '../../../src/body/vrma.mjs'
import crouchWalk from '../../../specs/crouch-walk.v1.json'
import {Quaternion} from 'three'
import clay from './assets/mannequin.json'
import crouch from './assets/crouch-v1.json'
import reference from '../data/gait-reference.json'
import calibration from '../data/calibration.json'
const W=1920,H=1080,INK='#172238',MUTED='#55637b',BLUE='#2f7dbd',GRAY='#8a94a3',RED='#c0332c',GOOD='#1b7f4b',MEANT='#6a4ce2',PAPER='#e9edf0',FONT='"Yu Gothic UI","Noto Sans JP",sans-serif'
const o=document.getElementById('o'),g=o.getContext('2d'),stage=new Stage(document.getElementById('g'),{shadow:4096,ink:PAPER,reach:2}),D=Math.PI/180
let K=1,S=null
const GREY={trunk:'#c9ced6',left:'#aab2be',right:'#aab2be'},std=standardBody(),fit=unpackBody({name:'fit',rest:crouch.rest})
const figure=(opt={})=>{const a=new Actor(stage,mannequin(clay,opt));a.group.visible=false;return a}
const old={body:fit,duration:crouch.duration,speed:2,frames:crouch.frames.map(a=>({hips:new Vector3(a[0],a[1],a[2]),q:Object.fromEntries(crouch.names.map((n,i)=>[n,new Quaternion(...a.slice(3+i*4,7+i*4))]))}))}
const text=(s,x,y,size,{color=INK,weight=400,align='left'}={})=>{g.font=`${weight} ${size}px ${FONT}`;g.fillStyle=color;g.textAlign=align;g.textBaseline='alphabetic';g.fillText(s,x,y)}
const head=(t,s)=>{text(t,64,96,42,{weight:700});if(s)text(s,64,140,25,{color:MUTED})}
/** Draw one camera view of the given figures into a rectangle of the film. */
function view(x,y,w,h,actors,{yaw,lift=5,dist=4.6,look=.5,at=[0,0],fov=26,body=std,extra}){for(const c of stage.scene.children)if(c.isGroup)c.visible=false;for(const a of actors)a.group.visible=true;if(extra)extra.visible=true
 stage.size(Math.round(w*K),Math.round(h*K));const Hh=body.headY*1.12,d=dist*Hh/1.6,a=yaw*D,l=lift*D,t=look*Hh;stage.scene.fog.near=d+4.5;stage.scene.fog.far=d+19.5;stage.look([at[0]+Math.sin(a)*Math.cos(l)*d,t+Math.sin(l)*d,at[1]+Math.cos(a)*Math.cos(l)*d],[at[0],t,at[1]],fov);stage.aim(new Vector3(at[0],0,at[1]));stage.render();g.drawImage(stage.renderer.domElement,x,y,w,h)}
function lines(x,y,w,h,{name,unit='',lo,hi,step,series,band,u,shade=[],zero}){const X=v=>x+v*w,Y=v=>y+h-(v-lo)/(hi-lo)*h;text(name,x-52,y-24,25,{weight:650})
 for(const [a,b] of shade){g.fillStyle='#dde2ea';g.fillRect(X(a),y,X(b)-X(a),h)}
 for(let v=lo;v<=hi+1e-9;v+=step){g.fillStyle=v===0?'#aeb7c4':'#d5dbe3';g.fillRect(x,Y(v)-.75,w,1.5);text(v+(v===hi||v===lo?unit:''),x-12,Y(v)+8,23,{color:MUTED,align:'right'})}
 if(band){g.beginPath();band.m.forEach((m,i)=>g.lineTo(X(i/100),Y(m+2*band.s[i])));for(let i=100;i>=0;i--)g.lineTo(X(i/100),Y(band.m[i]-2*band.s[i]));g.closePath();g.fillStyle='#cbd2dc';g.fill()}
 const val=(a,q)=>{const f=q*(a.length-1),i=Math.min(a.length-2,Math.floor(f));return a[i]+(a[i+1]-a[i])*(f-i)}
 for(const s of series){g.beginPath();s.y.forEach((v,i)=>g.lineTo(X(i/(s.y.length-1)),Y(v)));g.strokeStyle=s.color;g.lineWidth=3.5;g.lineJoin='round';g.stroke()}
 g.fillStyle='#17223866';g.fillRect(X(u)-.75,y,1.5,h);for(const s of series){g.beginPath();g.arc(X(u),Y(val(s.y,u)),7,0,7);g.fillStyle=s.color;g.fill();g.lineWidth=2.5;g.strokeStyle='#fff';g.stroke()}}
const mod=(a,b=1)=>((a%b)+b)%b
const status=(x,y,f,size=24)=>{const c={ok:GOOD,broken:RED,declared:MEANT}[f.state],t={ok:'合格',broken:'破綻',declared:'約束どおり'}[f.state],m={ok:'✓',broken:'×',declared:'約'}[f.state];g.beginPath();g.arc(x+13,y-8,13,0,7);g.fillStyle=c;g.fill();text(m,x+13,y-1,18,{color:'#fff',weight:700,align:'center'});text(t,x+36,y,size,{weight:650})}
// Both walks are read back from the file a player gets, so the numbers on screen are the file's.
const written=()=>({...readVrma(new Uint8Array(bakeVrma(crouchWalk)),{fps:240}),speed:crouchWalk.idle.engine.speed})
const SCENES={
 walk:()=>{const p=planMove(std,'walk',{}),a=figure(),v=p.speed*Math.sqrt(ADULT_LEG/std.leg),ref=refAt(reference.walk,v),L=legAngles(p);for(const j in calibration.zero)L[j]=L[j].map(x=>x+calibration.zero[j])
  return {time:9,draw(t){const z=p.speed*t;a.place(0,z).pose(sample(p,t));const e=t/9,yaw=96-62*(e*e*(3-2*e));view(0,0,1230,H,[a],{yaw,at:[0,z],look:.49,dist:4.5});head('歩く','足跡と釣り合いから計算した 1.2 m/s の歩き')
   const u=mod(t/p.duration-p.steps.find(s=>s.side==='left').t0/p.duration);[['hip','股関節の曲げ',-40,60,20],['knee','膝の曲げ',-20,80,20],['ankle','足首（上が背屈）',-40,40,20]].forEach(([j,name,lo,hi,step],i)=>lines(1330,150+i*296,526,196,{name,unit:'°',lo,hi,step,band:ref[j],series:[{y:L[j],color:BLUE}],u}))
   ;['左脚の 1 周期。灰色は健康な成人の平均±2 標準偏差','（Fukuchi 2018）。脚の数値は 0.8・1.2・1.6 m/s の','平均に合わせて決めた'].forEach((l,i)=>text(l,1278,984+i*32,24,{color:MUTED}))}}},
 speeds:()=>{const V=[.6,1.2,1.8],P=V.map(v=>planMove(std,'walk',{speed:v/Math.sqrt(std.leg/ADULT_LEG)})),A=V.map(()=>figure());return {time:6.5,draw(t){V.forEach((v,i)=>{const z=P[i].speed*t;A[i].place(0,z).pose(sample(P[i],t));view(i*640,0,640,H,[A[i]],{yaw:62,at:[0,z],look:.52,dist:5.5});text(`${v.toFixed(1)} m/s`,i*640+320,985,34,{weight:650,align:'center'});text(`1 分に ${Math.round(120/P[i].T)} 歩・歩幅 ${Math.round(P[i].speed*P[i].T*50)} cm`,i*640+320,1022,23,{color:MUTED,align:'center'})});head('速さを変える','歩幅も着地の角度も腕の振りも、速さから決まる')}}},
 crouch:()=>{const n=written(),B=figure({tint:GREY,fit}),A=figure({fit});// both land the left foot at the same moment
  const lands=c=>{const on=audit(c,{speed:c.speed}).contact.left,N=on.length;let best=0,len=0;for(let i=0;i<N;i++)if(on[i]&&!on[(i+N-1)%N]){let k=0;while(on[(i+k)%N])k++;if(k>len){len=k;best=i}}return best/N*c.duration},hip=c=>c.frames.reduce((s,f)=>s+f.hips.y,0)/c.frames.length,up=Math.round((hip(n)-hip(old))*100),X=[[old,B,'前の版',''],[n,A,'新しい版',up?`腰の高さは平均で ${Math.abs(up)} cm ${up>0?'高い':'低い'}`:'腰の高さは前の版と同じ']].map(r=>[...r,lands(r[0])]);return {time:4.2,draw(t0){X.forEach(([c,a,name,note,shift],i)=>{const t=t0+shift,z=c.speed*t;a.place(0,z).pose(sample(c,t));view(i*960,0,960,H,[a],{yaw:80,at:[0,z],look:.36,dist:4.3,body:fit});text(name,i*960+480,985,34,{weight:650,align:'center'});text(note,i*960+480,1026,24,{color:MUTED,align:'center'})});g.fillStyle='#fff';g.fillRect(958,0,4,H);head('しゃがみ移動','XRift の決まりは 2 m/s。忍び足ではなく、足を床から離さない走りになる速さ')}}},
 // A camera that stays with one footprint. The red pin marks where the ball of the foot first took weight.
 slip:()=>{const n=written(),one=(c,tint)=>{const A=audit(c,{speed:c.speed}),N=c.frames.length,on=A.contact.left;let i0=0;for(let i=0;i<N;i++)if(on[i]&&!on[(i+N-1)%N]){let k=0;while(on[(i+k)%N])k++;if(k>.2*N)i0=i}
   const ball=t=>{const F=forward(c.body,sample(c,t),true),p=c.body.legs.left.ball.clone().applyQuaternion(F.r.leftFoot).add(F.p.leftFoot);p.z+=c.speed*t;return p};let k=0;while(on[(i0+k)%N])k++;const t0=i0/N*c.duration,len=k/N*c.duration,pin=ball(t0+.012),a=figure({tint,fit}),m=new Group(),bar=new Mesh(new CylinderGeometry(.0024,.0024,.13,10),new MeshBasicMaterial({color:RED})),now=new Mesh(new CylinderGeometry(.0024,.0024,.13,10),new MeshBasicMaterial({color:INK}));bar.position.set(pin.x+.075,.055,pin.z);m.add(bar,now);stage.scene.add(m);return {c,a,m,now,t0,len,pin,ball,mm:A.metrics.slipMm}}
  const X=[[one(old,GREY),'前の版'],[one(n),'新しい版']];return {time:6.4,draw(t){const f=mod(t,3.2)/2.75;X.forEach(([o,name],i)=>{const s=o.t0-.035+Math.min(1,f)*(o.len*.93+.035),q=o.ball(s);o.a.place(0,o.c.speed*s).pose(sample(o.c,s));const on=s>=o.t0+.025;o.now.position.set(o.pin.x+.075,.055,on?q.z:o.pin.z);o.now.visible=on;view(0,i*540,W,540,[o.a],{yaw:90,at:[o.pin.x,o.pin.z-.02],look:.075,dist:2.3,lift:5,fov:13,body:fit,extra:o.m});const y=i*540+474;text(name,64,y,36,{weight:700});text(`1 周期の合計 ${o.mm<1?o.mm.toFixed(1):Math.round(o.mm)} mm（両足の、かかと・指の付け根・つま先）`,270,y-1,25,{color:MUTED});text(`${on?Math.abs((q.z-o.pin.z)*1000).toFixed(0):0} mm`,W-64,y+4,56,{weight:700,align:'right'})})
    g.fillStyle='#fff';g.fillRect(0,538,W,4);text('左足が着いてから離れるまで。赤い棒は最初に体重が乗った所、黒い棒は今の足の位置（1/7 倍速）',64,1056,24,{color:MUTED})}}},
 sneak:()=>{const p=planMove(std,'sneak',{}),a=figure(),marks=new Group(),dot=new Mesh(new SphereGeometry(.024,24,16),new MeshBasicMaterial({color:INK,depthTest:false,transparent:true})),drop=new Mesh(new CylinderGeometry(.004,.004,1,8),new MeshBasicMaterial({color:INK,depthTest:false,transparent:true,opacity:.5})),pr=new Mesh(new CircleGeometry(.036,32),new MeshBasicMaterial({color:RED,depthTest:false,transparent:true}));pr.rotation.x=-Math.PI/2;for(const m of [dot,drop,pr]){m.renderOrder=5;marks.add(m)}stage.scene.add(marks)
  return {time:7,draw(t){const z=p.speed*t,q=sample(p,t),c=forward(std,q,true).com,i=Math.floor(mod(t/p.duration)*p.pressure.x.length);marks.position.set(0,0,z);dot.position.copy(c);drop.position.set(c.x,c.y/2,c.z);drop.scale.y=c.y;pr.position.set(p.pressure.x[i],.004,p.pressure.z[i]);a.place(0,z).pose(q);view(0,0,960,H,[a],{yaw:84,at:[0,z],look:.43,dist:5,extra:marks});view(960,0,960,H,[a],{yaw:8,at:[0,z],look:.43,dist:5,extra:marks});g.fillStyle='#fff';g.fillRect(958,0,4,H);head(`忍び足　${p.speed.toFixed(2)} m/s`,'黒い点は重心、赤い点は足の裏の圧力の中心。片足に乗り切ってから、次の足を出す')}}},
 // Four people at a time. Their names come late, so the bodies have to say it first.
 ...Object.fromEntries([['waves',['plain','shy','friend','proud'],'手を振る','同じ「手を振る」を 8 人が行う。変えているのは体の使い方の数値だけ'],['waves2',['drunk','robot','ghost','tired'],'手を振る（続き）','同じ動きの作り方で、酔っ払いも幽霊も作る']].map(([key,ids,title,sub])=>[key,()=>{
  // One camera for all four, through a long lens, so no arm is cut and nobody is seen from another side.
  const P=ids.map(id=>planMove(std,id,{})),A=ids.map(()=>figure()),yaw=26,gap=1.3,c=Math.cos(yaw*D),s=Math.sin(yaw*D);return {time:6.6,draw(t){const k=Math.max(0,Math.min(1,(t-2)/.35));A.forEach((a,i)=>{const q=(i-1.5)*gap;a.place(q*c,-q*s).pose(sample(P[i],t))});view(0,0,W,H,A,{yaw,look:.565,dist:20.2,fov:8.4,lift:4,at:[-.09*c,.09*s]})
   ids.forEach((id,i)=>{g.globalAlpha=k;text(MOVES[id].spec.label,W/2+W/2*A[i].group.position.clone().project(stage.camera).x,1000,36,{weight:700,align:'center'});g.globalAlpha=1});head(title,sub)}}}])),
 jump:()=>{const p=planMove(std,'double',{}),a=figure(),A=audit({...p,spec:{...p.spec,contract:{}}}),B=audit(p),v=vertical(p),air=B.contact.left.map((l,i)=>!l&&!B.contact.right[i]),n=air.length,sh=[];for(let i=0;i<n;){if(!air[i]){i++;continue}let j=i;while(j<n&&air[j])j++;sh.push([i/(n-1),j/(n-1)]);i=j}
  return {time:7.6,draw(t){const slow=t>3.8?(t-3.8)*.5+.55:t,u=mod(slow/p.duration);a.place(0,0).pose(sample(p,slow));view(0,0,1000,H,[a],{yaw:38,look:.86,dist:6.9});head('二段ジャンプ',t>3.8?'1/2 倍速':'空中でもう一度跳ぶ。現実には起きない動き')
   lines(1110,190,746,190,{name:'下から押す力（体重の何倍か。灰色は空中）',lo:0,hi:8,step:2,series:[{y:v.push.map(x=>Math.max(0,x)),color:BLUE}],shade:sh,u})
   const same=B.findings.filter((f,i)=>f.state===A.findings[i].state).length;text('監査',1058,560,30,{weight:700});text('約束なし',1440,560,25,{color:MUTED});text('約束あり',1670,560,25,{color:MUTED})
   B.findings.map((f,i)=>[f,A.findings[i]]).filter(([f,a])=>f.state!==a.state).forEach(([f,a],i)=>{const y=640+i*76;text(f.rule==='gravity'?'空中では自由落下する':f.label.replace(/（.*/,''),1058,y,26);status(1440,y,a,26);status(1670,y,f,26)})
   text(`ほかの ${same} 項目は、約束の有無によらず合格`,1058,640+(B.findings.length-same)*76,26);text('約束：「空中でもう一度踏み切る技」。約束した項目だけを外し、',1058,905,24,{color:MUTED});text('滑りや関節の破綻は見逃さない',1058,940,24,{color:MUTED})}}},
}
let name='';window.film={list:Object.keys(SCENES),open(which,scale=1){name=which;K=scale;o.width=W*K;o.height=H*K;S=SCENES[which]();return S.time},
 paint(t){g.setTransform(K,0,0,K,0,0);g.imageSmoothingQuality='high';g.fillStyle=PAPER;g.fillRect(0,0,W,H);S.draw(t);const f=Math.min(1,name==='walk'?1:t/.2,name==='jump'?1:(S.time-t)/.2);if(f<1){g.fillStyle=PAPER;g.globalAlpha=1-Math.max(0,f);g.fillRect(0,0,W,H);g.globalAlpha=1}},
 async shoot(i,fps,q=.93){this.paint(i/fps);const b=await new Promise(r=>o.toBlob(r,'image/jpeg',q));await fetch('/frame?'+i,{method:'POST',body:b});return b.size}}
window.ready=true

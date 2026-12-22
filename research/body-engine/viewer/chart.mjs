// Small multiples on one shared time axis: a line per panel, an optional reference band, a crosshair that
// reads every panel at once, and a playhead tied to the figure.
const NS='http://www.w3.org/2000/svg',el=(n,a={},...c)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);e.append(...c);return e},html=(n,cls,t)=>{const e=document.createElement(n);if(cls)e.className=cls;if(t!==undefined)e.textContent=t;return e}
const nice=(lo,hi)=>{const r=hi-lo,s=[1,2,5,10,20,25,50,100,200,250,500,1000].find(x=>r/x<=4)??2000;return {lo:Math.floor(lo/s)*s,hi:Math.ceil(hi/s)*s,s}}
/** spec: {panels:[{name,unit,digits,lines:[{y,color,label}],band:{m,s},zero,mark}], x:{ticks:[[u,label]],label:u=>text}, legend:[{color,label,area}], shade:[[a,b]], shadeLabel, onSeek} */
export function chart(host,spec){
 const W=390,L=38,R=8,PH=88,GAP=36,H=spec.panels.length*(PH+GAP)+12,x=u=>L+u*(W-L-R),svg=el('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':spec.panels.map(p=>p.name).join('、')}),heads=[],panes=[]
 host.replaceChildren()
 if(spec.legend?.length>1){const g=html('div','legend');for(const l of spec.legend){const s=html('span'),i=html('i',l.area?'area':'');if(!l.area)i.style.borderTopColor=l.color;s.append(i,l.label);g.append(s)}host.append(g)}
 spec.panels.forEach((p,k)=>{const top=k*(PH+GAP)+28,all=p.lines.flatMap(l=>[...l.y]).concat(p.band?p.band.m.flatMap((m,i)=>[m-2*p.band.s[i],m+2*p.band.s[i]]):[],p.include??[]),{lo,hi,s}=nice(Math.min(...all),Math.max(...all)),y=v=>top+PH-(v-lo)/(hi-lo)*PH
  const path=a=>a.reduce((d,v,i)=>d+(i?'L':'M')+x(i/(a.length-1)).toFixed(1)+' '+y(v).toFixed(1),'')
  svg.append(el('text',{class:'name',x:0,y:top-13},p.name))
  for(const [a,b] of spec.shade??[])svg.append(el('rect',{x:x(a),y:top,width:x(b)-x(a),height:PH,fill:'#eef1f6'}))
  for(let v=lo;v<=hi+1e-9;v+=s){svg.append(el('line',{x1:L,x2:W-R,y1:y(v),y2:y(v),stroke:v===0&&lo<0?'#b9c1cd':'#e6eaf0'}),el('text',{x:L-6,y:y(v)+4,'text-anchor':'end'},String(v)))}
  if(p.band){const up=p.band.m.map((m,i)=>m+2*p.band.s[i]),dn=p.band.m.map((m,i)=>m-2*p.band.s[i]);svg.append(el('path',{d:path(up)+dn.map((v,i)=>[v,i]).reverse().map(([v,i])=>'L'+x(i/(dn.length-1)).toFixed(1)+' '+y(v).toFixed(1)).join('')+'Z',fill:'#d9dee6'}))}
  for(const l of p.lines){svg.append(el('path',{d:path([...l.y]),fill:'none',stroke:l.color,'stroke-width':2,'stroke-linejoin':'round','stroke-linecap':'round'}));heads.push([el('circle',{r:4,fill:l.color,stroke:'#fff','stroke-width':2}),l.y,y])}
  if(p.mark){const {u,v,text}=p.mark,end=u>.7;svg.append(el('circle',{cx:x(u),cy:y(v),r:3.5,fill:'#172238',stroke:'#fff','stroke-width':2}),el('text',{x:x(u)+(end?-8:8),y:Math.max(top+10,y(v)+4),'text-anchor':end?'end':'start'},text))}
  panes.push(p)})
 const bottom=H-6;for(const [u,t] of spec.x.ticks)svg.append(el('text',{x:x(u),y:bottom,'text-anchor':u<.02?'start':u>.98?'end':'middle'},t))
 const play=el('line',{y1:28,y2:H-20,stroke:'#172238','stroke-width':1,opacity:.45}),cross=el('line',{y1:28,y2:H-20,stroke:'#305cf4','stroke-width':1,visibility:'hidden'});svg.append(play,cross,...heads.map(h=>h[0]))
 const tip=html('div','tip');tip.hidden=true;const box=html('div');box.style.position='relative';box.append(svg,tip);host.append(box)
 const val=(a,u)=>{const f=u*(a.length-1),i=Math.floor(f),j=Math.min(a.length-1,i+1);return a[i]+(a[j]-a[i])*(f-i)}
 const show=e=>{const r=svg.getBoundingClientRect(),u=Math.min(1,Math.max(0,((e.clientX-r.left)/r.width*W-L)/(W-L-R)));cross.setAttribute('x1',x(u));cross.setAttribute('x2',x(u));cross.setAttribute('visibility','visible')
  tip.replaceChildren(html('div','',spec.x.label(u)));for(const p of panes)for(const l of p.lines){const d=html('div'),i=html('i');i.style.cssText=`display:inline-block;width:14px;border-top:2px solid ${l.color};vertical-align:middle;margin-right:6px`;d.append(i,html('b','',val(l.y,u).toFixed(p.digits??0)+p.unit),' ',html('span','',p.name+(l.label?`（${l.label}）`:'')+(p.band?`　公開データ ${val(p.band.m,u).toFixed(0)}${p.unit}`:'')));tip.append(d)}
  tip.hidden=false;const w=tip.offsetWidth,px=x(u)/W*r.width;tip.style.left=Math.max(0,px+14+w>r.width?px-w-14:px+14)+'px';tip.style.top='24px';if(w>r.width*.45){tip.style.left='0px';tip.style.top=-tip.offsetHeight-2+'px'}return u}
 svg.addEventListener('pointermove',show);svg.addEventListener('pointerdown',e=>spec.onSeek?.(show(e)));svg.addEventListener('pointerleave',()=>{tip.hidden=true;cross.setAttribute('visibility','hidden')})
 // The same numbers as a table.
 const d=html('details'),t=html('table'),wrap=html('div','scroll');d.append(html('summary','','数値の表'));const hr=html('tr');hr.append(html('th','',spec.x.name));for(const p of panes)for(const l of p.lines)hr.append(html('th','',p.name+(l.label?`・${l.label}`:'')));t.append(hr)
 for(let i=0;i<=10;i++){const tr=html('tr');tr.append(html('td','',spec.x.label(i/10)));for(const p of panes)for(const l of p.lines)tr.append(html('td','',val(l.y,i/10).toFixed(p.digits??0)+p.unit));t.append(tr)}wrap.append(t);d.append(wrap);host.append(d)
 return {play(u){u=((u%1)+1)%1;play.setAttribute('x1',x(u));play.setAttribute('x2',x(u));for(const [c,a,y] of heads){c.setAttribute('cx',x(u));c.setAttribute('cy',y(val(a,u)))}}}
}

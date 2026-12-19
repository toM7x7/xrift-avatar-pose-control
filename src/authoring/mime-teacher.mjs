// Originals authored in phase space. Only the offline lab includes these
// curves. Production evaluates the fitted controls on the current skeleton.
const ease=t=>{const x=Math.max(0,Math.min(1,t));return x*x*x*(10+x*(-15+6*x))}
const hit=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
const stretch=(u,d,e)=>hit(u,0,d,e,1)
const wave=(u,c,w)=>hit(u,c-w,c,c,c+w)
// Millimetres at the pelvis. Degrees elsewhere, except the elbow hint,
// direction blend, hand presentation and contact mix.
function brace(t){
 const step=hit(t,.005,.242,.703,.986)
 const block=hit(t,.042,.275,.715,.98)
 const shock=hit(t,.303,.417,.443,.635)
 const absorb=hit(t,.33,.486,.515,.742)
 const recover=hit(t,.54,.672,.727,.872)
 const gaze=hit(t,0,.18,.716,.956)
 const hips=[-31*shock+15*recover,-82*step-105*absorb,-60*step-70*absorb+21*recover]
 const twist=[-10*step,11*step+9*absorb,2*step]
 const chest=[-11*step+6*shock,13*step+21*absorb-9*shock,-5*step-4*shock]
 const head=[6*gaze-9*shock,-7*gaze+41*absorb+5*shock,-4*absorb]
 const high=[79*block-3*shock,52*block-15*shock,39*block+31*shock,-12*block,-.87*block,.76*block+.11*shock,.83*block**1.28,10*block]
 const low=[38*block-7*shock,64*block-18*shock,44*block+29*shock,-17*block,-1.04*block,.66*block,.70*block**2,9*block]
 return [...hips,...twist,...chest,...head,...high,...low,0]
}
function dodge(t){
 const alert=hit(t,.008,.142,.17,.343)
 const sink=hit(t,.115,.334,.396,.687)
 const evade=hit(t,.153,.385,.456,.729)
 const sway=evade-.14*hit(t,.619,.755,.773,.972)
 const watch=hit(t,.324,.551,.775,.99)
 const guard=hit(t,.055,.274,.48,.785)
 const wide=hit(t,.029,.205,.516,.81)
 const hips=[105*sway,-15*alert-218*sink,-134*sink]
 const twist=[-6*sway,32*sink,-11*sway]
 const chest=[-14*evade,43*sink-6*alert,-34*sway+4*alert]
 const head=[14*alert-29*watch,-16*alert+5*sink-14*watch,-39*sway+5*alert]
 const lead=[116*guard,16*guard,81*guard,-8*guard,-1.16*guard,1.04*guard,.06*guard,5*guard]
 const trail=[31*wide-4*evade,-21*evade,7*wide,-18*wide,0,0,0,9*wide]
 return [...hips,...twist,...chest,...head,...lead,...trail,0]
}
function wall(t,n){
 const length=2.32+.72*n,now=t*length
 const reach=hit(now,.02,.96,length-1.12,length-.02)
 const press=hit(now,.08,.89,length-1.15,length-.315)
 const touch=hit(now,.09,.885,length-1.1,length-.609)
 const bounce=hit(now,length-.94,length-.638,length-.576,length-.04)
 let strain=0,push=0
 for(let i=0;i<n;i++){
  const a=.945+.72*i
  strain+=hit(now,a,a+.352,a+.431,a+.761)
  push+=hit(now,a+.041,a+.396,a+.457,a+.799)
 }
 const peek=hit(now,length-.7,length-.454,length-.319,length-.045)
 const hips=[6*press,-27*press-53*strain-9*bounce,-15*press+23*strain-15*bounce]
 const twist=[3*reach,3*press+8*strain-5*bounce,0]
 const chest=[6*reach,6*press+13*push-9*bounce,-2*strain]
 const head=[3*reach-16*bounce,-5*press+17*strain-12*bounce+31*peek,3*reach-12*bounce]
 const hand=d=>[35*reach+13*bounce,43*reach-13*bounce,45*reach+26*bounce,-9*reach,-.77*reach,.61*reach,.52*bounce,7*reach]
 return [...hips,...twist,...chest,...head,...hand(1),...hand(-1),touch]
}
function flutter(t,n){
 const length=2.37+.88*n,now=t*length
 const take=hit(now,.018,.58,length-1.57,length-.93)
 const sag=hit(now,length-1.57,length-.981,length-.601,length-.02)
 const shoes=hit(now,length-1.53,length-1.1,length-.54,length-.082)
 const hope=hit(now,.031,.454,length-1.63,length-1.13)
 const prep=hit(now,.02,.36,.405,.758)
 const stroke=(t,delay)=>Array.from({length:n},(_,i)=>wave(t,.608+.88*i+delay,.427)).reduce((a,b)=>a+b,0)
 const top=stroke(now,.045),load=stroke(now,-.076)
 const last=hit(now,.847+.88*(n-1),1.21+.88*(n-1),1.32+.88*(n-1),1.725+.88*(n-1))
 const wobble=n>1?hit(now,1.18,1.527,length-1.48,length-.888):0
 const hips=[12*wobble,-91*prep-86*load+22*take-60*sag,-48*prep-34*load-13*take-48*sag]
 const twist=[3*wobble,6*prep+4*take+9*sag,-2*wobble]
 const chest=[-4*wobble,15*prep+9*take-8*top+21*sag,6*wobble]
 const head=[8*wobble+12*shoes,-18*hope+8*prep+45*shoes,8*wobble-9*shoes]
 const hand=d=>{
  const wing=stroke(now-d*wobble*.047,0)
  const lag=stroke(now-d*wobble*.055,.097)
  const open=stretch(t,.59/length,1-1.37/length)
  return [23*open+91*wing+25*sag+13*d*wobble,-14*open-18*wing-7*last+18*sag,11*open+17*lag+11*sag,-9*open,-.72*open,-.6*open+.49*lag,.544*open+.32*sag,6*open]
 }
 return [...hips,...twist,...chest,...head,...hand(1),...hand(-1),0]
}
export function mimeTeacher(id,n,t){
 return ({brace,dodge,wall,flutter})[id](t,n)
}

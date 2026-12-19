import {skyBase,clapMarks} from './sky-basis.mjs'

const rad=Math.PI/180
function smooth(x){const t=Math.max(0,Math.min(x,1));return t*t*(3-2*t)}
const step=(u,a,b)=>smooth((u-a)/(b-a))
const hold=(u,a,b,c,d)=>step(u,a,b)-step(u,c,d)
const blend=(x,a,b)=>a.map((v,i)=>v+x*(b[i]-v))
const key=(trunk,head,lead,other,arms=0,touch=0,snap=0)=>[...trunk,...head,...lead,...other,arms,touch,snap]

function beat(id,t,n,base){
 const floating=id==='floatbeat'
 const times=clapMarks(id,n)
 const phase=floating?.094:n===1?.213:n===2?.135:.104
 const hits=times.map(t0=>1-smooth((Math.abs(t-t0)-.009)/(phase-.009)))
 const close=Math.max(...hits)
 const ring=Math.max(...times.map(t0=>1-smooth(Math.abs(t-t0-.038)/phase)))
 const first=times[0],last=times.at(-1)
 const hands=hold(t,0,first-(n===1?.131:.04),last+(n===1?.131:.04),1)
 const p=hold(t,0,first,last,1)
 const bend=Math.sin((t-.5)*Math.PI*2)*p
 const look=p*(floating?1:0)
 const trunk=[look*3,-5*p+2*ring,look*2+2*bend]
 const head=[look*6,-12*p+7*ring,-4*bend]
 const limb=lead=>{
  const leg=floating?(lead?[.172,.107,.196,10,27]:[.152,-.042,.046,11,17]):
    (lead?[.086,.098,.166,11,42]:[.081,-.02,.047,14,37])
  return blend(p,base.slice(6,15),[69,52,57,4,...leg])
 }
 return key(trunk,head,limb(true),limb(false),hands,close,ring)
}

function kick(t){
 // Gather, turn the pelvis toward the sweep, drive the foot, retract
 // it under the knee and only then lengthen the leg for landing.
 const rotate=hold(t,0,.32,.67,1)
 const fold=hold(t,0,.34,.75,1)
 const snap=hold(t,.376,.6,.658,.84)
 const w=hold(t,0,.217,.81,1)
 const open=hold(t,0,.36,.7,1)
 const tuck=hold(t,0,.31,.44,.635)
 const out=hold(t,.32,.62,.824,1)
 return key([17*rotate-6*out,-16*open,11*snap],[30*rotate-9*out,-3*open,5*snap],
  [71+2*open-29*tuck-17*out,18-34*out+34*tuck,34+53*tuck+25*out,-4*out,w,(91*fold+17*snap)*rad,(106*fold-92*snap)*rad,12+6*snap,16*fold-6*snap],
  [71+27*out,18+42*tuck,34+76*tuck-9*out,0,w,(20*open+17*tuck)*rad,(96*open)*rad,12-21*fold,18*fold])
}
export function skyTeacher(name,t){
 const id=name.replace(/[1-3]$/,'')
 const base=skyBase(id)
 const y=id==='spinkick'?kick(t):beat(id,t,Number(name.at(-1)),base)
 return y.map((v,i)=>v-base[i])
}

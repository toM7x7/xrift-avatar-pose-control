// The clock is shared with the steps in waltz.mjs. Marks in the
// pre-roll and tail allow all the musicians to enter on the same beat.
const clamp=x=>Math.max(0,Math.min(1,x))
const ramp=(x,a,b)=>{
 const t=clamp((x-a)/(b-a))
 return t*t*t*(10+t*(-15+6*t))
}
const pulse=(t,lo,x,hi)=>ramp(t,lo,x)*(1-ramp(t,x,hi))
const pi=Math.PI
export function musicTeacher(key,time){
 const [,part,m,n]=key.match(/^([a-z]+)([34])([123])$/)
 const meter=Number(m),length=meter*Number(n),conduct=part==='cue'
 const b=time*(length+5)-2.5,end=b-length
 const ready=ramp(b,-2.48,-.31)*(1-ramp(end,.54,2.48))
 const gaze=ramp(b,-2.34,-.1)*(1-ramp(end,.6,2.36))
 const left=ramp(b,-2.49,-.6)*(1-ramp(end,.79,2.46))
 const right=conduct?ramp(b,-2.49,-.88)*(1-ramp(end,.61,2.34)):ramp(b,-2.22,-.05)*(1-ramp(end,.34,2.25))
 const play=ramp(b,-.63,0)*(1-ramp(end,0,.62))
 const phase=2*pi*b/meter
 const swell=Math.sin(phase-.27)*play
 const lift=(.5+.5*Math.cos(phase+.4))*play
 let dx=0,dy=0,dz=0,fx=0,fy=0,fz=0,cut=0,tilt=0,stroke=0,note=0,accent=0
 if(conduct){
  const set=meter===3?[[0,-.201,.018],[-.267,.029,0],[0,.294,-.092]]:
    [[0,-.201,.018],[.176,-.048,.021],[-.267,.029,0],[0,.294,-.092]]
  // The apex precedes the first downbeat. Lift the hand slightly
  // between successive accents. One final gathering motion ends the note.
  const at=Math.max(-1,Math.min(length,b)),i=Math.floor(at),u=at-i
  const a=set[(i+meter)%meter],z=set[(i+1+meter)%meter]
  const t=ramp(u,0,1)
  const arc=Math.sin(pi*u)**3
  const vary=(i+meter)%meter===meter-1
  const attack=ramp(b,-2.2,-.89)
  const release=ramp(end,0,.73)
  cut=ramp(end,-.57,.13)*(1-ramp(end,.78,1.94))
  const p=a.map((v,j)=>(v+(z[j]-v)*t)*right*attack)
  dx=p[0]+(vary?-.033:.012)*arc+.047*release*right
  dy=p[1]+(vary?.042:.096)*arc+.106*release*right
  dz=p[2]-.026*arc-.05*release*right
  fx=.084*left+.094*lift+.126*pulse(end,-2,-.86,.18)-.09*cut
  fy=-.141*left+.346*ramp(b,-.8,.82)*(1-ramp(end,-.99,.18))-.084*lift-.026*cut
  fz=-.054*lift+.075*cut
  accent=pulse(b,-1.86,-.98,.2)+pulse(end,-1.06,-.48,.26)
  tilt=15*dy-5*lift
 }else{
  const snap=part==='snap',pluck=part==='pluck',quick=part==='quick'
  const beat=b
  const attack=snap?length-.92:length
  const q=clamp((attack-beat+.27)/.54)
  const move=snap&&beat>attack-.27?attack-.27*q**3*(2-q):beat
  const swing=quick?2*pi*move:2*pi*move/meter
  const k=(1-Math.cos(swing))/2
  cut=snap?ramp(end,-1.23,-.59)*(1-ramp(end,.58,1.89)):0
  stroke=quick?.3*(1-ramp(end,.12,.61))*right+.41*k*play:pluck?0:k*play+cut*k*right*(1-play)
  const bounce=.5-.5*Math.cos(2*pi*beat)
  const string=Math.sin(swing+.21)*play
  tilt=quick?5.2*string:4*string
  note=bounce*play
  accent=(quick?.56:1)*Math.sin(pi*beat)*play
  if(pluck){
   dx=-.084*note
   dy=.041*note
   dz=.035*note
  }
  if(snap){
   const hit=pulse(end,-1.08,-.49,.22)
   dx=-.188*cut-.095*hit
   dy=.051*cut+.091*hit
   dz=-.084*cut
  }
 }
 const rock=conduct?swell:.36*accent-.91*stroke+.46*play
 const focus=conduct?pulse(b,-1,.73,2.04):ramp(end,-.75,-.08)*(1-ramp(end,.56,1.72))*cut
 return [
  ready,gaze,left,right,play,stroke,note,cut,accent,tilt,
  .054*rock,-.021*lift+.009*accent,.028*lift-.012*cut,
  3*rock,1.6*lift,-1.8*rock,
  (conduct?0:-1)*ready+(conduct?9:19)*rock,2.2*lift-3.6*accent-6.5*cut,-7.8*rock,
  (conduct?0:32)*gaze+24*focus*(conduct?1:-3.1)-8*swell,6*lift-5*accent+13*focus*(conduct?0:1),
  (conduct?0:9)*gaze+3*rock,
  dx,dy,dz,fx,fy,fz
 ]
}

// Single takes with a locked support frame. Angular channels are degrees in
// world-facing body space; the head can lead the torso without additive yaw.
import {arm,makeExercise} from './item-motion.mjs'
import {resolveKey} from './clip.mjs'

export const extraComic={
 R53:[.22,.36,.58,.72],R54:[.32,.45,.58,.76],R55:[.22,.39,.55,.79],
 R56:[.22,.36,.465,.63],R57:[.21,.38,.54,.78],R58:[.32,.46,.61,.75],
 R59:[.2,.36,.64,.79],R60:[.32,.42,.51,.63],
 A52:[.19,.36,.58,.79],A53:[.2,.365,.48,.69],A54:[.28,.42,.56,.69],
 A57:[.23,.44,.60,.79],A58:[.16,.34,.56,.72],A59:[.28,.48,.62,.76],
 A60:[.23,.55,.74,.86]
}
const roles={
 R53:['省エネ',1.8],
 R54:['猫パンチ空振り',1.5],
 R55:['くしゃみ不発',2.8],
 R56:['電池切れ',2.3],
 R57:['見なかった',1.9],
 R58:['透明な壁',1.7],
 R59:['脳内会議',2.9],
 R60:['小さすぎる拍手',2],
 A52:['後ろの人だった',7],
 A53:['拍手の出遅れ',6],
 A54:['くしゃみ連鎖',8],
 A57:['エア入店拒否',6],
 A58:['自分の影にびっくり',6],
 A59:['記念写真に間に合わない',6],
 A60:['閉店ガラガラ',7],
 R51:['フリーズ',2.2],
 R52:['二度見',1.6],
 A41:['右手の反乱',8],
 A51:['知らない人だった',7]
}
export function makeComic(id){
 if(!Object.hasOwn(roles,id))throw Error('Unknown comic take '+id)
 const [title,duration]=roles[id],clip=makeExercise({motion:'stretch'})
 delete clip.idle.exercise
 Object.assign(clip.idle,{masterComic:id,duration})
 return {...clip,id,title}
}
const smooth=x=>x<=0?0:x>=1?1:x*x*x*(10+x*(-15+6*x))
const rest=[16,8,23,0,0,1.5,0]
const mix=(a,b,u)=>rest.map((v,i)=>(a[i]??v)+((b[i]??v)-(a[i]??v))*u)
const wave=x=>[75+13*x,37,109+8*x,24,1]
const fling=x=>[72+13*x,28,105+6*x,24,1]
const brush=x=>[98+8*x,23-11*x,129-7*x,-50,1]

export function sampleComic(clip,info,t){
 const {duration,masterComic:id}=clip.idle
 const time=((t%duration)+duration)%duration,u=time/duration
 const ramp=(a,b)=>smooth((u-a)/(b-a))
 const hold=(a,b,c,d)=>ramp(a,b)-ramp(c,d)
 let right=rest,left=rest,shift=0,dip=0,turn=0,pitch=0,roll=0,look=0,nod=0,tilt=0
 if(id==='R52'){
  // Look, dismiss, then check again. The shoulders miss the first glance.
  const first=hold(.01,.17,.19,.36),second=hold(.38,.57,.72,.96)
  const follow=hold(.44,.64,.75,1)
  turn=-27*follow
  look=-33*first-68*second
  shift=-.036*follow
  nod=4*first-8*second
  pitch=-5*follow
  tilt=-9*second
  dip=.05*follow
  left=mix(rest,[30,15,44,0,0],follow)
  right=mix(rest,[20,12,33,0,0],follow)
 }else if(id==='R51'){
  // Freeze *every* channel, including the fingers, on two distinct poses.
  const h=hold(0,.27,.73,1),change=ramp(.48,.6)
  right=mix(rest,wave(-.85+1.85*change),h)
  turn=h*(-7+6*change)
  tilt=h*(-7+14*change)
  shift=h*(-.033+.056*change)
  dip=h*(.021+.018*change)
 }else if(id==='A51'){
  // A quite confident greeting. The stranded hand becomes a hair pat.
  const greeting=hold(.01,.15,.77,.98),hide=hold(.42,.57,.71,.94)
  const swing=Math.sin(4*Math.PI*(u-.13)/.245)*hold(.10,.16,.32,.385)
  right=mix(mix(rest,wave(swing),greeting),brush(ramp(.56,.705)),hide)
  look=-18*hold(.01,.12,.35,.44)+21*hide
  nod=13*hide
  tilt=18*hide
  shift=-.046*greeting+.088*hide
  turn=look*.48
  pitch=11*hide
  dip=.033*hide
 }else if(id==='A41'){
  const seize=hold(.31,.415,.515,.60)
  const burst=(a,b)=>Math.sin(6*Math.PI*(u-a)/(b-a))*hold(a,a+.035,b-.035,b)
  const r=hold(.01,.12,.32,.44),l=hold(.515,.63,.86,.995)
  const push=ramp(.435,.49)
  right=mix(mix(rest,fling(burst(.1,.34)),r),[65-11*push,66,69,0,.1],seize)
  left=mix(mix(rest,fling(burst(.59,.84)),l),[66-11*push,93,67,32,.1],seize)
  look=-46*hold(.08,.19,.32,.45)+45*hold(.60,.70,.85,.98)
  nod=33*seize
  tilt=look*.23
  shift=.04*(r-l)
  turn=look*.14
  dip=.064*seize
  pitch=12*seize
 }else if(id==='R53'){
  const lift=hold(.01,.32,.36,.60),sink=hold(.29,.58,.7,1)
  right=left=mix(rest,[72,38,53,29,.1,1.5,-22],lift)
  dip=.046*sink
  nod=24*sink
  pitch=13*sink
 }else if(id==='R54'){
  const up=hold(0,.32,.35,.58),swipe=hold(.29,.56,.69,1)
  right=mix(mix(rest,[70,43,106,18,.9,1.5,-20],up),[56,76,31,12,.18,1.5,-18],swipe)
  turn=16*swipe-10*up
  nod=31*hold(.34,.57,.79,1)
  tilt=13*swipe
  pitch=13*swipe
  dip=.062*swipe
 }else if(id==='R55'||id==='A54'){
  const chain=id==='A54'
  const breath=chain?.5*hold(.02,.125,.34,.46)+.5*hold(.148,.258,.31,.4):
   .48*hold(.03,.22,.61,.90)+.52*hold(.27,.43,.58,.84)
  const sneeze=chain?hold(.48,.555,.56,.64)+.63*hold(.636,.697,.71,.81):0
  nod=-27*breath+54*sneeze
  pitch=-10*breath+37*sneeze
  dip=-.012*breath+.111*sneeze
  tilt=6*breath+8*sneeze
  right=mix(mix(rest,[39,37,94,2,.6],breath),[51,48,95,4,.66],sneeze)
  left=mix(rest,[44,24,50,16,.22],breath+sneeze)
 }else if(id==='R56'){
  const head=hold(.14,.32,.8,1),chest=hold(.27,.45,.78,.98),drop=hold(.39,.56,.7,.94)
  right=left=mix(rest,[49,38,82,10,.65],hold(0,.22,.35,.53))
  nod=54*head
  pitch=26*chest
  tilt=10*chest
  dip=.131*drop
 }else if(id==='R57'){
  const glance=hold(.02,.23,.7,.96),screen=hold(.15,.44,.68,.92)
  look=53*glance
  turn=12*screen
  right=mix(rest,[69,64,105,18,.84],screen)
  shift=.047*screen
  tilt=-9*glance
 }else if(id==='R58'){
  const stop=hold(.01,.32,.69,1),lean=hold(.36,.60,.68,.87)
  right=left=mix(rest,[65,80,57,42,.86,.6,29],stop)
  nod=9*lean
  pitch=13*lean
  dip=.054*stop
 }else if(id==='R59'){
  const agree=hold(.01,.14,.38,.49),refuse=hold(.50,.635,.855,1)
  nod=21*hold(.12,.217,.23,.31)+15*hold(.30,.37,.38,.45)
  look=refuse*26*Math.sin((u-.57)*Math.PI*9)
  tilt=18*(agree-refuse)
  roll=11*(agree-refuse)
  shift=.047*(refuse-agree)
  right=mix(rest,[39,41,86,18,.6],agree)
  left=mix(rest,[39,41,86,18,.6],refuse)
 }else if(id==='R60'||id==='A53'){
  const small=id==='R60',clap=small?hold(.314,.41,.424,.51)+hold(.51,.61,.625,.71):hold(.365,.47,.495,.614)
  const hands=small?[41,108+21*clap,102,24,.31,.46,4]:[45,36+91.5*clap,78,32,.03,.41,24]
  const gather=small?hold(.025,.30,.73,.98):hold(.24,.36,.50,.76)
  right=left=mix(rest,hands,gather)
  if(!small){
   look=-34*hold(.02,.10,.12,.22)+27*hold(.15,.233,.26,.34)
   nod=23*hold(.515,.715,.85,1)
   pitch=10*hold(.54,.72,.82,1)
   right=left=mix(right,[25,53,72,8,.48],hold(.52,.67,.80,1))
  }else tilt=-10*gather
 }else if(id==='A52'){
  const me=hold(.035,.18,.34,.61),check=hold(.30,.48,.61,.78)
  right=mix(rest,[68,44,129,-37,.03],me)
  look=-97*check
  turn=-47*hold(.33,.52,.635,.84)
  tilt=13*me
  nod=17*hold(.67,.8,.85,.995)
  pitch=9*hold(.69,.80,.85,.98)
  dip=.039*check
 }else if(id==='A57'){
  const peer=hold(.13,.225,.28,.39)-hold(.36,.445,.5,.60)
  const bow=hold(.64,.77,.825,.99)
  shift=.068*peer
  roll=-17*peer
  tilt=-23*peer
  nod=47*bow
  pitch=39*bow
  dip=.067*bow
 }else if(id==='A58'){
  const recoil=hold(.23,.325,.37,.52),check=hold(.42,.525,.69,.78),watch=hold(.01,.15,.72,.94)
  nod=44*watch-21*recoil
  pitch=17*watch-26*recoil
  dip=.095*recoil+.033*watch
  look=-19*check
  tilt=15*check
  left=mix(rest,[64,17,39,11,.25],recoil)
  right=mix(left,[65+19*Math.sin(12*Math.PI*u),19,31,0,.05],check)
 }else if(id==='A59'){
  const pose=hold(.01,.23,.78,1),snap=hold(.345,.45,.634,.732)
  shift=.06*pose
  right=mix(rest,[146,21,20,-6,0],pose)
  left=mix(rest,[53,44,97,22,.7],pose)
  look=61*snap
  roll=-13*pose
  tilt=-11*pose
 }else if(id==='A60'){
  const load=hold(.01,.20,.85,1),pull=ramp(.265,.54)-.42*ramp(.603,.70)
  const lifting=mix([146,40,26,0,.03],[38,62,53,2,.12],pull)
  left=mix(rest,lifting,load)
  right=mix(left,fling(.7*Math.sin(22*Math.PI*u)),hold(.60,.72,.84,.985))
  nod=load*(-22+39*pull)
  pitch=9*pull*load
  dip=.126*pull*load
 }else throw Error('Unknown comic take '+id)
 const frame=resolveKey(clip.keys.base,info)
 // During the glass gag solve both wrist targets at the stopped pose;
 // then tilt the spine alone so the face approaches the fixed glass plane.
 frame.pelvis={offset:[shift,-.042-dip,-.022-dip*.43],rot:[turn*.28,id==='R58'?0:pitch*.24,0]}
 frame.torso.rot=[turn,id==='R58'?0:pitch,roll]
 frame.head.rot=[look,nod,tilt]
 for(const [side,d,[angle,plane,flex,roll,up,inward,open]] of [['left',1,left],['right',-1,right]]){
  arm(frame,info,side,d,angle,plane,flex,roll,inward,open,up)
 }
 frame.torso.rot[1]=pitch
 return {...frame,weight:1,phase:'idle',layers:{time,breath:0,sway:.5}}
}

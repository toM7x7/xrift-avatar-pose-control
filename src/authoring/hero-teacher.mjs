// Original reference poses. Only the baked, verified coefficients are
// shipped. The model does not need the avatar or its rest transforms.
import {clamp,ease,vec,mix,entry,wrap,getUp,heroBase} from './hero-basis.mjs'

export function heroTeacher(name,u){
 if(name==='vault'){
  const smooth=(a,b)=>{const x=clamp((u-a)/(b-a));return x**3*(10+x*(-15+6*x))}
  const star=ease(u,0,.36)*(1-ease(u,.40,.92))
  const knee=smooth(.05,.42)*(1-smooth(.42,.976))
  return [...Array(23).fill(0),star,knee]
 }
 const comedy=name==='sting',burst=name==='burst'
 const vow=name.startsWith('vow'),offer=vow||name.startsWith('offer')
 const stand=offer?(name.endsWith('Short')?2.2:name.endsWith('Long')?3.81:2.67):
  comedy?2.69:burst?3.52:1.3
 const when=mix(entry(offer),wrap(stand),u)
 const since=offer?stand+Math.max(0,-when,when-stand):when
 const {up,reset,lean}=getUp(since,stand)
 const deep=1-up,low=1-reset
 const straight=offer?1-up:comedy||burst?ease(since,.792,1.498)*(1-up):0
 const grin=ease(since,.5,.82)*(1-ease(since,stand-.19,stand+.37))
 const liftHand=offer?1:comedy||burst?ease(since,.846,1.54):0
 const released=liftHand*(1-ease(since,stand-.014,stand+.59))
 const sting=comedy?released:0
 const charge=burst?released:0
 const beam=burst?ease(when,1.75,2.103)*(1-ease(when,2.188,2.61)):0
 const recoil=burst?ease(when,2.152,2.427)*(1-ease(when,2.75,3.34)):0
 const invite=offer?ease(when,-1.27,-.106)*(1-ease(when,stand-.065,stand+.87)):0
 const open=offer&&!vow?ease(when,.32,1.216)*(1-ease(when,stand-.46,stand+.18)):0
 const nod=offer?ease(when,.873,1.422)*(1-ease(when,stand-.975,stand-.366)):0
 const gaze=.64*sting*Math.sin(2*Math.PI*clamp((since-1.624)/.941)*2)*ease(since,1.61,1.703)*(1-ease(since,2.47,2.57))
 const headY=mix(7*low,60-49*grin+17*sting,deep)
 let trunk=[10*low+34*deep-33*straight,23*low+54*deep-53*straight+21*lean,5*low+43*deep-45*straight]
 let head=[3*low-34*sting,headY,5*deep-8*sting+6*gaze]
 if(burst){
  trunk=vec(trunk,vec(vec([-18,9,-7],[24,27,5],beam),[7,-5,1],recoil),charge)
  head=vec(head,[1,-5-9*recoil+4*beam,-2+2*beam],charge)
 }
 if(offer){
  trunk=vec(trunk,[7,13+7*open+(vow?19:5)*nod,4*open],invite)
  head=vec([3*low,14*low,0],[0,14-22*open+(vow?33:12)*nod,-9*open],invite)
 }
 const high=vec([16,8,23,0],[68,-64,18,0],low)
 const lead=vec(high,[38,-39,14,0],deep*(1-straight))
 const wing=offer?vec(lead,[28,-32,47,0],invite):vec(lead,vec([46,25,32,0],[42,-31,21,0],Math.min(1,beam+recoil)),charge)
 const main=vec([16,8,23,0],[29,8,33,4],low)
 const shake=vec(main,[51-5*gaze,31+6*gaze,101+34*gaze,-28+38*gaze],sting)
 let handArc=[...shake,1.5-.3*low, -23*gaze,sting*.91]
 if(burst){
  const pull=[28,-9,127,-31,1.15,6,.2]
  const thrust=[110,46,22,0,1.15,0,.75]
  const brake=[58,44,78,4,1.15,0,.72]
  handArc=vec(handArc,vec(vec(pull,thrust,beam),brake,recoil),charge)
 }
 if(offer)handArc=vec(handArc,vec(vow?[16,46,138,-26,3.5,0,.22]:[23,39,130,-16,1.5,0,.72],[65,73,45,-76,1.15,0,.88],open),invite)
 const curl=charge*(1-beam)*(1-recoil)
 const thumb=(vow?invite*38:0)+curl*10+open*6
 const fingers=(vow?invite*134:0)+curl*46+open*12
 const spread=4*sting+6*beam+2*open
 const offset=-.033*Math.sin(Math.PI*liftHand)
 const palm=clamp(beam+recoil)
 const frame=[...trunk,...head,...wing,...handArc,thumb,fingers,spread,offset,palm,liftHand,0,0]
 const base=heroBase(offer,when,stand,comedy||burst)
 return frame.map((x,i)=>x-base[i])
}

const ease=t=>{const x=Math.max(0,Math.min(1,t));return x*x*x*(10+x*(-15+6*x))}
const phase=(u,a,b)=>ease((u-a)/(b-a))
const hit=(t,a,b,c,d)=>phase(t,a,b)*phase(t,d,c)
function plop(t){
 const worry=hit(t,0,.105,.121,.231)
 const sit=.18*hit(t,.021,.164,.802,.971)+.82*hit(t,.144,.294,.703,.855)
 const spread=hit(t,.103,.177,.185,.277)
 const throwBack=hit(t,.16,.235,.78,.856)
 const brace=hit(t,.211,.294,.684,.797)
 const shrug=hit(t,.394,.532,.571,.705)
 const foot=hit(t,.302,.361,.368,.448)
 const other=hit(t,.316,.384,.390,.463)
 const up=hit(t,.694,.806,.806,.98)
 const glance=hit(t,.38,.49,.6,.706)
 const late=hit(t,.275,.326,.348,.464)
 const turn=hit(t,.508,.561,.592,.662)
 const hip=[0,-.796*sit,-.484*sit,0,-22*sit,0]
 const torso=[0,-20*sit-14*worry+51*up,0]
 const head=[-9*glance,-17*worry+9*sit+14*late+11*up-22*turn,16*turn]
 // Angle, plane, flex, roll, inward change, rise, present and spread.
 const arm=side=>[28*worry+(50+side*15)*spread+13*throwBack+24*up,(44-6*side)*worry-66*throwBack+64*up+side*19*spread,44*worry+17*spread-9*throwBack+22*up,-3*worry,-1.31*worry,.32*worry,.40*worry,5*worry+6*spread]
 return [...hip,...torso,...head,...arm(1),...arm(-1),sit,brace,shrug,foot,other,up,turn,worry]
}
function worry(t){
 // Take in the surprise before touching the hair. Thumbs stay clear
 // of the eyes. Look at the audience while the elbows are still up.
 const shock=hit(t,.002,.109,.135,.26)
 const grasp=hit(t,.177,.357,.743,.97)
 const reach=hit(t,.021,.21,.214,.348)
 const sink=hit(t,.232,.531,.628,.967)
 const peek=hit(t,.556,.698,.736,.835)
 const slip=hit(t,.32,.427,.469,.609)
 const hips=[.015*slip,-.028*shock-.159*sink,-.103*sink+.011*shock,0,18*sink,0]
 const body=[0,-14*shock+43*sink-21*peek,3*slip]
 const head=[-11*peek,-19*shock+54*sink-38*peek,4*peek]
 const arm=d=>[104*grasp+23*reach+2*slip,9*grasp+27*reach+4*slip,98*grasp+41*reach+3*slip,-18*grasp,0,grasp+.33*reach,0,8*reach+4*grasp+d*slip]
 return [...hips,...body,...head,...arm(1),...arm(-1),grasp,sink,peek,reach,0,0,0,0]
}
function refuse(n,u){
 const s=1.62+.56*n,t=u*s,last=1+.56*(n-1)
 const lean=hit(t,0,.38,.47,.96)
 const hands=hit(t,.035,.64,last+.15,s-.078)
 const move=hit(t,.129,.861,last+.177,s-.054)
 const crouch=hit(t,last-.152,last+.243,last+.307,s)
 let turn=0
 for(let i=0;i<n;i++){
  const mid=.72+.56*i
  turn+=hit(t,mid-.28,mid,mid,mid+.28)-hit(t,mid,mid+.28,mid+.28,mid+.56)
 }
 const hips=[.021*turn,-.041*move-.1*crouch,-.012*move-.061*crouch,0,8*crouch,-1*turn]
 const body=[5*turn,-8*lean+16*crouch,-3*turn]
 const head=[41*turn,-9*lean+4*crouch-6*move,2*turn]
 const arm=d=>[25*hands+14*crouch+d*3*turn,49*hands,62*hands-18*crouch+d*3*turn,-14*hands,-1.12*hands,.62*hands,.72*hands**2,9*hands]
 return [...hips,...body,...head,...arm(1),...arm(-1),turn,lean,hands,crouch,0,0,0,0]
}
function knock(n,u){
 const total=2.4+.44*n,t=u*total,last=.98+(n-1)*.44
 const hesitant=hit(t,.013,.297,.35,.692)
 const wind=hit(t,.183,.764,last+.22,last+.773)
 const listen=hit(t,last+.23,last+.918,last+1.03,total)
 const lean=hit(t,.21,.932,last+.248,last+.748)
 let rap=0
 for(let i=0;i<n;i++){
  const when=.98+.44*i
  rap+=hit(t,when-.209,when,when+.012,when+.225)
 }
 const hips=[.024*lean+.018*listen,-.057*hesitant-.04*lean-.092*listen,-.036*hesitant-.021*lean-.073*listen,0,7*hesitant+6*lean+11*listen,0]
 const torso=[-9*lean-9*listen,13*hesitant+7*lean+15*listen,6*listen]
 const head=[-9*hesitant-28*listen,6*hesitant-6*wind+4*listen,-3*hesitant-15*listen]
 const fist=[29*wind+25*rap+87*listen,56*wind+13*rap+16*listen,75*wind-35*rap+106*listen,-14*wind-10*rap+26*listen,-.62*wind-.16*listen,.85*wind+.10*rap+.96*listen,0,5*listen]
 const free=[9*lean+7*listen,12*hesitant-32*lean-48*listen,13*hesitant-7*listen,0,0,0,0,0]
 return [...hips,...torso,...head,...fist,...free,wind,rap,listen,lean,0,0,0,0]
}
function comfort(t){
 const see=hit(t,0,.125,.131,.287)
 const crouch=hit(t,.088,.268,.317,.472)
 const reach=hit(t,.232,.46,.804,.986)
 const hand=hit(t,.288,.438,.47,.63)+hit(t,.638,.773,.804,.982)
 const both=hit(t,.488,.621,.653,.776)
 const chest=hit(t,.1,.351,.761,.964)
 const look=hit(t,.021,.226,.343,.492)
 const nod=hit(t,.675,.766,.784,.926)
 const body=[.023*reach,-.132*crouch-.042*reach,-.084*crouch-.015*reach,0,14*crouch+5*reach,0]
 const torso=[-3*reach+2*both,-6*see+23*crouch+8*reach,6*chest]
 const head=[6*reach,19*look-6*see+17*nod,-11*chest+3*nod]
 const offer=[19*see+11*crouch+46*reach+6*both,12*see+24*crouch+53*reach+8*both,19*see+4*crouch+7*reach,-35*see-77*reach,-1.55*reach,.34*reach,.25*reach,3*see+2*reach]
 const rest=[14*see+13*crouch+25*hand+46*both,8*see+21*crouch+43*hand+67*both,13*see+15*crouch+100*hand+4*both,-30*see-61*hand-78*both,.83*hand-1.42*both,.15*hand+.32*both,.26*both,4*see+4*both]
 return [...body,...torso,...head,...offer,...rest,see,crouch,reach,hand,both,nod,look,0]
}
export function actingTeacher(id,n,t){
 if(t<=0||t>=1)return Array(36).fill(0)
 if(id==='plop')return plop(t)
 if(id==='worry')return worry(t)
 if(id==='refuse')return refuse(n,t)
 if(id==='knock')return knock(n,t)
 if(id==='comfort')return comfort(t)
 throw Error(id)
}

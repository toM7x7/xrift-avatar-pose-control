// Measure the *retargeted* normalized bones, without advancing spring physics.
// One frame for the whole take keeps a stationary floor as the performer rises.
import {Vector3} from 'three'

// Measure optional branches outside the two legs and spine in the rest
// pose. A tail can point up over the feet when the hips turn upside down.
export function framingProfile(actor,height){
 const get=name=>actor.humanoid.getRawBoneNode?.(name)
 const hips=get('hips')
 if(!hips)return
 const main=['spine','leftUpperLeg','rightUpperLeg'].map(get).filter(Boolean)
 const p=new Vector3(),origin=hips.getWorldPosition(new Vector3())
 let reach=0
 for(const branch of hips.children){
  if(main.some(b=>{for(let n=b;n;n=n.parent)if(n===branch)return true;return false}))continue
  branch.traverse(b=>{
   if(b.isBone)reach=Math.max(reach,b.getWorldPosition(p).distanceTo(origin))
  })
 }
 return Math.min(height*.86,reach*1.16)
}

export function aerialBounds(actor,action,mixer,height,profile,tail=0){
 const names=['head','hips','leftHand','rightHand','leftFoot','rightFoot','leftLowerLeg','rightLowerLeg']
 const bones=names.map(n=>actor.humanoid.getNormalizedBoneNode(n))
 const p=new Vector3()
 let top=height,bottom=0,inverted=false
 const points=[]
 const t=action.time
 const duration=action.getClip().duration
 const n=Math.ceil(duration*24)
 for(let i=0;i<=n;i++){
  action.time=i*duration/n
  mixer.update(0)
  let headY=Infinity
  bones.forEach((bone,j)=>{
   if(!bone)return
   bone.getWorldPosition(p)
   // Fingers, shoes and headwear project beyond their respective centres.
   let r=height*(j===0?.155:j===1?.105:j<=5?.107:.062)
   if(j===0){
    headY=p.y
    if(profile&&profile.cap>height*.2){
     bone.localToWorld(p.copy(profile.center))
     r=Math.max(r,.8*profile.cap)
    }
   }
   if(j===1){
    if(p.y>headY+.05)inverted=true
    if(tail>height*.2&&p.y>headY-.14*height)r=Math.max(r,tail)
   }
   points.push([p.x,p.y,p.z,r])
   top=Math.max(top,p.y+r)
   bottom=Math.min(bottom,p.y-r)
  })
 }
 action.time=t
 mixer.update(0)
 return {points,y:(top+bottom)/2,inverted}
}

// Perspective fit on each preset azimuth, with a border on all four edges.
// Manual orbit/zoom does not use this routine until the next preset click.
export function aerialView(bounds,angle,camera,safe=1){
 const {points,y}=bounds
 const tilt=.12,cos=1/Math.hypot(1,tilt),sin=tilt*cos
 const horizontal=Math.sin(angle),forward=Math.cos(angle)
 // During a somersault the spring chains can project beyond the bone
 // envelope. Leave more room for moving accessories for the entire take.
 const tan=Math.tan(camera.fov*Math.PI/360)*Math.min(bounds.inverted?.805:.875,Math.max(.48,safe))
 let distance=0
 for(const [x,h,z,r] of points){
  const near=x*horizontal+z*forward
  const side=x*forward-z*horizontal
  const up=(h-y)*cos-near*sin
  const depth=near*cos+(h-y)*sin
  const half=Math.max((Math.abs(side)+r)/camera.aspect,Math.abs(up)+r)
  distance=Math.max(distance,depth+r+half/tan)
 }
 return {distance:distance*cos,y}
}

// Predict lateral mass offset on our virtual sole using only the
// requested pose. All asymmetric quantities use the supporting side as +.
// No motion name, timing lookup table or avatar is part of this input.
export function stanceFeatures(frame,n,{place,load,lift}){
 const [x,y,z]=frame.pelvis.offset
 const [yaw,pitch,bank]=frame.torso.rot
 const [look,nod,roll]=frame.head.rot
 const [hip,tilt]=frame.pelvis.rot
 const a=frame.hands.left.position,b=frame.hands.right.position
 const side=-n.d
 return [1,load-1,place*n.stride,20*lift,side*x-.166,y,z,
  side*yaw/30,pitch/45,side*bank/12,side*look/46,nod/55,side*roll/15,side*hip/12,tilt/20,
  side*(a[0]+b[0]-2*x),a[2]+b[2]-2*z,side*(a[1]-b[1])]
}

// One leg: exact two-bone IK on the avatar's own rest offsets, and the rolling foot.
// The knee is a hinge about the thigh's X axis; flexion is positive. No clamping happens silently:
// solveLeg reports `short` (metres the target was out of reach).
import {Quaternion,Matrix4} from 'three'
import {DEG,X,clamp,mul,rx,ry,v3} from './math.mjs'

/** Distance hip–ankle for a knee flexion f (rad). */
export function reach(leg,f){const c=leg.shin.clone().applyQuaternion(rx(f)).add(leg.thigh);return c.length()}
/** Knee flexion that puts the ankle at distance d from the hip. */
export function flexFor(leg,d){
 const {thigh:a,shin:b}=leg,k=(d*d-a.lengthSq()-b.lengthSq())/2-a.x*b.x
 const P=a.y*b.y+a.z*b.z,Q=a.z*b.y-a.y*b.z,R=Math.hypot(P,Q)
 return {flex:Math.atan2(Q,P)+Math.acos(clamp(k/R,-1,1)),over:k/R-1}
}
const basis=(e1,w)=>{const x=e1.clone().normalize(),y=w.clone().addScaledVector(x,-w.dot(x)).normalize(),z=x.clone().cross(y);return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z))}
/** hinge: world direction the knee axis should follow (towards the body's left). Returns world rotations. */
export function solveLeg(leg,hip,ankle,hinge){
 const d=ankle.clone().sub(hip),max=reach(leg,.02),len=Math.min(d.length(),max),{flex}=flexFor(leg,len)
 const c=leg.shin.clone().applyQuaternion(rx(flex)).add(leg.thigh)
 const thigh=basis(d,hinge).multiply(basis(c,X).invert())
 return {thigh,shin:thigh.clone().multiply(rx(flex)),flex,short:Math.max(0,d.length()-max)}
}
/** Thigh pitch (knee forward +) such that Rx(-pitch)·c points along (y,z) of the target. */
export function pitchFor(leg,flex,dy,dz){
 const c=leg.shin.clone().applyQuaternion(rx(flex)).add(leg.thigh)
 return Math.atan2(dz,-dy)-Math.atan2(c.z,-c.y)
}
/** Ankle relative to the hip for a thigh pitch, knee flexion and lateral offset dx (same sphere as solveLeg). */
export function ankleFrom(leg,pitch,flex,dx){
 const c=leg.shin.clone().applyQuaternion(rx(flex)).add(leg.thigh),r=c.length(),a=Math.atan2(c.z,-c.y)+pitch,s=Math.sqrt(Math.max(1e-9,r*r-dx*dx))
 return v3(dx,-Math.cos(a)*s,Math.sin(a)*s)
}
/**
 * The foot on the ground. `flat` is the ankle's ground point (x, z) when the foot lies flat, pitch the
 * foot's toe-down angle. Heel, then whole sole, then ball, then toe tip stay on their own spot on the
 * floor, so the contact cannot slide whatever the pitch does.
 */
export function rollFoot(leg,flat,yaw,pitch,toeOff=0){
 const q=ry(yaw),pivot=pitch<0?leg.heel:leg.ball,sole=-leg.ball.y
 const spot=v3(pivot.x,0,pivot.z).applyQuaternion(q).add(v3(flat.x,0,flat.z))
 const foot=mul(q,rx(pitch)),ankle=spot.clone().sub(pivot.clone().applyQuaternion(foot))
 if(toeOff>0){// last instants: the toes themselves tip up over their end
  const tip=v3(leg.tip.x,0,leg.tip.z).applyQuaternion(q).add(v3(flat.x,0,flat.z)),arm=ankle.clone().sub(tip).applyAxisAngle(X.clone().applyQuaternion(q),toeOff)
  return {ankle:tip.add(arm),foot:mul(q,rx(pitch+toeOff)),toe:mul(q,rx(toeOff)),sole}
 }
 return {ankle,foot,toe:mul(q,rx(Math.min(0,pitch))),sole}
}
/** Lowest point of the shoe (heel, ball, toe tip) for a given ankle, foot and toe rotation. */
export function lowest(leg,ankle,foot,toe){
 const ball=ankle.clone().add(leg.ball.clone().applyQuaternion(foot)),heel=ankle.clone().add(leg.heel.clone().applyQuaternion(foot))
 const tip=ball.clone().add(v3(0,0,leg.tip.z-leg.ball.z).applyQuaternion(toe))
 return {heel,ball,tip,y:Math.min(heel.y,ball.y,tip.y)}
}

import model from './air-poses.json' with {type:'json'}

// Learned in phase space at the standard size. The four neighbours of
// a cubic B-spline determine the entire pose, without a frame cache.
export function poseAt(key,u){
 const {weights,base,indices}=model.curves[key]
 if(u<=0||u>=1)return base
 const t=u*(weights[0].length-3),i=Math.floor(t),v=t-i
 const a=(1-v)**3, b=4-6*v*v+3*v**3, c=1+3*v+3*v*v-3*v**3, d=v**3
 return base.map((origin,j)=>{
  const row=weights[indices[j]]
  // Feet store metres, or IK blend weights and radians on kicks.
  const highPrecision=j>=10&&j<13||j>=19&&j<22
  return origin+(a*row[i]+b*row[i+1]+c*row[i+2]+d*row[i+3])/(highPrecision?6e6:6e3)
 })
}

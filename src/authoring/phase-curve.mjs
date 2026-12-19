// The first and last values and derivatives are constrained to zero.
export function phaseCurve(model,scale){
 const decoded=new Map()
 return (key,t)=>{
  if(t<=0||t>=1)return scale.map(()=>0)
  const {indices,width,data}=model.curves[key]
  if(!decoded.has(key)){
   const bytes=atob(data)
   const words=new Int16Array(bytes.length/2)
   for(let i=0;i<words.length;i++)words[i]=bytes.charCodeAt(2*i)|bytes.charCodeAt(2*i+1)<<8
   decoded.set(key,words)
  }
  const w=decoded.get(key)
  const x=t*(width-3),i=Math.floor(x),u=x-i
  const a=(1-u)**3,b=4-6*u*u+3*u**3,c=1+3*u+3*u*u-3*u**3,d=u**3
  const values=indices.map((r,j)=>{
   const k=r*width+i
   return (a*w[k]+b*w[k+1]+c*w[k+2]+d*w[k+3])/(6*scale[j])
  })
  return values
 }
}
